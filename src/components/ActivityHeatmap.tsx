import React, { useState } from 'react';
import { CalendarDays } from 'lucide-react';
import type { CalendarDay } from '../types/research';

interface ActivityHeatmapProps {
  days: CalendarDay[];
}

export const ActivityHeatmap: React.FC<ActivityHeatmapProps> = ({ days }) => {
  const defaultDay = days.find((d) => d.date === '2026-12-02') || days[0];
  const [selected, setSelected] = useState<CalendarDay>(defaultDay);

  const cellBg = (day: CalendarDay): string => {
    if (day.done) {
      if (day.level >= 4) return 'var(--teal)';
      if (day.level >= 2) return 'color-mix(in srgb, var(--teal) 58%, var(--surface))';
      return 'var(--teal-soft)';
    }
    if (day.milestone) return 'var(--vermilion-soft)';
    return 'var(--surface-2)';
  };

  return (
    <section className="manuscript-card p-4 sm:p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CalendarDays className="w-4 h-4" style={{ color: 'var(--teal)' }} />
          <h3 className="font-editorial text-sm font-semibold">
            热力图 ① · 36 天冲刺活跃格（11/30 → 01/04）
          </h3>
        </div>
        <div className="flex items-center gap-3 text-[11px]" style={{ color: 'var(--ink-3)' }}>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-[3px] inline-block" style={{ backgroundColor: 'var(--teal)' }} />
            已落盘
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-[3px] inline-block border" style={{ backgroundColor: 'var(--vermilion-soft)', borderColor: 'var(--vermilion)' }} />
            门控日
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-[3px] inline-block" style={{ backgroundColor: 'var(--surface-2)' }} />
            排期中
          </span>
        </div>
      </div>

      {/* Compact GitHub-style Contribution Strip (18 cols desktop / 9 cols mobile) */}
      <div className="grid grid-cols-9 sm:grid-cols-18 gap-1.5">
        {days.map((day) => {
          const isSel = selected.date === day.date;
          return (
            <button
              key={day.date}
              type="button"
              onClick={() => setSelected(day)}
              onMouseEnter={() => setSelected(day)}
              className="pressable h-8 rounded-md border flex flex-col items-center justify-center cursor-pointer relative"
              style={{
                backgroundColor: cellBg(day),
                borderColor: isSel
                  ? 'var(--ink)'
                  : day.milestone && !day.done
                    ? 'var(--vermilion)'
                    : 'transparent',
                color: day.done && day.level >= 4 ? '#FFFFFF' : day.milestone ? 'var(--vermilion)' : 'var(--ink-3)',
              }}
              title={`${day.date} ${day.milestone || ''}`}
              aria-label={`${day.date} ${day.milestone || ''}`}
            >
              <span className="font-mono-num text-[10px] font-semibold leading-none">
                {day.date.slice(8)}
              </span>
              {day.milestone && (
                <span
                  className="w-1 h-1 rounded-full mt-0.5"
                  style={{ backgroundColor: day.done ? '#FFFFFF' : 'var(--vermilion)' }}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Single-line progressive detail bar for hovered/clicked date */}
      <div
        className="rounded-xl px-3.5 py-2 text-xs flex flex-wrap items-center justify-between gap-2"
        style={{ backgroundColor: 'var(--bg)' }}
      >
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="font-mono-num font-bold shrink-0" style={{ color: 'var(--ink)' }}>
            {selected.date}
          </span>
          {selected.milestone && (
            <span
              className="text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0"
              style={{ backgroundColor: 'var(--vermilion-soft)', color: 'var(--vermilion)' }}
            >
              {selected.milestone}
            </span>
          )}
          <span className="truncate" style={{ color: 'var(--ink-2)' }}>
            {selected.events.join(' · ')}
          </span>
        </div>
        <span className="font-mono-num text-[10px] shrink-0" style={{ color: selected.done ? 'var(--teal)' : 'var(--ink-3)' }}>
          {selected.done ? `${selected.events.length} 项已完成` : '计划节点'}
        </span>
      </div>
    </section>
  );
};
