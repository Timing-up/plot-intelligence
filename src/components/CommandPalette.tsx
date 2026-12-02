import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, BookMarked, Database, FileText, FlaskConical, Search, ShieldAlert, X } from 'lucide-react';
import type { ResearchData, TabId } from '../types/research';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  data: ResearchData;
  blindMode: boolean;
  onJump: (tab: TabId, queryHint?: string) => void;
}

interface SearchHit {
  id: string;
  group: string;
  title: string;
  subtitle: string;
  tab: TabId;
  queryHint?: string;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  onClose,
  data,
  blindMode,
  onJump,
}) => {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const allItems = useMemo<SearchHit[]>(() => {
    const items: SearchHit[] = [];

    for (const c of data.clueBoard.nodes) {
      items.push({
        id: `clue-${c.id}`,
        group: `问题与猜想 · ${c.kindZh}`,
        title: `${c.code} · ${c.title}`,
        subtitle: c.short,
        tab: 'issues',
      });
    }

    for (const pt of data.progressTree) {
      items.push({
        id: `pt-${pt.id}`,
        group: `研究进展 · ${pt.branchZh}`,
        title: `${pt.date} · ${pt.title}`,
        subtitle: pt.summary,
        tab: 'timeline',
      });
    }

    for (const m of data.constoryAudit.models) {
      items.push({
        id: `model-${m.id}`,
        group: '实测模型',
        title: m.name,
        subtitle: `中位 ${m.medianWords.toLocaleString()} 词 · 每万词 ${m.bugsPer10k} 错 · 出错率 ${m.buggyRatePct}%`,
        tab: 'experiments',
        queryHint: m.id,
      });
    }

    for (const d of data.datasets) {
      items.push({
        id: `ds-${d.id}`,
        group: d.kind === 'dataset' ? '数据集' : '评测基准',
        title: `${d.name} (${d.id})`,
        subtitle: `${d.statusZh} · ${d.scale}`,
        tab: 'assets',
        queryHint: d.name,
      });
    }

    for (const p of data.papers) {
      items.push({
        id: `paper-${p.id}`,
        group: p.deepRead ? '精读文献' : '文献库',
        title: `${p.title}`,
        subtitle: `${p.authorYear} · ${p.summaryZh || p.group}`,
        tab: 'assets',
        queryHint: p.id,
      });
    }

    for (const iss of data.issues) {
      items.push({
        id: `iss-${iss.id}`,
        group: iss.typeZh,
        title: `${iss.id} · ${iss.title}`,
        subtitle: iss.detail,
        tab: 'issues',
      });
    }

    for (const n of data.notes) {
      if (blindMode && n.sensitive) continue;
      items.push({
        id: `note-${n.id}`,
        group: '研究笔记',
        title: n.title,
        subtitle: `${n.date} · ${n.badgeZh}`,
        tab: 'notes',
      });
    }

    return items;
  }, [data, blindMode]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allItems.slice(0, 12);
    return allItems
      .filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q) ||
          item.group.toLowerCase().includes(q)
      )
      .slice(0, 14);
  }, [allItems, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => Math.min(prev + 1, Math.max(filtered.length - 1, 0)));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) => Math.max(prev - 1, 0));
      } else if (e.key === 'Enter' && filtered[activeIndex]) {
        e.preventDefault();
        const hit = filtered[activeIndex];
        onJump(hit.tab, hit.queryHint);
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, filtered, activeIndex, onClose, onJump]);

  if (!open) return null;

  const groupIcon = (group: string) => {
    if (group.includes('文献')) return <BookMarked className="w-3.5 h-3.5" />;
    if (group.includes('数据') || group.includes('评测')) return <Database className="w-3.5 h-3.5" />;
    if (group.includes('模型') || group.includes('假说')) return <FlaskConical className="w-3.5 h-3.5" />;
    if (group.includes('笔记')) return <FileText className="w-3.5 h-3.5" />;
    return <ShieldAlert className="w-3.5 h-3.5" />;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4"
      style={{ backgroundColor: 'rgba(18, 17, 14, 0.52)', backdropFilter: 'blur(3px)' }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="研究档案全局检索"
    >
      <div
        className="w-full max-w-2xl rounded-xl border overflow-hidden animate-modal-in"
        style={{
          backgroundColor: 'var(--surface)',
          borderColor: 'var(--border-strong)',
          boxShadow: '0 24px 64px rgba(0,0,0,0.28)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-center gap-3 px-4 py-3 border-b"
          style={{ borderColor: 'var(--border)' }}
        >
          <Search className="w-4 h-4 shrink-0" style={{ color: 'var(--vermilion)' }} />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索 25 篇文献、9 个模型、数据集、踩坑记录或研究笔记…"
            className="flex-1 bg-transparent text-sm outline-none"
            style={{ color: 'var(--ink)' }}
          />
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded hover:opacity-80 cursor-pointer"
            style={{ color: 'var(--ink-3)' }}
            aria-label="关闭检索框"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[55vh] overflow-y-auto editorial-scroll divide-y" style={{ borderColor: 'var(--border)' }}>
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-sm" style={{ color: 'var(--ink-3)' }}>
              没有找到与「{query}」匹配的档案条目
            </div>
          ) : (
            filtered.map((item, idx) => {
              const selected = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => {
                    onJump(item.tab, item.queryHint);
                    onClose();
                  }}
                  className="w-full px-4 py-2.5 flex items-center justify-between gap-3 text-left cursor-pointer transition-colors"
                  style={{
                    backgroundColor: selected ? 'var(--surface-2)' : 'transparent',
                  }}
                >
                  <div className="min-w-0 flex items-start gap-3">
                    <span
                      className="mt-0.5 p-1.5 rounded-md shrink-0"
                      style={{
                        backgroundColor: selected ? 'var(--vermilion-soft)' : 'var(--surface-2)',
                        color: selected ? 'var(--vermilion)' : 'var(--ink-3)',
                      }}
                    >
                      {groupIcon(item.group)}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium truncate" style={{ color: 'var(--ink)' }}>
                          {item.title}
                        </span>
                        <span
                          className="text-[10px] px-1.5 py-0.5 rounded shrink-0"
                          style={{ backgroundColor: 'var(--surface-2)', color: 'var(--ink-3)' }}
                        >
                          {item.group}
                        </span>
                      </div>
                      <p className="text-xs truncate mt-0.5" style={{ color: 'var(--ink-3)' }}>
                        {item.subtitle}
                      </p>
                    </div>
                  </div>
                  <ArrowRight
                    className="w-3.5 h-3.5 shrink-0"
                    style={{ color: selected ? 'var(--vermilion)' : 'var(--border-strong)' }}
                  />
                </button>
              );
            })
          )}
        </div>

        <div
          className="px-4 py-2 border-t text-[11px] flex items-center justify-between"
          style={{
            backgroundColor: 'var(--surface-2)',
            borderColor: 'var(--border)',
            color: 'var(--ink-3)',
          }}
        >
          <span>↑↓ 选择 · Enter 跳转 · Esc 关闭</span>
          <span className="font-mono-num">共索引 {allItems.length} 条本地实测资产</span>
        </div>
      </div>
    </div>
  );
};
