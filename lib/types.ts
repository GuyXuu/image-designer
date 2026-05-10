export type AspectRatio = '1:1' | '2:3' | '3:2' | '4:3' | '3:4' | '16:9' | '9:16';
export type OutputFormat = 'png' | 'jpeg' | 'webp';
export type Mode = 'generate' | 'edit';

export interface HistoryItem {
  id: string;
  mode: Mode;
  prompt: string;
  aspectRatio: AspectRatio;
  outputFormat: OutputFormat;
  imageData: string; // remote URL or data URL
  sourceImage?: string; // original input for edits (data URL)
  createdAt: number;
  favorite: boolean;
}

export interface ApiResponse {
  imageUrl?: string;
  error?: string;
}
