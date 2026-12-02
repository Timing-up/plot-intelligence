import React, { useEffect, useRef } from 'react';
import { Flower2, Leaf, Pause, Play, Snowflake, Sun } from 'lucide-react';

export type SeasonId = 'spring' | 'summer' | 'autumn' | 'winter';

interface JiuzhaigouSkyProps {
  theme: 'light' | 'dark';
  season: SeasonId;
  onChangeSeason: (s: SeasonId) => void;
  paused: boolean;
  onTogglePause: () => void;
  rightOverlay?: React.ReactNode;
}

const SEASONS: {
  id: SeasonId;
  label: string;
  tag: string;
  src: string;
  objectPosition: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: 'spring',
    label: '春',
    tag: '山花初融',
    src: './scenes/jiuzhaigou-spring.webp',
    objectPosition: '50% 82%',
    icon: Flower2,
  },
  {
    id: 'summer',
    label: '夏',
    tag: '苍翠五色',
    src: './scenes/jiuzhaigou-summer.webp',
    objectPosition: '50% 82%',
    icon: Sun,
  },
  {
    id: 'autumn',
    label: '秋',
    tag: '九寨彩林',
    src: './scenes/jiuzhaigou-autumn.webp',
    objectPosition: '50% 82%',
    icon: Leaf,
  },
  {
    id: 'winter',
    label: '冬',
    tag: '蓝冰飞雪',
    src: './scenes/jiuzhaigou-winter.webp',
    objectPosition: '50% 82%',
    icon: Snowflake,
  },
];

/**
 * Jiuzhaigou Five-Color Lake (九寨沟五色海) Modern Hi-Bit Pixel-Art 4-Season Backdrop:
 * - Four pixel-aligned high-craft pixel-art panoramas (Spring / Summer / Autumn / Winter)
 *   sharing identical valley silhouettes, clouds, red lakeside pavilion, shoreline & mossy stump.
 * - Seamless 750ms crossfade between seasons + gentle atmospheric breathing motion.
 * - Starlit indigo twilight pixel grading in Dark Mode.
 * - Crisp grid-snapped pixel-art canvas overlay: horizontal pixel lake sparkles, seasonal pixel
 *   blossoms/leaves/snowflakes, gliding tiny pixel birds in Summer, and cross-twinkling pixel stars at night.
 */
