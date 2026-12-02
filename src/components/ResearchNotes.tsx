import React, { useEffect, useState } from 'react';
import { Check, Copy, EyeOff, FileText, Plus, Sparkles, Trash2 } from 'lucide-react';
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
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [badge, setBadge] = useState<'hypothesis' | 'verified'>('hypothesis');
  const [tagInput, setTagInput] = useState('想法草稿');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string>(repoNotes[0]?.id || '');

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_NOTES_KEY, JSON.stringify(localNotes));
    } catch {
      // ignore quota errors
    }
  }, [localNotes]);

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    const today = new Date().toISOString().slice(0, 10);
    const newNote: NoteItem = {
      id: `LOCAL-${Date.now().toString().slice(-4)}`,
      date: today,
      badge: badge === 'verified' ? 'verified' : 'draft',
      badgeZh: badge === 'verified' ? '本地实测草稿' : '未验证灵感 · 浏览器草稿',
      category: '随手记',
      title: title.trim(),
      summary: body.trim().slice(0, 110) + (body.trim().length > 110 ? '…' : ''),
      body: body.trim(),
      tags: tagInput
        .split(/[,，\s]+/)
        .map((t) => t.trim())
        .filter(Boolean),
      sensitive: false,
      isLocal: true,
    };
    setLocalNotes((prev) => [newNote, ...prev]);
    setExpandedId(newNote.id);
    setTitle('');
    setBody('');
    setComposerOpen(false);
  };

  const handleDeleteLocal = (id: string) => {
    setLocalNotes((prev) => prev.filter((n) => n.id !== id));
  };

  const handleCopyMarkdown = async (note: NoteItem) => {
    const md = `## ${note.title}\n\n- 日期：\`${note.date}\`\n- 状态：${note.badgeZh}\n- 标签：${note.tags.join(' / ')}\n\n${note.body}\n`;
    try {
      await navigator.clipboard.writeText(md);
      setCopiedId(note.id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // clipboard blocked fallback
    }
  };

  const allNotes = [...localNotes, ...repoNotes];

  return (
    <div className="space-y-6 animate-panel-enter">
      <section className="manuscript-card p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--navy)' }}>
              研究笔记与灵感档案
            </span>
            <h2 className="font-editorial text-xl font-bold mt-0.5">
              沉淀已实测规律与随时冒出的实验想法
            </h2>
            <p className="text-xs mt-1" style={{ color: 'var(--ink-3)' }}>
              每条笔记均明确标注「已实测发现」或「未验证猜想」；新记的草稿保存在当前浏览器本地，支持一键复制为 Markdown 粘贴回仓库。
            </p>
          </div>

          <button
            type="button"
            onClick={() => setComposerOpen((v) => !v)}
            className="pressable inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer self-start shrink-0"
            style={{ backgroundColor: 'var(--vermilion)', color: '#FFFFFF' }}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{composerOpen ? '收起随手记' : '记一条研究想法'}</span>
          </button>
        </div>

        {/* Inline Quick Note Composer */}
        {composerOpen && (
          <form
            onSubmit={handleAddNote}
            className="rounded-xl border p-4 space-y-3 animate-panel-enter"
            style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--vermilion)' }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold inline-flex items-center gap-1.5" style={{ color: 'var(--vermilion)' }}>
                <Sparkles className="w-3.5 h-3.5" />
                <span>新建本地研究草稿（存入浏览器 localStorage）</span>
              </span>
              <div className="flex items-center gap-2 text-xs">
                <label className="inline-flex items-center gap-1 cursor-pointer">
                  <input
                    type="radio"
                    name="noteBadge"
                    checked={badge === 'hypothesis'}
                    onChange={() => setBadge('hypothesis')}
                  />
                  <span>待检验猜想</span>
                </label>
                <label className="inline-flex items-center gap-1 cursor-pointer">
                  <input
                    type="radio"
                    name="noteBadge"
                    checked={badge === 'verified'}
                    onChange={() => setBadge('verified')}
                  />
                  <span>已实测观察</span>
                </label>
              </div>
            </div>

            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="一句话标题，例如：实验 A 改用二元分解打分后悲剧召回率测试想法…"
              className="w-full px-3 py-2 rounded-lg border text-sm outline-none"
              style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--ink)' }}
              required
            />

            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={4}
              placeholder="写清楚观察到的现象、依据哪份数据或下一步打算怎么测…"
              className="w-full px-3 py-2 rounded-lg border text-xs leading-relaxed outline-none"
              style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--ink)' }}
              required
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                placeholder="标签（空格或逗号分隔）"
                className="px-3 py-1.5 rounded-lg border text-xs outline-none w-56"
                style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--ink)' }}
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setComposerOpen(false)}
                  className="pressable px-3 py-1.5 rounded-lg border text-xs cursor-pointer"
                  style={{ borderColor: 'var(--border)', color: 'var(--ink-2)' }}
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="pressable px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
                  style={{ backgroundColor: 'var(--ink)', color: 'var(--surface)' }}
                >
                  保存到本地笔记
                </button>
              </div>
            </div>
          </form>
        )}

        {/* Notes List */}
        <div className="space-y-3.5">
          {allNotes.map((note) => {
            if (blindMode && note.sensitive) {
              return (
                <div
                  key={note.id}
                  className="rounded-xl border border-dashed p-4 flex items-center justify-between gap-3 text-xs"
                  style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border-strong)', color: 'var(--ink-3)' }}
                >
                  <div className="flex items-center gap-2">
                    <EyeOff className="w-4 h-4 shrink-0" />
                    <span>
                      <strong>{note.id}</strong>（{note.date} · {note.category}）— 双盲匿名视图下已隐藏未公开方法构想与防撞车策略细节
                    </span>
                  </div>
                </div>
              );
            }

            const isExpanded = expandedId === note.id;
            const badgeStyle =
              note.badge === 'verified'
                ? { bg: 'var(--teal-soft)', fg: 'var(--teal)' }
                : note.badge === 'draft'
                  ? { bg: 'var(--navy-soft)', fg: 'var(--navy)' }
                  : { bg: 'var(--ochre-soft)', fg: 'var(--ochre)' };

            return (
              <article
                key={note.id}
                className="rounded-xl border p-4 sm:p-5 transition-colors"
                style={{
                  backgroundColor: 'var(--bg)',
                  borderColor: isExpanded ? 'var(--border-strong)' : 'var(--border)',
                }}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? '' : note.id)}
                    className="text-left flex-1 min-w-0 space-y-1.5 cursor-pointer"
                  >
                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      <span
                        className="px-2 py-0.5 rounded font-semibold"
                        style={{ backgroundColor: badgeStyle.bg, color: badgeStyle.fg }}
                      >
                        {note.badgeZh}
                      </span>
                      <span className="font-mono-num" style={{ color: 'var(--ink-3)' }}>
                        {note.date} · {note.id}
                      </span>
                      <span
                        className="px-2 py-0.5 rounded-full"
                        style={{ backgroundColor: 'var(--surface-2)', color: 'var(--ink-3)' }}
                      >
                        {note.category}
                      </span>
                    </div>
                    <h3 className="font-editorial text-base sm:text-lg font-bold leading-snug">
                      {note.title}
                    </h3>
                    <p className="text-xs leading-relaxed" style={{ color: 'var(--ink-2)' }}>
                      {note.summary}
                    </p>
                  </button>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopyMarkdown(note)}
                      className="pressable inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] cursor-pointer"
                      style={{
                        backgroundColor: 'var(--surface)',
                        borderColor: 'var(--border)',
                        color: copiedId === note.id ? 'var(--teal)' : 'var(--ink-2)',
                      }}
                      title="复制为 Markdown 粘贴回仓库"
                    >
                      {copiedId === note.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedId === note.id ? '已复制' : 'Markdown'}</span>
                    </button>

                    {note.isLocal && (
                      <button
                        type="button"
                        onClick={() => handleDeleteLocal(note.id)}
                        className="pressable p-1.5 rounded-lg border cursor-pointer"
                        style={{ borderColor: 'var(--border)', color: 'var(--vermilion)' }}
                        aria-label="删除本地草稿"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {isExpanded && (
                  <div className="mt-3.5 pt-3.5 border-t space-y-3" style={{ borderColor: 'var(--border)' }}>
                    <p className="text-xs sm:text-sm leading-7 whitespace-pre-wrap" style={{ color: 'var(--ink)' }}>
                      {note.body}
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5" style={{ color: 'var(--ink-3)' }} />
                      {note.tags.map((t) => (
                        <span
                          key={t}
                          className="text-[11px] px-2 py-0.5 rounded border"
                          style={{
                            backgroundColor: 'var(--surface)',
                            borderColor: 'var(--border)',
                            color: 'var(--ink-3)',
                          }}
                        >
                          #{t}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
};
