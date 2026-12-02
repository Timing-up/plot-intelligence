import React, { useCallback, useEffect, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import type { DeadlineItem } from '../types/research';
import { getCountdownParts, pad2 } from '../utils/format';

interface FlipCountdownProps {
  deadlines: DeadlineItem[];
}

interface FlipDigitProps {
  char: string;
  accent?: boolean;
}

const FlipDigit: React.FC<FlipDigitProps> = ({ char, accent }) => {
  const [state, setState] = useState<{
    curr: string;
    prev: string;
    flipKey: number;
    flipping: boolean;
  }>({
    curr: char,
    prev: char,
    flipKey: 0,
    flipping: false,
  });

  useEffect(() => {
    if (char !== state.curr) {
      setState((s) => ({
        curr: char,
        prev: s.curr,
        flipKey: s.flipKey + 1,
        flipping: true,
      }));
    }
  }, [char, state.curr]);

  useEffect(() => {
    if (!state.flipping) return;
    const timer = window.setTimeout(() => {
      setState((s) => ({ ...s, prev: s.curr, flipping: false }));
    }, 510);
    return () => window.clearTimeout(timer);
  }, [state.flipKey, state.flipping]);

  const numeralColor = accent ? '#ff8b78' : '#f4f8fb';

  return (
    <div
      className="flip-tile w-[23px] h-[34px] sm:w-[28px] sm:h-[42px] font-mono-num text-[18px] sm:text-[23px] font-bold tracking-tight"
      style={{ color: numeralColor }}
      aria-hidden="true"
    >
      {/* Static upper half: shows upcoming/current digit */}
      <div className="flip-half flip-half-top">
        <span className="flip-digit-top">{state.curr}</span>
      </div>

      {/* Static lower half: shows previous digit until lower flap settles */}
      <div className="flip-half flip-half-bottom">
        <span className="flip-digit-bottom">{state.flipping ? state.prev : state.curr}</span>
      </div>

      {/* Animated mechanical split-flap leaves when digit transitions */}
      {state.flipping && (
        <>
          <div key={`t-${state.flipKey}`} className="flip-half flip-half-top flip-flap-top">
            <span className="flip-digit-top">{state.prev}</span>
          </div>
          <div key={`b-${state.flipKey}`} className="flip-half flip-half-bottom flip-flap-bottom">
            <span className="flip-digit-bottom">{state.curr}</span>
          </div>
        </>
      )}

      {/* Center mechanical split hinge with left/right pivot pins */}
      <div className="flip-hinge" />
    </div>
  );
};

interface FlipGroupProps {
  value: string;
  label: string;
  accent?: boolean;
}

const FlipGroup: React.FC<FlipGroupProps> = ({ value, label, accent }) => {
  const chars = value.split('');
  return (
    <div className="flex flex-col items-center gap-1">
      <div className="flex items-center gap-[3px]">
        {chars.map((ch, idx) => (
          <FlipDigit key={`${label}-${chars.length}-${idx}`} char={ch} accent={accent} />
        ))}
      </div>
      <span
        className="font-mono-num text-[8.5px] sm:text-[9px] font-semibold tracking-[0.14em] leading-none"
        style={{ color: accent ? 'var(--vermilion)' : 'var(--ink-2)' }}
      >
        {label}
      </span>
    </div>
  );
};

const SHORT_LABELS: Record<string, string> = {
  acl2027_arr: 'ACL',
  gate_1b: 'Gate 1B',
  arr_mar2027: 'ARR 3月',
  acl2027_kyoto: '京都',
};

const DISPLAY_TITLES: Record<string, string> = {
  acl2027_arr: 'ACL 2027',
  gate_1b: 'Gate 1B',
  arr_mar2027: 'ARR 3月',
  acl2027_kyoto: 'ACL 京都',
};

export const FlipCountdown: React.FC<FlipCountdownProps> = ({ deadlines }) => {
  const [selectedId, setSelectedId] = useState<string>(deadlines[0]?.id || 'acl2027_arr');
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
  }, []);

  const active = deadlines.find((d) => d.id === selectedId) || deadlines[0];
  if (!active) return null;

  const cd = getCountdownParts(active.isoUtc, nowMs);
  const daysStr = cd.expired ? '00' : cd.days < 10 ? pad2(cd.days) : String(cd.days);
  const hoursStr = cd.expired ? '00' : pad2(cd.hours);
  const minsStr = cd.expired ? '00' : pad2(cd.minutes);
  const secsStr = cd.expired ? '00' : pad2(cd.seconds);

  const dateHint = active.displayAoE.replace(/^预计\s*/, '').replace(/^20\d\d-/, '').replace(' 23:59', '');

  return (
    <aside
      onPointerMove={handlePointerMove}
      className="liquid-glass rounded-2xl px-2.5 py-2 sm:px-3.5 sm:py-2.5 flex flex-col gap-2 max-w-[calc(100vw-24px)]"
      aria-label={`${active.name} 翻页倒计时：剩余 ${daysStr} 天 ${hoursStr} 时 ${minsStr} 分 ${secsStr} 秒`}
    >
      {/* Top Row: Active Target Label + Compact Conference Switcher */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <span
            className="status-pulse w-1.5 h-1.5 rounded-full inline-block shrink-0"
            style={{ backgroundColor: 'var(--vermilion)', color: 'var(--vermilion)' }}
          />
          <span className="text-[11px] font-semibold whitespace-nowrap" style={{ color: 'var(--ink)' }}>
            {DISPLAY_TITLES[active.id] || active.name}
          </span>
          <span className="font-mono-num text-[10px] hidden sm:inline whitespace-nowrap" style={{ color: 'var(--ink-2)' }}>
            {dateHint}
          </span>
          {active.url && (
            <a
              href={active.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center opacity-70 hover:opacity-100 transition-opacity shrink-0"
              style={{ color: 'var(--ink-2)' }}
              title={`访问 ${active.name} 官网`}
              aria-label={`访问 ${active.name} 官网`}
            >
              <ExternalLink className="w-2.5 h-2.5" />
            </a>
          )}
        </div>

        <div
          className="inline-flex items-center gap-0.5 rounded-full p-0.5 border"
          style={{ backgroundColor: 'rgba(130,165,190,0.14)', borderColor: 'var(--border)' }}
          role="tablist"
          aria-label="切换倒计时目标"
        >
          {deadlines.map((dl) => {
            const isSel = dl.id === active.id;
            return (
              <button
                key={dl.id}
                type="button"
                role="tab"
                aria-selected={isSel}
                onClick={() => setSelectedId(dl.id)}
                className={`pressable px-1.5 sm:px-2 h-5 rounded-full text-[10px] font-medium cursor-pointer whitespace-nowrap ${
                  isSel ? 'liquid-active-thumb' : ''
                }`}
                style={{ color: isSel ? 'var(--ink)' : 'var(--ink-2)' }}
              >
                {SHORT_LABELS[dl.id] || dl.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Mechanical Split-Flap Flip-Clock Row */}
      <div className="flex items-start justify-center gap-1.5 sm:gap-2">
        <FlipGroup value={daysStr} label="DAYS" accent />
        <span className="font-mono-num text-sm sm:text-base font-bold pt-1.5 sm:pt-2 opacity-55" style={{ color: 'var(--ink)' }}>:</span>
        <FlipGroup value={hoursStr} label="HRS" />
        <span className="font-mono-num text-sm sm:text-base font-bold pt-1.5 sm:pt-2 opacity-55" style={{ color: 'var(--ink)' }}>:</span>
        <FlipGroup value={minsStr} label="MIN" />
        <span className="font-mono-num text-sm sm:text-base font-bold pt-1.5 sm:pt-2 opacity-55" style={{ color: 'var(--ink)' }}>:</span>
        <FlipGroup value={secsStr} label="SEC" />
      </div>
    </aside>
  );
};
