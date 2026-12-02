import React, { useEffect, useState } from 'react';
import { CheckSquare, ChevronDown, ChevronUp, Flag, RotateCcw, ShieldCheck, Square } from 'lucide-react';
import type { LongTermPhase, SprintWeek } from '../types/research';

interface SprintTimelineProps {
  phases: LongTermPhase[];
  weeks: SprintWeek[];
  blindMode: boolean;
}

const STORAGE_KEY = 'plot_atlas_checklist_overrides_v1';

export const SprintTimeline: React.FC<SprintTimelineProps> = ({ phases, weeks, blindMode }) => {
  const [expandedWeek, setExpandedWeek] = useState<string>('Week 1');
  const [overrides, setOverrides] = useState<Record<string, boolean>>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(overrides));
    } catch {
      // ignore storage quota errors
    }
  }, [overrides]);

  const toggleTask = (key: string, defaultVal: boolean) => {
    setOverrides((prev) => ({
      ...prev,
      [key]: !(key in prev ? prev[key] : defaultVal),
    }));
  };

  const resetChecklist = () => {
    setOverrides({});
  };

  const totalTasks = weeks.reduce((acc, w) => acc + w.tasks.length, 0);
  const doneTasks = weeks.reduce(
    (acc, w) =>
      acc +
      w.tasks.filter((t, idx) => {
        const k = `${w.week}-${idx}`;
        return k in overrides ? overrides[k] : t.done;
      }).length,
    0
  );

  return (
    <div className="space-y-6 animate-panel-enter">
      {/* Long-Term 5-Phase Roadmap */}
      <section className="manuscript-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--navy)' }}>
              宏观研究主线 · Data → Model → Evaluation
            </span>
            <h2 className="font-editorial text-xl font-bold mt-0.5">五阶段长期研究路线图</h2>
          </div>
          <span className="text-xs font-mono-num px-2.5 py-1 rounded-full" style={{ backgroundColor: 'var(--surface-2)', color: 'var(--ink-2)' }}>
            当前处于 Phase 1–2 交叉推进
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {phases.map((p, idx) => {
            const active = p.status === 'in_progress';
            return (
              <div
                key={p.id}
                className="rounded-xl border p-3.5 relative flex flex-col justify-between gap-2"
                style={{
                  backgroundColor: active ? 'var(--surface-hover)' : 'var(--bg)',
                  borderColor: active ? 'var(--navy)' : 'var(--border)',
                }}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span
                      className="font-mono-num text-[11px] font-bold"
                      style={{ color: active ? 'var(--navy)' : 'var(--ink-3)' }}
                    >
                      0{idx + 1} · {p.id}
                    </span>
                    <span
                      className="text-[10px] px-1.5 py-0.5 rounded font-medium"
                      style={{
                        backgroundColor: active ? 'var(--navy-soft)' : 'var(--surface-2)',
                        color: active ? 'var(--navy)' : 'var(--ink-3)',
                      }}
                    >
                      {active ? '进行中' : '规划中'}
                    </span>
                  </div>
                  <h3 className="font-semibold text-sm mt-1.5">{p.name}</h3>
                </div>
                <p className="text-xs leading-relaxed" style={{ color: 'var(--ink-3)' }}>
                  {p.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 5-Week ACL 2027 Sprint Timeline */}
      <section className="manuscript-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--vermilion)' }}>
              ACL 2027 冲刺执行清单 · 2026-12-02 → 2027-01-04
            </span>
            <h2 className="font-editorial text-xl font-bold mt-0.5">
              5 周逐周排期与门控清单（支持本地勾选记录）
            </h2>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-mono-num text-xs font-semibold" style={{ color: 'var(--teal)' }}>
              已完成 {doneTasks} / {totalTasks} 项
            </span>
            {Object.keys(overrides).length > 0 && (
              <button
                type="button"
                onClick={resetChecklist}
                className="pressable inline-flex items-center gap-1 text-xs px-2 py-1 rounded border cursor-pointer"
                style={{ borderColor: 'var(--border)', color: 'var(--ink-3)' }}
              >
                <RotateCcw className="w-3 h-3" />
                <span>还原仓库同步态</span>
              </button>
            )}
          </div>
        </div>

        <div className="space-y-3">
          {weeks.map((w) => {
            const isOpen = expandedWeek === w.week;
            const weekDone = w.tasks.filter((t, i) => {
              const k = `${w.week}-${i}`;
              return k in overrides ? overrides[k] : t.done;
            }).length;
            const isCurrent = w.status === 'in_progress';

            return (
              <div
                key={w.week}
                className="rounded-xl border overflow-hidden transition-colors"
                style={{
                  backgroundColor: 'var(--bg)',
                  borderColor: isCurrent ? 'var(--vermilion)' : 'var(--border)',
                }}
              >
                <button
                  type="button"
                  onClick={() => setExpandedWeek(isOpen ? '' : w.week)}
                  className="w-full px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 text-left cursor-pointer hover:opacity-95"
                  aria-expanded={isOpen}
                >
                  <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                    <span
                      className="font-mono-num text-xs font-bold px-2.5 py-1 rounded-md shrink-0"
                      style={{
                        backgroundColor: isCurrent ? 'var(--vermilion)' : 'var(--surface-2)',
                        color: isCurrent ? '#FFFFFF' : 'var(--ink)',
                      }}
                    >
                      {w.week}
                    </span>
                    <span className="font-mono-num text-xs shrink-0" style={{ color: 'var(--ink-3)' }}>
                      {w.dates} ({w.days})
                    </span>
                    <span className="font-semibold text-sm" style={{ color: 'var(--ink)' }}>
                      {w.title}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono-num text-xs" style={{ color: weekDone === w.tasks.length ? 'var(--teal)' : 'var(--ink-3)' }}>
                      {weekDone}/{w.tasks.length}
                    </span>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4" style={{ color: 'var(--ink-3)' }} />
                    ) : (
                      <ChevronDown className="w-4 h-4" style={{ color: 'var(--ink-3)' }} />
                    )}
                  </div>
                </button>

                {isOpen && (
                  <div className="px-4 pb-4 pt-2 border-t space-y-3" style={{ borderColor: 'var(--border)' }}>
                    <div
                      className="rounded-lg px-3 py-2 text-xs flex items-start gap-2"
                      style={{ backgroundColor: 'var(--vermilion-soft)', color: 'var(--vermilion)' }}
                    >
                      <Flag className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                      <span>
                        <strong>阶段验收门：</strong>
                        {w.gate}
                      </span>
                    </div>

                    <ul className="space-y-2">
                      {w.tasks.map((task, idx) => {
                        const key = `${w.week}-${idx}`;
                        const checked = key in overrides ? overrides[key] : task.done;
                        return (
                          <li key={key}>
                            <button
                              type="button"
                              onClick={() => toggleTask(key, task.done)}
                              className="w-full flex items-start gap-2.5 text-left text-xs sm:text-sm py-1 px-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                            >
                              {checked ? (
                                <CheckSquare className="w-4 h-4 mt-0.5 shrink-0" style={{ color: 'var(--teal)' }} />
                              ) : (
                                <Square className="w-4 h-4 mt-0.5 shrink-0" style={{ color: 'var(--ink-3)' }} />
                              )}
                              <span
                                style={{
                                  color: checked ? 'var(--ink-3)' : 'var(--ink)',
                                  textDecoration: checked ? 'line-through' : 'none',
                                }}
                              >
                                {task.text}
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 3-Tier Stop-Loss Submission Exits */}
      {!blindMode && (
        <section className="manuscript-card p-5 sm:p-6">
          <div className="flex items-center gap-2 mb-4">
            <ShieldCheck className="w-4 h-4" style={{ color: 'var(--teal)' }} />
            <h3 className="font-editorial text-lg font-bold">33 天窗口下的三档投稿止损出口</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs leading-relaxed">
            <div className="rounded-xl border p-4" style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--teal)' }}>
              <div className="font-mono-num font-bold" style={{ color: 'var(--teal)' }}>主目标 · LONG PAPER</div>
              <div className="font-semibold text-sm mt-1">ARR 2027-01-04（8 页正文）</div>
              <p className="mt-1.5" style={{ color: 'var(--ink-2)' }}>
                Gate 1B 实证信号清晰且主表跨模型收敛，直接提交并 Commit 至 ACL 2027 主会。
              </p>
            </div>
            <div className="rounded-xl border p-4" style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--ochre)' }}>
              <div className="font-mono-num font-bold" style={{ color: 'var(--ochre)' }}>收缩出口 · SHORT PAPER</div>
              <div className="font-semibold text-sm mt-1">ACL 2027 短文（4 页正文）</div>
              <p className="mt-1.5" style={{ color: 'var(--ink-2)' }}>
                若已获得干净、可复现的核心发现但放量训练或人评时间吃紧，聚焦最硬证据打磨短文。
              </p>
            </div>
            <div className="rounded-xl border p-4" style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border-strong)' }}>
              <div className="font-mono-num font-bold" style={{ color: 'var(--ink-2)' }}>顺延出口 · NEXT CYCLE</div>
              <div className="font-semibold text-sm mt-1">ARR 2027 年 3 月周期</div>
              <p className="mt-1.5" style={{ color: 'var(--ink-2)' }}>
                若真实数据指向更重的模型训练与大规模人工标注，不强投半成品，顺延冲刺 EMNLP 2027。
              </p>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
