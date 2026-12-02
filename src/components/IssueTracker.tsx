import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, ChevronDown, ChevronUp, HelpCircle, ShieldAlert } from 'lucide-react';
import type { IssueItem } from '../types/research';

interface IssueTrackerProps {
  issues: IssueItem[];
}

export const IssueTracker: React.FC<IssueTrackerProps> = ({ issues }) => {
  const [expandedId, setExpandedId] = useState<string>(issues[0]?.id || '');

  const statusCols: { id: IssueItem['status']; label: string; color: string }[] = [
    { id: 'open', label: '待解决', color: 'var(--vermilion)' },
    { id: 'watching', label: '持续盯防', color: 'var(--ochre)' },
    { id: 'mitigated', label: '已有应对', color: 'var(--teal)' },
  ];

  const severityRows: { id: 'high' | 'medium'; label: string }[] = [
    { id: 'high', label: '高优先' },
    { id: 'medium', label: '中优先' },
  ];

  const typeIcon = (type: IssueItem['type']) => {
    if (type === 'verified_pitfall') return AlertTriangle;
    if (type === 'open_question') return HelpCircle;
    return ShieldAlert;
  };

  return (
    <div className="space-y-5 animate-panel-enter">
      {/* Visual 2x3 Priority × Resolution Matrix */}
      <section className="manuscript-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-editorial text-lg font-semibold">问题与风险可视化矩阵</h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--ink-3)' }}>
              点击矩阵内任意编号胶囊，下方自动展开完整原因、影响与出处
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs font-mono-num">
            <span style={{ color: 'var(--vermilion)' }}>
              待解 {issues.filter((i) => i.status === 'open').length}
            </span>
            <span style={{ color: 'var(--ochre)' }}>
              盯防 {issues.filter((i) => i.status === 'watching').length}
            </span>
            <span style={{ color: 'var(--teal)' }}>
              已应对 {issues.filter((i) => i.status === 'mitigated').length}
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <div className="grid grid-cols-[76px_repeat(3,minmax(0,1fr))] gap-2.5 min-w-[520px]">
            {/* Header Row */}
            <div />
            {statusCols.map((c) => (
              <div key={c.id} className="text-center text-xs font-semibold pb-1" style={{ color: c.color }}>
                {c.label}
              </div>
            ))}

            {/* 2 Severity Rows */}
            {severityRows.map((row) => (
              <React.Fragment key={row.id}>
                <div className="flex items-center text-xs font-semibold" style={{ color: row.id === 'high' ? 'var(--vermilion)' : 'var(--ink-2)' }}>
                  {row.label}
                </div>
                {statusCols.map((col) => {
                  const cellIssues = issues.filter(
                    (i) => i.severity === row.id && i.status === col.id
                  );
                  return (
                    <div
                      key={`${row.id}-${col.id}`}
                      className="rounded-2xl border p-2.5 min-h-[72px] flex flex-wrap items-start content-start gap-1.5"
                      style={{
                        backgroundColor:
                          row.id === 'high' && col.id === 'open' ? 'var(--vermilion-soft)' : 'var(--bg)',
                        borderColor:
                          row.id === 'high' && col.id === 'open'
                            ? 'color-mix(in srgb, var(--vermilion) 38%, transparent)'
                            : 'var(--border)',
                      }}
                    >
                      {cellIssues.length === 0 ? (
                        <span className="text-[11px] m-auto" style={{ color: 'var(--ink-4)' }}>—</span>
                      ) : (
                        cellIssues.map((iss) => {
                          const active = expandedId === iss.id;
                          return (
                            <button
                              key={iss.id}
                              type="button"
                              onClick={() => setExpandedId(iss.id)}
                              className="pressable px-2.5 py-1 rounded-full text-[11px] font-mono-num font-semibold border cursor-pointer"
                              style={{
                                backgroundColor: active ? col.color : 'var(--surface)',
                                borderColor: active ? col.color : 'var(--border-strong)',
                                color: active ? '#FFFFFF' : 'var(--ink)',
                              }}
                              title={iss.title}
                            >
                              {iss.id}
                            </button>
                          );
                        })
                      )}
                    </div>
                  );
                })}
              </React.Fragment>
            ))}
          </div>
        </div>
      </section>

      {/* Compact Progressive Accordion List */}
      <section className="manuscript-card p-4 sm:p-5 divide-y" style={{ borderColor: 'var(--border)' }}>
        {issues.map((iss) => {
          const isOpen = expandedId === iss.id;
          const Icon = typeIcon(iss.type);
          const color =
            iss.status === 'mitigated'
              ? 'var(--teal)'
              : iss.status === 'watching'
                ? 'var(--ochre)'
                : 'var(--vermilion)';

          return (
            <div key={iss.id} className="py-2 first:pt-0 last:pb-0">
              <button
                type="button"
                onClick={() => setExpandedId(isOpen ? '' : iss.id)}
                className="w-full py-2 px-2 rounded-xl flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-black/5 dark:hover:bg-white/5"
                aria-expanded={isOpen}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" style={{ color }} />
                  <span className="font-mono-num text-xs font-bold shrink-0" style={{ color }}>
                    {iss.id}
                  </span>
                  <span className="text-xs sm:text-sm font-medium truncate">{iss.title}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="hidden sm:inline-block text-[10px] px-2 py-0.5 rounded-full" style={{ backgroundColor: 'var(--surface-2)', color: 'var(--ink-3)' }}>
                    {iss.typeZh}
                  </span>
                  {isOpen ? <ChevronUp className="w-4 h-4" style={{ color: 'var(--ink-3)' }} /> : <ChevronDown className="w-4 h-4" style={{ color: 'var(--ink-3)' }} />}
                </div>
              </button>

              {isOpen && (
                <div className="mt-2 mx-2 mb-2 rounded-xl border p-3.5 text-xs space-y-2 animate-panel-enter" style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}>
                  <p className="leading-relaxed" style={{ color: 'var(--ink-2)' }}>{iss.detail}</p>
                  <div className="flex items-start gap-1.5 leading-relaxed">
                    <CheckCircle2 className="w-3.5 h-3.5 mt-0.5 shrink-0" style={{ color: 'var(--teal)' }} />
                    <span>
                      <strong>影响与应对：</strong>
                      {iss.impact}
                    </span>
                  </div>
                  <div className="font-mono-num text-[11px]" style={{ color: 'var(--ink-3)' }}>
                    证据来源：{iss.source}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </section>
    </div>
  );
};
