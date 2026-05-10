'use client';

import { useEffect, useRef, useState } from 'react';
import type { AspectRatio, HistoryItem, Mode, OutputFormat } from '@/lib/types';
import { addHistory } from '@/lib/history';
import { Icon } from './icons';
import { SettingsSheet } from './SettingsSheet';
import { HistoryDrawer } from './HistoryDrawer';

interface SourceImage {
  data: string; // data URL
  file: File;
}

export function Studio() {
  const [mode, setMode] = useState<Mode>('generate');
  const [prompt, setPrompt] = useState('');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('1:1');
  const [outputFormat, setOutputFormat] = useState<OutputFormat>('png');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentImage, setCurrentImage] = useState<string | null>(null);
  const [sourceImages, setSourceImages] = useState<SourceImage[]>([]);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyKey, setHistoryKey] = useState(0);
  const [elapsed, setElapsed] = useState(0);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-resize textarea
  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = Math.min(ta.scrollHeight, 160) + 'px';
  }, [prompt]);

  // Elapsed timer while loading
  useEffect(() => {
    if (!loading) {
      setElapsed(0);
      return;
    }
    const start = Date.now();
    const id = setInterval(() => setElapsed(Math.floor((Date.now() - start) / 1000)), 1000);
    return () => clearInterval(id);
  }, [loading]);

  function handleFilePick(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    Promise.all(
      files.map(
        (file) =>
          new Promise<SourceImage>((resolve) => {
            const reader = new FileReader();
            reader.onload = () => resolve({ data: reader.result as string, file });
            reader.readAsDataURL(file);
          })
      )
    ).then((imgs) => {
      setSourceImages((prev) => [...prev, ...imgs].slice(0, 4)); // cap at 4
      setMode('edit');
    });

    // Reset so picking same file again still triggers change
    e.target.value = '';
  }

  function removeSource(idx: number) {
    setSourceImages((prev) => prev.filter((_, i) => i !== idx));
  }

  async function handleSubmit() {
    if (!prompt.trim() || loading) return;
    if (mode === 'edit' && sourceImages.length === 0) {
      setError('Please upload at least one image to edit');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      let res: Response;
      if (mode === 'generate') {
        res = await fetch('/api/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt,
            aspect_ratio: aspectRatio,
            output_format: outputFormat,
          }),
        });
      } else {
        const form = new FormData();
        form.append('prompt', prompt);
        form.append('aspect_ratio', aspectRatio);
        form.append('output_format', outputFormat);
        sourceImages.forEach((img) => form.append('image', img.file));
        res = await fetch('/api/edit', { method: 'POST', body: form });
      }

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Request failed');
      if (!data.imageUrl) throw new Error('No image URL returned');

      setCurrentImage(data.imageUrl);

      // Save to history (we store the remote URL; if you want offline access,
      // you could fetch + base64 here, but URLs are much smaller in IndexedDB)
      const item: HistoryItem = {
        id: crypto.randomUUID(),
        mode,
        prompt,
        aspectRatio,
        outputFormat,
        imageData: data.imageUrl,
        sourceImage: sourceImages[0]?.data,
        createdAt: Date.now(),
        favorite: false,
      };
      await addHistory(item);
      setHistoryKey((k) => k + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setLoading(false);
    }
  }

  function handleHistorySelect(item: HistoryItem) {
    setCurrentImage(item.imageData);
    setPrompt(item.prompt);
    setAspectRatio(item.aspectRatio);
    setOutputFormat(item.outputFormat);
    setMode(item.mode);
    setSourceImages([]);
  }

  async function handleDownload() {
    if (!currentImage) return;
    try {
      // For data URIs we can download directly; for remote URLs we go through fetch
      // to force a download instead of opening in a new tab.
      let blobUrl: string;
      let revokeNeeded = false;
      if (currentImage.startsWith('data:')) {
        blobUrl = currentImage;
      } else {
        const res = await fetch(currentImage);
        const blob = await res.blob();
        blobUrl = URL.createObjectURL(blob);
        revokeNeeded = true;
      }
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = `atelier-${Date.now()}.${outputFormat}`;
      a.click();
      if (revokeNeeded) URL.revokeObjectURL(blobUrl);
    } catch {
      window.open(currentImage, '_blank');
    }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      handleSubmit();
    }
  }

  return (
    <div className="min-h-[100dvh] flex flex-col relative">
      {/* Top bar */}
      <header
        className="flex items-center justify-between px-5 py-4 z-30"
        style={{ paddingTop: 'calc(1rem + var(--safe-top))' }}
      >
        <button
          onClick={() => setHistoryOpen(true)}
          className="text-cream/70 hover:text-paper transition-colors"
          aria-label="Open history"
        >
          <Icon.History />
        </button>

        <div className="text-center">
          <p className="font-display text-2xl italic text-paper leading-none">Atelier</p>
          <p className="text-[9px] uppercase tracking-[0.3em] text-cream/40 mt-1">
            gpt-image-2-plus
          </p>
        </div>

        <button
          onClick={() => setSettingsOpen(true)}
          className="text-cream/70 hover:text-paper transition-colors"
          aria-label="Open settings"
        >
          <Icon.Settings />
        </button>
      </header>

      {/* Mode toggle */}
      <div className="px-5 pb-2 flex justify-center">
        <div className="inline-flex bg-cream/5 rounded-full p-1 border border-cream/10">
          <button
            onClick={() => {
              setMode('generate');
              setSourceImages([]);
            }}
            className={`px-4 py-1.5 rounded-full text-xs uppercase tracking-[0.2em] transition-all ${
              mode === 'generate' ? 'bg-paper text-ink' : 'text-cream/60'
            }`}
          >
            Create
          </button>
          <button
            onClick={() => setMode('edit')}
            className={`px-4 py-1.5 rounded-full text-xs uppercase tracking-[0.2em] transition-all ${
              mode === 'edit' ? 'bg-paper text-ink' : 'text-cream/60'
            }`}
          >
            Edit
          </button>
        </div>
      </div>

      {/* Canvas */}
      <main className="flex-1 flex items-center justify-center px-5 py-4 min-h-0">
        {loading ? (
          <div className="text-center animate-fade-in">
            <div className="flex justify-center gap-2 mb-4">
              <span className="loader-dot" />
              <span className="loader-dot" />
              <span className="loader-dot" />
            </div>
            <p className="font-display text-2xl italic text-cream/70">Composing…</p>
            <p className="text-xs text-cream/40 mt-2 font-mono tabular-nums">
              {elapsed}s elapsed · usually 20–90s
            </p>
          </div>
        ) : currentImage ? (
          <div className="relative w-full max-w-md animate-fade-in">
            <img
              src={currentImage}
              alt="Generated"
              className="w-full h-auto rounded-2xl shadow-2xl border border-cream/10"
            />
            <button
              onClick={handleDownload}
              className="absolute top-3 right-3 p-2.5 rounded-full bg-ink/70 backdrop-blur-md text-paper border border-cream/10"
              aria-label="Download"
            >
              <Icon.Download size={16} />
            </button>
          </div>
        ) : mode === 'edit' && sourceImages.length > 0 ? (
          <div className="w-full max-w-md animate-fade-in">
            <div className={`grid gap-2 ${sourceImages.length === 1 ? 'grid-cols-1' : 'grid-cols-2'}`}>
              {sourceImages.map((img, idx) => (
                <div key={idx} className="relative">
                  <img
                    src={img.data}
                    alt={`Source ${idx + 1}`}
                    className="w-full h-auto rounded-2xl border border-cream/10 opacity-90"
                  />
                  <button
                    onClick={() => removeSource(idx)}
                    className="absolute top-2 right-2 p-1.5 rounded-full bg-ink/80 backdrop-blur-md text-paper"
                    aria-label="Remove"
                  >
                    <Icon.Close size={12} />
                  </button>
                </div>
              ))}
            </div>
            <p className="text-center text-xs text-cream/50 mt-3 font-mono">
              {sourceImages.length} image{sourceImages.length > 1 ? 's' : ''} loaded · describe changes below
            </p>
          </div>
        ) : (
          <div className="text-center max-w-xs animate-fade-in">
            <p className="font-display text-5xl italic text-paper leading-tight">
              {mode === 'generate' ? 'Make something.' : 'Upload images.'}
            </p>
            <p className="text-sm text-cream/50 mt-4">
              {mode === 'generate'
                ? 'Describe an image — type, style, mood. The model handles the rest.'
                : 'Upload one or more images, then describe how to combine or modify them.'}
            </p>
            {mode === 'edit' && (
              <button
                onClick={() => fileInputRef.current?.click()}
                className="mt-6 inline-flex items-center gap-2 px-5 py-3 rounded-full bg-ember text-paper text-sm font-medium hover:bg-ember/90 transition-colors"
              >
                <Icon.Upload size={16} />
                Choose images
              </button>
            )}
          </div>
        )}
      </main>

      {/* Error */}
      {error && (
        <div className="mx-5 mb-3 px-4 py-3 rounded-xl bg-ember/15 border border-ember/30 text-sm text-paper animate-slide-up">
          <div className="flex justify-between items-start gap-3">
            <span className="break-words">{error}</span>
            <button onClick={() => setError(null)} className="text-cream/60 shrink-0">
              <Icon.Close size={14} />
            </button>
          </div>
        </div>
      )}

      {/* Prompt bar */}
      <div
        className="px-3 pt-2 z-20 bg-gradient-to-t from-ink via-ink to-transparent pb-3"
        style={{ paddingBottom: 'calc(0.75rem + var(--safe-bottom))' }}
      >
        <div className="flex items-end gap-2 bg-[#171513] border border-cream/10 rounded-3xl p-2">
          {mode === 'edit' && (
            <button
              onClick={() => fileInputRef.current?.click()}
              className="shrink-0 w-10 h-10 flex items-center justify-center rounded-full text-cream/60 hover:text-paper hover:bg-cream/5 transition-colors relative"
              aria-label="Upload image"
            >
              {sourceImages.length > 0 ? (
                <>
                  <img
                    src={sourceImages[0].data}
                    alt=""
                    className="w-9 h-9 object-cover rounded-full"
                  />
                  {sourceImages.length > 1 && (
                    <span className="absolute -top-0.5 -right-0.5 bg-ember text-paper text-[9px] font-bold rounded-full w-4 h-4 flex items-center justify-center">
                      {sourceImages.length}
                    </span>
                  )}
                </>
              ) : (
                <Icon.Image size={18} />
              )}
            </button>
          )}

          <textarea
            ref={textareaRef}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              mode === 'generate'
                ? 'A koi pond at dusk, illustrated…'
                : 'Combine these into a poster…'
            }
            rows={1}
            className="flex-1 bg-transparent resize-none outline-none text-paper placeholder:text-cream/30 px-3 py-2.5 leading-snug"
            style={{ maxHeight: '160px' }}
          />

          <button
            onClick={handleSubmit}
            disabled={!prompt.trim() || loading || (mode === 'edit' && sourceImages.length === 0)}
            className="shrink-0 w-10 h-10 flex items-center justify-center rounded-full bg-ember text-paper disabled:bg-cream/10 disabled:text-cream/30 transition-colors"
            aria-label="Generate"
          >
            <Icon.Send size={16} />
          </button>
        </div>

        <div className="flex justify-center gap-3 mt-2 text-[10px] uppercase tracking-[0.2em] text-cream/30">
          <span>{aspectRatio}</span>
          <span>·</span>
          <span>{outputFormat}</span>
          <span>·</span>
          <span>$0.019/req</span>
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        multiple
        onChange={handleFilePick}
        className="hidden"
      />

      <SettingsSheet
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        aspectRatio={aspectRatio}
        outputFormat={outputFormat}
        onAspectRatioChange={setAspectRatio}
        onOutputFormatChange={setOutputFormat}
      />

      <HistoryDrawer
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        onSelect={handleHistorySelect}
        refreshKey={historyKey}
      />
    </div>
  );
}
