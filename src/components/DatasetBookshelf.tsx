import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Code2,
  ExternalLink,
  Layers,
  X,
} from 'lucide-react';
import type { DatasetItem } from '../types/research';

interface DatasetBookshelfProps {
  datasets: DatasetItem[];
}

export const DatasetBookshelf: React.FC<DatasetBookshelfProps> = ({ datasets }) => {
  const [openBookId, setOpenBookId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const corpora = datasets.filter((d) => d.kind === 'dataset');
  const benchmarks = datasets.filter((d) => d.kind === 'benchmark');
  const orderedBooks = [...corpora, ...benchmarks];

  const openIndex = openBookId ? orderedBooks.findIndex((b) => b.id === openBookId) : -1;
  const openBook = openIndex >= 0 ? orderedBooks[openIndex] : null;
  const hoveredBook = hoveredId ? orderedBooks.find((b) => b.id === hoveredId) : null;

  useEffect(() => {
    if (!openBook) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenBookId(null);
      } else if (e.key === 'ArrowRight') {
        const next = orderedBooks[(openIndex + 1) % orderedBooks.length];
        setOpenBookId(next.id);
      } else if (e.key === 'ArrowLeft') {
        const prev = orderedBooks[(openIndex - 1 + orderedBooks.length) % orderedBooks.length];
        setOpenBookId(prev.id);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openBook, openIndex, orderedBooks]);

  // Spine thickness & natural height rhythm driven by real dataset scaleScore
  const bookGeometry = (book: DatasetItem, idx: number) => {
    const width = Math.round(54 + (book.scaleScore / 100) * 32); // 54px..86px
    const heights = [194, 184, 202, 178, 190, 182];
    const height = heights[idx % heights.length];
    return { width, height };
  };

  const typeBadgeColor = (type: string) => {
    if (type.includes('text')) return { bg: 'var(--navy-soft)', fg: 'var(--navy)' };
    if (type.includes('json') || type.includes('list')) return { bg: 'var(--lilac-soft)', fg: 'var(--lilac)' };
    if (type.includes('enum') || type.includes('bool')) return { bg: 'var(--teal-soft)', fg: 'var(--teal)' };
    return { bg: 'var(--ochre-soft)', fg: 'var(--ochre)' };
  };

  const renderShelf = (title: string, subtitle: string, books: DatasetItem[]) => (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-baseline justify-between gap-2 px-1">
        <div className="flex items-center gap-2">
          <BookOpen className="w-4 h-4" style={{ color: 'var(--teal)' }} />
          <h3 className="font-editorial text-sm font-semibold">{title}</h3>
          <span className="font-mono-num text-[11px]" style={{ color: 'var(--ink-3)' }}>
            ({books.length} 册)
          </span>
        </div>
        <span className="text-[11px]" style={{ color: 'var(--ink-3)' }}>
          {subtitle}
        </span>
      </div>

      {/* Shelf Stage */}
      <div
        className="rounded-2xl border pt-6 pb-3 px-4 sm:px-6 relative overflow-x-auto editorial-scroll"
        style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
      >
        <div className="flex items-end gap-2.5 sm:gap-3.5 min-w-max pb-1">
          {books.map((book, idx) => {
            const { width, height } = bookGeometry(book, idx);
            const isPlanned = book.status === 'planned';
            const isHover = hoveredId === book.id;

            return (
              <button
                key={book.id}
                type="button"
                onClick={() => setOpenBookId(book.id)}
                onMouseEnter={() => setHoveredId(book.id)}
                onMouseLeave={() => setHoveredId((prev) => (prev === book.id ? null : prev))}
                className="group relative flex flex-col justify-between items-center text-center rounded-t-[8px] rounded-b-[3px] cursor-pointer focus-visible:ring-2 select-none shrink-0"
                style={{
                  width: `${width}px`,
                  height: `${height}px`,
                  background: isPlanned
                    ? `linear-gradient(180deg, color-mix(in srgb, ${book.coverColor} 20%, var(--surface)), color-mix(in srgb, ${book.coverColor} 12%, var(--surface-2)))`
                    : `linear-gradient(105deg, color-mix(in srgb, ${book.coverColor} 88%, #ffffff) 0%, ${book.coverColor} 22%, color-mix(in srgb, ${book.coverColor} 80%, #000000) 100%)`,
                  border: isPlanned
                    ? `1.5px dashed color-mix(in srgb, ${book.coverColor} 65%, var(--border-strong))`
                    : '1px solid rgba(255,255,255,0.22)',
                  color: isPlanned ? 'var(--ink)' : '#F8FBFD',
                  boxShadow: isHover
                    ? '0 14px 26px -8px rgba(15, 35, 50, 0.34), inset 3px 0 6px rgba(255,255,255,0.22)'
                    : '0 4px 10px -4px rgba(15, 35, 50, 0.25), inset 2px 0 4px rgba(255,255,255,0.16)',
                  transform: isHover ? 'translateY(-10px) rotate(-1.2deg)' : 'translateY(0) rotate(0deg)',
                  transition: 'transform 190ms cubic-bezier(0.23, 1, 0.32, 1), box-shadow 190ms cubic-bezier(0.23, 1, 0.32, 1)',
                  padding: '10px 6px 8px',
                }}
                aria-label={`翻开 ${book.name}（${book.statusZh} · ${book.scale}）`}
              >
                {/* Cream book-page top edge peek when lifted */}
                <span
                  aria-hidden="true"
                  className="absolute -top-[4px] left-[4px] right-[4px] h-[4px] rounded-t-[3px] transition-opacity"
                  style={{
                    backgroundColor: '#f5f1e6',
                    borderTop: '1px solid rgba(0,0,0,0.12)',
                    opacity: isHover ? 1 : 0,
                  }}
                />

                {/* Top foil band + status dot */}
                <div className="w-full flex flex-col items-center gap-1.5">
                  <div className="w-full flex items-center justify-center gap-1">
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{
                        backgroundColor:
                          book.status === 'linked'
                            ? '#7ef0b5'
                            : book.status === 'partial'
                              ? '#82daf0'
                              : 'var(--ink-4)',
                        boxShadow: isPlanned ? 'none' : '0 0 6px rgba(255,255,255,0.55)',
                      }}
                    />
                  </div>
                  <div
                    className="w-[74%] h-[1.5px] rounded-full"
                    style={{ backgroundColor: isPlanned ? 'var(--border-strong)' : 'rgba(255,255,255,0.34)' }}
                  />
                </div>

                {/* Vertical Book Spine Title */}
                <div className="flex-1 flex items-center justify-center overflow-hidden py-1">
                  <span
                    className="font-editorial text-[12px] font-semibold tracking-wide leading-tight"
                    style={{
                      writingMode: 'vertical-rl',
                      textOrientation: 'mixed',
                      maxHeight: `${height - 64}px`,
                    }}
                  >
                    {book.name}
                  </span>
                </div>

                {/* Bottom spine foil + compact scale label */}
                <div className="w-full flex flex-col items-center gap-1">
                  <div
                    className="w-[74%] h-[1.5px] rounded-full"
                    style={{ backgroundColor: isPlanned ? 'var(--border-strong)' : 'rgba(255,255,255,0.34)' }}
                  />
                  <span
                    className="font-mono-num text-[9px] leading-none truncate w-full opacity-90"
                    title={book.spineTag}
                  >
                    {book.spineTag.split(' · ')[0]}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Architectural Wooden/Stone Shelf Ledge */}
        <div
          className="h-3 rounded-lg mt-0.5 border-t"
          style={{
            background: 'linear-gradient(180deg, var(--surface-2) 0%, var(--surface-sunken) 100%)',
            borderColor: 'var(--border-strong)',
            boxShadow: '0 4px 10px -4px rgba(15, 35, 50, 0.16)',
          }}
        />
      </div>
    </div>
  );

  return (
    <div className="space-y-5">
      {/* Hover Live Preview Strip */}
      <div
        className="rounded-xl px-3.5 py-2 text-xs flex flex-wrap items-center justify-between gap-2 border"
        style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
      >
        {hoveredBook ? (
          <>
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-mono-num font-bold shrink-0" style={{ color: 'var(--teal)' }}>
                📖 {hoveredBook.id}
              </span>
              <span className="font-semibold truncate">{hoveredBook.name}</span>
              <span className="hidden sm:inline truncate" style={{ color: 'var(--ink-3)' }}>
                · {hoveredBook.formatBadge} · {hoveredBook.scale}
              </span>
            </div>
            <span className="font-mono-num text-[11px] shrink-0" style={{ color: 'var(--teal)' }}>
              点击翻开查看数据结构 →
            </span>
          </>
        ) : (
          <div className="flex flex-wrap items-center justify-between w-full gap-2">
            <span style={{ color: 'var(--ink-3)' }}>
              书脊厚度代表数据规模 · 实色精装 = 本地已落地 · 虚线浅装 = 候选待拉取 · 点击任意藏书翻开双页视图
            </span>
            <span className="font-mono-num text-[11px]" style={{ color: 'var(--ink-3)' }}>
              共 {datasets.length} 册（7 册已核查本地结构）
            </span>
          </div>
        )}
      </div>

      {/* Upper Shelf: Corpora */}
      {renderShelf('第一层 · 真实情节语料库（Data Corpora）', '宽度映射语料体量，支持按作品级去重核查', corpora)}

      {/* Lower Shelf: Benchmarks */}
      {renderShelf('第二层 · 情节评测基准（Evaluation Benchmarks）', '涵盖人工偏好、故事弧真值、叙事树与长故事报错', benchmarks)}

      {/* 📖 Open Two-Page Hardcover Book Modal (portaled to body for true full-viewport centering) */}
      {openBook &&
        createPortal(
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
          style={{ backgroundColor: 'rgba(12, 22, 32, 0.56)', backdropFilter: 'blur(5px)' }}
          onClick={() => setOpenBookId(null)}
          role="dialog"
          aria-modal="true"
          aria-label={`翻开查看 ${openBook.name} 数据介绍与结构`}
        >
          <div
            className="w-full max-w-5xl max-h-[88vh] flex flex-col rounded-[22px] border overflow-hidden animate-modal-in relative"
            style={{
              backgroundColor: 'var(--surface)',
              borderColor: 'var(--border-strong)',
              boxShadow: '0 28px 80px rgba(8, 18, 28, 0.42)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Book Top Ribbon Bar */}
            <div
              className="px-4 sm:px-6 py-3 border-b flex items-center justify-between gap-2 sm:gap-3 shrink-0"
              style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-2.5 h-6 rounded-sm shrink-0"
                  style={{ backgroundColor: openBook.coverColor }}
                />
                <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                  <span className="font-mono-num text-xs font-bold whitespace-nowrap" style={{ color: 'var(--teal)' }}>
                    {openBook.id}
                  </span>
                  <span className="hidden xs:inline-block sm:inline-block text-[11px] px-2 py-0.5 rounded-full font-medium whitespace-nowrap shrink-0" style={{ backgroundColor: 'var(--surface-2)', color: 'var(--ink-2)' }}>
                    {openBook.statusZh}
                  </span>
                  <span
                    className="hidden md:inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full whitespace-nowrap shrink-0"
                    style={{
                      backgroundColor: openBook.schemaVerified ? 'var(--teal-soft)' : 'var(--ochre-soft)',
                      color: openBook.schemaVerified ? 'var(--teal)' : 'var(--ochre)',
                    }}
                  >
                    {openBook.schemaVerified ? <CheckCircle2 className="w-3 h-3" /> : <AlertTriangle className="w-3 h-3" />}
                    <span>{openBook.schemaVerified ? '本地实测字段' : '预期结构 · 待拉取'}</span>
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const prev = orderedBooks[(openIndex - 1 + orderedBooks.length) % orderedBooks.length];
                    setOpenBookId(prev.id);
                  }}
                  className="pressable inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-xs cursor-pointer"
                  style={{ borderColor: 'var(--border)', color: 'var(--ink-2)', backgroundColor: 'var(--surface)' }}
                  title="上一册 (←)"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">上一册</span>
                </button>
                <span className="font-mono-num text-[11px] px-1.5" style={{ color: 'var(--ink-3)' }}>
                  {openIndex + 1}/{orderedBooks.length}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const next = orderedBooks[(openIndex + 1) % orderedBooks.length];
                    setOpenBookId(next.id);
                  }}
                  className="pressable inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-xs cursor-pointer"
                  style={{ borderColor: 'var(--border)', color: 'var(--ink-2)', backgroundColor: 'var(--surface)' }}
                  title="下一册 (→)"
                >
                  <span className="hidden sm:inline">下一册</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setOpenBookId(null)}
                  className="pressable p-1.5 ml-1 rounded-full border cursor-pointer"
                  style={{ borderColor: 'var(--border)', color: 'var(--ink-2)', backgroundColor: 'var(--surface)' }}
                  aria-label="合上书本"
                  title="合上书本 (Esc)"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Two-Page Open Spread Body */}
            <div className="flex-1 overflow-y-auto editorial-scroll grid grid-cols-1 lg:grid-cols-2 relative">
              {/* Subtle center book-binding spine shadow on desktop */}
              <div
                aria-hidden="true"
                className="hidden lg:block pointer-events-none absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-8 z-10"
                style={{
                  background:
                    'linear-gradient(90deg, rgba(15,35,50,0) 0%, rgba(15,35,50,0.06) 45%, rgba(15,35,50,0.11) 50%, rgba(15,35,50,0.05) 55%, rgba(15,35,50,0) 100%)',
                }}
              />

              {/* LEFT PAGE: Title Page, Visual Split/Composition Bars & Provenance Notes */}
              <div className="p-5 sm:p-7 lg:pr-9 space-y-5 border-b lg:border-b-0 lg:border-r" style={{ borderColor: 'var(--border)' }}>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono-num" style={{ color: 'var(--ink-3)' }}>
                    <span>PAGE I · 档案扉页与构成说明</span>
                    <span>许可：{openBook.license}</span>
                  </div>
                  <h2 className="font-editorial text-2xl font-semibold tracking-tight">{openBook.name}</h2>
                  <p className="text-xs leading-relaxed" style={{ color: 'var(--ink-2)' }}>
                    {openBook.usage}
                  </p>
                </div>

                {/* 3 Key Metric Tiles */}
                <div className="grid grid-cols-3 gap-2.5">
                  {openBook.metrics.map((m) => (
                    <div
                      key={m.label}
                      className="rounded-xl border p-3"
                      style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
                    >
                      <div className="text-[10px]" style={{ color: 'var(--ink-3)' }}>{m.label}</div>
                      <div className="font-mono-num text-base font-bold mt-0.5 truncate" style={{ color: 'var(--ink)' }}>
                        {m.value}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Visual Split / Composition Stacked Bar */}
                <div className="rounded-2xl border p-4 space-y-2.5" style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold">切分与组成可视化</span>
                    <span className="font-mono-num text-[11px]" style={{ color: 'var(--ink-3)' }}>
                      {openBook.scale}
                    </span>
                  </div>

                  <div className="h-3.5 rounded-full overflow-hidden flex border" style={{ borderColor: 'var(--border)' }}>
                    {openBook.splits.map((sp) => (
                      <div
                        key={sp.label}
                        style={{ width: `${sp.pct}%`, backgroundColor: sp.color }}
                        title={`${sp.label}: ${sp.value.toLocaleString()} (${sp.pct}%)`}
                      />
                    ))}
                  </div>

                  <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-[11px]">
                    {openBook.splits.map((sp) => (
                      <span key={sp.label} className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-sm inline-block" style={{ backgroundColor: sp.color }} />
                        <span style={{ color: 'var(--ink-2)' }}>{sp.label}</span>
                        <span className="font-mono-num font-semibold" style={{ color: 'var(--ink)' }}>
                          {sp.pct}%
                        </span>
                      </span>
                    ))}
                  </div>
                </div>

                {/* Caveat / Quality Audit Note */}
                <div
                  className="rounded-2xl p-3.5 text-xs leading-relaxed flex items-start gap-2.5"
                  style={{ backgroundColor: 'var(--ochre-soft)', color: 'var(--ochre)' }}
                >
                  <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                  <div>
                    <strong className="block mb-0.5">质检与防污染注意点</strong>
                    <span style={{ color: 'var(--ink-2)' }}>{openBook.caveat}</span>
                  </div>
                </div>

                {openBook.url && (
                  <div className="pt-1">
                    <a
                      href={openBook.url}
                      target="_blank"
                      rel="noreferrer"
                      className="pressable inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold"
                      style={{ backgroundColor: openBook.coverColor, color: '#FFFFFF' }}
                    >
                      <span>访问官方数据源主页</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                )}
              </div>

              {/* RIGHT PAGE: Visual Data Flow Diagram + Typed Field Schema + Sample Structure Preview */}
              <div className="p-5 sm:p-7 lg:pl-9 space-y-5">
                <div className="flex items-center justify-between gap-2 text-[11px] font-mono-num" style={{ color: 'var(--ink-3)' }}>
                  <span>PAGE II · 数据结构可视化</span>
                  <span
                    className="px-2 py-0.5 rounded-full"
                    style={{ backgroundColor: 'var(--surface-2)', color: 'var(--ink-2)' }}
                  >
                    {openBook.formatBadge}
                  </span>
                </div>

                {/* 1. Visual Data Flow / Hierarchy Diagram */}
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--ink-2)' }}>
                    <Layers className="w-3.5 h-3.5" style={{ color: 'var(--teal)' }} />
                    <span>数据组织流向图</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {openBook.flowNodes.map((node, i) => (
                      <React.Fragment key={node.title}>
                        <div
                          className="flex-1 min-w-[110px] rounded-xl border px-2.5 py-2"
                          style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
                        >
                          <div className="text-[11px] font-semibold leading-tight" style={{ color: 'var(--ink)' }}>
                            {node.title}
                          </div>
                          <div className="text-[10px] mt-0.5 leading-tight" style={{ color: 'var(--ink-3)' }}>
                            {node.sub}
                          </div>
                        </div>
                        {i < openBook.flowNodes.length - 1 && (
                          <ArrowRight className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--teal)' }} />
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                </div>

                {/* 2. Typed Schema Field Map */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold" style={{ color: 'var(--ink-2)' }}>
                      核心字段 Schema 图谱
                    </span>
                    <span className="font-mono-num text-[10px]" style={{ color: 'var(--ink-3)' }}>
                      {openBook.schemaFields.length} 个关键字段
                    </span>
                  </div>
                  <div className="rounded-2xl border divide-y overflow-hidden" style={{ borderColor: 'var(--border)' }}>
                    {openBook.schemaFields.map((f) => {
                      const tb = typeBadgeColor(f.type);
                      return (
                        <div
                          key={f.name}
                          className="px-3 py-2 flex items-start justify-between gap-2 text-xs"
                          style={{ backgroundColor: 'var(--bg)' }}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <code className="font-mono-num font-bold text-[11px]" style={{ color: 'var(--ink)' }}>
                                {f.name}
                              </code>
                              <span
                                className="font-mono-num text-[10px] px-1.5 py-0.2 rounded"
                                style={{ backgroundColor: tb.bg, color: tb.fg }}
                              >
                                {f.type}
                              </span>
                            </div>
                            <div className="text-[11px] mt-0.5 leading-snug" style={{ color: 'var(--ink-3)' }}>
                              {f.desc}
                            </div>
                          </div>
                          <span
                            className="text-[10px] px-1.5 py-0.5 rounded-full shrink-0 font-medium"
                            style={{ backgroundColor: 'var(--surface)', color: 'var(--ink-2)', border: '1px solid var(--border)' }}
                          >
                            {f.role}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 3. Real Record Structure Preview */}
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--ink-2)' }}>
                    <Code2 className="w-3.5 h-3.5" style={{ color: 'var(--navy)' }} />
                    <span>单条结构切片样例（已截断脱敏）</span>
                  </div>
                  <pre
                    className="rounded-xl border p-3 text-[11px] font-mono-num leading-relaxed overflow-x-auto editorial-scroll m-0"
                    style={{
                      backgroundColor: 'var(--surface-sunken)',
                      borderColor: 'var(--border)',
                      color: 'var(--ink)',
                    }}
                  >
                    {openBook.samplePreview}
                  </pre>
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
