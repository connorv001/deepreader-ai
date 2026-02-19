"use client";

import { useSession, signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useState, useEffect, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import {
  BookOpen,
  Upload,
  FileText,
  Trash2,
  Clock,
  LogOut,
  Loader2,
  FolderOpen,
} from "lucide-react";
import Button from "@/components/ui/Button";
import { DocumentInfo } from "@/types";
import { formatFileSize } from "@/lib/utils";

export default function DashboardPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [documents, setDocuments] = useState<DocumentInfo[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [loadingDocs, setLoadingDocs] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
    }
  }, [status, router]);

  const fetchDocuments = useCallback(async () => {
    try {
      const res = await fetch("/api/documents");
      if (res.ok) {
        const docs = await res.json();
        setDocuments(docs);
      }
    } catch {
      setError("Failed to load documents");
    } finally {
      setLoadingDocs(false);
    }
  }, []);

  useEffect(() => {
    if (session) fetchDocuments();
  }, [session, fetchDocuments]);

  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      for (const file of acceptedFiles) {
        setIsUploading(true);
        setError(null);

        const formData = new FormData();
        formData.append("file", file);

        try {
          const res = await fetch("/api/documents", {
            method: "POST",
            body: formData,
          });

          if (!res.ok) {
            const data = await res.json();
            throw new Error(data.error || "Upload failed");
          }

          await fetchDocuments();
        } catch (err) {
          setError(err instanceof Error ? err.message : "Upload failed");
        } finally {
          setIsUploading(false);
        }
      }
    },
    [fetchDocuments]
  );

  const deleteDocument = async (id: string) => {
    if (!confirm("Delete this document? This cannot be undone.")) return;

    try {
      await fetch(`/api/documents/${id}`, { method: "DELETE" });
      setDocuments((prev) => prev.filter((d) => d.id !== id));
    } catch {
      setError("Failed to delete document");
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "application/pdf": [".pdf"],
      "application/epub+zip": [".epub"],
    },
    maxSize: 100 * 1024 * 1024, // 100MB
  });

  if (status === "loading") {
    return (
      <div className="min-h-full flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-brand-600" />
      </div>
    );
  }

  if (!session) return null;

  return (
    <div className="min-h-full bg-gray-50 dark:bg-gray-950">
      {/* Header */}
      <header className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-brand-600" />
            <span className="text-lg font-bold text-gray-900 dark:text-white">
              DeepReader
            </span>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-500">
              {session.user?.name || session.user?.email}
            </span>
            <Button variant="ghost" size="sm" onClick={() => signOut()}>
              <LogOut className="w-4 h-4 mr-1" />
              Sign out
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
          Your Library
        </h1>

        {/* Upload zone */}
        <div
          {...getRootProps()}
          className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors mb-8 ${
            isDragActive
              ? "border-brand-500 bg-brand-50 dark:bg-brand-950"
              : "border-gray-300 dark:border-gray-700 hover:border-brand-400"
          }`}
        >
          <input {...getInputProps()} />
          {isUploading ? (
            <div className="flex items-center justify-center gap-3">
              <Loader2 className="w-6 h-6 animate-spin text-brand-600" />
              <span className="text-gray-600 dark:text-gray-400">
                Uploading...
              </span>
            </div>
          ) : (
            <>
              <Upload className="w-10 h-10 mx-auto mb-3 text-gray-400" />
              <p className="text-gray-600 dark:text-gray-400 font-medium">
                {isDragActive
                  ? "Drop your document here"
                  : "Drag & drop a PDF or EPUB, or click to browse"}
              </p>
              <p className="text-xs text-gray-400 mt-1">
                PDF and EPUB files up to 100MB
              </p>
            </>
          )}
        </div>

        {error && (
          <div className="mb-6 p-3 bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-lg text-red-600 dark:text-red-400 text-sm">
            {error}
          </div>
        )}

        {/* Document grid */}
        {loadingDocs ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-6 h-6 animate-spin text-brand-600" />
          </div>
        ) : documents.length === 0 ? (
          <div className="text-center py-16">
            <FolderOpen className="w-16 h-16 mx-auto mb-4 text-gray-300 dark:text-gray-700" />
            <p className="text-lg text-gray-500 dark:text-gray-400">
              No documents yet
            </p>
            <p className="text-sm text-gray-400 mt-1">
              Upload a PDF or EPUB to get started
            </p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {documents.map((doc) => (
              <div
                key={doc.id}
                className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-5 hover:shadow-md transition-shadow group"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <FileText className="w-8 h-8 text-brand-500" />
                    <span className="text-xs uppercase font-medium text-gray-400 bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded">
                      {doc.fileType}
                    </span>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteDocument(doc.id);
                    }}
                    className="text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <h3 className="font-semibold text-gray-900 dark:text-white mb-1 line-clamp-2">
                  {doc.title}
                </h3>

                <div className="flex items-center gap-3 text-xs text-gray-400 mb-3">
                  <span>{formatFileSize(doc.fileSize)}</span>
                  {doc.totalPages > 0 && (
                    <span>{doc.totalPages} pages</span>
                  )}
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {new Date(doc.createdAt).toLocaleDateString()}
                  </span>
                </div>

                {doc.lastPage > 1 && doc.totalPages > 0 && (
                  <div className="mb-3">
                    <div className="flex items-center justify-between text-xs text-gray-400 mb-1">
                      <span>Progress</span>
                      <span>
                        {Math.round((doc.lastPage / doc.totalPages) * 100)}%
                      </span>
                    </div>
                    <div className="w-full bg-gray-100 dark:bg-gray-800 rounded-full h-1.5">
                      <div
                        className="bg-brand-500 h-1.5 rounded-full"
                        style={{
                          width: `${(doc.lastPage / doc.totalPages) * 100}%`,
                        }}
                      />
                    </div>
                  </div>
                )}

                {doc.summary && (
                  <p className="text-xs text-gray-500 mb-3 line-clamp-2">
                    {doc.summary}
                  </p>
                )}

                <Button
                  size="sm"
                  className="w-full"
                  onClick={() => router.push(`/reader/${doc.id}`)}
                >
                  {doc.lastPage > 1 ? "Continue Reading" : "Start Reading"}
                </Button>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
