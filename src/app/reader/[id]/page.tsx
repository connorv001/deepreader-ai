"use client";

import { useSession } from "next-auth/react";
import { useRouter, useParams } from "next/navigation";
import { useState, useEffect, useCallback, useRef } from "react";
import {
  BookOpen,
  MessageSquare,
  FileText,
  Volume2,
  ArrowLeft,
  Loader2,
  PanelRightClose,
  PanelRightOpen,
} from "lucide-react";
import Button from "@/components/ui/Button";
import PDFViewer from "@/components/reader/PDFViewer";
import EPUBViewer from "@/components/reader/EPUBViewer";
import ChatSidebar from "@/components/chat/ChatSidebar";
import SummaryPanel from "@/components/reader/SummaryPanel";
import TTSControls from "@/components/tts/TTSControls";
import { DocumentInfo } from "@/types";

type SidePanel = "chat" | "summary" | null;

export default function ReaderPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const params = useParams();
  const documentId = params.id as string;

  const [document, setDocument] = useState<DocumentInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [pageText, setPageText] = useState("");
  const [sidePanel, setSidePanel] = useState<SidePanel>(null);
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
    }
  }, [status, router]);

  // Fetch document info
  useEffect(() => {
    if (!session || !documentId) return;

    async function fetchDocument() {
      try {
        const res = await fetch(`/api/documents/${documentId}`);
        if (!res.ok) throw new Error("Document not found");
        const doc = await res.json();
        setDocument(doc);
        setCurrentPage(doc.lastPage || 1);
        setTotalPages(doc.totalPages || 0);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load document");
      } finally {
        setLoading(false);
      }
    }

    fetchDocument();
  }, [session, documentId]);

  // Save reading progress (debounced)
  const saveProgress = useCallback(
    (page: number, total: number) => {
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
      saveTimeoutRef.current = setTimeout(async () => {
        try {
          await fetch(`/api/documents/${documentId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ lastPage: page, totalPages: total }),
          });
        } catch {
          // Silent failure for progress saves
        }
      }, 1000);
    },
    [documentId]
  );

  const handlePageChange = useCallback(
    (page: number, total: number) => {
      setCurrentPage(page);
      setTotalPages(total);
      saveProgress(page, total);
    },
    [saveProgress]
  );

  const handleTextExtracted = useCallback((text: string, page: number) => {
    setPageText(text);
  }, []);

  const togglePanel = (panel: SidePanel) => {
    setSidePanel((prev) => (prev === panel ? null : panel));
  };

  if (status === "loading" || loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-brand-600" />
      </div>
    );
  }

  if (error || !document) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-500 mb-4">{error || "Document not found"}</p>
          <Button onClick={() => router.push("/dashboard")}>
            Back to Library
          </Button>
        </div>
      </div>
    );
  }

  const fileUrl = document.filePath;

  return (
    <div className="h-full flex flex-col">
      {/* Top bar */}
      <header className="flex items-center justify-between px-4 py-2 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700 flex-shrink-0">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push("/dashboard")}
          >
            <ArrowLeft className="w-4 h-4 mr-1" />
            Library
          </Button>
          <div className="h-5 w-px bg-gray-200 dark:bg-gray-700" />
          <BookOpen className="w-4 h-4 text-brand-500" />
          <span className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate max-w-[300px]">
            {document.title}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* TTS */}
          <TTSControls text={pageText} />

          <div className="h-5 w-px bg-gray-200 dark:bg-gray-700" />

          {/* Summary toggle */}
          <Button
            variant={sidePanel === "summary" ? "primary" : "ghost"}
            size="sm"
            onClick={() => togglePanel("summary")}
            title="Summarize page"
          >
            <FileText className="w-4 h-4" />
          </Button>

          {/* Chat toggle */}
          <Button
            variant={sidePanel === "chat" ? "primary" : "ghost"}
            size="sm"
            onClick={() => togglePanel("chat")}
            title="Chat with AI"
          >
            <MessageSquare className="w-4 h-4" />
          </Button>
        </div>
      </header>

      {/* Main content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Document viewer */}
        <div className="flex-1 overflow-hidden">
          {document.fileType === "pdf" ? (
            <PDFViewer
              fileUrl={fileUrl}
              initialPage={currentPage}
              onPageChange={handlePageChange}
              onTextExtracted={handleTextExtracted}
            />
          ) : (
            <EPUBViewer
              fileUrl={fileUrl}
              initialPage={currentPage}
              onPageChange={handlePageChange}
              onTextExtracted={handleTextExtracted}
            />
          )}
        </div>

        {/* Side panels */}
        <ChatSidebar
          documentId={documentId}
          documentTitle={document.title}
          currentPage={currentPage}
          totalPages={totalPages}
          pageText={pageText}
          isOpen={sidePanel === "chat"}
          onClose={() => setSidePanel(null)}
        />

        <SummaryPanel
          documentId={documentId}
          documentTitle={document.title}
          pageText={pageText}
          currentPage={currentPage}
          totalPages={totalPages}
          isOpen={sidePanel === "summary"}
          onClose={() => setSidePanel(null)}
        />
      </div>
    </div>
  );
}
