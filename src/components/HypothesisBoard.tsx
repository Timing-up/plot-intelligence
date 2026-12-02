import React, { useState } from 'react';
import { CheckCircle2, Compass, HelpCircle, Scale } from 'lucide-react';
import type { CandidateRoute, HypothesisItem } from '../types/research';

interface HypothesisBoardProps {
  hypotheses: HypothesisItem[];
  routes: CandidateRoute[];
  blindMode: boolean;
}

export const HypothesisBoard: React.FC<HypothesisBoardProps> = ({
  hypotheses,
  routes,
  blindMode,
}) => {
  const [selectedRoute, setSelectedRoute] = useState<string | null>(null);

  return (
    <section className="space-y-5">
      {/* Four Hypotheses */}
      <div className="manuscript-card p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--navy)' }}>
              <Scale className="w-3.5 h-3.5" />
              <span>四组平行待检验猜想（Week 1–2 无预设实证审计）</span>
            </div>
            <h3 className="font-editorial text-lg font-bold mt-1">
              明确区分「已从真实数据测出的信号」与「尚未验证的空白」
            </h3>
          </div>
          {selectedRoute && (
            <button
              type="button"
              onClick={() => setSelectedRoute(null)}
              className="pressable text-xs px-2.5 py-1 rounded-md border cursor-pointer"
              style={{
                backgroundColor: 'var(--surface-2)',
                borderColor: 'var(--border)',
                color: 'var(--ink-2)',
              }}
            >
              取消高亮：路线 {selectedRoute}
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {hypotheses.map((h) => {
            const dimmed = selectedRoute !== null && !h.supportsRoutes.includes(selectedRoute);
            return (
              <article
                key={h.id}
                className="rounded-xl border p-4 flex flex-col justify-between gap-3 transition-opacity"
                style={{
                  backgroundColor: 'var(--bg)',
                  borderColor:
                    selectedRoute && h.supportsRoutes.includes(selectedRoute)
                      ? 'var(--vermilion)'
                      : 'var(--border)',
                  opacity: dimmed ? 0.45 : 1,
                }}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="font-mono-num text-xs font-bold px-2 py-0.5 rounded"
                        style={{ backgroundColor: 'var(--navy)', color: '#FFFFFF' }}
                      >
                        {h.id}
                      </span>
                      <span
                        className="text-[11px] font-medium px-2 py-0.5 rounded-full"
                        style={{
                          backgroundColor:
                            h.status === 'in_progress' ? 'var(--ochre-soft)' : 'var(--surface-2)',
                          color: h.status === 'in_progress' ? 'var(--ochre)' : 'var(--ink-3)',
                        }}
                      >
                        {h.statusZh}
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      {h.supportsRoutes.map((r) => (
                        <span
                          key={r}
                          className="font-mono-num text-[10px] px-1.5 py-0.5 rounded border"
                          style={{
                            backgroundColor: 'var(--surface)',
                            borderColor: 'var(--border)',
                            color: 'var(--ink-2)',
                          }}
                        >
                          → 路线 {r}
                        </span>
                      ))}
                    </div>
                  </div>

                  <h4 className="font-semibold text-sm leading-snug">{h.title}</h4>
                  <p className="text-xs leading-relaxed" style={{ color: 'var(--ink-2)' }}>
                    {h.plainQuestion}
                  </p>
                </div>

                <div className="space-y-2 text-xs pt-2 border-t" style={{ borderColor: 'var(--border)' }}>
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 mt-0.5 shrink-0" style={{ color: 'var(--teal)' }} />
                    <div>
                      <span className="font-semibold" style={{ color: 'var(--teal)' }}>已测出：</span>
                      <span style={{ color: 'var(--ink-2)' }}>{h.verifiedSignal}</span>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <HelpCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" style={{ color: 'var(--ochre)' }} />
                    <div>
                      <span className="font-semibold" style={{ color: 'var(--ochre)' }}>待检验：</span>
                      <span style={{ color: 'var(--ink-3)' }}>{h.unverifiedGap}</span>
                    </div>
                  </div>
                </div>

                {/* Progress Bar */}
                <div>
                  <div className="flex justify-between text-[10px] font-mono-num mb-1" style={{ color: 'var(--ink-3)' }}>
                    <span>实证审计完成度</span>
                    <span>{h.progressPct}%</span>
                  </div>
                  <div className="h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--surface-2)' }}>
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${h.progressPct}%`,
                        backgroundColor: h.progressPct >= 40 ? 'var(--teal)' : 'var(--ochre)',
                      }}
                    />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Three Candidate Routes for Gate 1B */}
      <div className="manuscript-card p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-2 mb-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--vermilion)' }}>
              <Compass className="w-3.5 h-3.5" />
              <span>Gate 1B（12/14）平权三选一候选主线</span>
            </div>
            <h3 className="font-editorial text-lg font-bold mt-1">
              点击任意候选路线，高亮上方对应的支撑猜想
            </h3>
          </div>
          <span className="text-xs" style={{ color: 'var(--ink-3)' }}>
            当前均未锁定 · 以实测证据强弱定胜负
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {routes.map((r) => {
            const isActive = selectedRoute === r.id;
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => setSelectedRoute(isActive ? null : r.id)}
                className="pressable text-left rounded-xl border p-4 flex flex-col justify-between gap-3 cursor-pointer"
                style={{
                  backgroundColor: isActive ? 'var(--surface-hover)' : 'var(--bg)',
                  borderColor: isActive ? 'var(--vermilion)' : 'var(--border)',
                }}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="font-mono-num text-xs font-bold px-2 py-0.5 rounded"
                      style={{
                        backgroundColor: isActive ? 'var(--vermilion)' : 'var(--surface-2)',
                        color: isActive ? '#FFFFFF' : 'var(--ink)',
                      }}
                    >
                      {r.code}
                    </span>
                    <span className="font-mono-num text-xs font-semibold" style={{ color: 'var(--navy)' }}>
                      现有证据指数 {r.evidenceScore}/100
                    </span>
                  </div>
                  <h4 className="font-editorial font-bold text-base leading-snug">
                    {blindMode ? r.publicAlias : r.name}
                  </h4>
                  <div className="h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--surface-2)' }}>
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${r.evidenceScore}%`,
                        backgroundColor:
                          r.evidenceScore >= 70
                            ? 'var(--teal)'
                            : r.evidenceScore >= 50
                              ? 'var(--navy)'
                              : 'var(--ochre)',
                      }}
                    />
                  </div>
                </div>

                <div className="space-y-2 text-xs leading-relaxed" style={{ color: 'var(--ink-2)' }}>
                  <p>
                    <strong style={{ color: 'var(--ink)' }}>锁定门槛：</strong>
                    {r.lockCondition}
                  </p>
                  {!blindMode && (
                    <p>
                      <strong style={{ color: 'var(--teal)' }}>现有优势：</strong>
                      {r.strengthNow}
                    </p>
                  )}
                  <p style={{ color: 'var(--ink-3)' }}>
                    <strong>主要风险：</strong>
                    {r.riskNow}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
