import React, { useEffect, useMemo, useState } from 'react';
import { AlertOctagon, BookMarked, Database, ExternalLink, Search, Sparkles, X } from 'lucide-react';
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

type AssetView = 'papers' | 'data_bench';
type DrawerItem = { kind: 'paper'; item: PaperItem } | { kind: 'dataset'; item: DatasetItem };

export const AssetLibrary: React.FC<AssetLibraryProps> = ({
  datasets,
  papers,
  gaps,
  overlapMatrix,
  blindMode,
  initialQuery = '',
}) => {
  const [view, setView] = useState<AssetView>(() =>
    initialQuery && !initialQuery.startsWith('P:') ? 'data_bench' : 'papers'
  );
  const [query, setQuery] = useState(initialQuery);
  const [onlyDeepRead, setOnlyDeepRead] = useState(false);
  const [hoveredPaper, setHoveredPaper] = useState<PaperItem | null>(null);
  const [drawer, setDrawer] = useState<DrawerItem | null>(null);

  useEffect(() => {
    if (!drawer) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawer(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawer]);

  const groups = useMemo(() => {
    const uniq = Array.from(new Set(papers.map((p) => p.group)));
    return uniq;
  }, [papers]);

  const filteredPapers = useMemo(() => {
    const q = query.trim().toLowerCase();
    return papers.filter((p) => {
      if (onlyDeepRead && !p.deepRead) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        p.authorYear.toLowerCase().includes(q) ||
        p.summaryZh.toLowerCase().includes(q)
      );
    });
  }, [papers, onlyDeepRead, query]);

  const filteredData = useMemo(() => {
    const q = query.trim().toLowerCase();
    return datasets.filter((d) => {
      if (!q) return true;
      return (
        d.name.toLowerCase().includes(q) ||
        d.id.toLowerCase().includes(q) ||
        d.usage.toLowerCase().includes(q)
      );
    });
  }, [datasets, query]);

  // Star-Map SVG layout (Year 2018..2026 on X, 4 Research Groups on Y)
  const mapW = 800;
  const mapH = 264;
  const padL = 148;
  const padR = 96;
  const padT = 28;
  const padB = 34;

  // Hand-tuned clean placement offsets for the dense 2026 crowded-track cluster so zero labels overlap
  const crowdedPlacements: Record<
    string,
    { dx: number; dy: number; label: string; lx: number; ly: number; anchor: 'start' | 'middle' | 'end' }
  > = {
    'P:plotter': { dx: -26, dy: -14, label: 'PLOTTER', lx: -10, ly: -11, anchor: 'end' },
    'P:plottwist': { dx: 14, dy: -16, label: 'PlotTwist', lx: 11, ly: -10, anchor: 'start' },
    'P:polaris': { dx: -22, dy: 15, label: 'POLARIS', lx: -11, ly: 14, anchor: 'end' },
    'P:narrative_state_tracking': { dx: 18, dy: 14, label: 'NSTAgent', lx: 11, ly: 14, anchor: 'start' },
  };

  const mapYearX = (p: PaperItem, jitterIdx: number) => {
    const y = Math.max(2018, Math.min(2026, p.year || 2025));
    const base = padL + ((y - 2018) / 8) * (mapW - padL - padR);
    if (crowdedPlacements[p.id]) {
      return base + crowdedPlacements[p.id].dx;
    }
    const offset = ((jitterIdx % 5) - 2) * 9;
    return Math.max(padL + 10, Math.min(mapW - padR - 6, base + offset));
  };

  const mapGroupY = (p: PaperItem, jitterIdx: number) => {
    const gi = Math.max(0, groups.indexOf(p.group));
    const rowH = (mapH - padT - padB) / Math.max(groups.length, 1);
    const center = padT + gi * rowH + rowH / 2;
    if (crowdedPlacements[p.id]) {
      return center + crowdedPlacements[p.id].dy;
    }
    const dy = ((jitterIdx % 3) - 1) * 9;
    return center + dy;
  };

  const shortGroupLabel = (g: string) =>
    g.length > 10 ? g.slice(0, 10) + '…' : g;

  const statusDotColor = (s: DatasetItem['status']) =>
    s === 'linked' ? 'var(--teal)' : s === 'partial' ? 'var(--navy)' : 'var(--ink-4)';

  return (
    <div className="space-y-5 animate-panel-enter">
      {/* Top Bar */}
      <section className="manuscript-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-editorial text-lg font-semibold">资产全景星图与语料台账</h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--ink-3)' }}>
              点击任意星点或语料卡片，从右侧抽屉展开完整细节与防撞车说明
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div
              className="inline-flex rounded-full border p-0.5 text-xs"
              style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
              role="tablist"
            >
              <button
                type="button"
                role="tab"
                aria-selected={view === 'papers'}
                onClick={() => setView('papers')}
                className="pressable inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-medium cursor-pointer"
                style={{
                  backgroundColor: view === 'papers' ? 'var(--surface)' : 'transparent',
                  color: view === 'papers' ? 'var(--ink)' : 'var(--ink-3)',
                  boxShadow: view === 'papers' ? 'var(--shadow-hair)' : 'none',
                }}
              >
                <BookMarked className="w-3.5 h-3.5" />
                <span>文献星图 ({papers.length})</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={view === 'data_bench'}
                onClick={() => setView('data_bench')}
                className="pressable inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-medium cursor-pointer"
                style={{
                  backgroundColor: view === 'data_bench' ? 'var(--surface)' : 'transparent',
                  color: view === 'data_bench' ? 'var(--ink)' : 'var(--ink-3)',
                  boxShadow: view === 'data_bench' ? 'var(--shadow-hair)' : 'none',
                }}
              >
                <Database className="w-3.5 h-3.5" />
                <span>语料与评测 ({datasets.length})</span>
              </button>
            </div>
          </div>
        </div>

        {/* Search & Filter */}
        <div className="flex flex-wrap items-center gap-2">
          <div
            className="flex-1 min-w-[200px] flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs"
            style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
          >
            <Search className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--ink-3)' }} />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={view === 'papers' ? '快速过滤 25 篇文献…' : '过滤数据集或评测基准…'}
              className="flex-1 bg-transparent outline-none"
              style={{ color: 'var(--ink)' }}
            />
          </div>
          {view === 'papers' && (
            <button
              type="button"
              onClick={() => setOnlyDeepRead((v) => !v)}
              className="pressable px-3 py-1.5 rounded-full border text-xs font-medium cursor-pointer"
              style={{
                backgroundColor: onlyDeepRead ? 'var(--teal-soft)' : 'var(--bg)',
                borderColor: onlyDeepRead ? 'var(--teal)' : 'var(--border)',
                color: onlyDeepRead ? 'var(--teal)' : 'var(--ink-2)',
              }}
            >
              只看 10 篇精读
            </button>
          )}
        </div>

        {view === 'papers' ? (
          <div className="space-y-4">
            {/* Visual Literature Star-Map (Year × Research Track) */}
            <div className="rounded-2xl border p-4 space-y-2" style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="font-semibold" style={{ color: 'var(--ink-2)' }}>
                  2018–2026 叙事与情节研究坐标图
                </span>
                <div className="flex flex-wrap items-center gap-3" style={{ color: 'var(--ink-3)' }}>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full border-2 inline-block" style={{ borderColor: 'var(--vermilion)', backgroundColor: 'var(--vermilion-soft)' }} />
                    防撞车预警 (4)
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: 'var(--teal)' }} />
                    已精读 (10)
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full border inline-block" style={{ borderColor: 'var(--navy)', backgroundColor: 'var(--surface)' }} />
                    文库收录
                  </span>
                </div>
              </div>

              <div className="w-full overflow-x-auto">
                <svg viewBox={`0 0 ${mapW} ${mapH}`} className="w-full min-w-[600px] h-auto" role="img" aria-label="25篇文献年份与方向分布星图">
                  {/* Horizontal track bands */}
                  {groups.map((g, gi) => {
                    const rowH = (mapH - padT - padB) / groups.length;
                    const y = padT + gi * rowH;
                    return (
                      <g key={g}>
                        <line x1={padL} y1={y + rowH / 2} x2={mapW - padR} y2={y + rowH / 2} stroke="var(--border)" strokeDasharray="2 3" />
                        <text x={padL - 12} y={y + rowH / 2 + 4} textAnchor="end" fontSize="11" fill="var(--ink-2)" fontWeight="500">
                          {shortGroupLabel(g)}
                        </text>
                      </g>
                    );
                  })}

                  {/* Year vertical ticks */}
                  {[2018, 2020, 2022, 2024, 2025, 2026].map((yr) => {
                    const x = padL + ((yr - 2018) / 8) * (mapW - padL - padR);
                    return (
                      <g key={yr}>
                        <line x1={x} y1={padT} x2={x} y2={mapH - padB} stroke="var(--border)" strokeOpacity="0.6" />
                        <text x={x} y={mapH - 12} textAnchor="middle" fontSize="10" fill="var(--ink-3)" className="font-mono-num">
                          {yr}
                        </text>
                      </g>
                    );
                  })}

                  {/* Paper nodes */}
                  {filteredPapers.map((p, idx) => {
                    const cx = mapYearX(p, idx);
                    const cy = mapGroupY(p, idx);
                    const isWarn = Boolean(p.crowdedWarning);
                    const isHover = hoveredPaper?.id === p.id;
                    const r = isWarn ? 7 : p.deepRead ? 5.8 : 4.5;
                    const cp = crowdedPlacements[p.id];

                    return (
                      <g
                        key={p.id}
                        className="cursor-pointer"
                        onMouseEnter={() => setHoveredPaper(p)}
                        onClick={() => setDrawer({ kind: 'paper', item: p })}
                      >
                        {isWarn && (
                          <circle cx={cx} cy={cy} r={r + 3.2} fill="var(--vermilion-soft)" stroke="var(--vermilion)" strokeWidth="1.2" />
                        )}
                        <circle
                          cx={cx}
                          cy={cy}
                          r={isHover ? r + 1.5 : r}
                          fill={isWarn ? 'var(--vermilion)' : p.deepRead ? 'var(--teal)' : 'var(--surface)'}
                          stroke={isWarn ? 'var(--surface)' : p.deepRead ? 'var(--surface)' : 'var(--navy)'}
                          strokeWidth="1.6"
                        />
                        {(cp || isHover) && (
                          <text
                            x={cx + (cp ? cp.lx : 0)}
                            y={cy + (cp ? cp.ly : -r - 7)}
                            textAnchor={cp ? cp.anchor : 'middle'}
                            fontSize="9.5"
                            fontWeight="600"
                            fill={isWarn ? 'var(--vermilion)' : 'var(--ink)'}
                          >
                            {cp ? cp.label : p.id.replace('P:', '')}
                          </text>
                        )}
                      </g>
                    );
                  })}
                </svg>
              </div>

              {/* Hover preview strip */}
              <div className="pt-2 border-t flex items-center justify-between gap-2 text-xs min-h-[28px]" style={{ borderColor: 'var(--border)' }}>
                {hoveredPaper ? (
                  <>
                    <span className="truncate font-medium">
                      <span className="font-mono-num mr-1.5" style={{ color: 'var(--teal)' }}>{hoveredPaper.id}</span>
                      {hoveredPaper.title}
                    </span>
                    <span className="font-mono-num text-[11px] shrink-0" style={{ color: 'var(--ink-3)' }}>
                      点击展开详情 →
                    </span>
                  </>
                ) : (
                  <span style={{ color: 'var(--ink-3)' }}>悬停星点预览标题 · 点击任意论文打开右侧详情抽屉</span>
                )}
              </div>
            </div>

            {/* Compact 3 Research Gaps Strip */}
            {!blindMode && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                {gaps.map((g) => (
                  <div
                    key={g.id}
                    className="rounded-xl border px-3.5 py-2.5 flex items-start gap-2 text-xs"
                    style={{ backgroundColor: 'var(--teal-soft)', borderColor: 'color-mix(in srgb, var(--teal) 30%, transparent)' }}
                    title={g.evidence}
                  >
                    <Sparkles className="w-3.5 h-3.5 mt-0.5 shrink-0" style={{ color: 'var(--teal)' }} />
                    <div className="min-w-0">
                      <div className="font-semibold truncate">{g.title}</div>
                      <div className="font-mono-num text-[10px] mt-0.5" style={{ color: 'var(--teal)' }}>
                        {g.id} · 对应 {g.linkedRoute}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Ultra-compact Paper Pill Index (click to open drawer) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {filteredPapers.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setDrawer({ kind: 'paper', item: p })}
                  className="pressable rounded-xl border px-3 py-2 text-left flex items-center justify-between gap-2 cursor-pointer hover:border-[var(--border-strong)]"
                  style={{
                    backgroundColor: 'var(--bg)',
                    borderColor: p.crowdedWarning ? 'color-mix(in srgb, var(--vermilion) 40%, var(--border))' : 'var(--border)',
                  }}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-[10px] font-mono-num">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: p.crowdedWarning ? 'var(--vermilion)' : p.deepRead ? 'var(--teal)' : 'var(--ink-4)' }}
                      />
                      <span style={{ color: 'var(--ink-3)' }}>{p.authorYear}</span>
                    </div>
                    <div className="text-xs font-medium truncate mt-0.5">{p.title}</div>
                  </div>
                  {p.crowdedWarning && <AlertOctagon className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--vermilion)' }} />}
                </button>
              ))}
            </div>
          </div>
        ) : (
          /* Compact 3-Column Visual Scale Dataset & Benchmark Tiles */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredData.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setDrawer({ kind: 'dataset', item: d })}
                className="pressable rounded-2xl border p-3.5 text-left space-y-2.5 cursor-pointer hover:border-[var(--border-strong)]"
                style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: statusDotColor(d.status) }} />
                    <span className="font-semibold text-sm truncate">{d.name}</span>
                  </div>
                  <span className="text-[10px] px-2 py-0.5 rounded-full shrink-0" style={{ backgroundColor: 'var(--surface-2)', color: 'var(--ink-2)' }}>
                    {d.statusZh}
                  </span>
                </div>

                <div className="font-mono-num text-[11px] truncate" style={{ color: 'var(--ink-3)' }}>
                  {d.scale}
                </div>

                <div className="h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--surface-2)' }}>
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${d.scaleScore}%`,
                      backgroundColor: d.kind === 'dataset' ? 'var(--navy)' : 'var(--teal)',
                    }}
                  />
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Heatmap ④: Cross-Corpus Overlap Matrix */}
      <OverlapHeatmap matrix={overlapMatrix} />

      {/* Progressive Disclosure Right-Slide Detail Drawer */}
      {drawer && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          style={{ backgroundColor: 'rgba(15, 25, 36, 0.42)', backdropFilter: 'blur(3px)' }}
          onClick={() => setDrawer(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-md h-full overflow-y-auto editorial-scroll p-6 border-l animate-drawer-in space-y-4"
            style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border-strong)', boxShadow: 'var(--shadow-drawer)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 pb-3 border-b" style={{ borderColor: 'var(--border)' }}>
              <div>
                <span className="font-mono-num text-xs font-bold" style={{ color: 'var(--teal)' }}>
                  {drawer.item.id}
                </span>
                <h4 className="font-editorial text-lg font-semibold mt-1 leading-snug">
                  {drawer.kind === 'paper' ? drawer.item.title : drawer.item.name}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setDrawer(null)}
                className="pressable p-1.5 rounded-full border cursor-pointer"
                style={{ borderColor: 'var(--border)', color: 'var(--ink-2)' }}
                aria-label="关闭抽屉"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {drawer.kind === 'paper' ? (
              <div className="space-y-3 text-xs leading-relaxed">
                <div className="flex flex-wrap gap-2">
                  <span className="px-2.5 py-0.5 rounded-full" style={{ backgroundColor: 'var(--surface-2)', color: 'var(--ink-2)' }}>
                    {drawer.item.authorYear}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full" style={{ backgroundColor: 'var(--navy-soft)', color: 'var(--navy)' }}>
                    {drawer.item.group}
                  </span>
                </div>
                {drawer.item.summaryZh && <p style={{ color: 'var(--ink-2)' }}>{drawer.item.summaryZh}</p>}
                {drawer.item.crowdedWarning && (
                  <div className="rounded-xl p-3 flex items-start gap-2 font-medium" style={{ backgroundColor: 'var(--vermilion-soft)', color: 'var(--vermilion)' }}>
                    <AlertOctagon className="w-4 h-4 mt-0.5 shrink-0" />
                    <span>防撞车提醒：{drawer.item.crowdedWarning}</span>
                  </div>
                )}
                {drawer.item.url && (
                  <a
                    href={drawer.item.url}
                    target="_blank"
                    rel="noreferrer"
                    className="pressable inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold"
                    style={{ backgroundColor: 'var(--teal)', color: '#FFFFFF' }}
                  >
                    <span>查看外部论文原文</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            ) : (
              <div className="space-y-3 text-xs leading-relaxed">
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-xl border p-2.5" style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}>
                    <div className="text-[10px]" style={{ color: 'var(--ink-3)' }}>状态</div>
                    <div className="font-semibold mt-0.5">{drawer.item.statusZh}</div>
                  </div>
                  <div className="rounded-xl border p-2.5" style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}>
                    <div className="text-[10px]" style={{ color: 'var(--ink-3)' }}>授权许可</div>
                    <div className="font-semibold mt-0.5">{drawer.item.license}</div>
                  </div>
                </div>
                <div className="rounded-xl border p-3" style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}>
                  <div className="text-[10px] mb-1" style={{ color: 'var(--ink-3)' }}>规模体量</div>
                  <div className="font-mono-num font-semibold">{drawer.item.scale}</div>
                </div>
                <p style={{ color: 'var(--ink-2)' }}>
                  <strong style={{ color: 'var(--ink)' }}>核心用途：</strong>
                  {drawer.item.usage}
                </p>
                <div className="rounded-xl p-3" style={{ backgroundColor: 'var(--ochre-soft)', color: 'var(--ochre)' }}>
                  <strong>质检注意点：</strong>
                  {drawer.item.caveat}
                </div>
                {drawer.item.url && (
                  <a
                    href={drawer.item.url}
                    target="_blank"
                    rel="noreferrer"
                    className="pressable inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold"
                    style={{ backgroundColor: 'var(--teal)', color: '#FFFFFF' }}
                  >
                    <span>访问数据源主页</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