export const JiuzhaigouSky: React.FC<JiuzhaigouSkyProps> = ({
  theme,
  season,
  onChangeSeason,
  paused,
  onTogglePause,
  rightOverlay,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    let t = 0;

    const rng = (seed: number) => {
      let s = seed >>> 0;
      return () => {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
      };
    };

    const rPart = rng(88421);
    const particles = Array.from({ length: 34 }, (_, i) => ({
      x: rPart(),
      y: rPart(),
      vx: 0.008 + rPart() * 0.015,
      vy: 0.016 + rPart() * 0.024,
      size: rPart() > 0.55 ? 3 : 2,
      phase: rPart() * Math.PI * 2,
      toneIdx: i % 3,
    }));

    const rGlint = rng(31415);
    const glints = Array.from({ length: 28 }, () => ({
      x: 0.05 + rGlint() * 0.9,
      y: 0.66 + rGlint() * 0.25,
      len: 10 + Math.floor(rGlint() * 18),
      phase: rGlint() * Math.PI * 2,
      speed: 1.2 + rGlint() * 1.4,
    }));

    const rStar = rng(99103);
    const stars = Array.from({ length: 64 }, (_, i) => ({
      x: rStar(),
      y: 0.04 + rStar() * 0.42,
      big: i % 7 === 0,
      phase: rStar() * Math.PI * 2,
      speed: 0.9 + rStar() * 1.4,
    }));

    const birds = [
      { ox: 0.14, oy: 0.24, speed: 0.018, phase: 0.0 },
      { ox: 0.17, oy: 0.26, speed: 0.018, phase: 1.1 },
      { ox: 0.20, oy: 0.23, speed: 0.018, phase: 2.3 },
    ];

    // Snap coordinates to a crisp 2px pixel-art virtual grid
    const pxGrid = (v: number) => Math.round(v / 2) * 2;

    const drawFrame = (time: number) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const W = Math.max(Math.floor(rect.width), 320);
      const H = Math.max(Math.floor(rect.height), 260);
      if (canvas.width !== W * dpr || canvas.height !== H * dpr) {
        canvas.width = W * dpr;
        canvas.height = H * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, W, H);

      const isDark = theme === 'dark';

      // 1. Crisp square & plus-twinkle pixel stars in Dark Mode upper sky
      if (isDark) {
        for (const s of stars) {
          const twinkle = 0.22 + 0.76 * (0.5 + 0.5 * Math.sin(time * s.speed + s.phase));
          const sx = pxGrid(s.x * W);
          const sy = pxGrid(s.y * H);
          ctx.fillStyle = `rgba(235, 248, 255, ${twinkle.toFixed(2)})`;
          ctx.fillRect(sx, sy, 2, 2);
          if (s.big && twinkle > 0.62) {
            ctx.fillStyle = `rgba(210, 238, 255, ${(twinkle * 0.55).toFixed(2)})`;
            ctx.fillRect(sx - 2, sy, 6, 2);
            ctx.fillRect(sx, sy - 2, 2, 6);
          }
        }
      }

      // 2. Crisp horizontal pixel-art water shimmer dashes on Five-Color Lake
      for (const g of glints) {
        const pulse = Math.pow(0.5 + 0.5 * Math.sin(time * g.speed + g.phase), 2.5);
        const alpha = (isDark ? 0.26 : 0.42) * pulse;
        if (alpha < 0.04) continue;
        const gx = pxGrid(g.x * W + Math.sin(time * 0.7 + g.phase) * 4);
        const gy = pxGrid(g.y * H);
        const gw = Math.max(4, pxGrid(g.len * (0.65 + pulse * 0.35)));
        ctx.fillStyle = isDark
          ? `rgba(170, 240, 252, ${alpha.toFixed(2)})`
          : `rgba(255, 255, 255, ${alpha.toFixed(2)})`;
        ctx.fillRect(gx, gy, gw, 2);
      }

      // 3. Subtle gliding pixel-art birds in bright daytime Summer/Spring sky
      if (!isDark && (season === 'summer' || season === 'spring')) {
        ctx.fillStyle = 'rgba(34, 62, 92, 0.55)';
        for (const b of birds) {
          const bx = pxGrid((((b.ox + time * b.speed) % 1.16) - 0.08) * W);
          const by = pxGrid((b.oy + Math.sin(time * 1.2 + b.phase) * 0.012) * H);
          const wingUp = Math.sin(time * 6.5 + b.phase) > 0;
          ctx.fillRect(bx, by, 2, 2);
          if (wingUp) {
            ctx.fillRect(bx - 4, by - 2, 4, 2);
            ctx.fillRect(bx + 2, by - 2, 4, 2);
          } else {
            ctx.fillRect(bx - 4, by + 2, 4, 2);
            ctx.fillRect(bx + 2, by + 2, 4, 2);
          }
        }
      }

      // 4. Crisp square pixel-art seasonal particles
      if (season === 'spring') {
        const colors = isDark
          ? ['rgba(255, 206, 224, 0.65)', 'rgba(255, 234, 242, 0.55)', 'rgba(248, 178, 204, 0.60)']
          : ['rgba(255, 194, 216, 0.92)', 'rgba(255, 236, 242, 0.92)', 'rgba(246, 166, 194, 0.88)'];
        for (const pt of particles) {
          const px = pxGrid(((((pt.x + time * pt.vx) % 1.04) + 1.04) % 1.04 - 0.02) * W + Math.sin(time * 1.9 + pt.phase) * 8);
          const py = pxGrid(((((pt.y + time * pt.vy * 0.72) % 1.04) + 1.04) % 1.04 - 0.02) * H);
          ctx.fillStyle = colors[pt.toneIdx];
          ctx.fillRect(px, py, pt.size + 2, pt.size);
        }
      } else if (season === 'autumn') {
        const colors = isDark
          ? ['rgba(238, 168, 72, 0.72)', 'rgba(218, 92, 58, 0.68)', 'rgba(246, 204, 96, 0.64)']
          : ['rgba(242, 162, 42, 0.94)', 'rgba(212, 68, 42, 0.90)', 'rgba(248, 206, 70, 0.92)'];
        for (const pt of particles) {
          const px = pxGrid(((((pt.x + time * pt.vx * 1.1) % 1.04) + 1.04) % 1.04 - 0.02) * W + Math.sin(time * 2.1 + pt.phase) * 10);
          const py = pxGrid(((((pt.y + time * pt.vy * 0.86) % 1.04) + 1.04) % 1.04 - 0.02) * H);
          ctx.fillStyle = colors[pt.toneIdx];
          ctx.fillRect(px, py, pt.size + 2, pt.size);
          ctx.fillRect(px + 2, py + 2, 2, 2);
        }
      } else if (season === 'winter') {
        for (const pt of particles) {
          const px = pxGrid(((((pt.x + time * pt.vx * 0.55) % 1.04) + 1.04) % 1.04 - 0.02) * W + Math.sin(time * 1.4 + pt.phase) * 6);
          const py = pxGrid(((((pt.y + time * pt.vy * 0.82) % 1.04) + 1.04) % 1.04 - 0.02) * H);
          ctx.fillStyle = isDark ? 'rgba(235, 248, 255, 0.84)' : 'rgba(255, 255, 255, 0.92)';
          ctx.fillRect(px, py, pt.size, pt.size);
        }
      } else {
        // Summer: gentle sunlit pixel air sparkles
        for (let i = 0; i < 16; i++) {
          const pt = particles[i];
          const px = pxGrid(((((pt.x + time * pt.vx * 0.32) % 1) + 1) % 1) * W);
          const py = pxGrid(((((pt.y - time * pt.vy * 0.16) % 1) + 1) % 1) * H);
          const glow = 0.25 + 0.48 * (0.5 + 0.5 * Math.sin(time * 1.6 + pt.phase));
          ctx.fillStyle = isDark
            ? `rgba(176, 240, 248, ${(glow * 0.68).toFixed(2)})`
            : `rgba(255, 254, 236, ${(glow * 0.90).toFixed(2)})`;
          ctx.fillRect(px, py, 2, 2);
        }
      }
    };

    let lastTs = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - lastTs) / 1000, 0.08);
      lastTs = now;
      if (!paused && !reducedMotion) {
        t += dt;
      }
      drawFrame(t);
      if (!paused && !reducedMotion) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    drawFrame(t);
    if (!paused && !reducedMotion) {
      rafId = window.requestAnimationFrame(tick);
    }

    const onResize = () => drawFrame(t);
    window.addEventListener('resize', onResize);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
    };
  }, [theme, season, paused]);

  const activeSeason = SEASONS.find((s) => s.id === season) || SEASONS[1];
  const isDark = theme === 'dark';

  return (
    <div className="relative w-full h-[356px] sm:h-[416px] lg:h-[460px] overflow-hidden select-none">
      {/* 1. Four Pixel-Aligned Modern Hi-Bit Pixel-Art Seasonal Panoramas */}
      <div
        className={`absolute inset-0 scenic-breathe ${paused ? 'scenic-paused' : ''}`}
        aria-hidden="true"
      >
        {SEASONS.map((s) => {
          const isActive = s.id === season;
          return (
            <img
              key={s.id}
              src={s.src}
              alt=""
              loading={s.id === 'summer' || isActive ? 'eager' : 'lazy'}
              decoding="async"
              className="absolute inset-0 w-full h-full object-cover"
              style={{
                objectPosition: s.objectPosition,
                imageRendering: 'pixelated',
                opacity: isActive ? 1 : 0,
                filter: isDark
                  ? 'brightness(0.47) contrast(1.16) saturate(0.90) hue-rotate(-8deg)'
                  : 'brightness(1.01) saturate(1.03)',
                transition: 'opacity 750ms cubic-bezier(0.23, 1, 0.32, 1), filter 500ms ease',
              }}
            />
          );
        })}
      </div>

      {/* 2. Subtle Atmospheric Twilight Wash & Soft Bottom Mist Dissolve */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background: isDark
            ? 'linear-gradient(180deg, rgba(6, 15, 34, 0.56) 0%, rgba(10, 26, 48, 0.22) 38%, rgba(10, 22, 34, 0.16) 66%, rgba(14, 20, 26, 0.78) 88%, #0e141a 100%)'
            : 'linear-gradient(180deg, rgba(16, 48, 86, 0.14) 0%, rgba(16, 48, 86, 0) 22%, rgba(243, 239, 230, 0) 70%, rgba(243, 239, 230, 0.72) 89%, #f3efe6 100%)',
          transition: 'background 400ms ease',
        }}
      />

      {/* 3. Crisp Grid-Snapped Pixel Ambient Overlay (Lake Glints / Seasonal Pixels / Night Stars) */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full block pointer-events-none"
        aria-hidden="true"
      />

      {/* 4. Top Overlay Row aligned with Header: Left Four-Season Switcher & Right Mechanical Flip-Clock */}
      <div className="absolute inset-x-0 top-15 sm:top-[68px] z-20 pointer-events-none px-3 sm:px-6">
        <div className="max-w-[1400px] mx-auto flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2.5">
          {/* Top-left floating Liquid Glass controls: Pause + Four-Season Jiuzhaigou Switcher */}
          <div className="pointer-events-auto flex items-center gap-2 self-start">
            <button
              type="button"
              onClick={onTogglePause}
              className="liquid-glass pressable w-8 h-8 rounded-full flex items-center justify-center cursor-pointer"
              style={{ color: 'var(--ink)' }}
              title={paused ? '继续像素微光与四季动效' : '暂停背景微动效'}
              aria-label={paused ? '继续背景微动效' : '暂停背景微动效'}
            >
              {paused ? <Play className="w-3.5 h-3.5 ml-0.5" /> : <Pause className="w-3.5 h-3.5" />}
            </button>

            <div
              className="liquid-glass rounded-full p-0.5 inline-flex items-center gap-0.5"
              role="group"
              aria-label="切换九寨沟五色海四季像素风景"
            >
              {SEASONS.map((s) => {
                const Icon = s.icon;
                const active = s.id === season;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => onChangeSeason(s.id)}
                    className={`pressable h-7 px-2.5 rounded-full inline-flex items-center gap-1 text-[11px] font-medium cursor-pointer ${
                      active ? 'liquid-active-thumb' : ''
                    }`}
                    style={{ color: active ? 'var(--ink)' : 'var(--ink-2)' }}
                    title={`九寨沟 · ${s.label}（${s.tag}）`}
                  >
                    <Icon className="w-3 h-3" />
                    <span>{s.label}</span>
                  </button>
                );
              })}
            </div>

            <span
              className="hidden lg:inline-flex liquid-glass rounded-full px-2.5 h-7 items-center text-[11px] font-medium"
              style={{ color: 'var(--ink-2)' }}
            >
              九寨沟五色海 · {activeSeason.tag}
            </span>
          </div>

          {/* Top-right floating Mechanical Flip-Clock Countdown */}
          {rightOverlay && (
            <div className="pointer-events-auto self-end sm:self-start">
              {rightOverlay}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
