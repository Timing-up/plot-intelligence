import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, HelpCircle, ShieldAlert } from 'lucide-react';
import type { IssueItem } from '../types/research';

interface IssueTrackerProps {
  issues: IssueItem[];
}

export const IssueTracker: React.FC<IssueTrackerProps> = ({ issues }) => {
  const [typeFilter, setTypeFilter] = useState<'all' | IssueItem['type']>('all');

  const filtered = useMemo(() => {
    if (typeFilter === 'all') return issues;
    return issues.filter((i) => i.type === typeFilter);
  }, [issues, typeFilter]);

  const counts = {
    all: issues.length,
    verified_pitfall: issues.filter((i) => i.type === 'verified_pitfall').length,
    open_question: issues.filter((i) => i.type === 'open_question').length,
    risk_plan: issues.filter((i) => i.type === 'risk_plan').length,
  };

  const badgeVisual = (iss: IssueItem) => {
    if (iss.type === 'verified_pitfall') {
      return { bg: 'var(--vermilion-soft)', fg: 'var(--vermilion)', icon: AlertTriangle };
    }
    if (iss.type === 'open_question') {
      return { bg: 'var(--ochre-soft)', fg: 'var(--ochre)', icon: HelpCircle };
    }
    return { bg: 'var(--navy-soft)', fg: 'var(--navy)', icon: ShieldAlert };
  };

  const statusTag = (st: IssueItem['status']) => {
    if (st === 'mitigated') return { label: '已有应对', bg: 'var(--teal-soft)', fg: 'var(--teal)' };
    if (st === 'watching') return { label: '持续盯防', bg: 'var(--navy-soft)', fg: 'var(--navy)' };
    return { label: '待解决', bg: 'var(--vermilion-soft)', fg: 'var(--vermilion)' };
  };

  return (
    <div className="space-y-6 animate-panel-enter">
      <section className="manuscript-card p-5 sm:p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--vermilion)' }}>
              问题、数据坑与投稿风险台账
            </span>
            <h2 className="font-editorial text-xl font-bold mt-0.5">
              把已经踩出来的坑和还没测清的疑问摊在明面上
            </h2>
            <p className="text-xs mt-1" style={{ color: 'var(--ink-3)' }}>
              所有“已踩实”条目均来自本地代码抽查或原文肉眼核对；“待实测疑问”提醒自己绝不能靠脑补下结论。
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5 text-xs">
            {(
              [
                { id: 'all', label: `全部 (${counts.all})` },
                { id: 'verified_pitfall', label: `已踩实坑点 (${counts.verified_pitfall})` },
                { id: 'open_question', label: `待实测疑问 (${counts.open_question})` },
                { id: 'risk_plan', label: `风险预案 (${counts.risk_plan})` },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setTypeFilter(f.id)}
                className="pressable px-3 py-1.5 rounded-lg border font-medium cursor-pointer"
                style={{
                  backgroundColor: typeFilter === f.id ? 'var(--vermilion-soft)' : 'var(--bg)',
                  borderColor: typeFilter === f.id ? 'var(--vermilion)' : 'var(--border)',
                  color: typeFilter === f.id ? 'var(--vermilion)' : 'var(--ink-2)',
                }}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((iss) => {
            const vis = badgeVisual(iss);
            const st = statusTag(iss.status);
            const Icon = vis.icon;

            return (
              <article
                key={iss.id}
                className="rounded-xl border p-4 flex flex-col justify-between gap-3"
                style={{
                  backgroundColor: 'var(--bg)',
                  borderColor:
                    iss.severity === 'high' && iss.status === 'open'
                      ? 'color-mix(in srgb, var(--vermilion) 45%, var(--border))'
                      : 'var(--border)',
                }}
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2">
                      <span
                        className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded"
                        style={{ backgroundColor: vis.bg, color: vis.fg }}
                      >
                        <Icon className="w-3 h-3" />
                        <span>{iss.typeZh}</span>
                      </span>
                      <span className="font-mono-num text-[11px]" style={{ color: 'var(--ink-3)' }}>
                        {iss.id}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {iss.severity === 'high' && (
                        <span
                          className="text-[10px] font-semibold px-1.5 py-0.5 rounded border"
                          style={{ borderColor: 'var(--vermilion)', color: 'var(--vermilion)' }}
                        >
                          高优先级
                        </span>
                      )}
                      <span
                        className="text-[10px] font-medium px-2 py-0.5 rounded-full inline-flex items-center gap-1"
                        style={{ backgroundColor: st.bg, color: st.fg }}
                      >
                        {iss.status === 'mitigated' && <CheckCircle2 className="w-2.5 h-2.5" />}
                        {st.label}
                      </span>
                    </div>
                  </div>

                  <h3 className="font-semibold text-sm leading-snug">{iss.title}</h3>
                  <p className="text-xs leading-relaxed" style={{ color: 'var(--ink-2)' }}>
                    {iss.detail}
                  </p>
                </div>

                <div
                  className="pt-2.5 border-t space-y-1.5 text-xs"
                  style={{ borderColor: 'var(--border)' }}
                >
                  <p style={{ color: 'var(--ink-2)' }}>
                    <strong style={{ color: 'var(--ink)' }}>对研究的影响与动作：</strong>
                    {iss.impact}
                  </p>
                  <div className="font-mono-num text-[11px]" style={{ color: 'var(--ink-3)' }}>
                    证据出处：{iss.source}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
};
