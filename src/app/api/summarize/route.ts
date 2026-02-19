import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { streamChat, ChatMessage } from "@/lib/openrouter";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const { documentId, pageText, pageNumber, totalPages, documentTitle, type } =
    await req.json();

  if (!pageText) {
    return new Response(JSON.stringify({ error: "No text provided" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const summaryType = type || "concise";
  const prompts: Record<string, string> = {
    concise: "Provide a concise 2-3 sentence summary of this page's key points.",
    detailed:
      "Provide a detailed summary of this page, covering all major points, arguments, and data presented.",
    bullets:
      "Summarize this page as a bulleted list of key points (5-10 bullets).",
    eli5: "Explain the content of this page like I'm 5 years old. Use simple language and analogies.",
    key_terms:
      "Identify and define the key terms, concepts, and jargon on this page.",
  };

  const messages: ChatMessage[] = [
    {
      role: "system",
      content: `You are DeepReader AI, an expert document summarizer. You are analyzing "${documentTitle || "a document"}", page ${pageNumber || "unknown"} of ${totalPages || "unknown"}.`,
    },
    {
      role: "user",
      content: `${prompts[summaryType] || prompts.concise}\n\n--- PAGE CONTENT ---\n${pageText}\n--- END ---`,
    },
  ];

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      try {
        const fullResponse = await streamChat(messages, (chunk) => {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ content: chunk })}\n\n`)
          );
        });

        // Save summary to document if requested
        if (documentId && summaryType === "concise") {
          await prisma.document.updateMany({
            where: { id: documentId, userId: session.user!.id! },
            data: { summary: fullResponse },
          });
        }

        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify({ done: true })}\n\n`)
        );
        controller.close();
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : "Unknown error";
        controller.enqueue(
          encoder.encode(
            `data: ${JSON.stringify({ error: errorMessage })}\n\n`
          )
        );
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
