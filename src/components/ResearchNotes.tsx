import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Copy, EyeOff, Plus, Sparkles, Trash2, X } from 'lucide-react';
import type { NoteItem } from '../types/research';

interface ResearchNotesProps {
  repoNotes: NoteItem[];
  blindMode: boolean;
}

const LOCAL_NOTES_KEY = 'plot_atlas_local_notes_v1';

export const ResearchNotes: React.FC<ResearchNotesProps> = ({ repoNotes, blindMode }) => {
  const [localNotes, setLocalNotes] = useState<NoteItem[]>(() => {
    try {
      const raw = localStorage.getItem(LOCAL_NOTES_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [composerOpen, setComposerOpen] = useState(false);
  const [activeNote, setActiveNote] = useState<NoteItem | null>(null);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [badge, setBadge] = useState<'hypothesis' | 'verified'>('hypothesis');
  const [tagInput, setTagInput] = useState('灵感');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_NOTES_KEY, JSON.stringify(localNotes));
    } catch {
      // ignore
    }
  }, [localNotes]);

  useEffect(() => {
    if (!activeNote) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveNote(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeNote]);

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    const today = new Date().toISOString().slice(0, 10);
    const newNote: NoteItem = {
      id: `LOCAL-${Date.now().toString().slice(-4)}`,
      date: today,
      badge: badge === 'verified' ? 'verified' : 'draft',
      badgeZh: badge === 'verified' ? '本地实测草稿' : '未验证灵感',
      category: '随手记',
      title: title.trim(),
      summary: body.trim().slice(0, 90),
      body: body.trim(),
      tags: tagInput
        .split(/[,，\s]+/)
        .map((t) => t.trim())
        .filter(Boolean),
      sensitive: false,
      isLocal: true,
    };
    setLocalNotes((prev) => [newNote, ...prev]);
    setActiveNote(newNote);
    setTitle('');
    setBody('');
    setComposerOpen(false);
  };

  const handleCopyMarkdown = async (note: NoteItem) => {
    const md = `## ${note.title}\n\n- 日期：\`${note.date}\`\n- 状态：${note.badgeZh}\n- 标签：${note.tags.join(' / ')}\n\n${note.body}\n`;
    try {
      await navigator.clipboard.writeText(md);
      setCopiedId(note.id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore
    }
  };

  const allNotes = [...localNotes, ...repoNotes];

  return (
    <div className="space-y-5 animate-panel-enter">
      <section className="manuscript-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <h2 className="font-editorial text-xl font-bold m-0">研究随笔与灵感</h2>
            <span
              className="font-mono-num text-[11px] px-2.5 py-0.5 rounded-full border"
              style={{ backgroundColor: 'var(--teal-soft)', borderColor: 'color-mix(in srgb, var(--teal) 26%, transparent)', color: 'var(--teal)' }}
            >
              {allNotes.length} 篇
            </span>
          </div>
          <button
            type="button"
            onClick={() => setComposerOpen((v) => !v)}
            className="pressable inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer"
            style={{ backgroundColor: 'var(--teal)', color: '#FFFFFF' }}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{composerOpen ? '收起编辑器' : '记一条想法'}</span>
          </button>
        </div>

        {composerOpen && (
          <form
            onSubmit={handleAddNote}
            className="rounded-2xl border p-4 space-y-3 animate-panel-enter"
            style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--teal)' }}
          >
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold inline-flex items-center gap-1" style={{ color: 'var(--teal)' }}>
                <Sparkles className="w-3.5 h-3.5" />
                新建浏览器本地草稿
              </span>
              <div className="flex items-center gap-3">
                <label className="inline-flex items-center gap-1 cursor-pointer">
                  <input type="radio" checked={badge === 'hypothesis'} onChange={() => setBadge('hypothesis')} />
                  <span>待检验猜想</span>
                </label>
                <label className="inline-flex items-center gap-1 cursor-pointer">
                  <input type="radio" checked={badge === 'verified'} onChange={() => setBadge('verified')} />
                  <span>已实测观察</span>
                </label>
              </div>
            </div>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="一句话标题…"
              className="w-full px-3 py-2 rounded-xl border text-sm outline-none"
              style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--ink)' }}
              required
            />
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={3}
              placeholder="写下观察、数据依据或下一步测试点…"
              className="w-full px-3 py-2 rounded-xl border text-xs outline-none"
              style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--ink)' }}
              required
            />
            <div className="flex items-center justify-between gap-2">
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                className="px-3 py-1 rounded-full border text-xs outline-none w-48"
                style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--ink)' }}
              />
              <button
                type="submit"
                className="pressable px-4 py-1.5 rounded-full text-xs font-semibold cursor-pointer"
                style={{ backgroundColor: 'var(--teal)', color: '#FFFFFF' }}
              >
                保存草稿
              </button>
            </div>
          </form>
        )}

        {/* Airy Minimalist 2-Column Gallery Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {allNotes.map((note) => {
            if (blindMode && note.sensitive) {
              return (
                <div
                  key={note.id}
                  className="rounded-2xl border border-dashed p-4 flex items-center gap-2 text-xs"
                  style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border-strong)', color: 'var(--ink-3)' }}
                >
                  <EyeOff className="w-4 h-4 shrink-0" />
                  <span>{note.id} · 双盲匿名视图下已隐藏</span>
                </div>
              );
            }

            const badgeStyle =
              note.badge === 'verified'
                ? { bg: 'var(--teal-soft)', fg: 'var(--teal)' }
                : note.badge === 'draft'
                  ? { bg: 'var(--navy-soft)', fg: 'var(--navy)' }
                  : { bg: 'var(--ochre-soft)', fg: 'var(--ochre)' };

            return (
              <button
                key={note.id}
                type="button"
                onClick={() => setActiveNote(note)}
                className="pressable glass-tile glass-tile-interactive p-4 text-left flex flex-col justify-between gap-3 cursor-pointer"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="px-2 py-0.5 rounded-full font-semibold" style={{ backgroundColor: badgeStyle.bg, color: badgeStyle.fg }}>
                      {note.badgeZh}
                    </span>
                    <span className="font-mono-num" style={{ color: 'var(--ink-3)' }}>{note.date}</span>
                  </div>
                  <h3 className="font-editorial text-base font-semibold leading-snug">{note.title}</h3>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {note.tags.map((t) => (
                    <span key={t} className="text-[10px] px-2 py-0.5 rounded-full" style={{ backgroundColor: 'var(--surface)', color: 'var(--ink-3)' }}>
                      #{t}
                    </span>
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Slide-Over Reading Drawer */}
      {activeNote &&
        createPortal(
        <div
          className="fixed inset-0 z-50 flex justify-end"
          style={{ backgroundColor: 'rgba(15, 25, 36, 0.42)', backdropFilter: 'blur(3px)' }}
          onClick={() => setActiveNote(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-lg h-full overflow-y-auto editorial-scroll p-6 border-l animate-drawer-in flex flex-col gap-4"
            style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border-strong)', boxShadow: 'var(--shadow-drawer)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 pb-3 border-b" style={{ borderColor: 'var(--border)' }}>
              <div>
                <div className="font-mono-num text-[11px]" style={{ color: 'var(--teal)' }}>
                  {activeNote.date} · {activeNote.badgeZh}
                </div>
                <h4 className="font-editorial text-lg font-semibold mt-1 leading-snug">{activeNote.title}</h4>
              </div>
              <button
                type="button"
                onClick={() => setActiveNote(null)}
                className="pressable p-1.5 rounded-full border cursor-pointer"
                style={{ borderColor: 'var(--border)', color: 'var(--ink-2)' }}
                aria-label="关闭阅读抽屉"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs sm:text-sm leading-7 whitespace-pre-wrap" style={{ color: 'var(--ink)' }}>
              {activeNote.body}
            </p>

            <div className="pt-3 border-t flex items-center justify-between gap-2" style={{ borderColor: 'var(--border)' }}>
              <div className="flex flex-wrap gap-1.5">
                {activeNote.tags.map((t) => (
                  <span key={t} className="text-[11px] px-2 py-0.5 rounded-full" style={{ backgroundColor: 'var(--bg)', color: 'var(--ink-3)' }}>
                    #{t}
                  </span>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCopyMarkdown(activeNote)}
                  className="pressable inline-flex items-center gap-1 px-3 py-1.5 rounded-full border text-xs cursor-pointer"
                  style={{ borderColor: 'var(--border)', color: copiedId === activeNote.id ? 'var(--teal)' : 'var(--ink-2)' }}
                >
                  {copiedId === activeNote.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedId === activeNote.id ? '已复制' : '复制 MD'}</span>
                </button>
                {activeNote.isLocal && (
                  <button
                    type="button"
                    onClick={() => {
                      setLocalNotes((prev) => prev.filter((n) => n.id !== activeNote.id));
                      setActiveNote(null);
                    }}
                    className="pressable p-1.5 rounded-full border cursor-pointer"
                    style={{ borderColor: 'var(--border)', color: 'var(--vermilion)' }}
                    aria-label="删除本地草稿"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};
