import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { streamChat, buildDocumentContext, ChatMessage } from "@/lib/openrouter";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const { documentId, message, pageText, pageNumber, totalPages, documentTitle, chatId } =
    await req.json();

  if (!documentId || !message || !pageText) {
    return new Response(JSON.stringify({ error: "Missing required fields" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  // Get or create chat
  let chat;
  if (chatId) {
    chat = await prisma.chat.findFirst({
      where: { id: chatId, userId: session.user.id },
      include: { messages: { orderBy: { createdAt: "asc" }, take: 20 } },
    });
  }

  if (!chat) {
    chat = await prisma.chat.create({
      data: {
        documentId,
        userId: session.user.id,
        messages: {
          create: {
            role: "user",
            content: message,
            page: pageNumber,
          },
        },
      },
      include: { messages: true },
    });
  } else {
    await prisma.chatMessage.create({
      data: {
        chatId: chat.id,
        role: "user",
        content: message,
        page: pageNumber,
      },
    });
  }

  // Build message history for AI
  const systemMessage = buildDocumentContext(
    pageText,
    pageNumber || 1,
    totalPages || 1,
    documentTitle || "Document"
  );

  const history: ChatMessage[] = [systemMessage];

  // Add recent conversation history
  if (chat.messages) {
    for (const msg of chat.messages) {
      history.push({
        role: msg.role as "user" | "assistant",
        content: msg.content,
      });
    }
  }

  // Make sure the latest user message is included
  if (!chat.messages?.find((m) => m.content === message && m.role === "user")) {
    history.push({ role: "user", content: message });
  }

  // Stream response
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      try {
        const fullResponse = await streamChat(history, (chunk) => {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ content: chunk })}\n\n`)
          );
        });

        // Save assistant response to database
        await prisma.chatMessage.create({
          data: {
            chatId: chat!.id,
            role: "assistant",
            content: fullResponse,
            page: pageNumber,
          },
        });

        controller.enqueue(
          encoder.encode(
            `data: ${JSON.stringify({ done: true, chatId: chat!.id })}\n\n`
          )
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
