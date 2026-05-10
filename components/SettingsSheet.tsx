'use client';

import type { AspectRatio, OutputFormat } from '@/lib/types';
import { Icon } from './icons';

interface Props {
  open: boolean;
  onClose: () => void;
  aspectRatio: AspectRatio;
  outputFormat: OutputFormat;
  onAspectRatioChange: (a: AspectRatio) => void;
  onOutputFormatChange: (f: OutputFormat) => void;
}

const RATIOS: { value: AspectRatio; label: string }[] = [
  { value: '1:1', label: '1 : 1' },
  { value: '3:2', label: '3 : 2' },
  { value: '2:3', label: '2 : 3' },
  { value: '4:3', label: '4 : 3' },
  { value: '3:4', label: '3 : 4' },
  { value: '16:9', label: '16 : 9' },
  { value: '9:16', label: '9 : 16' },
];

const FORMATS: { value: OutputFormat; label: string; hint: string }[] = [
  { value: 'png', label: 'PNG', hint: 'Lossless · larger' },
  { value: 'jpeg', label: 'JPEG', hint: 'Smaller files' },
  { value: 'webp', label: 'WebP', hint: 'Modern · smallest' },
];

export function SettingsSheet({
  open,
  onClose,
  aspectRatio,
  outputFormat,
  onAspectRatioChange,
  onOutputFormatChange,
}: Props) {
  return (
    <>
      <div
        className={`fixed inset-0 bg-ink/70 backdrop-blur-sm z-40 transition-opacity ${
          open ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        onClick={onClose}
      />
      <div
        className={`fixed bottom-0 left-0 right-0 z-50 bg-[#141210] border-t border-cream/10 rounded-t-3xl transition-transform duration-300 ${
          open ? 'translate-y-0' : 'translate-y-full'
        }`}
        style={{ paddingBottom: 'calc(2rem + var(--safe-bottom))' }}
      >
        <div className="flex justify-center pt-3 pb-2">
          <div className="w-10 h-1 bg-cream/20 rounded-full" />
        </div>

        <div className="px-6 pb-2 flex items-center justify-between">
          <h2 className="font-display text-2xl italic text-paper">Settings</h2>
          <button onClick={onClose} className="text-cream/60 hover:text-cream">
            <Icon.Close />
          </button>
        </div>

        <div className="px-6 py-4 space-y-6">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-cream/50 mb-3">Aspect ratio</p>
            <div className="grid grid-cols-3 gap-2">
              {RATIOS.map((r) => (
                <button
                  key={r.value}
                  onClick={() => onAspectRatioChange(r.value)}
                  className={`px-3 py-3 rounded-xl border transition-all font-mono text-sm ${
                    aspectRatio === r.value
                      ? 'border-ember bg-ember/10 text-paper'
                      : 'border-cream/10 text-cream/70 hover:border-cream/30'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-cream/50 mb-3">Output format</p>
            <div className="space-y-1">
              {FORMATS.map((f) => (
                <button
                  key={f.value}
                  onClick={() => onOutputFormatChange(f.value)}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border transition-all ${
                    outputFormat === f.value
                      ? 'border-ember bg-ember/10 text-paper'
                      : 'border-cream/10 text-cream/70 hover:border-cream/30'
                  }`}
                >
                  <span className="text-sm font-medium">{f.label}</span>
                  <span className="text-xs text-cream/50">{f.hint}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="pt-2 border-t border-cream/5">
            <p className="text-[11px] text-cream/40 leading-relaxed">
              Each request costs <span className="text-ember">$0.019</span> regardless of aspect or format.
              Image-edit jobs typically take 20–90 seconds.
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
