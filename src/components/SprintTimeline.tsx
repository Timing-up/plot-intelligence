import React, { useEffect, useState } from 'react';
import { CheckSquare, Flag, GitFork, RotateCcw, Square } from 'lucide-react';
import type { LongTermPhase, SprintWeek } from '../types/research';

interface SprintTimelineProps {
  phases: LongTermPhase[];
  weeks: SprintWeek[];
  blindMode: boolean;
}

const STORAGE_KEY = 'plot_atlas_checklist_overrides_v1';

export const SprintTimeline: React.FC<SprintTimelineProps> = ({ phases, weeks, blindMode }) => {
  const [selectedWeek, setSelectedWeek] = useState<string>('Week 1');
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
      // ignore
    }
  }, [overrides]);

  const toggleTask = (key: string, defaultVal: boolean) => {
    setOverrides((prev) => ({
      ...prev,
      [key]: !(key in prev ? prev[key] : defaultVal),
    }));
  };

  const activeWeekObj = weeks.find((w) => w.week === selectedWeek) || weeks[0];

  // Gantt horizontal positioning (Day 1..33)
  const ganttSpans: Record<string, { start: number; end: number; gateTag: string }> = {
    'Week 1': { start: 1, end: 6, gateTag: 'G1A' },
    'Week 2': { start: 7, end: 13, gateTag: 'G1B' },
    'Week 3': { start: 14, end: 20, gateTag: 'G2' },
    'Week 4': { start: 21, end: 27, gateTag: 'ARR' },
    'Week 5': { start: 28, end: 33, gateTag: 'DDL' },
  };

  return (
    <div className="space-y-5 animate-panel-enter">
      {/* 1. Compact 5-Phase Horizontal Progress Stepper */}
      <section className="manuscript-card p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-editorial text-base font-semibold">长期研究主线（Data → Model → Evaluation）</h2>
          <span className="font-mono-num text-[11px]" style={{ color: 'var(--teal)' }}>
            Phase 1–2 进行中
          </span>
        </div>

        <div className="relative">
          <div className="hidden sm:block absolute left-6 right-6 top-3.5 h-[2px]" style={{ backgroundColor: 'var(--border-strong)' }} />
          <div className="hidden sm:block absolute left-6 top-3.5 h-[2px] w-[28%]" style={{ backgroundColor: 'var(--teal)' }} />
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 relative">
            {phases.map((p, idx) => {
              const active = p.status === 'in_progress';
              return (
                <div key={p.id} className="flex flex-col items-start sm:items-center sm:text-center gap-1.5" title={p.desc}>
                  <span
                    className="w-7 h-7 rounded-full border-2 font-mono-num text-xs font-bold flex items-center justify-center"
                    style={{
                      backgroundColor: active ? 'var(--teal)' : 'var(--surface)',
                      borderColor: active ? 'var(--teal)' : 'var(--border-strong)',
                      color: active ? '#FFFFFF' : 'var(--ink-3)',
                    }}
                  >
                    {idx + 1}
                  </span>
                  <div className="text-xs font-semibold">{p.name}</div>
                  <div className="text-[10px] font-mono-num" style={{ color: active ? 'var(--teal)' : 'var(--ink-3)' }}>
                    {p.id}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 2. Interactive 5-Week Visual Gantt Chart + Progressive Task Checklist */}
      <section className="manuscript-card p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-editorial text-lg font-semibold">ACL 2027 · 5 周冲刺甘特进度图</h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--ink-3)' }}>
              点击任意周进度条，下方按需展开该周可勾选任务清单
            </p>
          </div>
          {Object.keys(overrides).length > 0 && (
            <button
              type="button"
              onClick={() => setOverrides({})}
              className="pressable inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full border cursor-pointer"
              style={{ borderColor: 'var(--border)', color: 'var(--ink-3)' }}
            >
              <RotateCcw className="w-3 h-3" />
              <span>还原同步态</span>
            </button>
          )}
        </div>

        {/* Visual Gantt Tracks */}
        <div className="space-y-2.5">
          {weeks.map((w) => {
            const span = ganttSpans[w.week] || { start: 1, end: 6, gateTag: '' };
            const leftPct = ((span.start - 1) / 33) * 100;
            const widthPct = ((span.end - span.start + 1) / 33) * 100;
            const doneCount = w.tasks.filter((t, i) => {
              const k = `${w.week}-${i}`;
              return k in overrides ? overrides[k] : t.done;
            }).length;
            const ratio = w.tasks.length ? (doneCount / w.tasks.length) * 100 : 0;
            const isSel = selectedWeek === w.week;
            const isCurrent = w.status === 'in_progress';

            return (
              <button
                key={w.week}
                type="button"
                onClick={() => setSelectedWeek(w.week)}
                className="pressable w-full grid grid-cols-12 gap-3 items-center rounded-xl p-2 text-left cursor-pointer border"
                style={{
                  backgroundColor: isSel ? 'var(--surface-hover)' : 'transparent',
                  borderColor: isSel ? 'var(--teal)' : 'transparent',
                }}
              >
                <div className="col-span-4 sm:col-span-3 flex items-center gap-2 min-w-0">
                  <span
                    className="font-mono-num text-[11px] font-bold px-2 py-0.5 rounded-full shrink-0"
                    style={{
                      backgroundColor: isCurrent ? 'var(--vermilion)' : isSel ? 'var(--teal)' : 'var(--surface-2)',
                      color: isCurrent || isSel ? '#FFFFFF' : 'var(--ink-2)',
                    }}
                  >
                    {w.week}
                  </span>
                  <span className="font-mono-num text-[11px] truncate" style={{ color: 'var(--ink-3)' }}>
                    {w.dates}
                  </span>
                </div>

                {/* Horizontal Gantt Track */}
                <div className="col-span-6 sm:col-span-7 relative h-7 rounded-lg overflow-hidden" style={{ backgroundColor: 'var(--bg)' }}>
                  <div
                    className="absolute top-1 bottom-1 rounded-md border overflow-hidden flex items-center"
                    style={{
                      left: `${leftPct}%`,
                      width: `${widthPct}%`,
                      backgroundColor: 'var(--surface)',
                      borderColor: isSel ? 'var(--teal)' : 'var(--border-strong)',
                    }}
                  >
                    <div
                      className="h-full transition-all duration-300"
                      style={{
                        width: `${ratio}%`,
                        backgroundColor: isCurrent ? 'var(--teal-soft)' : 'var(--navy-soft)',
                      }}
                    />
                    <span className="absolute right-1.5 font-mono-num text-[9px] font-bold" style={{ color: 'var(--vermilion)' }}>
                      ◆ {span.gateTag}
                    </span>
                  </div>
                </div>

                <div className="col-span-2 text-right font-mono-num text-xs font-semibold" style={{ color: doneCount === w.tasks.length ? 'var(--teal)' : 'var(--ink-2)' }}>
                  {doneCount}/{w.tasks.length}
                </div>
              </button>
            );
          })}
        </div>

        {/* Progressive Checklist Panel for Selected Week Only */}
        <div
          className="rounded-2xl border p-4 space-y-3 animate-panel-enter"
          style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b" style={{ borderColor: 'var(--border)' }}>
            <div>
              <span className="font-mono-num text-xs font-bold mr-2" style={{ color: 'var(--teal)' }}>
                {activeWeekObj.week} ({activeWeekObj.dates})
              </span>
              <span className="text-sm font-semibold">{activeWeekObj.title}</span>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-medium" style={{ color: 'var(--vermilion)' }}>
              <Flag className="w-3 h-3" />
              <span>{activeWeekObj.gate}</span>
            </span>
          </div>

          <ul className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {activeWeekObj.tasks.map((task, idx) => {
              const key = `${activeWeekObj.week}-${idx}`;
              const checked = key in overrides ? overrides[key] : task.done;
              return (
                <li key={key}>
                  <button
                    type="button"
                    onClick={() => toggleTask(key, task.done)}
                    className="w-full flex items-start gap-2 text-left text-xs py-1.5 px-2.5 rounded-xl cursor-pointer hover:bg-black/5 dark:hover:bg-white/5"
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
      </section>

      {/* 3. Visual 3-Exit Submission Fork */}
      {!blindMode && (
        <section className="manuscript-card p-5">
          <div className="flex items-center gap-2 mb-3">
            <GitFork className="w-4 h-4" style={{ color: 'var(--teal)' }} />
            <h3 className="font-editorial text-sm font-semibold">Gate 1B 三档投稿分流出口</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            {[
              { tag: '主目标', title: 'ACL Long (8p)', sub: '01/04 截稿 · 主表收敛', color: 'var(--teal)' },
              { tag: '收缩出口', title: 'ACL Short (4p)', sub: '放量偏紧时聚焦硬发现', color: 'var(--ochre)' },
              { tag: '顺延止损', title: 'ARR Mar 2027', sub: '重训练/人评转战 EMNLP', color: 'var(--navy)' },
            ].map((ex) => (
              <div
                key={ex.title}
                className="rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-2"
                style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
              >
                <div>
                  <span className="font-mono-num text-[10px] font-bold" style={{ color: ex.color }}>
                    {ex.tag}
                  </span>
                  <div className="font-semibold text-sm mt-0.5">{ex.title}</div>
                </div>
                <span className="text-[11px] text-right" style={{ color: 'var(--ink-3)' }}>
                  {ex.sub}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
