"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { Volume2, VolumeX, Pause, Play, Loader2 } from "lucide-react";
import Button from "@/components/ui/Button";
import { TTSProvider } from "@/types";

interface TTSControlsProps {
  text: string;
  className?: string;
}

export default function TTSControls({ text, className }: TTSControlsProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [provider, setProvider] = useState<TTSProvider>("browser");
  const [error, setError] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  // Check if ElevenLabs is available
  const [hasElevenLabs, setHasElevenLabs] = useState(false);
  useEffect(() => {
    fetch("/api/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: "test" }),
    }).then((r) => {
      // If we get a 500 with "not configured", ElevenLabs isn't set up
      if (r.ok) setHasElevenLabs(true);
    }).catch(() => {});
  }, []);

  const stopAll = useCallback(() => {
    // Stop ElevenLabs audio
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    // Stop browser TTS
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    utteranceRef.current = null;
    setIsPlaying(false);
  }, []);

  const playWithBrowser = useCallback(
    (textToSpeak: string) => {
      if (!window.speechSynthesis) {
        setError("Browser speech synthesis not supported");
        return;
      }

      stopAll();
      setIsPlaying(true);
      setError(null);

      const utterance = new SpeechSynthesisUtterance(textToSpeak);
      utterance.rate = 1.0;
      utterance.pitch = 1.0;

      // Try to use a good English voice
      const voices = window.speechSynthesis.getVoices();
      const preferred = voices.find(
        (v) =>
          v.lang.startsWith("en") &&
          (v.name.includes("Google") || v.name.includes("Natural") || v.name.includes("Samantha"))
      );
      if (preferred) utterance.voice = preferred;

      utterance.onend = () => setIsPlaying(false);
      utterance.onerror = () => {
        setIsPlaying(false);
        setError("Speech synthesis error");
      };

      utteranceRef.current = utterance;
      window.speechSynthesis.speak(utterance);
    },
    [stopAll]
  );

  const playWithElevenLabs = useCallback(
    async (textToSpeak: string) => {
      stopAll();
      setIsLoading(true);
      setError(null);

      try {
        const response = await fetch("/api/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: textToSpeak }),
        });

        if (!response.ok) {
          throw new Error("TTS generation failed");
        }

        const audioBlob = await response.blob();
        const audioUrl = URL.createObjectURL(audioBlob);
        const audio = new Audio(audioUrl);

        audio.onplay = () => {
          setIsPlaying(true);
          setIsLoading(false);
        };
        audio.onended = () => {
          setIsPlaying(false);
          URL.revokeObjectURL(audioUrl);
        };
        audio.onerror = () => {
          setIsPlaying(false);
          setIsLoading(false);
          setError("Audio playback error");
          URL.revokeObjectURL(audioUrl);
        };

        audioRef.current = audio;
        await audio.play();
      } catch (err) {
        setIsLoading(false);
        setError(err instanceof Error ? err.message : "TTS failed");
        // Fallback to browser
        playWithBrowser(textToSpeak);
      }
    },
    [stopAll, playWithBrowser]
  );

  const handlePlay = () => {
    if (!text) {
      setError("No text available to read");
      return;
    }

    if (isPlaying) {
      stopAll();
      return;
    }

    if (provider === "elevenlabs" && hasElevenLabs) {
      playWithElevenLabs(text);
    } else {
      playWithBrowser(text);
    }
  };

  const toggleProvider = () => {
    stopAll();
    setProvider((prev) => (prev === "browser" ? "elevenlabs" : "browser"));
  };

  return (
    <div className={`flex items-center gap-2 ${className || ""}`}>
      <Button
        variant="ghost"
        size="sm"
        onClick={handlePlay}
        disabled={isLoading || !text}
        title={isPlaying ? "Stop reading" : "Read aloud"}
      >
        {isLoading ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : isPlaying ? (
          <Pause className="w-4 h-4" />
        ) : (
          <Play className="w-4 h-4" />
        )}
      </Button>

      {hasElevenLabs && (
        <button
          onClick={toggleProvider}
          className="text-xs text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
          title={`Using: ${provider === "elevenlabs" ? "ElevenLabs" : "Browser"}`}
        >
          {provider === "elevenlabs" ? (
            <Volume2 className="w-4 h-4 text-brand-500" />
          ) : (
            <VolumeX className="w-4 h-4" />
          )}
        </button>
      )}

      {error && <span className="text-xs text-red-400">{error}</span>}
    </div>
  );
}
