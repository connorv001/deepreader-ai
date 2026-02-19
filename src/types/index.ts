export interface DocumentInfo {
  id: string;
  title: string;
  fileName: string;
  fileType: string;
  filePath: string;
  fileSize: number;
  totalPages: number;
  lastPage: number;
  summary: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessageType {
  id: string;
  role: "user" | "assistant";
  content: string;
  page: number | null;
  createdAt: string;
}

export interface ChatType {
  id: string;
  documentId: string;
  messages: ChatMessageType[];
}

export type TTSProvider = "elevenlabs" | "browser";

export interface TTSState {
  isPlaying: boolean;
  provider: TTSProvider;
  error: string | null;
}
