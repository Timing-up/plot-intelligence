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
    objectPosition: '50% 78%',
    icon: Flower2,
  },
  {
    id: 'summer',
    label: '夏',
    tag: '苍翠五色',
    src: './scenes/jiuzhaigou-summer.webp',
    objectPosition: '50% 76%',
    icon: Sun,
  },
  {
    id: 'autumn',
    label: '秋',
    tag: '九寨彩林',
    src: './scenes/jiuzhaigou-autumn.webp',
    objectPosition: '50% 76%',
    icon: Leaf,
  },
  {
    id: 'winter',
    label: '冬',
    tag: '蓝冰飞雪',
    src: './scenes/jiuzhaigou-winter.webp',
    objectPosition: '50% 76%',
    icon: Snowflake,
  },
];

/**
 * Jiuzhaigou Five-Color Lake (九寨沟五色海) High-Resolution 4-Season Panoramic Backdrop:
 * - Four camera-aligned high-resolution photographic scenes (Spring / Summer / Autumn / Winter)
 *   modeled directly after the Jiuzhaigou Five-Color Lake valley, snow peak, pavilion & turquoise mirror lake.
 * - Seamless 750ms crossfade between seasons + gentle atmospheric breathing motion.
 * - Cinematic starlit highland twilight grading in Dark Mode.
 * - Lightweight transparent canvas overlay rendering ONLY delicate ambient water sparkles,
 *   drifting seasonal petals/leaves/snowflakes, and pinpoint night stars.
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

    // Deterministic pseudo-random generator for ambient particles, glints, and night stars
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
      vy: 0.016 + rPart() * 0.026,
      size: 1.6 + rPart() * 2.6,
      phase: rPart() * Math.PI * 2,
      spin: (rPart() - 0.5) * 2.4,
      toneIdx: i % 3,
    }));

    const rGlint = rng(31415);
    const glints = Array.from({ length: 26 }, () => ({
      x: 0.06 + rGlint() * 0.88,
      y: 0.68 + rGlint() * 0.24,
      len: 10 + rGlint() * 22,
      phase: rGlint() * Math.PI * 2,
      speed: 1.1 + rGlint() * 1.4,
    }));

    const rStar = rng(99103);
    const stars = Array.from({ length: 62 }, () => ({
      x: rStar(),
      y: 0.04 + rStar() * 0.40,
      r: rStar() > 0.82 ? 1.55 : 0.95,
      phase: rStar() * Math.PI * 2,
      speed: 0.8 + rStar() * 1.3,
    }));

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
      ctx.clearRect(0, 0, W, H);

      const isDark = theme === 'dark';

      // 1. Delicate pinpoint alpine starfield in Dark Mode upper sky
      if (isDark) {
        for (const s of stars) {
          const twinkle = 0.24 + 0.72 * (0.5 + 0.5 * Math.sin(time * s.speed + s.phase));
          const sx = s.x * W;
          const sy = s.y * H;
          ctx.fillStyle = `rgba(232, 246, 255, ${twinkle.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 2. Subtle sparkling water-surface glints on the crystal Five-Color Lake zone
      ctx.save();
      ctx.lineCap = 'round';
      for (const g of glints) {
        const pulse = Math.pow(0.5 + 0.5 * Math.sin(time * g.speed + g.phase), 2.4);
        const alpha = (isDark ? 0.24 : 0.34) * pulse;
        if (alpha < 0.03) continue;
        const gx = g.x * W + Math.sin(time * 0.7 + g.phase) * 5;
        const gy = g.y * H;
        ctx.strokeStyle = isDark
          ? `rgba(176, 236, 250, ${alpha.toFixed(2)})`
          : `rgba(255, 255, 255, ${alpha.toFixed(2)})`;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(gx - g.len * 0.5, gy);
        ctx.lineTo(gx + g.len * 0.5, gy);
        ctx.stroke();
      }
      ctx.restore();

      // 3. Delicate seasonal ambient drift (blossoms / sunlit motes / maple leaves / soft snow)
      if (season === 'spring') {
        const petalColors = isDark
          ? ['rgba(247, 198, 214, 0.58)', 'rgba(255, 224, 232, 0.48)', 'rgba(240, 178, 200, 0.52)']
          : ['rgba(252, 202, 218, 0.85)', 'rgba(255, 234, 240, 0.88)', 'rgba(245, 178, 198, 0.78)'];
        for (const pt of particles) {
          const px = (((pt.x + time * pt.vx) % 1.06) + 1.06) % 1.06 - 0.03;
          const py = (((pt.y + time * pt.vy * 0.75) % 1.06) + 1.06) % 1.06 - 0.03;
          const sway = Math.sin(time * 1.8 + pt.phase) * 8;
          ctx.save();
          ctx.translate(px * W + sway, py * H);
          ctx.rotate(time * pt.spin + pt.phase);
          ctx.fillStyle = petalColors[pt.toneIdx];
          ctx.beginPath();
          ctx.ellipse(0, 0, pt.size * 1.15, pt.size * 0.55, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      } else if (season === 'autumn') {
        const leafColors = isDark
          ? ['rgba(232, 162, 74, 0.62)', 'rgba(216, 102, 64, 0.58)', 'rgba(242, 196, 98, 0.52)']
          : ['rgba(235, 154, 48, 0.88)', 'rgba(208, 76, 46, 0.84)', 'rgba(245, 198, 72, 0.85)'];
        for (const pt of particles) {
          const px = (((pt.x + time * pt.vx * 1.1) % 1.06) + 1.06) % 1.06 - 0.03;
          const py = (((pt.y + time * pt.vy * 0.9) % 1.06) + 1.06) % 1.06 - 0.03;
          const sway = Math.sin(time * 2.1 + pt.phase) * 10;
          ctx.save();
          ctx.translate(px * W + sway, py * H);
          ctx.rotate(time * pt.spin + pt.phase);
          ctx.fillStyle = leafColors[pt.toneIdx];
          ctx.beginPath();
          ctx.ellipse(0, 0, pt.size * 1.35, pt.size * 0.62, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      } else if (season === 'winter') {
        for (const pt of particles) {
          const px = (((pt.x + time * pt.vx * 0.55) % 1.04) + 1.04) % 1.04 - 0.02;
          const py = (((pt.y + time * pt.vy * 0.85) % 1.04) + 1.04) % 1.04 - 0.02;
          const sway = Math.sin(time * 1.4 + pt.phase) * 6;
          const rad = pt.size * 0.72;
          const snowGrad = ctx.createRadialGradient(px * W + sway, py * H, 0, px * W + sway, py * H, rad * 1.6);
          snowGrad.addColorStop(0, isDark ? 'rgba(235, 248, 255, 0.86)' : 'rgba(255, 255, 255, 0.92)');
          snowGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
          ctx.fillStyle = snowGrad;
          ctx.beginPath();
          ctx.arc(px * W + sway, py * H, rad * 1.6, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // Summer: ultra-delicate sunlit alpine air motes floating gently
        for (let i = 0; i < 16; i++) {
          const pt = particles[i];
          const px = (((pt.x + time * pt.vx * 0.35) % 1) + 1) % 1;
          const py = (((pt.y - time * pt.vy * 0.18) % 1) + 1) % 1;
          const glow = 0.22 + 0.38 * (0.5 + 0.5 * Math.sin(time * 1.5 + pt.phase));
          ctx.fillStyle = isDark
            ? `rgba(182, 238, 245, ${(glow * 0.65).toFixed(2)})`
            : `rgba(255, 253, 240, ${(glow * 0.85).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(px * W, py * H, pt.size * 0.55, 0, Math.PI * 2);
          ctx.fill();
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
    <div className="relative w-full h-[356px] sm:h-[412px] lg:h-[456px] overflow-hidden select-none">
      {/* 1. Four Camera-Aligned High-Resolution Seasonal Panoramas with Seamless Crossfade */}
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
                opacity: isActive ? 1 : 0,
                filter: isDark
                  ? 'brightness(0.46) contrast(1.16) saturate(0.86) hue-rotate(-7deg)'
                  : 'brightness(1.01) saturate(1.04) contrast(1.02)',
                transition: 'opacity 750ms cubic-bezier(0.23, 1, 0.32, 1), filter 500ms ease',
              }}
            />
          );
        })}
      </div>

      {/* 2. Subtle Atmospheric Lighting & Bottom Mist Dissolve into Page Surface */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background: isDark
            ? 'linear-gradient(180deg, rgba(6, 15, 32, 0.56) 0%, rgba(10, 26, 46, 0.20) 36%, rgba(10, 22, 34, 0.16) 64%, rgba(15, 22, 29, 0.78) 86%, #0f161d 100%)'
            : 'linear-gradient(180deg, rgba(16, 48, 86, 0.16) 0%, rgba(16, 48, 86, 0) 24%, rgba(243, 246, 248, 0) 68%, rgba(243, 246, 248, 0.72) 88%, #f3f6f8 100%)',
          transition: 'background 400ms ease',
        }}
      />

      {/* 3. Delicate Ambient Particle / Lake Shimmer / Starlight Canvas */}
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
              title={paused ? '继续湖面微光与四季漂浮动画' : '暂停背景微动效'}
              aria-label={paused ? '继续背景微动效' : '暂停背景微动效'}
            >
              {paused ? <Play className="w-3.5 h-3.5 ml-0.5" /> : <Pause className="w-3.5 h-3.5" />}
            </button>

            <div
              className="liquid-glass rounded-full p-0.5 inline-flex items-center gap-0.5"
              role="group"
              aria-label="切换九寨沟五色海四季风景"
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
