'use client';

import { useEffect, useState } from 'react';
import type { HistoryItem } from '@/lib/types';
import { deleteHistory, getAllHistory, toggleFavorite, clearHistory } from '@/lib/history';
import { Icon } from './icons';

interface Props {
  open: boolean;
  onClose: () => void;
  onSelect: (item: HistoryItem) => void;
  refreshKey: number;
}

export function HistoryDrawer({ open, onClose, onSelect, refreshKey }: Props) {
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [filter, setFilter] = useState<'all' | 'favorites'>('all');

  useEffect(() => {
    if (open) {
      getAllHistory().then(setItems).catch(console.error);
    }
  }, [open, refreshKey]);

  const filtered = filter === 'favorites' ? items.filter((i) => i.favorite) : items;

  async function handleToggle(id: string, e: React.MouseEvent) {
    e.stopPropagation();
    await toggleFavorite(id);
    const fresh = await getAllHistory();
    setItems(fresh);
  }

  async function handleDelete(id: string, e: React.MouseEvent) {
    e.stopPropagation();
    await deleteHistory(id);
    const fresh = await getAllHistory();
    setItems(fresh);
  }

  async function handleClear() {
    if (!confirm('Clear all history? This cannot be undone.')) return;
    await clearHistory();
    setItems([]);
  }

  return (
    <>
      <div
        className={`fixed inset-0 bg-ink/70 backdrop-blur-sm z-40 transition-opacity ${
          open ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        onClick={onClose}
      />
      <div
        className={`fixed top-0 left-0 bottom-0 w-[85vw] max-w-md z-50 bg-[#141210] border-r border-cream/10 transition-transform duration-300 flex flex-col ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
        style={{ paddingTop: 'var(--safe-top)' }}
      >
        <div className="px-6 pt-5 pb-3 flex items-center justify-between">
          <h2 className="font-display text-3xl italic text-paper">Library</h2>
          <button onClick={onClose} className="text-cream/60 hover:text-cream">
            <Icon.Close />
          </button>
        </div>

        <div className="px-6 pb-3 flex gap-2">
          <button
            onClick={() => setFilter('all')}
            className={`text-xs uppercase tracking-[0.2em] px-3 py-1.5 rounded-full border ${
              filter === 'all' ? 'bg-paper text-ink border-paper' : 'border-cream/15 text-cream/60'
            }`}
          >
            All · {items.length}
          </button>
          <button
            onClick={() => setFilter('favorites')}
            className={`text-xs uppercase tracking-[0.2em] px-3 py-1.5 rounded-full border ${
              filter === 'favorites' ? 'bg-paper text-ink border-paper' : 'border-cream/15 text-cream/60'
            }`}
          >
            Saved · {items.filter((i) => i.favorite).length}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 pb-4">
          {filtered.length === 0 ? (
            <div className="text-center text-cream/40 mt-20 px-6">
              <p className="font-display text-2xl italic mb-2">Nothing yet.</p>
              <p className="text-sm">Your generations will appear here.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {filtered.map((item) => (
                <button
                  key={item.id}
                  onClick={() => {
                    onSelect(item);
                    onClose();
                  }}
                  className="group relative aspect-square rounded-lg overflow-hidden bg-ink border border-cream/5 hover:border-cream/20 transition-all"
                >
                  <img
                    src={item.imageData}
                    alt={item.prompt}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/0 to-ink/0 opacity-0 group-hover:opacity-100 transition-opacity" />
                  <div className="absolute bottom-0 left-0 right-0 p-2 text-left text-[10px] text-paper line-clamp-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    {item.prompt}
                  </div>
                  <div className="absolute top-1 right-1 flex gap-1">
                    <span
                      onClick={(e) => handleToggle(item.id, e)}
                      className={`p-1.5 rounded-full bg-ink/80 backdrop-blur-sm cursor-pointer ${
                        item.favorite ? 'text-ember' : 'text-cream/60'
                      }`}
                    >
                      <Icon.Star size={12} filled={item.favorite} />
                    </span>
                    <span
                      onClick={(e) => handleDelete(item.id, e)}
                      className="p-1.5 rounded-full bg-ink/80 backdrop-blur-sm text-cream/60 cursor-pointer hover:text-ember"
                    >
                      <Icon.Trash size={12} />
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {items.length > 0 && (
          <div className="px-6 py-3 border-t border-cream/10" style={{ paddingBottom: 'calc(0.75rem + var(--safe-bottom))' }}>
            <button
              onClick={handleClear}
              className="text-xs uppercase tracking-[0.2em] text-cream/40 hover:text-ember"
            >
              Clear all history
            </button>
          </div>
        )}
      </div>
    </>
  );
}
