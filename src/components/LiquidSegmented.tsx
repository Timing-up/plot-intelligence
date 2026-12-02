import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

export interface LiquidOption<T extends string = string> {
  id: T;
  label: string;
  badge?: string | number;
  dotColor?: string;
  icon?: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
}

interface LiquidSegmentedProps<T extends string = string> {
  options: LiquidOption<T>[];
  value: T;
  onChange: (id: T) => void;
  ariaLabel: string;
  size?: 'sm' | 'md';
  className?: string;
}

/**
 * Reusable Optical Liquid-Glass Segmented Control with Dynamic Pointer-Tracking Magnifier Lens.
 * Brings unified Apple-grade refractive glass physics across every subpage switcher.
 */
export function LiquidSegmented<T extends string = string>({
  options,
  value,
  onChange,
  ariaLabel,
  size = 'sm',
  className = '',
}: LiquidSegmentedProps<T>) {
  const btnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [hoveredId, setHoveredId] = useState<T | null>(null);
  const [lens, setLens] = useState<{ left: number; width: number; ready: boolean }>({
    left: 3,
    width: 64,
    ready: false,
  });

  const targetId = hoveredId || value;

  const measure = useCallback((id: T) => {
    const el = btnRefs.current[id];
    if (!el) return;
    setLens({ left: el.offsetLeft, width: el.offsetWidth, ready: true });
  }, []);

  useLayoutEffect(() => {
    measure(targetId);
  }, [targetId, options.length, measure]);

  useEffect(() => {
    const onResize = () => measure(hoveredId || value);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [hoveredId, value, measure]);

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
  }, []);

  const heightCls = size === 'md' ? 'h-9 px-3.5 text-xs' : 'h-7 px-2.5 text-[11px]';

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      onPointerMove={handlePointerMove}
      onMouseLeave={() => setHoveredId(null)}
      className={`liquid-glass relative inline-flex items-center rounded-full p-1 gap-0.5 max-w-full overflow-x-auto no-scrollbar ${className}`}
    >
      <span
        aria-hidden="true"
        className={`liquid-lens ${hoveredId ? 'liquid-lens-magnifying' : ''}`}
        style={{
          width: `${lens.width}px`,
          transform: `translate3d(${lens.left}px, 0, 0) scaleY(${hoveredId ? 1.1 : 1})`,
          opacity: lens.ready ? 1 : 0,
        }}
      />
      {options.map((opt) => {
        const Icon = opt.icon;
        const isActive = opt.id === value;
        const isMagnified = opt.id === targetId;
        return (
          <button
            key={opt.id}
            ref={(el) => {
              btnRefs.current[opt.id] = el;
            }}
            type="button"
            role="tab"
            aria-selected={isActive}
            onMouseEnter={() => setHoveredId(opt.id)}
            onFocus={() => setHoveredId(opt.id)}
            onBlur={() => setHoveredId(null)}
            onClick={() => onChange(opt.id)}
            className={`relative z-10 inline-flex items-center gap-1.5 rounded-full font-medium cursor-pointer whitespace-nowrap transition-transform duration-200 ${heightCls}`}
            style={{
              color: isMagnified ? 'var(--ink)' : 'var(--ink-2)',
              transform: isMagnified && hoveredId ? 'scale(1.06)' : 'scale(1)',
            }}
          >
            {opt.dotColor && (
              <span
                className="w-1.5 h-1.5 rounded-full shrink-0"
                style={{ backgroundColor: opt.dotColor }}
              />
            )}
            {Icon && (
              <Icon
                className="w-3.5 h-3.5 shrink-0"
                style={{ color: isActive || isMagnified ? 'var(--teal)' : 'var(--ink-3)' }}
              />
            )}
            <span>{opt.label}</span>
            {opt.badge !== undefined && (
              <span
                className="font-mono-num text-[10px] opacity-75"
                style={{ color: isMagnified ? 'var(--ink-2)' : 'var(--ink-3)' }}
              >
                {opt.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
