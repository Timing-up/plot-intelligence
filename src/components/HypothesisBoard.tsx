import React, { useState } from 'react';
import { CheckCircle2, Compass, HelpCircle, X } from 'lucide-react';
import type { CandidateRoute, HypothesisItem } from '../types/research';

interface HypothesisBoardProps {
  hypotheses: HypothesisItem[];
  routes: CandidateRoute[];
  blindMode: boolean;
}

type Selection =
  | { kind: 'hyp'; item: HypothesisItem }
  | { kind: 'route'; item: CandidateRoute };

/**
 * Progressive-disclosure Evidence Flow Visualization (Chora-style interactive SVG flow):
 * Left: 4 Hypothesis gauges (H1–H4) -> Center: Curved Bezier evidence ribbons -> Right: 3 Route bars (A/B/C).
 * Clicking any node reveals its full verified signal vs unverified gap in a crisp slide-over/inline detail box.
 */
export const HypothesisBoard: React.FC<HypothesisBoardProps> = ({
  hypotheses,
  routes,
  blindMode,
}) => {
  const [selection, setSelection] = useState<Selection | null>(null);
  const [hoverKey, setHoverKey] = useState<string | null>(null);

  const activeHypIds = new Set<string>();
  const activeRouteIds = new Set<string>();

  const focusKey = hoverKey || (selection ? `${selection.kind}:${selection.item.id}` : null);
  if (focusKey) {
    const [k, id] = focusKey.split(':');
    if (k === 'hyp') {
      activeHypIds.add(id);
      const h = hypotheses.find((x) => x.id === id);
      h?.supportsRoutes.forEach((r) => activeRouteIds.add(r));
    } else {
      activeRouteIds.add(id);
      hypotheses.filter((h) => h.supportsRoutes.includes(id)).forEach((h) => activeHypIds.add(h.id));
    }
  }

  // SVG flow geometry (left nodes y centers & right nodes y centers)
  const leftYs = [46, 118, 190, 262];
  const rightYs = [72, 154, 236];
  const routeIndex: Record<string, number> = { A: 0, B: 1, C: 2 };

  const shortHypLabel: Record<string, string> = {
    H1: '故事弧塌缩与高潮提前',
    H2: '长程伏笔与认知隔离误差',
    H3: '多方改稿回归与裁判偏置',
    H4: '多粒度情节表征可抽取性',
  };

  return (
    <section className="manuscript-card p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Compass className="w-4 h-4" style={{ color: 'var(--teal)' }} />
          <h3 className="font-editorial text-base font-semibold">
            实证证据流：四组假说（H1–H4）→ 12/14 Gate 1B 三选一候选主线
          </h3>
        </div>
        <span className="text-[11px]" style={{ color: 'var(--ink-3)' }}>
          悬停看关联路径 · 点击节点展开实测证据与空白
        </span>
      </div>

      {/* Interactive 3-Column Evidence Flow Diagram */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-center">
        {/* Left: 4 Compact Hypothesis Ring Cards */}
        <div className="lg:col-span-5 space-y-2.5">
          {hypotheses.map((h) => {
            const isActive = focusKey === null || activeHypIds.has(h.id);
            const isSelected = selection?.kind === 'hyp' && selection.item.id === h.id;
            const r = 13;
            const circ = 2 * Math.PI * r;
            const offset = circ * (1 - h.progressPct / 100);

            return (
              <button
                key={h.id}
                type="button"
                onMouseEnter={() => setHoverKey(`hyp:${h.id}`)}
                onMouseLeave={() => setHoverKey(null)}
                onClick={() =>
                  setSelection(isSelected ? null : { kind: 'hyp', item: h })
                }
                className="pressable w-full rounded-2xl border px-3.5 py-2.5 flex items-center justify-between gap-3 text-left cursor-pointer transition-opacity"
                style={{
                  backgroundColor: isSelected ? 'var(--surface-hover)' : 'var(--bg)',
                  borderColor: isSelected ? 'var(--teal)' : 'var(--border)',
                  opacity: isActive ? 1 : 0.4,
                }}
              >
                <div className="flex items-center gap-3 min-w-0">
                  {/* Circular Progress Gauge */}
                  <div className="relative w-8 h-8 shrink-0 flex items-center justify-center">
                    <svg viewBox="0 0 32 32" className="w-8 h-8 -rotate-90">
                      <circle cx="16" cy="16" r={r} fill="none" stroke="var(--border-strong)" strokeWidth="2.8" />
                      <circle
                        cx="16"
                        cy="16"
                        r={r}
                        fill="none"
                        stroke={h.progressPct >= 40 ? 'var(--teal)' : 'var(--ochre)'}
                        strokeWidth="2.8"
                        strokeDasharray={circ}
                        strokeDashoffset={offset}
                        strokeLinecap="round"
                      />
                    </svg>
                    <span className="absolute font-mono-num text-[9px] font-bold" style={{ color: 'var(--ink)' }}>
                      {h.id}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-semibold truncate">{shortHypLabel[h.id] || h.title}</div>
                    <div className="text-[11px] truncate" style={{ color: 'var(--ink-3)' }}>
                      {h.statusZh}
                    </div>
                  </div>
                </div>
                <span className="font-mono-num text-xs font-semibold shrink-0" style={{ color: h.progressPct >= 40 ? 'var(--teal)' : 'var(--ochre)' }}>
                  {h.progressPct}%
                </span>
              </button>
            );
          })}
        </div>

        {/* Center: Smooth SVG Bezier Flow Ribbons (Desktop) */}
        <div className="hidden lg:block lg:col-span-2">
          <svg viewBox="0 0 140 308" className="w-full h-[296px]" aria-hidden="true">
            {hypotheses.map((h, hi) =>
              h.supportsRoutes.map((rid) => {
                const ri = routeIndex[rid];
                if (ri === undefined) return null;
                const y1 = leftYs[hi];
                const y2 = rightYs[ri];
                const highlighted =
                  focusKey === null || (activeHypIds.has(h.id) && activeRouteIds.has(rid));
                return (
                  <path
                    key={`${h.id}-${rid}`}
                    d={`M 4 ${y1} C 68 ${y1}, 72 ${y2}, 136 ${y2}`}
                    fill="none"
                    stroke={highlighted ? 'var(--teal)' : 'var(--border-strong)'}
                    strokeWidth={highlighted && focusKey ? 2.6 : 1.6}
                    strokeOpacity={highlighted ? (focusKey ? 0.9 : 0.45) : 0.16}
                    style={{ transition: 'stroke-opacity 180ms, stroke-width 180ms' }}
                  />
                );
              })
            )}
          </svg>
        </div>

        {/* Right: 3 Candidate Route Evidence Strength Bars */}
        <div className="lg:col-span-5 space-y-3">
          {routes.map((r) => {
            const isActive = focusKey === null || activeRouteIds.has(r.id);
            const isSelected = selection?.kind === 'route' && selection.item.id === r.id;
            const barColor =
              r.evidenceScore >= 70 ? 'var(--teal)' : r.evidenceScore >= 50 ? 'var(--navy)' : 'var(--ochre)';

            return (
              <button
                key={r.id}
                type="button"
                onMouseEnter={() => setHoverKey(`route:${r.id}`)}
                onMouseLeave={() => setHoverKey(null)}
                onClick={() =>
                  setSelection(isSelected ? null : { kind: 'route', item: r })
                }
                className="pressable w-full rounded-2xl border p-3.5 text-left space-y-2 cursor-pointer transition-opacity"
                style={{
                  backgroundColor: isSelected ? 'var(--surface-hover)' : 'var(--bg)',
                  borderColor: isSelected ? 'var(--vermilion)' : 'var(--border)',
                  opacity: isActive ? 1 : 0.4,
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="font-mono-num text-[11px] font-bold px-2 py-0.5 rounded-full shrink-0"
                      style={{
                        backgroundColor: isSelected ? 'var(--vermilion)' : 'var(--surface-2)',
                        color: isSelected ? '#FFFFFF' : 'var(--ink)',
                      }}
                    >
                      {r.code}
                    </span>
                    <span className="font-semibold text-xs sm:text-sm truncate">
                      {blindMode ? r.publicAlias : r.name}
                    </span>
                  </div>
                  <span className="font-mono-num text-sm font-bold shrink-0" style={{ color: barColor }}>
                    {r.evidenceScore}
                  </span>
                </div>

                <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--surface-2)' }}>
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${r.evidenceScore}%`, backgroundColor: barColor }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Progressive Disclosure Detail Box (only opens when user clicks a node!) */}
      {selection && (
        <div
          className="rounded-2xl border p-4 animate-panel-enter space-y-2.5 text-xs"
          style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--teal)' }}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="font-editorial text-sm font-semibold">
              {selection.kind === 'hyp'
                ? `${selection.item.id} · ${selection.item.title}`
                : `${selection.item.code} · ${blindMode ? selection.item.publicAlias : selection.item.name}`}
            </div>
            <button
              type="button"
              onClick={() => setSelection(null)}
              className="p-1 rounded-md hover:bg-black/5 cursor-pointer"
              style={{ color: 'var(--ink-3)' }}
              aria-label="收起详情"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {selection.kind === 'hyp' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
              <div className="flex items-start gap-2 leading-relaxed">
                <CheckCircle2 className="w-3.5 h-3.5 mt-0.5 shrink-0" style={{ color: 'var(--teal)' }} />
                <div>
                  <strong style={{ color: 'var(--teal)' }}>已实测信号：</strong>
                  <span style={{ color: 'var(--ink-2)' }}>{selection.item.verifiedSignal}</span>
                </div>
              </div>
              <div className="flex items-start gap-2 leading-relaxed">
                <HelpCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" style={{ color: 'var(--ochre)' }} />
                <div>
                  <strong style={{ color: 'var(--ochre)' }}>尚未检验空白：</strong>
                  <span style={{ color: 'var(--ink-3)' }}>{selection.item.unverifiedGap}</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1 leading-relaxed" style={{ color: 'var(--ink-2)' }}>
              <div>
                <strong style={{ color: 'var(--ink)' }}>锁定门槛：</strong>
                {selection.item.lockCondition}
              </div>
              {!blindMode && (
                <div>
                  <strong style={{ color: 'var(--teal)' }}>现有优势：</strong>
                  {selection.item.strengthNow}
                </div>
              )}
              <div>
                <strong style={{ color: 'var(--ochre)' }}>主要风险：</strong>
                {selection.item.riskNow}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
