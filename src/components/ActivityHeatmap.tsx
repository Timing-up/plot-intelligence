import React, { useMemo, useState } from 'react';
import { Activity, ArrowUpRight, Database, FlaskConical, BookOpen } from 'lucide-react';
import type { DailyActivityDay } from '../types/research';

interface ActivityHeatmapProps {
  days: DailyActivityDay[];
  onGoProgressTree?: () => void;
}

const LEVEL_COLORS_LIGHT = [
  'var(--surface-2)',
  'rgba(15, 118, 121, 0.25)',
  'rgba(15, 118, 121, 0.48)',
  'rgba(15, 118, 121, 0.74)',
  '#0f7679',
];

const WEEKDAY_LABELS = ['日', '', '二', '', '四', '', '六'];

export const ActivityHeatmap: React.FC<ActivityHeatmapProps> = ({ days, onGoProgressTree }) => {
  const defaultActive = useMemo(() => {
    const rev = [...days].reverse();
    return rev.find((d) => d.count > 0) || days[days.length - 1];
  }, [days]);

  const [selectedDate, setSelectedDate] = useState<string>(defaultActive?.date || '');

  // Group flat 112 days into 16 Sunday-to-Saturday week columns (authentic GitHub contribution grid!)
  const weeks = useMemo(() => {
    const cols: DailyActivityDay[][] = [];
    for (let i = 0; i < days.length; i += 7) {
      cols.push(days.slice(i, i + 7));
    }
    return cols;
  }, [days]);

  const monthMarkers = useMemo(() => {
    const out: { colIdx: number; label: string }[] = [];
    let lastMonth = '';
    weeks.forEach((col, idx) => {
      const first = col[0];
      if (!first) return;
      const m = first.date.slice(5, 7);
      if (m !== lastMonth) {
        out.push({ colIdx: idx, label: `${Number(m)}月` });
        lastMonth = m;
      }
    });
    return out;
  }, [weeks]);

  const totals = useMemo(() => {
    return days.reduce(
      (acc, d) => {
        if (d.count > 0) acc.activeDays += 1;
        acc.events += d.count;
        acc.experiments += d.experiments;
        acc.dataTasks += d.dataTasks;
        return acc;
      },
      { activeDays: 0, events: 0, experiments: 0, dataTasks: 0 }
    );
  }, [days]);

  const activeDay = days.find((d) => d.date === selectedDate) || defaultActive;

  return (
    <div className="flex flex-col justify-between gap-3.5 h-full">
      {/* Header Row */}
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold min-w-0" style={{ color: 'var(--teal)' }}>
          <Activity className="w-3.5 h-3.5 shrink-0" />
          <span className="whitespace-nowrap">每日研究活跃热力图</span>
          <span
            className="font-mono-num text-[10px] px-2 py-0.5 rounded-full whitespace-nowrap"
            style={{ backgroundColor: 'var(--bg)', color: 'var(--ink-2)', border: '1px solid var(--border)' }}
          >
            {totals.events} 次实证记录
          </span>
        </div>
        {onGoProgressTree && (
          <button
            type="button"
            onClick={onGoProgressTree}
            className="pressable text-[11px] font-medium inline-flex items-center gap-0.5 cursor-pointer whitespace-nowrap shrink-0"
            style={{ color: 'var(--teal)' }}
          >
            <span>进展树</span>
            <ArrowUpRight className="w-3 h-3" />
          </button>
        )}
      </div>

      {/* Authentic GitHub-Style 16-Week Contribution Matrix */}
      <div
        className="rounded-xl border p-3.5 space-y-2 overflow-x-auto editorial-scroll"
        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        {/* Month Axis */}
        <div className="flex items-center gap-1 pl-5 text-[10px] font-mono-num min-w-[290px]" style={{ color: 'var(--ink-3)' }}>
          <div className="grid grid-cols-16 gap-[3px] flex-1">
            {weeks.map((_, cIdx) => {
              const mark = monthMarkers.find((m) => m.colIdx === cIdx);
              return (
                <span key={cIdx} className="overflow-visible whitespace-nowrap leading-none">
                  {mark ? mark.label : ''}
                </span>
              );
            })}
          </div>
        </div>

        {/* Grid Body: Weekday rail + 16 week columns */}
        <div className="flex items-stretch gap-1.5 min-w-[290px]">
          <div className="grid grid-rows-7 gap-[3px] text-[9px] font-mono-num pr-0.5" style={{ color: 'var(--ink-4)' }}>
            {WEEKDAY_LABELS.map((lbl, idx) => (
              <span key={idx} className="h-[13px] leading-[13px] text-right">
                {lbl}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-16 gap-[3px] flex-1" role="grid" aria-label="近 16 周研究实验与数据活跃方格">
            {weeks.map((col, wIdx) => (
              <div key={wIdx} className="grid grid-rows-7 gap-[3px]">
                {col.map((d) => {
                  const isSel = activeDay?.date === d.date;
                  const fill = d.isFuture
                    ? 'transparent'
                    : LEVEL_COLORS_LIGHT[Math.min(4, Math.max(0, d.level))];

                  return (
                    <button
                      key={d.date}
                      type="button"
                      disabled={d.isFuture}
                      onMouseEnter={() => !d.isFuture && setSelectedDate(d.date)}
                      onClick={() => !d.isFuture && setSelectedDate(d.date)}
                      className="w-full aspect-square max-h-[14px] rounded-[3px] transition-transform cursor-pointer disabled:cursor-default"
                      style={{
                        backgroundColor: fill,
                        border: d.isFuture
                          ? '1px dashed var(--border)'
                          : isSel
                            ? '1.5px solid var(--vermilion)'
                            : d.isToday
                              ? '1.5px solid var(--ink)'
                              : '1px solid rgba(25, 35, 42, 0.06)',
                        transform: isSel ? 'scale(1.18)' : 'scale(1)',
                      }}
                      title={
                        d.isFuture
                          ? `${d.date}（待记录）`
                          : d.count > 0
                            ? `${d.date}：${d.count} 项研究活动（实验 ${d.experiments} · 数据 ${d.dataTasks}）`
                            : `${d.date}：无记录`
                      }
                      aria-label={`${d.date} ${d.count} 项活动`}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        {/* Footer Legend */}
        <div className="flex items-center justify-between pt-1 text-[10px]" style={{ color: 'var(--ink-3)' }}>
          <span className="font-mono-num">
            实验运行 {totals.experiments} · 数据审计 {totals.dataTasks}
          </span>
          <div className="inline-flex items-center gap-1">
            <span>静</span>
            {LEVEL_COLORS_LIGHT.map((c, idx) => (
              <span
                key={idx}
                className="w-2.5 h-2.5 rounded-[2px] inline-block border"
                style={{ backgroundColor: c, borderColor: 'rgba(25,35,42,0.08)' }}
              />
            ))}
            <span>密</span>
          </div>
        </div>
      </div>

      {/* Selected Day Live Activity Breakdown */}
      {activeDay && (
        <div
          className="rounded-xl border px-3.5 py-2.5 space-y-1.5"
          style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
        >
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-mono-num font-bold" style={{ color: 'var(--ink)' }}>
              {activeDay.date}
              {activeDay.isToday && (
                <span
                  className="ml-1.5 text-[10px] font-sans px-1.5 py-0.5 rounded-full font-medium"
                  style={{ backgroundColor: 'var(--teal-soft)', color: 'var(--teal)' }}
                >
                  今日
                </span>
              )}
            </span>
            <div className="inline-flex items-center gap-2.5 font-mono-num text-[10.5px]" style={{ color: 'var(--ink-3)' }}>
              <span className="inline-flex items-center gap-1">
                <FlaskConical className="w-3 h-3" style={{ color: 'var(--vermilion)' }} />
                {activeDay.experiments} 实验
              </span>
              <span className="inline-flex items-center gap-1">
                <Database className="w-3 h-3" style={{ color: 'var(--teal)' }} />
                {activeDay.dataTasks} 数据
              </span>
              <span className="inline-flex items-center gap-1">
                <BookOpen className="w-3 h-3" style={{ color: 'var(--ochre)' }} />
                {activeDay.papers} 文献
              </span>
            </div>
          </div>

          {activeDay.highlights.length > 0 ? (
            <ul className="space-y-1 text-[11.5px] leading-snug m-0 pl-0 list-none" style={{ color: 'var(--ink-2)' }}>
              {activeDay.highlights.slice(0, 3).map((item, idx) => (
                <li key={idx} className="flex items-start gap-1.5">
                  <span className="mt-1.5 w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: 'var(--teal)' }} />
                  <span className="line-clamp-1">{item}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[11px] m-0" style={{ color: 'var(--ink-3)' }}>
              当天暂无登记的实验或数据运行记录；点击深绿色方格查看具体实验产出。
            </p>
          )}
        </div>
      )}
    </div>
  );
};
