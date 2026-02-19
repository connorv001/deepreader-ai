const OPENROUTER_API_URL = "https://openrouter.ai/api/v1/chat/completions";

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export async function streamChat(
  messages: ChatMessage[],
  onChunk: (text: string) => void,
  signal?: AbortSignal
): Promise<string> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new Error("OPENROUTER_API_KEY is not configured");
  }

  const response = await fetch(OPENROUTER_API_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "HTTP-Referer": process.env.NEXTAUTH_URL || "http://localhost:3000",
      "X-Title": "DeepReader AI",
    },
    body: JSON.stringify({
      model: "anthropic/claude-sonnet-4",
      messages,
      stream: true,
      max_tokens: 4096,
    }),
    signal,
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`OpenRouter API error: ${response.status} - ${error}`);
  }

  const reader = response.body?.getReader();
  if (!reader) throw new Error("No response body");

  const decoder = new TextDecoder();
  let fullText = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    const chunk = decoder.decode(value, { stream: true });
    const lines = chunk.split("\n").filter((line) => line.startsWith("data: "));

    for (const line of lines) {
      const data = line.slice(6);
      if (data === "[DONE]") break;

      try {
        const parsed = JSON.parse(data);
        const content = parsed.choices?.[0]?.delta?.content;
        if (content) {
          fullText += content;
          onChunk(content);
        }
      } catch {
        // Skip malformed JSON chunks
      }
    }
  }

  return fullText;
}

export function buildDocumentContext(
  pageText: string,
  pageNumber: number,
  totalPages: number,
  documentTitle: string
): ChatMessage {
  return {
    role: "system",
    content: `You are DeepReader AI, an intelligent reading assistant. You help users understand documents deeply and efficiently.

DOCUMENT: "${documentTitle}"
CURRENT PAGE: ${pageNumber} of ${totalPages}

--- PAGE CONTENT ---
${pageText}
--- END PAGE CONTENT ---

Instructions:
- Answer questions based on the page content above
- If the user asks about something not on this page, let them know and offer what you can help with
- Explain complex terms and concepts in simple language
- Be concise but thorough
- When summarizing, focus on key insights and actionable information
- If relevant, reference specific parts of the text`,
  };
}
