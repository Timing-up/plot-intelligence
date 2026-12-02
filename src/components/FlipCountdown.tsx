import React, { useCallback, useEffect, useState } from 'react';
import { ExternalLink, Layers } from 'lucide-react';
import type { DeadlineItem } from '../types/research';
import { getCountdownParts, pad2 } from '../utils/format';

export type CountdownStyle = 'paper' | 'glass' | 'mechanical';

const STYLE_STORAGE_KEY = 'plot_studio_countdown_style_v1';

const STYLE_META: { id: CountdownStyle; label: string }[] = [
  { id: 'paper', label: '纸页' },
  { id: 'glass', label: '液态' },
  { id: 'mechanical', label: '机械' },
];

interface FlipCountdownProps {
  deadlines: DeadlineItem[];
}

interface DigitTileProps {
  char: string;
  accent?: boolean;
  styleMode: CountdownStyle;
}

const DigitTile: React.FC<DigitTileProps> = ({ char, accent, styleMode }) => {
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

  // Mode 2: Translucent Liquid-Glass Vertical Rolling Prism
  if (styleMode === 'glass') {
    return (
      <div
        className="w-[24px] h-[34px] sm:w-[28px] sm:h-[42px] rounded-[8px] flex items-center justify-center overflow-hidden relative font-mono-num text-[18px] sm:text-[23px] font-bold"
        style={{
          background: accent
            ? 'linear-gradient(180deg, rgba(194,70,52,0.18) 0%, rgba(255,255,255,0.44) 100%)'
            : 'linear-gradient(180deg, rgba(255,255,255,0.62) 0%, rgba(255,255,255,0.28) 100%)',
          border: accent ? '1px solid rgba(194,70,52,0.34)' : '1px solid rgba(255,255,255,0.65)',
          boxShadow: 'inset 0 1px 1px rgba(255,255,255,0.85), 0 3px 10px -4px rgba(18,32,46,0.18)',
          color: accent ? 'var(--vermilion)' : 'var(--ink)',
        }}
        aria-hidden="true"
      >
        <span key={`${state.curr}-${state.flipKey}`} className="animate-glass-roll leading-none">
          {state.curr}
        </span>
      </div>
    );
  }

  // Mode 1 (Default): Warm Archival Paper Page-Flip | Mode 3: Mechanical Charcoal Split-Flap
  const isPaper = styleMode === 'paper';
  const topClass = isPaper ? 'flip-paper-top' : 'flip-mech-top';
  const bottomClass = isPaper ? 'flip-paper-bottom' : 'flip-mech-bottom';
  const hingeClass = isPaper ? 'flip-hinge-paper' : 'flip-hinge-mech';
  const tileShadowClass = isPaper ? 'flip-tile-paper' : 'flip-tile-mechanical';
  const numeralColor = isPaper
    ? accent
      ? 'var(--vermilion)'
      : 'var(--ink)'
    : accent
      ? '#ff8b78'
      : '#f4f8fb';

  return (
    <div
      className={`flip-tile ${tileShadowClass} w-[23px] h-[34px] sm:w-[28px] sm:h-[42px] ${
        isPaper ? 'font-editorial' : 'font-mono-num'
      } tabular-nums text-[18px] sm:text-[23px] font-bold tracking-tight`}
      style={{ color: numeralColor }}
      aria-hidden="true"
    >
      <div className={`flip-half flip-half-top ${topClass}`}>
        <span className="flip-digit-top">{state.curr}</span>
      </div>
      <div className={`flip-half flip-half-bottom ${bottomClass}`}>
        <span className="flip-digit-bottom">{state.flipping ? state.prev : state.curr}</span>
      </div>

      {state.flipping && (
        <>
          <div key={`t-${state.flipKey}`} className={`flip-half flip-half-top ${topClass} flip-flap-top`}>
            <span className="flip-digit-top">{state.prev}</span>
          </div>
          <div key={`b-${state.flipKey}`} className={`flip-half flip-half-bottom ${bottomClass} flip-flap-bottom`}>
            <span className="flip-digit-bottom">{state.curr}</span>
          </div>
        </>
      )}

      <div className={hingeClass} />
    </div>
  );
};

