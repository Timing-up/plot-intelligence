import React, { useEffect, useRef } from 'react';
import { Pause, Play } from 'lucide-react';

interface AtmosphericSkyProps {
  theme: 'light' | 'dark';
  paused: boolean;
  onTogglePause: () => void;
}

/**
 * Painterly posterized cloudscape + Narrative Suspension Bridge horizon inspired by Chora Studio.
 * - Light mode: periwinkle / lilac-mist sunlit skyscape with crisp plum-slate narrative bridge.
 * - Dark mode: plum / magenta-rose starry dusk skyscape with luminous golden story-train pulse.
 * - Zero external assets; low-resolution pixel-stepped offscreen noise scaled smoothly for
 *   authentic hand-painted posterized cloud bands at <1% CPU.
 */
export const AtmosphericSky: React.FC<AtmosphericSkyProps> = ({
  theme,
  paused,
  onTogglePause,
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

    // Offscreen low-res buffer for painterly posterized cloud contours
    const off = document.createElement('canvas');
    const offCtx = off.getContext('2d');
    if (!offCtx) return;

    const LW = 220;
    const LH = 82;
    off.width = LW;
    off.height = LH;

    // Deterministic value noise table
    const perm = new Uint8Array(512);
    let seed = 20261202;
    for (let i = 0; i < 256; i++) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      perm[i] = seed & 255;
      perm[i + 256] = perm[i];
    }

    const fade = (x: number) => x * x * (3 - 2 * x);
    const lerp = (a: number, b: number, u: number) => a + (b - a) * u;

    const hash2 = (x: number, y: number) => {
      const xi = ((x % 256) + 256) & 255;
      const yi = ((y % 256) + 256) & 255;
      return perm[(perm[xi] + yi) & 255] / 255;
    };

    const noise2 = (x: number, y: number) => {
      const xi = Math.floor(x);
      const yi = Math.floor(y);
      const xf = fade(x - xi);
      const yf = fade(y - yi);
      const a = hash2(xi, yi);
      const b = hash2(xi + 1, yi);
      const c = hash2(xi, yi + 1);
      const d = hash2(xi + 1, yi + 1);
      return lerp(lerp(a, b, xf), lerp(c, d, xf), yf);
    };

    const fbm = (x: number, y: number) => {
      return (
        0.54 * noise2(x, y) +
        0.28 * noise2(x * 2.05 + 11.3, y * 2.05 + 4.7) +
        0.18 * noise2(x * 4.2 + 23.1, y * 4.2 + 13.9)
      );
    };

    // Posterized cloud color ramps matching Chora light & dark palettes
    const lightRamp: [number, number, number][] = [
      [88, 86, 134],   // deep slate lavender sky
      [126, 125, 174], // dusk periwinkle
      [164, 165, 208], // soft periwinkle
      [196, 199, 232], // misty blue-lilac
      [226, 224, 244], // pale cloud body
      [246, 245, 252], // sunlit cloud crest
    ];

    const darkRamp: [number, number, number][] = [
      [58, 36, 62],    // deep aubergine night
      [96, 48, 86],    // twilight plum
      [148, 54, 102],  // magenta cloud ridge
      [194, 86, 130],  // dusty rose glow
      [224, 144, 176], // rose pink mist
      [244, 210, 226], // moonlit cloud edge
    ];

    // Fixed twinkling stars for dark dusk sky
    const stars = Array.from({ length: 58 }, (_, i) => ({
      x: ((i * 73.13 + 17) % 100) / 100,
      y: ((i * 41.7 + 7) % 58) / 100,
      r: (i % 3 === 0 ? 1.5 : 1.0),
      phase: i * 0.9,
    }));

    const imgData = offCtx.createImageData(LW, LH);
    const pixels = imgData.data;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(Math.floor(rect.width), 320);
      const h = Math.max(Math.floor(rect.height), 220);
      if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
        canvas.width = w * dpr;
        canvas.height = h * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawFrame = (time: number) => {
      resize();
      const rect = canvas.getBoundingClientRect();
      const W = Math.max(rect.width, 320);
      const H = Math.max(rect.height, 220);
      const ramp = theme === 'dark' ? darkRamp : lightRamp;

      // 1. Render posterized drifting cloud bands into low-res buffer
      const driftX = time * 0.018;
      const driftY = time * 0.004;

      for (let y = 0; y < LH; y++) {
        const ny = y / LH;
        for (let x = 0; x < LW; x++) {
          const nx = x / LW;
          // Diagonal sweeping cloud formations
          const v =
            fbm(nx * 4.4 + driftX - ny * 0.9, ny * 3.1 + driftY) +
            (ny > 0.62 ? (ny - 0.62) * 0.72 : 0) -
            (ny < 0.28 ? (0.28 - ny) * 0.16 : 0);

          const clamped = Math.max(0, Math.min(0.999, (v - 0.18) / 0.72));
          const band = Math.floor(clamped * ramp.length);
          const col = ramp[band];
          const idx = (y * LW + x) * 4;
          pixels[idx] = col[0];
          pixels[idx + 1] = col[1];
          pixels[idx + 2] = col[2];
          pixels[idx + 3] = 255;
        }
      }
      offCtx.putImageData(imgData, 0, 0);

      // Blit with crisp posterized painterliness
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(off, 0, 0, W, H);
      ctx.imageSmoothingEnabled = true;

      // 2. Twinkling stars in dark dusk sky
      if (theme === 'dark') {
        for (const s of stars) {
          const alpha = 0.25 + 0.65 * (0.5 + 0.5 * Math.sin(time * 0.8 + s.phase));
          ctx.fillStyle = `rgba(255, 245, 248, ${alpha.toFixed(2)})`;
          ctx.fillRect(Math.round(s.x * W), Math.round(s.y * H), s.r, s.r);
        }
      }

      // 3. Minimalist Silhouette Narrative Suspension Bridge across the cloud horizon
      const deckY = Math.round(H * 0.74);
      const silColor = theme === 'dark' ? '#2c172b' : '#2a243d';
      const span = Math.max(240, Math.min(340, W / 4.2));
      const towerCount = Math.ceil(W / span) + 1;
      const startX = -((W % span) * 0.5);

      // Soft steam / ink trail behind moving narrative train
      const trainCycle = ((time * 28) % (W + 260)) - 130;
      const trainY = deckY - 9;

      ctx.strokeStyle = theme === 'dark' ? 'rgba(255, 236, 244, 0.72)' : 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(Math.max(0, trainCycle - 320), trainY - 12);
      ctx.quadraticCurveTo(trainCycle - 140, trainY - 16, trainCycle - 4, trainY - 4);
      ctx.stroke();

      // Bridge towers & suspension cables (echoing story arc curves)
      ctx.strokeStyle = silColor;
      ctx.fillStyle = silColor;

      for (let i = 0; i <= towerCount; i++) {
        const tx = startX + i * span;
        const towerTop = deckY - 56;
        // Tower pylon
        ctx.fillRect(tx - 2.5, towerTop, 5, H - towerTop);

        // Suspension catenary cable to next tower
        if (i < towerCount) {
          const nextTx = startX + (i + 1) * span;
          const midX = (tx + nextTx) / 2;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(tx, towerTop + 2);
          ctx.quadraticCurveTo(midX, deckY + 4, nextTx, towerTop + 2);
          ctx.stroke();

          // Vertical suspender cables
          ctx.lineWidth = 0.85;
          const steps = 12;
          for (let k = 1; k < steps; k++) {
            const u = k / steps;
            const sx = tx + (nextTx - tx) * u;
            const cy =
              (1 - u) * (1 - u) * (towerTop + 2) +
              2 * (1 - u) * u * (deckY + 4) +
              u * u * (towerTop + 2);
            ctx.beginPath();
            ctx.moveTo(sx, cy);
            ctx.lineTo(sx, deckY);
            ctx.stroke();
          }
        }
      }

      // Bridge deck
      ctx.fillRect(0, deckY, W, 6);

      // Lit narrative express train crossing the bridge
      const carW = 24;
      const carGap = 3;
      const cars = 5;
      for (let c = 0; c < cars; c++) {
        const cx = trainCycle - c * (carW + carGap);
        ctx.fillStyle = silColor;
        ctx.fillRect(cx, trainY, carW, 9);
        // Warm lit cabin windows
        ctx.fillStyle = theme === 'dark' ? '#f9d98c' : '#fae39c';
        for (let w = 0; w < 4; w++) {
          ctx.fillRect(cx + 3 + w * 5, trainY + 2.5, 3, 3.5);
        }
      }
      // Locomotive head
      ctx.fillStyle = silColor;
      ctx.fillRect(trainCycle + carW + 2, trainY - 2, 18, 11);
      ctx.fillRect(trainCycle + carW + 12, trainY - 7, 4, 6);

      // 4. Foreground soft cloud bank hugging the bottom + smooth dissolve into page paper
      const cloudGrad = ctx.createLinearGradient(0, H * 0.68, 0, H);
      if (theme === 'dark') {
        cloudGrad.addColorStop(0, 'rgba(24, 19, 27, 0)');
        cloudGrad.addColorStop(0.55, 'rgba(24, 19, 27, 0.58)');
        cloudGrad.addColorStop(1, '#18131b');
      } else {
        cloudGrad.addColorStop(0, 'rgba(245, 243, 247, 0)');
        cloudGrad.addColorStop(0.55, 'rgba(245, 243, 247, 0.65)');
        cloudGrad.addColorStop(1, '#f5f3f7');
      }
      ctx.fillStyle = cloudGrad;
      ctx.fillRect(0, H * 0.66, W, H * 0.35);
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
  }, [theme, paused]);

  return (
    <div className="relative w-full h-[250px] sm:h-[290px] overflow-hidden select-none" aria-hidden="true">
      <canvas ref={canvasRef} className="w-full h-full block" />

      {/* Top-left liquid glass pause/play control tucked cleanly below brand pill, clear of hero cards */}
      <button
        type="button"
        onClick={onTogglePause}
        className="liquid-glass pressable absolute left-3 sm:left-6 top-15 sm:top-16 z-10 w-8 h-8 rounded-full flex items-center justify-center cursor-pointer"
        style={{ color: 'var(--ink)' }}
        title={paused ? '继续云海动态背景' : '暂停云海动态背景'}
        aria-label={paused ? '继续背景动画' : '暂停背景动画'}
      >
        {paused ? <Play className="w-3.5 h-3.5 ml-0.5" /> : <Pause className="w-3.5 h-3.5" />}
      </button>
    </div>
  );
};
