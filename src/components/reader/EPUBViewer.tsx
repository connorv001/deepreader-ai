"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Button from "@/components/ui/Button";

interface EPUBViewerProps {
  fileUrl: string;
  initialPage?: number;
  onPageChange?: (page: number, totalPages: number) => void;
  onTextExtracted?: (text: string, page: number) => void;
}

export default function EPUBViewer({
  fileUrl,
  initialPage = 1,
  onPageChange,
  onTextExtracted,
}: EPUBViewerProps) {
  const viewerRef = useRef<HTMLDivElement>(null);
  const bookRef = useRef<any>(null);
  const renditionRef = useRef<any>(null);
  const [currentLocation, setCurrentLocation] = useState<number>(initialPage);
  const [totalLocations, setTotalLocations] = useState(0);
  const [chapterTitle, setChapterTitle] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadEPUB() {
      try {
        setLoading(true);
        setError(null);

        const ePub = (await import("epubjs")).default;
        const book = ePub(fileUrl);
        bookRef.current = book;

        if (!viewerRef.current || cancelled) return;

        const rendition = book.renderTo(viewerRef.current, {
          width: "100%",
          height: "100%",
          spread: "none",
        });

        renditionRef.current = rendition;

        // Apply reading styles
        rendition.themes.default({
          body: {
            "font-family": "Georgia, serif",
            "font-size": "18px",
            "line-height": "1.6",
            padding: "20px 40px",
            color: "#1a1a1a",
          },
          p: { "margin-bottom": "1em" },
          h1: { "font-size": "1.8em", "margin-bottom": "0.5em" },
          h2: { "font-size": "1.4em", "margin-bottom": "0.5em" },
          h3: { "font-size": "1.2em", "margin-bottom": "0.5em" },
        });

        await rendition.display();

        // Generate locations for page counting
        const locations = await book.locations.generate(1024);
        if (cancelled) return;

        setTotalLocations(locations.length);
        setLoading(false);

        // Handle location changes
        rendition.on("relocated", (location: any) => {
          if (cancelled) return;

          const currentLoc = book.locations.locationFromCfi(location.start.cfi);
          const pageNum = (Number(currentLoc) || 0) + 1;
          setCurrentLocation(pageNum);
          onPageChange?.(pageNum, locations.length);

          // Get chapter title
          const chapter = book.navigation?.toc?.find((item: any) => {
            return location.start.href?.includes(item.href);
          });
          if (chapter) setChapterTitle(chapter.label || "");
        });

        // Navigate to initial page
        if (initialPage > 1) {
          const cfi = book.locations.cfiFromLocation(initialPage - 1);
          if (cfi) rendition.display(cfi);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load EPUB");
          setLoading(false);
        }
      }
    }

    loadEPUB();

    return () => {
      cancelled = true;
      if (renditionRef.current) {
        renditionRef.current.destroy();
      }
      if (bookRef.current) {
        bookRef.current.destroy();
      }
    };
  }, [fileUrl, initialPage, onPageChange]);

  // Extract visible text
  const extractText = useCallback(() => {
    if (!renditionRef.current) return;

    try {
      const contents = renditionRef.current.getContents();
      if (contents && contents.length > 0) {
        const doc = contents[0].document;
        const text = doc.body?.innerText || "";
        onTextExtracted?.(text, currentLocation);
      }
    } catch {
      // Text extraction may fail during transitions
    }
  }, [currentLocation, onTextExtracted]);

  useEffect(() => {
    extractText();
  }, [currentLocation, extractText]);

  const goNext = () => renditionRef.current?.next();
  const goPrev = () => renditionRef.current?.prev();

  // Keyboard navigation
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "ArrowRight" || e.key === "PageDown") {
        e.preventDefault();
        goNext();
      } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
        e.preventDefault();
        goPrev();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-full text-red-500">
        <p>Error: {error}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-4 py-2 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={goPrev}>
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <span className="text-sm text-gray-600 dark:text-gray-400 truncate max-w-[300px]">
            {chapterTitle || `Location ${currentLocation} of ${totalLocations}`}
          </span>
          <Button variant="ghost" size="sm" onClick={goNext}>
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
        <span className="text-xs text-gray-400">
          {currentLocation} / {totalLocations}
        </span>
      </div>

      {/* Reader */}
      <div
        ref={viewerRef}
        className="flex-1 overflow-hidden bg-white dark:bg-gray-50"
      />
    </div>
  );
}