const FlipGroup: React.FC<{
  value: string;
  label: string;
  accent?: boolean;
  styleMode: CountdownStyle;
}> = ({ value, label, accent, styleMode }) => {
  const chars = value.split('');
  return (
    <div className="flex flex-col items-center gap-1">
      <div className="flex items-center gap-[3px]">
        {chars.map((ch, idx) => (
          <DigitTile key={`${styleMode}-${label}-${chars.length}-${idx}`} char={ch} accent={accent} styleMode={styleMode} />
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
  acl2027_arr: 'ACL 2027',
  arr_mar2027: 'ARR 3月',
  acl2027_kyoto: '京都主会',
};

const DISPLAY_TITLES: Record<string, string> = {
  acl2027_arr: 'ACL 2027',
  arr_mar2027: 'ARR 3月',
  acl2027_kyoto: 'ACL 京都',
};

export const FlipCountdown: React.FC<FlipCountdownProps> = ({ deadlines }) => {
  // Keep only conference/submission milestones (omit internal sprint gates per user preference)
  const visibleDeadlines = deadlines.filter((d) => d.id !== 'gate_1b');
  const [selectedId, setSelectedId] = useState<string>(visibleDeadlines[0]?.id || 'acl2027_arr');
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [styleMode, setStyleMode] = useState<CountdownStyle>(() => {
    try {
      const saved = localStorage.getItem(STYLE_STORAGE_KEY) as CountdownStyle | null;
      if (saved === 'paper' || saved === 'glass' || saved === 'mechanical') return saved;
    } catch {
      // ignore
    }
    return 'paper';
  });

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const cycleStyle = () => {
    const idx = STYLE_META.findIndex((s) => s.id === styleMode);
    const next = STYLE_META[(idx + 1) % STYLE_META.length].id;
    setStyleMode(next);
    try {
      localStorage.setItem(STYLE_STORAGE_KEY, next);
    } catch {
      // ignore
    }
  };

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
  }, []);

  const active = visibleDeadlines.find((d) => d.id === selectedId) || visibleDeadlines[0];
  if (!active) return null;

  const cd = getCountdownParts(active.isoUtc, nowMs);
  const daysStr = cd.expired ? '00' : cd.days < 10 ? pad2(cd.days) : String(cd.days);
  const hoursStr = cd.expired ? '00' : pad2(cd.hours);
  const minsStr = cd.expired ? '00' : pad2(cd.minutes);
  const secsStr = cd.expired ? '00' : pad2(cd.seconds);
  const dateHint = active.displayAoE.replace(/^预计\s*/, '').replace(/^20\d\d-/, '').replace(' 23:59', '');
  const activeStyleLabel = STYLE_META.find((s) => s.id === styleMode)?.label || '纸页';

  return (
    <aside
      onPointerMove={handlePointerMove}
      className="liquid-glass rounded-2xl px-2.5 py-2 sm:px-3.5 sm:py-2.5 flex flex-col gap-2 max-w-[calc(100vw-24px)]"
      aria-label={`${active.name} 倒计时：剩余 ${daysStr} 天 ${hoursStr} 时 ${minsStr} 分 ${secsStr} 秒`}
    >
      {/* Top Row: Active Conference + Target Switcher + Style Customizer */}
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

        <div className="flex items-center gap-1 shrink-0">
          <div
            className="inline-flex items-center gap-0.5 rounded-full p-0.5 border"
            style={{ backgroundColor: 'rgba(255,253,248,0.28)', borderColor: 'var(--border)' }}
            role="tablist"
            aria-label="切换倒计时目标"
          >
            {visibleDeadlines.map((dl) => {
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
                  style={{ color: 'var(--ink)', opacity: isSel ? 1 : 0.78 }}
                >
                  {SHORT_LABELS[dl.id] || dl.name}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={cycleStyle}
            className="pressable h-6 px-2 rounded-full border inline-flex items-center gap-1 text-[10px] font-medium cursor-pointer whitespace-nowrap"
            style={{
              backgroundColor: 'rgba(255,255,255,0.34)',
              borderColor: 'var(--border)',
              color: 'var(--ink-2)',
            }}
            title="切换倒计时风格（纸页翻折 / 液态浮雕 / 机械翻牌）"
            aria-label={`切换倒计时风格，当前：${activeStyleLabel}`}
          >
            <Layers className="w-2.5 h-2.5" />
            <span>{activeStyleLabel}</span>
          </button>
        </div>
      </div>

      {/* Live Countdown Digit Row */}
      <div className="flex items-start justify-center gap-1.5 sm:gap-2">
        <FlipGroup value={daysStr} label="DAYS" accent styleMode={styleMode} />
        <span className="font-mono-num text-sm sm:text-base font-bold pt-1.5 sm:pt-2 opacity-50" style={{ color: 'var(--ink)' }}>:</span>
        <FlipGroup value={hoursStr} label="HRS" styleMode={styleMode} />
        <span className="font-mono-num text-sm sm:text-base font-bold pt-1.5 sm:pt-2 opacity-50" style={{ color: 'var(--ink)' }}>:</span>
        <FlipGroup value={minsStr} label="MIN" styleMode={styleMode} />
        <span className="font-mono-num text-sm sm:text-base font-bold pt-1.5 sm:pt-2 opacity-50" style={{ color: 'var(--ink)' }}>:</span>
        <FlipGroup value={secsStr} label="SEC" styleMode={styleMode} />
      </div>
    </aside>
  );
};
