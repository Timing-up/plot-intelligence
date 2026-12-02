import React, { useMemo, useState } from 'react';
import { AlertOctagon, BookMarked, Database, ExternalLink, Filter, Search, Sparkles } from 'lucide-react';
import type { DatasetItem, PaperItem, ResearchData, ResearchGap } from '../types/research';
import { OverlapHeatmap } from './OverlapHeatmap';

interface AssetLibraryProps {
  datasets: DatasetItem[];
  papers: PaperItem[];
  gaps: ResearchGap[];
  overlapMatrix: ResearchData['overlapMatrix'];
  blindMode: boolean;
  initialQuery?: string;
}

type AssetView = 'data_bench' | 'papers';

export const AssetLibrary: React.FC<AssetLibraryProps> = ({
  datasets,
  papers,
  gaps,
  overlapMatrix,
  blindMode,
  initialQuery = '',
}) => {
  const [view, setView] = useState<AssetView>(() =>
    initialQuery.startsWith('P:') ? 'papers' : 'data_bench'
  );
  const [query, setQuery] = useState(initialQuery);
  const [kindFilter, setKindFilter] = useState<'all' | 'dataset' | 'benchmark'>('all');
  const [onlyDeepRead, setOnlyDeepRead] = useState(false);

  const filteredData = useMemo(() => {
    const q = query.trim().toLowerCase();
    return datasets.filter((d) => {
      if (kindFilter !== 'all' && d.kind !== kindFilter) return false;
      if (!q) return true;
      return (
        d.name.toLowerCase().includes(q) ||
        d.id.toLowerCase().includes(q) ||
        d.usage.toLowerCase().includes(q) ||
        d.caveat.toLowerCase().includes(q)
      );
    });
  }, [datasets, kindFilter, query]);

  const filteredPapers = useMemo(() => {
    const q = query.trim().toLowerCase();
    return papers.filter((p) => {
      if (onlyDeepRead && !p.deepRead) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        p.authorYear.toLowerCase().includes(q) ||
        p.summaryZh.toLowerCase().includes(q) ||
        p.group.toLowerCase().includes(q)
      );
    });
  }, [papers, onlyDeepRead, query]);

  const statusPill = (status: DatasetItem['status']) => {
    if (status === 'linked') return { bg: 'var(--teal-soft)', fg: 'var(--teal)' };
    if (status === 'partial') return { bg: 'var(--navy-soft)', fg: 'var(--navy)' };
    return { bg: 'var(--surface-2)', fg: 'var(--ink-3)' };
  };

  return (
    <div className="space-y-6 animate-panel-enter">
      {/* Top Sub-switcher & Search */}
      <section className="manuscript-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--navy)' }}>
              跨资产台账 · 同步自 link.md 与 paper/index.md
            </span>
            <h2 className="font-editorial text-xl font-bold mt-0.5">
              数据集、评测基准与 25 篇核心文献全景库
            </h2>
          </div>

          <div
            className="inline-flex rounded-lg border p-0.5 text-xs self-start"
            style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
            role="tablist"
          >
            <button
              type="button"
              role="tab"
              aria-selected={view === 'data_bench'}
              onClick={() => setView('data_bench')}
              className="pressable inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium cursor-pointer"
              style={{
                backgroundColor: view === 'data_bench' ? 'var(--surface)' : 'transparent',
                color: view === 'data_bench' ? 'var(--ink)' : 'var(--ink-3)',
                boxShadow: view === 'data_bench' ? 'var(--shadow-hair)' : 'none',
              }}
            >
              <Database className="w-3.5 h-3.5" />
              <span>数据集与评测 ({datasets.length})</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={view === 'papers'}
              onClick={() => setView('papers')}
              className="pressable inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium cursor-pointer"
              style={{
                backgroundColor: view === 'papers' ? 'var(--surface)' : 'transparent',
                color: view === 'papers' ? 'var(--ink)' : 'var(--ink-3)',
                boxShadow: view === 'papers' ? 'var(--shadow-hair)' : 'none',
              }}
            >
              <BookMarked className="w-3.5 h-3.5" />
              <span>文献与防撞车 ({papers.length})</span>
            </button>
          </div>
        </div>

        {/* Search & Filter Row */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div
            className="flex-1 min-w-[220px] flex items-center gap-2 px-3 py-2 rounded-lg border text-xs"
            style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
          >
            <Search className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--ink-3)' }} />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={view === 'data_bench' ? '筛选数据集或评测集名称、用途、坑点…' : '筛选论文标题、作者年份、方法或防撞车记录…'}
              className="flex-1 bg-transparent outline-none"
              style={{ color: 'var(--ink)' }}
            />
          </div>

          {view === 'data_bench' ? (
            <div className="flex items-center gap-1.5 text-xs">
              {(
                [
                  { id: 'all', label: '全部' },
                  { id: 'dataset', label: '语料数据集 (6)' },
                  { id: 'benchmark', label: '评测基准 (5)' },
                ] as const
              ).map((k) => (
                <button
                  key={k.id}
                  type="button"
                  onClick={() => setKindFilter(k.id)}
                  className="pressable px-2.5 py-1.5 rounded-lg border font-medium cursor-pointer"
                  style={{
                    backgroundColor: kindFilter === k.id ? 'var(--navy-soft)' : 'var(--bg)',
                    borderColor: kindFilter === k.id ? 'var(--navy)' : 'var(--border)',
                    color: kindFilter === k.id ? 'var(--navy)' : 'var(--ink-2)',
                  }}
                >
                  {k.label}
                </button>
              ))}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setOnlyDeepRead((v) => !v)}
              className="pressable inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer"
              style={{
                backgroundColor: onlyDeepRead ? 'var(--vermilion-soft)' : 'var(--bg)',
                borderColor: onlyDeepRead ? 'var(--vermilion)' : 'var(--border)',
                color: onlyDeepRead ? 'var(--vermilion)' : 'var(--ink-2)',
              }}
            >
              <Filter className="w-3.5 h-3.5" />
              <span>仅看 10 篇精读对比</span>
            </button>
          )}
        </div>

        {/* Content Grid */}
        {view === 'data_bench' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            {filteredData.map((d) => {
              const st = statusPill(d.status);
              return (
                <article
                  key={d.id}
                  className="rounded-xl border p-4 flex flex-col justify-between gap-3"
                  style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono-num text-[11px] font-bold" style={{ color: 'var(--navy)' }}>
                            {d.id}
                          </span>
                          <span
                            className="text-[10px] px-2 py-0.5 rounded-full font-medium"
                            style={{ backgroundColor: st.bg, color: st.fg }}
                          >
                            {d.statusZh}
                          </span>
                          <span
                            className="text-[10px] px-1.5 py-0.5 rounded border"
                            style={{ borderColor: 'var(--border)', color: 'var(--ink-3)' }}
                          >
                            {d.kind === 'dataset' ? '语料库' : '评测集'}
                          </span>
                        </div>
                        <h3 className="font-editorial text-base font-bold mt-1">{d.name}</h3>
                      </div>
                      {d.url && (
                        <a
                          href={d.url}
                          target="_blank"
                          rel="noreferrer"
                          className="p-1.5 rounded-md border hover:opacity-80 shrink-0"
                          style={{ borderColor: 'var(--border)', color: 'var(--ink-3)' }}
                          aria-label={`打开 ${d.name} 外部链接`}
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-num" style={{ color: 'var(--ink-3)' }}>
                      <span>规模：{d.scale}</span>
                      <span>许可：{d.license}</span>
                    </div>

                    {/* Visual relative scale bar */}
                    <div className="h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--surface-2)' }}>
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${d.scaleScore}%`,
                          backgroundColor: d.kind === 'dataset' ? 'var(--navy)' : 'var(--teal)',
                        }}
                      />
                    </div>

                    <p className="text-xs leading-relaxed" style={{ color: 'var(--ink-2)' }}>
                      {d.usage}
                    </p>
                  </div>

                  <div
                    className="rounded-lg px-3 py-2 text-[11px] leading-relaxed border"
                    style={{
                      backgroundColor: 'var(--surface)',
                      borderColor: 'var(--border)',
                      color: 'var(--ink-3)',
                    }}
                  >
                    <strong style={{ color: 'var(--ochre)' }}>质检注意点：</strong>
                    {d.caveat}
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="space-y-5 pt-2">
            {/* Three Real Research Gaps */}
            {!blindMode && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {gaps.map((g) => (
                  <div
                    key={g.id}
                    className="rounded-xl border p-3.5 space-y-1.5"
                    style={{ backgroundColor: 'var(--teal-soft)', borderColor: 'color-mix(in srgb, var(--teal) 35%, transparent)' }}
                  >
                    <div className="flex items-center justify-between text-[11px] font-mono-num">
                      <span className="font-bold inline-flex items-center gap-1" style={{ color: 'var(--teal)' }}>
                        <Sparkles className="w-3 h-3" />
                        {g.id} · 真实研究空白
                      </span>
                      <span style={{ color: 'var(--teal)' }}>{g.linkedRoute}</span>
                    </div>
                    <div className="font-semibold text-xs leading-snug" style={{ color: 'var(--ink)' }}>
                      {g.title}
                    </div>
                    <p className="text-[11px] leading-relaxed" style={{ color: 'var(--ink-2)' }}>
                      {g.evidence}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {/* Papers Table / List */}
            <div className="space-y-2.5">
              {filteredPapers.map((p) => (
                <article
                  key={p.id}
                  className="rounded-xl border p-4 flex flex-col gap-2"
                  style={{
                    backgroundColor: 'var(--bg)',
                    borderColor: p.crowdedWarning ? 'color-mix(in srgb, var(--vermilion) 45%, var(--border))' : 'var(--border)',
                  }}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-[11px]">
                        <span className="font-mono-num font-bold" style={{ color: 'var(--navy)' }}>
                          {p.id}
                        </span>
                        <span className="font-mono-num" style={{ color: 'var(--ink-3)' }}>
                          {p.authorYear}
                        </span>
                        <span
                          className="px-2 py-0.5 rounded-full"
                          style={{ backgroundColor: 'var(--surface-2)', color: 'var(--ink-3)' }}
                        >
                          {p.group}
                        </span>
                        {p.deepRead && (
                          <span
                            className="px-2 py-0.5 rounded-full font-medium"
                            style={{ backgroundColor: 'var(--teal-soft)', color: 'var(--teal)' }}
                          >
                            已全文精读
                          </span>
                        )}
                      </div>
                      <h3 className="font-semibold text-sm leading-snug">{p.title}</h3>
                    </div>

                    {p.url && (
                      <a
                        href={p.url}
                        target="_blank"
                        rel="noreferrer"
                        className="pressable inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-md border shrink-0"
                        style={{ borderColor: 'var(--border)', color: 'var(--ink-2)', backgroundColor: 'var(--surface)' }}
                      >
                        <span>原文</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>

                  {p.summaryZh && (
                    <p className="text-xs leading-relaxed" style={{ color: 'var(--ink-2)' }}>
                      {p.summaryZh}
                    </p>
                  )}

                  {p.crowdedWarning && (
                    <div
                      className="rounded-lg px-3 py-1.5 text-xs flex items-center gap-2 font-medium"
                      style={{ backgroundColor: 'var(--vermilion-soft)', color: 'var(--vermilion)' }}
                    >
                      <AlertOctagon className="w-3.5 h-3.5 shrink-0" />
                      <span>防撞车提醒 · {p.crowdedWarning}</span>
                    </div>
                  )}
                </article>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Heatmap ④: Cross-Corpus Overlap Matrix */}
      <OverlapHeatmap matrix={overlapMatrix} />
    </div>
  );
};
