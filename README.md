# DeepReader AI

AI-assisted document reader. Chat with your PDFs and EPUBs, get instant summaries, and listen to your documents.

## Features

- **PDF & EPUB Reader** — Full document rendering with page navigation, zoom, and text extraction
- **AI Chat** — Ask questions about the current page using OpenRouter (Claude, GPT-4, etc.)
- **Smart Summaries** — Concise, detailed, bullet points, ELI5, or key terms for any page
- **Text-to-Speech** — ElevenLabs premium voices with browser Web Speech API fallback
- **OAuth Authentication** — Google and GitHub login, plus demo mode
- **Reading Progress** — Tracks your last page and syncs automatically
- **Document Library** — Upload, manage, and organize your documents

## Tech Stack

- **Framework**: Next.js 14 (App Router) + TypeScript
- **Styling**: Tailwind CSS
- **Auth**: NextAuth.js (Google, GitHub, Credentials)
- **Database**: Prisma ORM + SQLite (swap to PostgreSQL for production)
- **AI**: OpenRouter API (access to Claude, GPT-4, and more)
- **TTS**: ElevenLabs API + Web Speech API fallback
- **PDF**: pdf.js
- **EPUB**: epub.js

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env` and fill in your API keys:

```bash
cp .env.example .env
```

Required:
- `OPENROUTER_API_KEY` — Get from [openrouter.ai/keys](https://openrouter.ai/keys)

Optional:
- `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` — For Google OAuth
- `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` — For GitHub OAuth
- `ELEVENLABS_API_KEY` — For premium TTS voices
- `NEXTAUTH_SECRET` — Change for production

### 3. Set up the database

```bash
npx prisma db push
```

### 4. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### 5. Try it out

1. Click "Try Demo" on the login page (no OAuth setup needed)
2. Upload a PDF or EPUB from the dashboard
3. Open a document and use the AI chat or summary panels
4. Try text-to-speech with the play button

## Project Structure

```
src/
├── app/
│   ├── api/
│   │   ├── auth/[...nextauth]/  # NextAuth routes
│   │   ├── chat/                # AI chat endpoint (streaming)
│   │   ├── documents/           # CRUD for documents
│   │   ├── summarize/           # AI summarization (streaming)
│   │   └── tts/                 # ElevenLabs TTS proxy
│   ├── dashboard/               # Document library
│   ├── login/                   # Auth page
│   ├── reader/[id]/             # Main reader experience
│   └── page.tsx                 # Landing page
├── components/
│   ├── chat/ChatSidebar.tsx     # AI chat panel
│   ├── reader/
│   │   ├── PDFViewer.tsx        # PDF rendering + text extraction
│   │   ├── EPUBViewer.tsx       # EPUB rendering + text extraction
│   │   └── SummaryPanel.tsx     # AI summary panel
│   ├── tts/TTSControls.tsx      # Text-to-speech controls
│   └── ui/Button.tsx            # Shared UI components
├── lib/
│   ├── auth.ts                  # NextAuth configuration
│   ├── elevenlabs.ts            # ElevenLabs API client
│   ├── openrouter.ts            # OpenRouter API client (streaming)
│   ├── prisma.ts                # Prisma client singleton
│   └── utils.ts                 # Utility functions
├── types/
│   ├── index.ts                 # Shared TypeScript types
│   └── next-auth.d.ts           # NextAuth type extensions
└── hooks/                       # Custom React hooks
```

## Production Deployment

1. Switch database to PostgreSQL in `prisma/schema.prisma`
2. Set `NEXTAUTH_SECRET` to a strong random value
3. Configure OAuth providers with production redirect URLs
4. Deploy to Vercel, Railway, or any Node.js host
