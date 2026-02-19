"use client";

import { useState, useCallback } from "react";
import {
  FileText,
  List,
  HelpCircle,
  BookOpen,
  Key,
  Loader2,
  X,
} from "lucide-react";
import Button from "@/components/ui/Button";

interface SummaryPanelProps {
  documentId: string;
  documentTitle: string;
  pageText: string;
  currentPage: number;
  totalPages: number;
  isOpen: boolean;
  onClose: () => void;
}

const SUMMARY_TYPES = [
  { id: "concise", label: "Concise", icon: FileText },
  { id: "detailed", label: "Detailed", icon: List },
  { id: "bullets", label: "Key Points", icon: List },
  { id: "eli5", label: "ELI5", icon: HelpCircle },
  { id: "key_terms", label: "Key Terms", icon: Key },
];

export default function SummaryPanel({
  documentId,
  documentTitle,
  pageText,
  currentPage,
  totalPages,
  isOpen,
  onClose,
}: SummaryPanelProps) {
  const [summary, setSummary] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [activeType, setActiveType] = useState<string | null>(null);

  const generateSummary = useCallback(
    async (type: string) => {
      if (!pageText || isLoading) return;

      setActiveType(type);
      setSummary("");
      setIsLoading(true);

      try {
        const response = await fetch("/api/summarize", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            documentId,
            pageText,
            pageNumber: currentPage,
            totalPages,
            documentTitle,
            type,
          }),
        });

        if (!response.ok) throw new Error("Summarization failed");

        const reader = response.body?.getReader();
        if (!reader) throw new Error("No response stream");

        const decoder = new TextDecoder();

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split("\n").filter((l) => l.startsWith("data: "));

          for (const line of lines) {
            try {
              const data = JSON.parse(line.slice(6));
              if (data.content) {
                setSummary((prev) => prev + data.content);
              }
              if (data.error) {
                setSummary(`Error: ${data.error}`);
              }
            } catch {
              // Skip malformed
            }
          }
        }
      } catch {
        setSummary(
          "Failed to generate summary. Please check your OpenRouter API key."
        );
      } finally {
        setIsLoading(false);
      }
    },
    [documentId, documentTitle, pageText, currentPage, totalPages, isLoading]
  );

  if (!isOpen) return null;

  return (
    <div className="w-96 h-full flex flex-col border-l border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900">
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-brand-500" />
          <h2 className="font-semibold text-gray-900 dark:text-gray-100">
            Summary
          </h2>
        </div>
        <button
          onClick={onClose}
          className="text-gray-400 hover:text-gray-600"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
        <p className="text-xs text-gray-400 mb-3">
          Generate a summary of page {currentPage}
        </p>
        <div className="flex flex-wrap gap-2">
          {SUMMARY_TYPES.map((type) => (
            <Button
              key={type.id}
              variant={activeType === type.id ? "primary" : "secondary"}
              size="sm"
              onClick={() => generateSummary(type.id)}
              disabled={isLoading || !pageText}
            >
              <type.icon className="w-3 h-3 mr-1" />
              {type.label}
            </Button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {isLoading && !summary && (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-brand-500" />
          </div>
        )}
        {summary && (
          <div className="prose prose-sm dark:prose-invert max-w-none">
            <div className="whitespace-pre-wrap text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
              {summary}
            </div>
          </div>
        )}
        {!summary && !isLoading && (
          <div className="text-center text-gray-400 py-8">
            <FileText className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">Choose a summary type above</p>
          </div>
        )}
      </div>
    </div>
  );
}
