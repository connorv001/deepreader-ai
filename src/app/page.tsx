"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  BookOpen,
  MessageSquare,
  Volume2,
  FileText,
  Sparkles,
  ArrowRight,
  Zap,
  Shield,
  Brain,
} from "lucide-react";
import Button from "@/components/ui/Button";

export default function LandingPage() {
  const { data: session } = useSession();
  const router = useRouter();

  if (session) {
    router.push("/dashboard");
    return null;
  }

  return (
    <div className="min-h-full bg-white dark:bg-gray-950">
      {/* Nav */}
      <nav className="border-b border-gray-100 dark:border-gray-800">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookOpen className="w-7 h-7 text-brand-600" />
            <span className="text-xl font-bold text-gray-900 dark:text-white">
              DeepReader
            </span>
            <span className="text-xs bg-brand-100 dark:bg-brand-900 text-brand-700 dark:text-brand-300 px-2 py-0.5 rounded-full font-medium">
              AI
            </span>
          </div>
          <Link href="/login">
            <Button size="md">Get Started</Button>
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-6 py-20 text-center">
        <div className="inline-flex items-center gap-2 bg-brand-50 dark:bg-brand-950 text-brand-700 dark:text-brand-300 px-4 py-1.5 rounded-full text-sm font-medium mb-6">
          <Sparkles className="w-4 h-4" />
          AI-Powered Document Reader
        </div>
        <h1 className="text-5xl md:text-6xl font-bold text-gray-900 dark:text-white mb-6 leading-tight">
          Read Less,
          <br />
          <span className="text-brand-600">Understand More</span>
        </h1>
        <p className="text-xl text-gray-600 dark:text-gray-400 max-w-2xl mx-auto mb-10">
          Transform any PDF or EPUB into an interactive learning experience. Chat
          with AI about what you&apos;re reading, get instant summaries, and
          listen to your documents.
        </p>
        <div className="flex items-center justify-center gap-4">
          <Link href="/login">
            <Button size="lg">
              Start Reading
              <ArrowRight className="w-5 h-5 ml-2" />
            </Button>
          </Link>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-6xl mx-auto px-6 py-16">
        <div className="grid md:grid-cols-3 gap-8">
          <FeatureCard
            icon={MessageSquare}
            title="Chat with Documents"
            description="Ask questions about any page. AI uses the exact content you're reading as context for precise, relevant answers."
          />
          <FeatureCard
            icon={Brain}
            title="Smart Summaries"
            description="Get concise summaries, key points, ELI5 explanations, or terminology guides for any page instantly."
          />
          <FeatureCard
            icon={Volume2}
            title="Listen Anywhere"
            description="Convert any page to speech with ElevenLabs premium voices or free browser TTS. Read while commuting."
          />
          <FeatureCard
            icon={FileText}
            title="PDF & EPUB Support"
            description="Upload any PDF or EPUB. Full page rendering with zoom, navigation, and automatic text extraction."
          />
          <FeatureCard
            icon={Zap}
            title="Streaming AI"
            description="Responses stream in real-time via OpenRouter. Choose from Claude, GPT-4, or other models."
          />
          <FeatureCard
            icon={Shield}
            title="Secure & Private"
            description="OAuth authentication, secure file storage, and your documents stay on the server."
          />
        </div>
      </section>

      {/* How it works */}
      <section className="max-w-4xl mx-auto px-6 py-16">
        <h2 className="text-3xl font-bold text-center text-gray-900 dark:text-white mb-12">
          How It Works
        </h2>
        <div className="space-y-8">
          <Step
            number={1}
            title="Upload your document"
            description="Drag and drop any PDF or EPUB file. It's stored securely and ready to read."
          />
          <Step
            number={2}
            title="Read with AI context"
            description="As you navigate pages, the AI automatically extracts and understands the content."
          />
          <Step
            number={3}
            title="Ask, summarize, or listen"
            description="Chat with AI about what you're reading, generate summaries, or listen with text-to-speech."
          />
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-100 dark:border-gray-800 py-8">
        <div className="max-w-6xl mx-auto px-6 text-center text-sm text-gray-500">
          DeepReader AI &mdash; The intelligent layer between you and your
          documents.
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({
  icon: Icon,
  title,
  description,
}: {
  icon: any;
  title: string;
  description: string;
}) {
  return (
    <div className="p-6 rounded-xl border border-gray-100 dark:border-gray-800 hover:border-brand-200 dark:hover:border-brand-800 transition-colors">
      <Icon className="w-8 h-8 text-brand-600 mb-4" />
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
        {title}
      </h3>
      <p className="text-gray-600 dark:text-gray-400 text-sm leading-relaxed">
        {description}
      </p>
    </div>
  );
}

function Step({
  number,
  title,
  description,
}: {
  number: number;
  title: string;
  description: string;
}) {
  return (
    <div className="flex items-start gap-4">
      <div className="flex-shrink-0 w-10 h-10 rounded-full bg-brand-600 text-white flex items-center justify-center font-bold">
        {number}
      </div>
      <div>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
          {title}
        </h3>
        <p className="text-gray-600 dark:text-gray-400">{description}</p>
      </div>
    </div>
  );
}
