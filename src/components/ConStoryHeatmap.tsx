import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, FileSearch, Flame, Quote, X } from 'lucide-react';
import type { ConStoryModel, SampleQuote, SubtypeInfo } from '../types/research';

interface ConStoryHeatmapProps {
  models: ConStoryModel[];
  subtypes: SubtypeInfo[];
  quotes: SampleQuote[];
  totalStories: number;
  totalBugs: number;
  highlightModelId?: string;
}

type MetricMode = 'per10kWords' | 'bugs' | 'storyPct';
type DepthFilter = 'all' | 'surface' | 'mixed_mid' | 'deep';

export const ConStoryHeatmap: React.FC<ConStoryHeatmapProps> = ({
  models,
  subtypes,
  quotes,
  totalStories,
  totalBugs,
  highlightModelId,
}) => {
  const [metric, setMetric] = useState<MetricMode>('per10kWords');
  const [depthFilter, setDepthFilter] = useState<DepthFilter>('all');
  const [drawerSelection, setDrawerSelection] = useState<{
    model: ConStoryModel;
    subtype: SubtypeInfo;
  } | null>(null);
  const lastTriggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!drawerSelection) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDrawerSelection(null);
        lastTriggerRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawerSelection]);

  const visibleSubtypes = useMemo(() => {
    if (depthFilter === 'all') return subtypes;
    if (depthFilter === 'surface') return subtypes.filter((s) => s.depth === 'surface');
    if (depthFilter === 'deep') return subtypes.filter((s) => s.depth === 'deep');
    return subtypes.filter((s) => s.depth === 'mixed' || s.depth === 'mid');
  }, [subtypes, depthFilter]);

  // Compute robust upper cap for sequential color mapping (95th percentile-like cap so one extreme outlier doesn't flatten everyone else)
  const scaleMax = useMemo(() => {
    if (metric === 'per10kWords') return 0.9;
    if (metric === 'bugs') return 350;
    return 18;
  }, [metric]);

  const getCellVisual = (val: number): { bg: string; color: string } => {
    if (val <= 0) {
      return { bg: 'var(--bg)', color: 'var(--ink-3)' };
    }
    const ratio = Math.min(val / scaleMax, 1);
    if (ratio < 0.15) {
      return { bg: 'color-mix(in srgb, var(--ochre) 12%, var(--surface))', color: 'var(--ink-2)' };
    }
    if (ratio < 0.38) {
      return { bg: 'color-mix(in srgb, var(--ochre) 28%, var(--surface))', color: 'var(--ink)' };
    }
    if (ratio < 0.68) {
      return { bg: 'color-mix(in srgb, var(--vermilion) 42%, var(--surface))', color: 'var(--ink)' };
    }
    return { bg: 'var(--vermilion)', color: '#FFFFFF' };
  };

  const formatCellVal = (val: number) => {
    if (val === 0) return '0';
    if (metric === 'bugs') return String(val);
    if (metric === 'storyPct') return `${val.toFixed(1)}%`;
    return val < 0.01 ? '<.01' : val.toFixed(2);
  };

  const depthBadge = (depth: SubtypeInfo['depth']) => {
    if (depth === 'surface') return { text: '表层', bg: 'var(--surface-2)', fg: 'var(--ink-3)' };
    if (depth === 'deep') return { text: '深层', bg: 'var(--navy-soft)', fg: 'var(--navy)' };
    return { text: '中层', bg: 'var(--ochre-soft)', fg: 'var(--ochre)' };
  };

  const drawerQuotes = useMemo(() => {
    if (!drawerSelection) return { exact: [], fallback: [] };
    const exact = quotes.filter(
      (q) => q.model === drawerSelection.model.id && q.subtype === drawerSelection.subtype.id
    );
    const fallback =
      exact.length > 0
        ? []
        : quotes
            .filter(
              (q) => q.model === drawerSelection.model.id || q.subtype === drawerSelection.subtype.id
            )
            .slice(0, 3);
    return { exact, fallback };
  }, [drawerSelection, quotes]);

  return (
    <section className="manuscript-card p-5 sm:p-6">
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 mb-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--vermilion)' }}>
            <Flame className="w-3.5 h-3.5" />
            <span>热力图 ② · ConStory-Bench 9 主流模型 × 19 类长故事错误矩阵</span>
          </div>
          <h3 className="font-editorial text-lg font-semibold mt-0.5">
            {totalStories.toLocaleString()} 篇长故事 · {totalBugs.toLocaleString()} 条报错热力矩阵
          </h3>
          <p className="text-xs mt-0.5" style={{ color: 'var(--ink-3)' }}>
            前 5 类表层事实占 79% · 点击任意格从右侧滑出原文抽查与误报批注
          </p>
        </div>

        {/* Controls */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 shrink-0">
          <div
            className="inline-flex rounded-lg border p-0.5 text-xs"
            style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
            role="group"
            aria-label="切换热力图统计口径"
          >
            {(
              [
                { id: 'per10kWords', label: '每万词错数' },
                { id: 'bugs', label: '原始次数' },
                { id: 'storyPct', label: '波及故事%' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setMetric(opt.id)}
                className="pressable px-2.5 py-1 rounded-md font-medium cursor-pointer whitespace-nowrap"
                style={{
                  backgroundColor: metric === opt.id ? 'var(--surface)' : 'transparent',
                  color: metric === opt.id ? 'var(--ink)' : 'var(--ink-3)',
                  boxShadow: metric === opt.id ? 'var(--shadow-hair)' : 'none',
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Depth Filter & Legend */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: `全部 (${subtypes.length})` },
              { id: 'surface', label: '表层事实/文风' },
              { id: 'mixed_mid', label: '线索/世界观/视角' },
              { id: 'deep', label: '深层因果与知识边界' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setDepthFilter(f.id)}
              className="pressable px-2.5 py-1 rounded-full border text-[11px] font-medium cursor-pointer"
              style={{
                backgroundColor: depthFilter === f.id ? 'var(--navy-soft)' : 'var(--bg)',
                borderColor: depthFilter === f.id ? 'var(--navy)' : 'var(--border)',
                color: depthFilter === f.id ? 'var(--navy)' : 'var(--ink-2)',
              }}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 text-[11px]" style={{ color: 'var(--ink-3)' }}>
          <span>低</span>
          <span className="w-4 h-3 rounded-sm border" style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }} />
          <span className="w-4 h-3 rounded-sm" style={{ backgroundColor: 'color-mix(in srgb, var(--ochre) 16%, var(--surface))' }} />
          <span className="w-4 h-3 rounded-sm" style={{ backgroundColor: 'color-mix(in srgb, var(--ochre) 34%, var(--surface))' }} />
          <span className="w-4 h-3 rounded-sm" style={{ backgroundColor: 'color-mix(in srgb, var(--vermilion) 48%, var(--surface))' }} />
          <span className="w-4 h-3 rounded-sm" style={{ backgroundColor: 'var(--vermilion)' }} />
          <span>高（{metric === 'per10kWords' ? '≥0.9/万词' : metric === 'bugs' ? '≥350次' : '≥18%'}）</span>
        </div>
      </div>

      {/* Scrollable Heatmap Table */}
      <div className="overflow-x-auto editorial-scroll rounded-xl border" style={{ borderColor: 'var(--border)' }}>
        <table className="w-full border-collapse text-xs min-w-[820px]">
          <thead>
            <tr style={{ backgroundColor: 'var(--surface-2)' }}>
              <th
                className="sticky left-0 z-10 text-left px-2.5 sm:px-3 py-2.5 font-semibold border-b border-r min-w-[140px] max-w-[156px] sm:min-w-[220px] sm:max-w-none"
                style={{ backgroundColor: 'var(--surface-2)', borderColor: 'var(--border)', color: 'var(--ink)' }}
              >
                19 类错误明细
              </th>
              <th
                className="px-2 py-2.5 text-right font-mono-num font-semibold border-b border-r whitespace-nowrap"
                style={{ borderColor: 'var(--border)', color: 'var(--ink-3)' }}
              >
                占比
              </th>
              {models.map((m) => {
                const isHighlighted = highlightModelId === m.id;
                return (
                  <th
                    key={m.id}
                    className="px-2 py-2 text-center border-b min-w-[92px]"
                    style={{
                      borderColor: 'var(--border)',
                      backgroundColor: isHighlighted ? 'var(--vermilion-soft)' : 'transparent',
                    }}
                  >
                    <div className="font-semibold text-[11px] leading-tight whitespace-nowrap" style={{ color: 'var(--ink)' }}>
                      {m.name.replace(' (Agent)', '').replace('-Instruct', '').replace('-Thinking', '')}
                    </div>
                    <div className="font-mono-num text-[10px] mt-0.5 whitespace-nowrap" style={{ color: 'var(--ink-3)' }}>
                      {(m.medianWords / 1000).toFixed(1)}k · {m.bugsPer10k}/万
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {visibleSubtypes.map((st) => {
              const badge = depthBadge(st.depth);
              return (
                <tr key={st.id} className="group">
                  <td
                    className="sticky left-0 z-10 px-2.5 sm:px-3 py-2 border-b border-r min-w-[140px] max-w-[156px] sm:min-w-[220px] sm:max-w-none"
                    style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="font-medium truncate" style={{ color: 'var(--ink)' }} title={st.id}>
                        {st.labelZh}
                      </span>
                      <span
                        className="hidden sm:inline-block text-[10px] px-1.5 py-0.5 rounded shrink-0 font-medium"
                        style={{ backgroundColor: badge.bg, color: badge.fg }}
                      >
                        {badge.text}
                      </span>
                    </div>
                  </td>
                  <td
                    className="px-2 py-2 text-right font-mono-num border-b border-r"
                    style={{ borderColor: 'var(--border)', color: st.sharePct >= 6 ? 'var(--vermilion)' : 'var(--ink-3)' }}
                  >
                    {st.sharePct.toFixed(1)}%
                  </td>
                  {models.map((m) => {
                    const cell = m.bySubtype[st.id] || { bugs: 0, storyPct: 0, per10kWords: 0 };
                    const val = cell[metric];
                    const vis = getCellVisual(val);
                    const hasQuote = quotes.some((q) => q.model === m.id && q.subtype === st.id);

                    return (
                      <td
                        key={`${st.id}-${m.id}`}
                        className="p-0.5 border-b"
                        style={{ borderColor: 'var(--border)' }}
                      >
                        <button
                          type="button"
                          onClick={(e) => {
                            lastTriggerRef.current = e.currentTarget;
                            setDrawerSelection({ model: m, subtype: st });
                          }}
                          className="w-full h-8 rounded-[5px] font-mono-num text-[11px] font-medium flex items-center justify-center relative cursor-pointer transition-transform hover:scale-[1.03]"
                          style={{ backgroundColor: vis.bg, color: vis.color }}
                          title={`${m.name} × ${st.labelZh}：${cell.bugs} 次（${cell.per10kWords}/万词，${cell.storyPct}% 故事）`}
                        >
                          {formatCellVal(val)}
                          {hasQuote && (
                            <span
                              className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full"
                              style={{ backgroundColor: vis.color === '#FFFFFF' ? '#FFFDF9' : 'var(--navy)' }}
                              title="含原文抽查记录"
                            />
                          )}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]" style={{ color: 'var(--ink-3)' }}>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full inline-block" style={{ backgroundColor: 'var(--navy)' }} />
          右上角带圆点的格子包含本地实测原文抽查与人工误报批注；任意格子均可点击查看明细。
        </span>
        <span className="font-mono-num">口径：ConStory-Checker 原始输出 · 9 模型 × 2,000 题</span>
      </div>

      {/* Right-Slide Archival Inspection Drawer */}
      {drawerSelection &&
        createPortal(
        <div
          className="fixed inset-0 z-50 flex justify-end"
          style={{ backgroundColor: 'rgba(18, 17, 14, 0.45)', backdropFilter: 'blur(2px)' }}
          onClick={() => {
            setDrawerSelection(null);
            lastTriggerRef.current?.focus();
          }}
          role="dialog"
          aria-modal="true"
          aria-label="报错明细与原文抽查抽屉"
        >
          <div
            className="w-full max-w-lg h-full overflow-y-auto editorial-scroll p-6 border-l animate-drawer-in flex flex-col gap-5"
            style={{
              backgroundColor: 'var(--surface)',
              borderColor: 'var(--border-strong)',
              boxShadow: 'var(--shadow-drawer)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 pb-4 border-b" style={{ borderColor: 'var(--border)' }}>
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--vermilion)' }}>
                  <FileSearch className="w-3.5 h-3.5" />
                  <span>报错明细与原文批注</span>
                </div>
                <h4 className="font-editorial text-xl font-bold mt-1">
                  {drawerSelection.model.name}
                </h4>
                <p className="text-xs mt-0.5" style={{ color: 'var(--ink-2)' }}>
                  {drawerSelection.subtype.labelZh}（{drawerSelection.subtype.categoryZh}）
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setDrawerSelection(null);
                  lastTriggerRef.current?.focus();
                }}
                className="pressable p-2 rounded-lg border cursor-pointer"
                style={{ borderColor: 'var(--border)', color: 'var(--ink-2)' }}
                aria-label="关闭抽屉"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Numeric Stats Strip */}
            {(() => {
              const cell = drawerSelection.model.bySubtype[drawerSelection.subtype.id] || {
                bugs: 0,
                storyPct: 0,
                per10kWords: 0,
              };
              return (
                <div className="grid grid-cols-3 gap-2.5">
                  <div className="rounded-lg border p-3" style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}>
                    <div className="text-[11px]" style={{ color: 'var(--ink-3)' }}>报错次数</div>
                    <div className="font-mono-num text-xl font-bold mt-0.5">{cell.bugs}</div>
                  </div>
                  <div className="rounded-lg border p-3" style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}>
                    <div className="text-[11px]" style={{ color: 'var(--ink-3)' }}>每万词错数</div>
                    <div className="font-mono-num text-xl font-bold mt-0.5" style={{ color: 'var(--vermilion)' }}>
                      {cell.per10kWords.toFixed(2)}
                    </div>
                  </div>
                  <div className="rounded-lg border p-3" style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}>
                    <div className="text-[11px]" style={{ color: 'var(--ink-3)' }}>涉及故事比</div>
                    <div className="font-mono-num text-xl font-bold mt-0.5">{cell.storyPct.toFixed(2)}%</div>
                  </div>
                </div>
              );
            })()}

            {/* Exact or Related Sample Quotes */}
            <div className="space-y-3">
              <h5 className="text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5" style={{ color: 'var(--navy)' }}>
                <Quote className="w-3.5 h-3.5" />
                <span>
                  {drawerQuotes.exact.length > 0
                    ? `命中 ${drawerQuotes.exact.length} 条本地原文抽查记录`
                    : '该具体格未收录原文样例，展示同模型/同类型的关联抽查'}
                </span>
              </h5>

              {[...drawerQuotes.exact, ...drawerQuotes.fallback].map((q, i) => (
                <div
                  key={`${q.model}-${q.storyId}-${i}`}
                  className="rounded-xl border p-4 space-y-2.5 text-xs"
                  style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono-num font-semibold" style={{ color: 'var(--ink)' }}>
                      {q.modelName} · story #{q.storyId}
                    </span>
                    <span
                      className="px-2 py-0.5 rounded text-[10px]"
                      style={{ backgroundColor: 'var(--surface-2)', color: 'var(--ink-3)' }}
                    >
                      {q.subtypeZh} · {q.task}
                    </span>
                  </div>

                  {q.exactQuote && (
                    <blockquote
                      className="pl-3 border-l-2 italic leading-relaxed"
                      style={{ borderColor: 'var(--navy)', color: 'var(--ink-2)' }}
                    >
                      “{q.exactQuote}”
                    </blockquote>
                  )}

                  {q.location && (
                    <div className="text-[11px]" style={{ color: 'var(--ink-3)' }}>
                      位置：{q.location}
                    </div>
                  )}

                  {q.contradictionPair && (
                    <div className="text-[11px] leading-relaxed" style={{ color: 'var(--ink-2)' }}>
                      <strong>冲突对照：</strong>
                      {q.contradictionPair}
                    </div>
                  )}

                  {q.auditNote && (
                    <div
                      className="rounded-lg p-2.5 flex items-start gap-2 leading-relaxed"
                      style={{ backgroundColor: 'var(--vermilion-soft)', color: 'var(--vermilion)' }}
                    >
                      <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                      <span>{q.auditNote}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>,
        document.body
      )}
    </section>
  );
};
