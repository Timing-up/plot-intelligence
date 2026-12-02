import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  Search,
  X,
} from 'lucide-react';
import type { DatasetItem } from '../types/research';

interface DatasetBookshelfProps {
  datasets: DatasetItem[];
}

type LeftTab = 'overview' | 'flow' | 'sample';

export const DatasetBookshelf: React.FC<DatasetBookshelfProps> = ({ datasets }) => {
  const [openBookId, setOpenBookId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | 'landed' | 'benchmark' | 'planned'>('all');

  // Open Book Focus Reader internal states
  const [leftTab, setLeftTab] = useState<LeftTab>('overview');
  const [bookSearch, setBookSearch] = useState('');
  const [expandedFields, setExpandedFields] = useState<Record<string, boolean>>({});
  const [copiedLeft, setCopiedLeft] = useState(false);
  const [copiedRight, setCopiedRight] = useState(false);

  const landedCorpora = datasets.filter((d) => d.kind === 'dataset' && d.status !== 'planned');
  const landedBenchmarks = datasets.filter((d) => d.kind === 'benchmark' && d.status !== 'planned');
  const plannedAll = datasets.filter((d) => d.status === 'planned');

  // Ordered on shelf by status group (just like the reference shelf: emerald green -> amber/terracotta -> steel blue!)
  const shelfBooks = useMemo(
    () => [...landedCorpora, ...landedBenchmarks, ...plannedAll],
    [landedCorpora, landedBenchmarks, plannedAll]
  );

  const openIndex = openBookId ? shelfBooks.findIndex((b) => b.id === openBookId) : -1;
  const openBook = openIndex >= 0 ? shelfBooks[openIndex] : null;
  const hoveredBook = hoveredId ? shelfBooks.find((b) => b.id === hoveredId) : null;

  useEffect(() => {
    setBookSearch('');
    setLeftTab('overview');
    setExpandedFields({});
  }, [openBookId]);

  useEffect(() => {
    if (!openBook) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenBookId(null);
      } else if (e.key === 'ArrowRight' && document.activeElement?.tagName !== 'INPUT') {
        const next = shelfBooks[(openIndex + 1) % shelfBooks.length];
        setOpenBookId(next.id);
      } else if (e.key === 'ArrowLeft' && document.activeElement?.tagName !== 'INPUT') {
        const prev = shelfBooks[(openIndex - 1 + shelfBooks.length) % shelfBooks.length];
        setOpenBookId(prev.id);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openBook, openIndex, shelfBooks]);

  // 3D Liquid-Glass & Lacquered Hardcover Spine Styling
  const getSpineStyle = (book: DatasetItem, idx: number) => {
    const isPlanned = book.status === 'planned';
    const isBench = book.kind === 'benchmark';

    // Jewel-toned translucent lacquer for landed corpora/benchmarks, frosted crystal sapphire for planned
    let fill = '#3e7f5a';
    let glow = 'rgba(62, 127, 90, 0.34)';
    let band = 'rgba(255, 255, 255, 0.52)';
    if (!isPlanned && isBench) {
      fill = idx % 2 === 0 ? '#b87620' : '#be4d3a';
      glow = idx % 2 === 0 ? 'rgba(184, 118, 32, 0.34)' : 'rgba(190, 77, 58, 0.34)';
    } else if (isPlanned) {
      fill = 'rgba(66, 130, 180, 0.44)';
      glow = 'rgba(79, 148, 198, 0.28)';
      band = 'rgba(255, 255, 255, 0.62)';
    } else if (idx % 2 === 1) {
      fill = '#2e6f56';
      glow = 'rgba(46, 111, 86, 0.34)';
    }

    const width = Math.round(52 + (book.scaleScore / 100) * 32); // 52px..84px crisp hardcover widths
    const heights = [146, 134, 152, 138, 148, 134, 142, 138, 130, 142, 136];
    const height = heights[idx % heights.length];
    const leanDeg = idx === landedCorpora.length + landedBenchmarks.length - 1 ? 5.2 : 0;

    // Clean single-line vertical spine title so no CJK character wraps into a 2nd column
    const spineTitles: Record<string, string> = {
      'D:booksum': 'BookSum',
      'D:cmu_book_summary': 'CMU Summary',
      'D:wikiplots': 'WikiPlots',
      'B:constory_bench': 'ConStory-Bench',
      'B:doc_v2': 'DOC V2',
      'B:narrative_discourse': 'Discourse',
      'B:litvista': 'LitVISTA',
      'D:pg19': 'PG-19',
      'D:guofeng_webnovel': 'GuoFeng',
      'D:imsdb': 'IMSDB 剧本',
      'B:lot': 'LOT 中文',
    };

    return { fill, glow, band, width, height, leanDeg, isPlanned, spineTitle: spineTitles[book.id] || book.name };
  };

  // Top 7 books for the Stacked Book-Pile Bar Chart
  const stackChartBooks = useMemo(() => {
    const picked = [
      datasets.find((d) => d.id === 'D:wikiplots'),
      datasets.find((d) => d.id === 'B:constory_bench'),
      datasets.find((d) => d.id === 'D:booksum'),
      datasets.find((d) => d.id === 'B:doc_v2'),
      datasets.find((d) => d.id === 'B:narrative_discourse'),
      datasets.find((d) => d.id === 'D:cmu_book_summary'),
      datasets.find((d) => d.id === 'D:pg19'),
    ].filter(Boolean) as DatasetItem[];
    return picked;
  }, [datasets]);

  // Top 5 scale leaderboard (Bookmark-Ribbon Ranked List)
  const rankedTop5 = useMemo(() => {
    return [...datasets].sort((a, b) => b.scaleScore - a.scaleScore).slice(0, 5);
  }, [datasets]);

  const filteredSchemaFields = useMemo(() => {
    if (!openBook) return [];
    const q = bookSearch.trim().toLowerCase();
    if (!q) return openBook.schemaFields;
    return openBook.schemaFields.filter(
      (f) =>
        f.name.toLowerCase().includes(q) ||
        f.desc.toLowerCase().includes(q) ||
        f.type.toLowerCase().includes(q) ||
        f.role.toLowerCase().includes(q)
    );
  }, [openBook, bookSearch]);

  const handleExpandAll = () => {
    if (!openBook) return;
    const all: Record<string, boolean> = {};
    openBook.schemaFields.forEach((f) => {
      all[f.name] = true;
    });
    setExpandedFields(all);
  };

  const handleCollapseAll = () => {
    setExpandedFields({});
  };

  const copyText = async (txt: string, side: 'left' | 'right') => {
    try {
      await navigator.clipboard.writeText(txt);
      if (side === 'left') {
        setCopiedLeft(true);
        setTimeout(() => setCopiedLeft(false), 1600);
      } else {
        setCopiedRight(true);
        setTimeout(() => setCopiedRight(false), 1600);
      }
    } catch {
      // ignore
    }
  };

  const landedPct = Math.round(((landedCorpora.length + landedBenchmarks.length) / Math.max(datasets.length, 1)) * 1000) / 10;

  return (
    <div className="space-y-5">
      {/* Headline Metric + Live Hover Telemetry (zero instructional copy!) */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-baseline gap-2.5">
          <h3 className="font-editorial text-xl sm:text-2xl font-bold tracking-tight m-0">
            {datasets.length} 套数据与评测 · 已落地 {landedPct}%
          </h3>
          {hoveredBook && (
            <span
              className="font-mono-num text-xs px-2.5 py-0.5 rounded-full animate-panel-enter"
              style={{ backgroundColor: 'var(--teal-soft)', color: 'var(--teal)' }}
            >
              {hoveredBook.name} · {hoveredBook.formatBadge} · {hoveredBook.scale}
            </span>
          )}
        </div>
        {statusFilter !== 'all' && (
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className="liquid-glass pressable text-xs px-3 h-7 rounded-full cursor-pointer"
            style={{ color: 'var(--ink)' }}
          >
            全部 {datasets.length} 套
          </button>
        )}
      </div>

      {/* 1. 3D Translucent Liquid-Glass Architectural Showcase Bookshelf */}
      <div className="space-y-3">
        <div className="glass-shelf-vitrine overflow-x-auto editorial-scroll px-3 sm:px-5 pt-7 pb-5">
          {/* Overhead Subtle Studio Gallery Cove-Light Highlight */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[72%] h-[2px] rounded-full"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.95) 35%, rgba(255,255,255,0.95) 65%, transparent 100%)',
              boxShadow: '0 2px 18px 4px rgba(255, 255, 255, 0.52)',
            }}
          />

          <div className="min-w-full w-max mx-auto relative">
            {/* Standing 3D Cylindrical Volumes Row */}
            <div className="relative z-10 flex items-end justify-center gap-2 sm:gap-2.5 px-4 sm:px-8">
              {shelfBooks.map((book, idx) => {
                const st = getSpineStyle(book, idx);
                const isHover = hoveredId === book.id;
                const dimmed =
                  (statusFilter === 'landed' && (book.kind !== 'dataset' || book.status === 'planned')) ||
                  (statusFilter === 'benchmark' && (book.kind !== 'benchmark' || book.status === 'planned')) ||
                  (statusFilter === 'planned' && book.status !== 'planned');

                const showGroupDivider =
                  idx === landedCorpora.length || idx === landedCorpora.length + landedBenchmarks.length;

                return (
                  <React.Fragment key={book.id}>
                    {showGroupDivider && (
                      <div className="relative mx-2 sm:mx-3.5 shrink-0 flex flex-col items-center">
                        <div aria-hidden="true" className="glass-bookend" />
                        {/* Subtle crystal base reflection */}
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute -bottom-2.5 w-4 h-2 rounded-full blur-[2px] opacity-40"
                          style={{ background: 'rgba(180, 220, 232, 0.7)' }}
                        />
                      </div>
                    )}

                    <div
                      className="relative shrink-0 flex flex-col items-center"
                      style={{ marginRight: st.leanDeg ? '16px' : undefined }}
                    >
                      <button
                        type="button"
                        onClick={() => setOpenBookId(book.id)}
                        onMouseEnter={() => setHoveredId(book.id)}
                        onMouseLeave={() => setHoveredId((prev) => (prev === book.id ? null : prev))}
                        className="relative flex flex-col justify-between items-center rounded-t-[6px] rounded-b-[2px] cursor-pointer select-none"
                        style={{
                          width: `${st.width}px`,
                          height: `${st.height}px`,
                          backgroundColor: st.fill,
                          backdropFilter: st.isPlanned ? 'blur(12px) saturate(165%)' : undefined,
                          WebkitBackdropFilter: st.isPlanned ? 'blur(12px) saturate(165%)' : undefined,
                          // Multi-stop cylindrical spine curvature + vertical hinge grooves + diagonal liquid-glass sheen
                          backgroundImage: st.isPlanned
                            ? 'linear-gradient(90deg, rgba(255,255,255,0.48) 0%, rgba(255,255,255,0.16) 13%, rgba(16,42,64,0.10) 16%, rgba(255,255,255,0.08) 46%, rgba(12,32,52,0.18) 88%, rgba(12,28,44,0.34) 100%), linear-gradient(150deg, rgba(255,255,255,0.34) 0%, rgba(255,255,255,0.04) 44%, transparent 62%)'
                            : 'linear-gradient(90deg, rgba(255,255,255,0.36) 0%, rgba(255,255,255,0.10) 11%, rgba(0,0,0,0.22) 14%, rgba(255,255,255,0.14) 17%, rgba(255,255,255,0.04) 50%, rgba(0,0,0,0.16) 84%, rgba(0,0,0,0.34) 100%), linear-gradient(148deg, rgba(255,255,255,0.26) 0%, rgba(255,255,255,0.04) 42%, transparent 60%)',
                          border: st.isPlanned
                            ? '1px solid rgba(255, 255, 255, 0.72)'
                            : '1px solid rgba(255, 255, 255, 0.28)',
                          borderBottom: 'none',
                          opacity: dimmed ? 0.24 : 1,
                          color: '#FFFDF8',
                          transform: isHover
                            ? `translateY(-14px) scale(1.035) rotate(${st.leanDeg ? st.leanDeg - 2 : -1.4}deg)`
                            : `translateY(0) scale(1) rotate(${st.leanDeg}deg)`,
                          transformOrigin: 'bottom center',
                          boxShadow: isHover
                            ? `inset 0 1.5px 1px rgba(255,255,255,0.68), 8px 18px 28px -8px rgba(14, 28, 40, 0.42), 0 0 0 1px rgba(255,255,255,0.42)`
                            : st.isPlanned
                              ? 'inset 0 1px 1px rgba(255,255,255,0.72), 4px 6px 14px -4px rgba(16, 36, 52, 0.22)'
                              : 'inset 0 1px 1px rgba(255,255,255,0.42), 5px 7px 14px -4px rgba(14, 24, 34, 0.30)',
                          transition:
                            'transform 240ms cubic-bezier(0.22, 1.18, 0.36, 1), opacity 180ms ease, box-shadow 220ms ease',
                          padding: '10px 4px 8px',
                        }}
                        aria-label={`查看 ${book.name}（${book.statusZh}）`}
                      >
                        {/* Permanent 3D Top Paper-Block / Crystal Bevel Cap */}
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute -top-[6px] left-[2px] right-[2px] h-[6px] rounded-t-[4px] transition-all duration-200"
                          style={{
                            background: st.isPlanned
                              ? 'linear-gradient(180deg, rgba(232,248,255,0.88) 0%, rgba(168,214,238,0.58) 100%)'
                              : 'linear-gradient(180deg, #faf5ea 0%, #e7decb 65%, #d6cab4 100%)',
                            border: st.isPlanned
                              ? '1px solid rgba(255,255,255,0.82)'
                              : '1px solid rgba(120, 102, 78, 0.24)',
                            borderBottom: 'none',
                            transform: isHover ? 'scaleY(1.25) translateY(-1px)' : 'scaleY(1)',
                            transformOrigin: 'bottom center',
                          }}
                        />

                        {/* Top embossed foil / etched glass double bands */}
                        <div className="w-[74%] space-y-[2.5px]">
                          <div className="h-[1.5px] rounded-full" style={{ backgroundColor: st.band }} />
                          <div className="h-[1px] rounded-full opacity-70" style={{ backgroundColor: st.band }} />
                        </div>

                        {/* Vertical Spine Title (single crisp line) */}
                        <div className="flex-1 flex items-center justify-center overflow-hidden py-1">
                          <span
                            className="text-[10.5px] font-semibold tracking-wide leading-none whitespace-nowrap"
                            style={{
                              writingMode: 'vertical-rl',
                              textOrientation: 'mixed',
                              textShadow: st.isPlanned
                                ? '0 1px 3px rgba(12, 34, 54, 0.45)'
                                : '0 1px 2px rgba(0, 0, 0, 0.30)',
                            }}
                          >
                            {st.spineTitle}
                          </span>
                        </div>

                        {/* Bottom foil band */}
                        <div className="w-[74%] h-[1.5px] rounded-full" style={{ backgroundColor: st.band }} />
                      </button>

                      {/* Grounded Contact Shadow + Soft Colored Gloss Reflection on the Frosted Glass Deck */}
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute -bottom-[15px] left-[2px] right-[2px] h-[14px] rounded-b-md transition-all duration-200"
                        style={{
                          background: `linear-gradient(180deg, ${st.glow} 0%, transparent 100%)`,
                          filter: isHover ? 'blur(5px)' : 'blur(2.5px)',
                          opacity: dimmed ? 0.08 : isHover ? 0.28 : 0.68,
                          transform: isHover ? 'scaleX(0.86)' : 'scaleX(1)',
                        }}
                      />
                    </div>
                  </React.Fragment>
                );
              })}
            </div>

            {/* 3D Perspective Translucent Frosted-Glass Shelf Plank */}
            <div aria-hidden="true" className="relative z-0 pointer-events-none">
              <div className="glass-shelf-deck" />
              <div className="glass-shelf-lip" />
              <div className="flex items-start justify-between px-[12%] sm:px-[16%]">
                <div className="glass-shelf-bracket" />
                <div className="glass-shelf-bracket" />
              </div>
            </div>
          </div>
        </div>

        {/* Clean Single-Line Status Legend under the Glass Shelf */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs px-1" style={{ color: 'var(--ink-3)' }}>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => setStatusFilter(statusFilter === 'landed' ? 'all' : 'landed')}
              className="inline-flex items-center gap-1.5 cursor-pointer hover:opacity-80"
            >
              <span
                className="w-2.5 h-2.5 rounded-[3px] inline-block"
                style={{
                  background: 'linear-gradient(135deg, #4b946a, #2e6f56)',
                  boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.45)',
                }}
              />
              <span>已落地语料</span>
              <strong className="font-mono-num" style={{ color: 'var(--ink)' }}>{landedCorpora.length}</strong>
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter(statusFilter === 'benchmark' ? 'all' : 'benchmark')}
              className="inline-flex items-center gap-1.5 cursor-pointer hover:opacity-80"
            >
              <span
                className="w-2.5 h-2.5 rounded-[3px] inline-block"
                style={{
                  background: 'linear-gradient(135deg, #cf5d47, #b87620)',
                  boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.45)',
                }}
              />
              <span>已落地评测集</span>
              <strong className="font-mono-num" style={{ color: 'var(--ink)' }}>{landedBenchmarks.length}</strong>
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter(statusFilter === 'planned' ? 'all' : 'planned')}
              className="inline-flex items-center gap-1.5 cursor-pointer hover:opacity-80"
            >
              <span
                className="w-2.5 h-2.5 rounded-[3px] inline-block border"
                style={{
                  backgroundColor: 'rgba(66, 130, 180, 0.42)',
                  borderColor: 'rgba(79, 148, 198, 0.7)',
                }}
              />
              <span>候选待拉取</span>
              <strong className="font-mono-num" style={{ color: 'var(--ink)' }}>{plannedAll.length}</strong>
            </button>
          </div>
        </div>
      </div>

      {/* 2. Three Tactile Liquid-Glass Library Data Widgets */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Card 1: Stacked Horizontal Book-Pile Chart */}
        <div className="glass-tile glass-tile-interactive p-4 sm:p-5 flex flex-col justify-between gap-3">
          <div className="flex items-baseline justify-between gap-2">
            <h4 className="font-editorial text-sm font-bold m-0">数据规模对比</h4>
            <span className="font-mono-num text-[11px]" style={{ color: 'var(--ink-3)' }}>7 套代表</span>
          </div>

          <div className="grid grid-cols-7 gap-1.5 items-end pt-4 pb-1 border-b" style={{ borderColor: 'var(--border)' }}>
            {stackChartBooks.map((b) => {
              const stackCount = Math.max(3, Math.round((b.scaleScore / 100) * 9));
              const isPlanned = b.status === 'planned';
              const barBg = isPlanned
                ? 'linear-gradient(180deg, rgba(130, 186, 224, 0.34) 0%, rgba(66, 130, 180, 0.24) 100%)'
                : b.kind === 'benchmark'
                  ? 'linear-gradient(180deg, #d1624c 0%, #a8422f 100%)'
                  : 'linear-gradient(180deg, #4b946a 0%, #2f6c50 100%)';

              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setOpenBookId(b.id)}
                  className="flex flex-col items-center gap-1.5 cursor-pointer group"
                  title={`${b.name} (${b.scale})`}
                >
                  <span className="font-mono-num text-[10px] font-semibold" style={{ color: isPlanned ? 'var(--ink-3)' : 'var(--ink)' }}>
                    {b.scaleScore}
                  </span>
                  <div className="flex flex-col-reverse gap-[2.5px] w-full items-center min-h-[78px]">
                    {Array.from({ length: stackCount }).map((_, si) => (
                      <span
                        key={si}
                        className="h-[6.5px] rounded-[3px] block transition-transform group-hover:scale-x-105"
                        style={{
                          width: `${80 + ((si * 13) % 18)}%`,
                          background: barBg,
                          border: isPlanned ? '1px solid rgba(79, 148, 198, 0.65)' : '0.5px solid rgba(255,255,255,0.38)',
                          boxShadow: isPlanned
                            ? 'inset 0 1px 0 rgba(255,255,255,0.65)'
                            : 'inset 0 1px 0 rgba(255,255,255,0.38), 0 1px 2px rgba(18, 36, 48, 0.14)',
                        }}
                      />
                    ))}
                  </div>
                  <span className="text-[9.5px] truncate w-full text-center" style={{ color: 'var(--ink-3)' }}>
                    {b.name.split(' ')[0].replace('ConStory-Bench', 'ConStory').replace('Narrative-Discourse', 'Discourse')}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Card 2: Punched Library Catalog Index Cards (A / B / C / D) */}
        <div className="glass-tile glass-tile-interactive p-4 sm:p-5 flex flex-col justify-between gap-3">
          <div className="flex items-baseline justify-between gap-2">
            <h4 className="font-editorial text-sm font-bold m-0">数据概览</h4>
            <span className="font-mono-num text-[10.5px]" style={{ color: 'var(--ink-3)' }}>A–D</span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {[
              { code: 'A', title: '已落地语料', val: '142k+', sub: '3 套 · 已按作品核查', target: 'D:booksum' },
              { code: 'B', title: '已落地评测', val: '4 套', sub: '含 17.7k 篇与 7k 对', target: 'B:constory_bench' },
              { code: 'C', title: '已验证字段', val: '7 / 11', sub: '本地实读表头与字段', target: 'B:doc_v2' },
              { code: 'D', title: '跨库重合', val: '4 处', sub: '已查明重复作品部数', target: 'B:litvista' },
            ].map((card) => (
              <button
                key={card.code}
                type="button"
                onClick={() => setOpenBookId(card.target)}
                className="pressable relative rounded-xl border p-3 pb-6 text-left cursor-pointer hover:border-[var(--border-strong)]"
                style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
              >
                <span
                  className="absolute top-1.5 right-2 font-mono-num text-[10px] font-bold px-1.5 py-0.2 rounded border"
                  style={{ borderColor: 'var(--border)', color: 'var(--ink-3)', backgroundColor: 'var(--bg)' }}
                >
                  {card.code}
                </span>
                <div className="text-[11px]" style={{ color: 'var(--ink-3)' }}>{card.title}</div>
                <div className="font-mono-num text-lg font-bold mt-0.5" style={{ color: 'var(--ink)' }}>
                  {card.val}
                </div>
                <div className="text-[10px] mt-0.5 truncate" style={{ color: 'var(--ink-3)' }}>{card.sub}</div>
                {/* Authentic library catalog card bottom punch hole */}
                <span
                  aria-hidden="true"
                  className="absolute bottom-1.5 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full border"
                  style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border-strong)' }}
                />
              </button>
            ))}
          </div>
        </div>

        {/* Card 3: Bookmark-Ribbon Scale Leaderboard */}
        <div className="glass-tile glass-tile-interactive p-4 sm:p-5 flex flex-col justify-between gap-3">
          <div className="flex items-baseline justify-between gap-2">
            <h4 className="font-editorial text-sm font-bold m-0">规模前五</h4>
            <span className="font-mono-num text-[10.5px]" style={{ color: 'var(--vermilion)' }}>TOP 5</span>
          </div>

          <div className="space-y-2.5">
            {rankedTop5.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setOpenBookId(item.id)}
                className="w-full text-left group cursor-pointer space-y-1"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    {/* Tiny terracotta bookmark flag badge */}
                    <span
                      className="w-4 h-5 text-[10px] font-mono-num font-bold flex items-center justify-center text-white shrink-0"
                      style={{
                        backgroundColor: idx < 3 ? '#c0533c' : '#8d7f74',
                        clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 80%, 0 100%)',
                        paddingBottom: '2px',
                      }}
                    >
                      {idx + 1}
                    </span>
                    <span className="font-medium truncate group-hover:underline" style={{ color: 'var(--ink)' }}>
                      {item.name}
                    </span>
                  </div>
                  <span className="font-mono-num text-[11px] shrink-0" style={{ color: 'var(--ink-3)' }}>
                    {item.spineTag}
                  </span>
                </div>
                <div className="h-[2.5px] rounded-full overflow-hidden" style={{ backgroundColor: 'var(--surface-2)' }}>
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${item.scaleScore}%`,
                      backgroundColor: idx < 3 ? '#c86c4d' : '#7b9cb8',
                    }}
                  />
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 📖 Full-Viewport Open Two-Page Hardcover Focus Reader (inspired by PoArena Focus Reader!) */}
      {openBook &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex flex-col animate-modal-in"
            style={{ backgroundColor: 'var(--bg)' }}
            role="dialog"
            aria-modal="true"
            aria-label={`专注阅读 ${openBook.name}`}
          >
            {/* Focus Reader Top Utility Bar */}
            <div
              className="px-4 sm:px-6 pt-3 pb-2.5 border-b space-y-2.5 shrink-0"
              style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
            >
              {/* Row 1: Back + Prev/Next Volume Pill + Exit Focus */}
              <div className="max-w-[1380px] mx-auto flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => setOpenBookId(null)}
                    className="pressable inline-flex items-center gap-1 text-xs font-medium cursor-pointer shrink-0"
                    style={{ color: 'var(--ink-2)' }}
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>返回列表</span>
                  </button>

                  <div
                    className="inline-flex items-center rounded-full border px-1 py-0.5 text-xs"
                    style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        const prev = shelfBooks[(openIndex - 1 + shelfBooks.length) % shelfBooks.length];
                        setOpenBookId(prev.id);
                      }}
                      className="pressable inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full cursor-pointer hover:bg-black/5"
                      style={{ color: 'var(--ink-2)' }}
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">上一套</span>
                    </button>
                    <span className="font-mono-num px-2 text-[11px]" style={{ color: 'var(--ink-3)' }}>
                      第 {openIndex + 1} / {shelfBooks.length} 套
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const next = shelfBooks[(openIndex + 1) % shelfBooks.length];
                        setOpenBookId(next.id);
                      }}
                      className="pressable inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full cursor-pointer hover:bg-black/5"
                      style={{ color: 'var(--ink-2)' }}
                    >
                      <span className="hidden sm:inline">下一套</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="hidden md:inline font-mono-num text-[11px]" style={{ color: 'var(--ink-3)' }}>
                    {openBook.schemaVerified ? '本地实测字段已核验' : '候选预期结构 · 待拉取'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setOpenBookId(null)}
                    className="pressable px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer"
                    style={{ backgroundColor: 'var(--ink)', color: 'var(--surface)' }}
                  >
                    退出专注
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpenBookId(null)}
                    className="pressable p-1.5 rounded-full border cursor-pointer hidden sm:inline-flex"
                    style={{ borderColor: 'var(--border)', color: 'var(--ink-3)' }}
                    aria-label="关闭专注阅读"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Row 2: Inline Book Search + Expand/Collapse All */}
              <div className="max-w-[1380px] mx-auto flex flex-wrap items-center gap-2">
                <div
                  className="flex-1 min-w-[200px] flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs"
                  style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
                >
                  <Search className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--ink-3)' }} />
                  <input
                    type="text"
                    value={bookSearch}
                    onChange={(e) => setBookSearch(e.target.value)}
                    placeholder="在字段名、数据类型和说明条目中搜索…"
                    className="flex-1 bg-transparent outline-none"
                    style={{ color: 'var(--ink)' }}
                  />
                </div>
                <div className="flex items-center gap-1.5 text-xs">
                  <span
                    className="hidden sm:inline-flex items-center px-2.5 py-1.5 rounded-lg border font-mono-num text-[11px]"
                    style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)', color: 'var(--ink-2)' }}
                  >
                    {openBook.formatBadge}
                  </span>
                  <button
                    type="button"
                    onClick={handleExpandAll}
                    className="pressable px-2.5 py-1.5 rounded-lg border cursor-pointer"
                    style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)', color: 'var(--ink-2)' }}
                  >
                    全部展开
                  </button>
                  <button
                    type="button"
                    onClick={handleCollapseAll}
                    className="pressable px-2.5 py-1.5 rounded-lg border cursor-pointer"
                    style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)', color: 'var(--ink-2)' }}
                  >
                    全部收起
                  </button>
                </div>
              </div>
            </div>

            {/* Open Book Spread Canvas */}
            <div className="flex-1 overflow-y-auto editorial-scroll p-3 sm:p-6">
              <div
                className="max-w-[1380px] mx-auto min-h-full rounded-xl border grid grid-cols-1 lg:grid-cols-2 relative overflow-hidden"
                style={{
                  backgroundColor: 'var(--surface)',
                  borderColor: 'var(--border-strong)',
                  boxShadow: '0 14px 44px -16px rgba(24, 28, 36, 0.22)',
                }}
              >
                {/* Authentic Center Book-Gutter Spine Shadow (Desktop) */}
                <div
                  aria-hidden="true"
                  className="hidden lg:block pointer-events-none absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-12 z-10"
                  style={{
                    background:
                      'linear-gradient(90deg, rgba(60,46,30,0) 0%, rgba(60,46,30,0.05) 38%, rgba(45,34,22,0.14) 50%, rgba(60,46,30,0.04) 62%, rgba(60,46,30,0) 100%)',
                  }}
                />

                {/* Top-Right Terracotta Swallowtail Silk Bookmark Ribbon! */}
                <div
                  aria-hidden="true"
                  className="hidden sm:block pointer-events-none absolute top-0 right-5 w-4 h-11 z-20"
                  style={{
                    backgroundColor: '#c2573c',
                    clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 80%, 0 100%)',
                    boxShadow: '0 3px 8px rgba(140, 48, 28, 0.28)',
                  }}
                />

                {/* LEFT PAGE: Book Intro (with Drop Cap), Splits, Flow Diagram, or Sample Preview */}
                <div className="p-6 sm:p-8 lg:pr-12 flex flex-col justify-between gap-6 border-b lg:border-b-0" style={{ borderColor: 'var(--border)' }}>
                  <div className="space-y-5">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-editorial text-lg font-semibold">数据档案</h2>
                      <button
                        type="button"
                        onClick={() => copyText(openBook.samplePreview, 'left')}
                        className="pressable inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-[11px] cursor-pointer"
                        style={{ borderColor: 'var(--border)', color: copiedLeft ? 'var(--teal)' : 'var(--ink-2)' }}
                      >
                        {copiedLeft ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedLeft ? '已复制样例' : '复制样例'}</span>
                      </button>
                    </div>

                    {/* Left-Page Inner Segmented Tabs (matching PoArena left-page tabs!) */}
                    <div className="inline-flex rounded-lg border p-0.5 text-xs" style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}>
                      {(
                        [
                          { id: 'overview', label: '扉页与切分' },
                          { id: 'flow', label: '数据流向图' },
                          { id: 'sample', label: '真实结构样例' },
                        ] as const
                      ).map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setLeftTab(t.id)}
                          className="pressable px-3 py-1 rounded-md font-medium cursor-pointer"
                          style={{
                            backgroundColor: leftTab === t.id ? 'var(--surface)' : 'transparent',
                            color: leftTab === t.id ? 'var(--ink)' : 'var(--ink-3)',
                            boxShadow: leftTab === t.id ? 'var(--shadow-hair)' : 'none',
                          }}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>

                    <div className="text-[11px] font-mono-num" style={{ color: 'var(--ink-3)' }}>
                      {openBook.id} · {openBook.statusZh} · 许可：{openBook.license} · {openBook.scale}
                    </div>

                    {leftTab === 'overview' && (
                      <div className="space-y-5 animate-panel-enter">
                        {/* Editorial Drop-Cap Opening (homage to reference reader!) */}
                        <div className="space-y-3">
                          <div className="flex items-start gap-3">
                            <span
                              className="text-4xl font-bold leading-none select-none pt-0.5 shrink-0"
                              style={{
                                fontFamily: 'Georgia, "Songti SC", serif',
                                color: 'var(--vermilion)',
                              }}
                            >
                              {openBook.name.charAt(0).toUpperCase()}
                            </span>
                            <div>
                              <h3
                                className="text-lg font-semibold tracking-wide"
                                style={{ fontFamily: 'Georgia, "Songti SC", serif', color: 'var(--ink)' }}
                              >
                                {openBook.name}
                              </h3>
                              <p className="text-xs sm:text-sm leading-relaxed mt-1.5" style={{ color: 'var(--ink-2)' }}>
                                {openBook.usage}
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* 3 Key Metrics */}
                        <div className="grid grid-cols-3 gap-2.5">
                          {openBook.metrics.map((m) => (
                            <div
                              key={m.label}
                              className="rounded-xl border p-3"
                              style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
                            >
                              <div className="text-[10px]" style={{ color: 'var(--ink-3)' }}>{m.label}</div>
                              <div className="font-mono-num text-base font-bold mt-0.5">{m.value}</div>
                            </div>
                          ))}
                        </div>

                        {/* Visual Split & Composition Bar */}
                        <div className="rounded-xl border p-4 space-y-2.5" style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}>
                          <div className="flex items-center justify-between text-xs font-semibold">
                            <span>切分与构成比例</span>
                            <span className="font-mono-num text-[11px] font-normal" style={{ color: 'var(--ink-3)' }}>
                              {openBook.spineTag}
                            </span>
                          </div>
                          <div className="h-3 rounded-full overflow-hidden flex border" style={{ borderColor: 'var(--border)' }}>
                            {openBook.splits.map((sp) => (
                              <div key={sp.label} style={{ width: `${sp.pct}%`, backgroundColor: sp.color }} title={`${sp.label}: ${sp.pct}%`} />
                            ))}
                          </div>
                          <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px]">
                            {openBook.splits.map((sp) => (
                              <span key={sp.label} className="inline-flex items-center gap-1.5">
                                <span className="w-2.5 h-2.5 rounded-[2px]" style={{ backgroundColor: sp.color }} />
                                <span style={{ color: 'var(--ink-2)' }}>{sp.label}</span>
                                <strong className="font-mono-num">{sp.pct}%</strong>
                              </span>
                            ))}
                          </div>
                        </div>

                        {/* Caveat Note */}
                        <div
                          className="rounded-xl p-3.5 text-xs leading-relaxed flex items-start gap-2.5"
                          style={{ backgroundColor: 'var(--ochre-soft)', color: 'var(--ochre)' }}
                        >
                          <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                          <div>
                            <strong className="block mb-0.5">质检与防污染提示</strong>
                            <span style={{ color: 'var(--ink-2)' }}>{openBook.caveat}</span>
                          </div>
                        </div>

                        {openBook.url && (
                          <a
                            href={openBook.url}
                            target="_blank"
                            rel="noreferrer"
                            className="pressable inline-flex items-center gap-1.5 text-xs font-semibold hover:underline"
                            style={{ color: 'var(--teal)' }}
                          >
                            <span>打开官方数据源主页</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    )}

                    {leftTab === 'flow' && (
                      <div className="space-y-4 animate-panel-enter">
                        <p className="text-xs" style={{ color: 'var(--ink-3)' }}>
                          展示该数据集从原始输入到结构化标注/评测输出的层次关系：
                        </p>
                        <div className="space-y-2.5">
                          {openBook.flowNodes.map((node, i) => (
                            <div key={node.title} className="flex items-center gap-3">
                              <span
                                className="w-6 h-6 rounded-full font-mono-num text-xs font-bold flex items-center justify-center shrink-0"
                                style={{ backgroundColor: 'var(--teal-soft)', color: 'var(--teal)' }}
                              >
                                {i + 1}
                              </span>
                              <div className="flex-1 rounded-xl border px-3.5 py-2.5" style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}>
                                <div className="text-xs font-semibold">{node.title}</div>
                                <div className="text-[11px] mt-0.5" style={{ color: 'var(--ink-3)' }}>{node.sub}</div>
                              </div>
                              {i < openBook.flowNodes.length - 1 && (
                                <ArrowRight className="w-3.5 h-3.5 shrink-0 hidden sm:block" style={{ color: 'var(--ink-4)' }} />
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {leftTab === 'sample' && (
                      <div className="space-y-3 animate-panel-enter">
                        <p className="text-xs" style={{ color: 'var(--ink-3)' }}>
                          单条真实记录结构切片（长文本已截断脱敏，不含受限原著全文）：
                        </p>
                        <pre
                          className="rounded-xl border p-4 text-xs font-mono-num leading-relaxed overflow-x-auto editorial-scroll m-0"
                          style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)', color: 'var(--ink)' }}
                        >
                          {openBook.samplePreview}
                        </pre>
                      </div>
                    )}
                  </div>

                  {/* Left Page Folio Footer */}
                  <div className="pt-4 text-center text-[11px] font-mono-num" style={{ color: 'var(--ink-4)' }}>
                    — 档案页 · {openBook.id} —
                  </div>
                </div>

                {/* RIGHT PAGE: Numbered Expandable Schema Index (matching PoArena right-page numbered entries!) */}
                <div className="p-6 sm:p-8 lg:pl-12 flex flex-col justify-between gap-6">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2 pr-4">
                      <div className="flex items-baseline gap-2">
                        <h2 className="font-editorial text-lg font-semibold">数据结构条目</h2>
                        <span className="font-mono-num text-xs" style={{ color: 'var(--ink-3)' }}>
                          {filteredSchemaFields.length} 项
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          copyText(
                            openBook.schemaFields.map((f, i) => `${i + 1}. ${f.name} (${f.type}, ${f.role}): ${f.desc}`).join('\n'),
                            'right'
                          )
                        }
                        className="pressable inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-[11px] cursor-pointer"
                        style={{ borderColor: 'var(--border)', color: copiedRight ? 'var(--teal)' : 'var(--ink-2)' }}
                      >
                        {copiedRight ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedRight ? '已复制' : '复制全部'}</span>
                      </button>
                    </div>

                    <div className="text-[11px]" style={{ color: 'var(--ink-3)' }}>
                      {openBook.schemaVerified
                        ? `本地实测解析成功 · 格式 ${openBook.formatBadge} · 点击任意条目展开说明`
                        : `依据公开文档整理预期字段 · 拉取落地后自动核对更新`}
                    </div>

                    {/* Numbered Editorial Schema Index List */}
                    <div className="divide-y border-t" style={{ borderColor: 'var(--border)' }}>
                      {filteredSchemaFields.length === 0 ? (
                        <div className="py-8 text-center text-xs" style={{ color: 'var(--ink-3)' }}>
                          没有匹配「{bookSearch}」的字段条目
                        </div>
                      ) : (
                        filteredSchemaFields.map((field, idx) => {
                          const isExpanded = Boolean(expandedFields[field.name]);
                          return (
                            <div key={field.name} className="py-3">
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedFields((prev) => ({ ...prev, [field.name]: !prev[field.name] }))
                                }
                                className="w-full text-left flex items-start gap-3.5 cursor-pointer group"
                              >
                                <span
                                  className="font-mono-num text-xs font-semibold pt-0.5 w-4 shrink-0"
                                  style={{ color: 'var(--ochre)' }}
                                >
                                  {idx + 1}
                                </span>
                                <div className="min-w-0 flex-1 space-y-1">
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <span
                                        className="font-mono-num text-sm font-bold group-hover:underline"
                                        style={{ color: 'var(--ink)' }}
                                      >
                                        {field.name}
                                      </span>
                                      <span
                                        className="font-mono-num text-[10px] px-1.5 py-0.2 rounded"
                                        style={{ backgroundColor: 'var(--surface-2)', color: 'var(--ink-2)' }}
                                      >
                                        {field.type}
                                      </span>
                                    </div>
                                    <span
                                      className="text-[10px] px-2 py-0.5 rounded-full"
                                      style={{ backgroundColor: 'var(--bg)', color: 'var(--ink-3)', border: '1px solid var(--border)' }}
                                    >
                                      {field.role}
                                    </span>
                                  </div>
                                  <p
                                    className={`text-xs italic leading-relaxed ${isExpanded ? '' : 'truncate'}`}
                                    style={{ color: 'var(--ink-3)' }}
                                  >
                                    {field.desc}
                                  </p>
                                  {isExpanded && (
                                    <div
                                      className="mt-2 rounded-lg border px-3 py-2 text-[11px] not-italic animate-panel-enter"
                                      style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)', color: 'var(--ink-2)' }}
                                    >
                                      字段定位：<strong>{field.role}</strong> · 编码类型：<code className="font-mono-num">{field.type}</code> · 所属文件格式：{openBook.formatBadge}
                                    </div>
                                  )}
                                </div>
                              </button>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>

                  {/* Right Page Folio Footer */}
                  <div className="pt-4 text-center text-[11px] font-mono-num" style={{ color: 'var(--ink-4)' }}>
                    — 第 {filteredSchemaFields.length} / {openBook.schemaFields.length} 项字段 —
                  </div>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
