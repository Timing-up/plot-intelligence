import React, { useState } from 'react';
import { CalendarDays, CheckCircle2, Flag } from 'lucide-react';
import type { CalendarDay } from '../types/research';

interface ActivityHeatmapProps {
  days: CalendarDay[];
}

export const ActivityHeatmap: React.FC<ActivityHeatmapProps> = ({ days }) => {
  const defaultDay = days.find((d) => d.date === '2026-12-02') || days[0];
  const [selected, setSelected] = useState<CalendarDay>(defaultDay);

  const cellStyle = (day: CalendarDay, isSelected: boolean): React.CSSProperties => {
    let bg = 'var(--surface-2)';
    let color = 'var(--ink-3)';
    let border = 'var(--border)';

    if (day.done) {
      if (day.level >= 4) {
        bg = 'var(--teal)';
        color = '#FFFFFF';
        border = 'var(--teal)';
      } else if (day.level >= 2) {
        bg = 'color-mix(in srgb, var(--teal) 55%, var(--surface))';
        color = 'var(--ink)';
        border = 'var(--teal)';
      } else {
        bg = 'var(--teal-soft)';
        color = 'var(--teal)';
        border = 'color-mix(in srgb, var(--teal) 40%, transparent)';
      }
    } else if (day.milestone) {
      bg = 'var(--vermilion-soft)';
      color = 'var(--vermilion)';
      border = 'color-mix(in srgb, var(--vermilion) 45%, transparent)';
    }

    return {
      backgroundColor: bg,
      color,
      borderColor: isSelected ? 'var(--ink)' : border,
      boxShadow: isSelected ? '0 0 0 2px var(--ink)' : 'none',
    };
  };

  return (
    <section className="manuscript-card p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--teal)' }}>
            <CalendarDays className="w-3.5 h-3.5" />
            <span>热力图 ① · 36 天研究推进节奏与门控日历</span>
          </div>
          <h3 className="font-editorial text-lg font-bold mt-1">
            从 11/30 立项体检到 01/04 ACL 截稿的每日节奏图
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[11px]" style={{ color: 'var(--ink-3)' }}>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm inline-block" style={{ backgroundColor: 'var(--teal)' }} />
            高密度已完成
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm inline-block border" style={{ backgroundColor: 'var(--vermilion-soft)', borderColor: 'var(--vermilion)' }} />
            关键门控 / 截稿日
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm inline-block border" style={{ backgroundColor: 'var(--surface-2)', borderColor: 'var(--border)' }} />
            计划推进日
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Calendar Grid */}
        <div className="lg:col-span-8">
          <div className="grid grid-cols-6 sm:grid-cols-9 gap-2">
            {days.map((day) => {
              const isSelected = selected.date === day.date;
              return (
                <button
                  key={day.date}
                  type="button"
                  onClick={() => setSelected(day)}
                  className="pressable rounded-lg border p-2 text-left cursor-pointer relative min-h-[56px] flex flex-col justify-between"
                  style={cellStyle(day, isSelected)}
                  aria-label={`${day.date} ${day.milestone || ''}`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-mono-num text-[11px] font-semibold">
                      {day.date.slice(5)}
                    </span>
                    {day.done && <CheckCircle2 className="w-3 h-3 shrink-0 opacity-90" />}
                    {!day.done && day.milestone && <Flag className="w-3 h-3 shrink-0" />}
                  </div>
                  <div className="text-[10px] leading-tight truncate opacity-95">
                    {day.milestone ? day.milestone : day.done ? `${day.events.length} 项落盘` : '计划中'}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Day Detail Card */}
        <div
          className="lg:col-span-4 rounded-xl border p-4 h-full"
          style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
        >
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b" style={{ borderColor: 'var(--border)' }}>
            <div>
              <span className="font-mono-num text-base font-bold">{selected.date}</span>
              {selected.milestone && (
                <span
                  className="ml-2 text-[11px] font-semibold px-2 py-0.5 rounded"
                  style={{ backgroundColor: 'var(--vermilion-soft)', color: 'var(--vermilion)' }}
                >
                  {selected.milestone}
                </span>
              )}
            </div>
            <span
              className="text-[11px] font-medium px-2 py-0.5 rounded-full"
              style={{
                backgroundColor: selected.done ? 'var(--teal-soft)' : 'var(--surface-2)',
                color: selected.done ? 'var(--teal)' : 'var(--ink-3)',
              }}
            >
              {selected.done ? '已有真实记录' : '排期计划'}
            </span>
          </div>
          <ul className="mt-3 space-y-2 text-xs leading-relaxed" style={{ color: 'var(--ink-2)' }}>
            {selected.events.map((ev, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span
                  className="mt-1.5 w-1.5 h-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: selected.done ? 'var(--teal)' : 'var(--vermilion)' }}
                />
                <span>{ev}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
};
