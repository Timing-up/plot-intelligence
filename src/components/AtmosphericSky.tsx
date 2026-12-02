import React, { useEffect, useRef } from 'react';
import { Pause, Play } from 'lucide-react';

interface AtmosphericSkyProps {
  theme: 'light' | 'dark';
  paused: boolean;
  onTogglePause: () => void;
}

/**
 * Original Western Sichuan (川西) Plateau Atmospheric Horizon Canvas:
 * - Light mode: crisp high-altitude plateau sky, drifting posterized sea of clouds (鱼子西云海),
 *   snow-capped Gongga/Yala-inspired jagged ridges with sunlit snow faces, alpine spruce forest,
 *   a minimalist Tibetan white stupa (藏式白塔), and gently fluttering highland prayer flags (经幡).
 * - Dark mode: Western Sichuan "Rizhao Jinshan" (日照金山 — golden-coral alpenglow hitting the peaks)
 *   beneath a plum-rose starry twilight sky and drifting dusk cloud sea.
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

    // Offscreen low-res buffer for painterly posterized plateau sky & sea of clouds
    const off = document.createElement('canvas');
    const offCtx = off.getContext('2d');
    if (!offCtx) return;

    const LW = 240;
    const LH = 90;
    off.width = LW;
    off.height = LH;

    // Deterministic value noise for smooth drifting mountain clouds
    const perm = new Uint8Array(512);
    let seed = 31807555; // G318 Western Sichuan homage seed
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
      return lerp(
        lerp(hash2(xi, yi), hash2(xi + 1, yi), xf),
        lerp(hash2(xi, yi + 1), hash2(xi + 1, yi + 1), xf),
        yf
      );
    };
    const fbm = (x: number, y: number) =>
      0.54 * noise2(x, y) +
      0.28 * noise2(x * 2.04 + 13.7, y * 2.04 + 5.1) +
      0.18 * noise2(x * 4.1 + 29.3, y * 4.1 + 11.4);

    // Plateau daylight sky + cloud ramp (harmonized with #f5f3f7 lilac-paper)
    const lightRamp: [number, number, number][] = [
      [92, 110, 158],  // crisp high-altitude alpine blue-lavender
      [128, 143, 186], // plateau sky mid
      [166, 174, 212], // misty horizon periwinkle
      [201, 204, 232], // pale lavender haze
      [229, 228, 245], // billowing highland cloud
      [248, 247, 253], // sunlit cloud crest
    ];

    // Western Sichuan dusk + starry twilight sky ramp (harmonized with #18131b & #ec8c6c)
    const darkRamp: [number, number, number][] = [
      [39, 24, 52],    // deep plateau night zenith
      [74, 38, 76],    // twilight aubergine
      [122, 51, 93],   // dusk plum-magenta ridge
      [172, 79, 112],  // rose-coral dusk glow
      [216, 126, 134], // warm horizon alpenglow
      [242, 186, 162], // golden peach cloud rim
    ];

    // High-altitude stars for dark twilight mode (including subtle Milky Way cluster)
    const stars = Array.from({ length: 72 }, (_, i) => ({
      x: ((i * 67.31 + 11) % 100) / 100,
      y: ((i * 37.9 + 5) % 48) / 100,
      r: i % 5 === 0 ? 1.6 : 1.0,
      phase: i * 0.77,
    }));

    // Organic multi-vertex Western Sichuan peaks (craggy Gongga / Yala glaciated ridges)
    interface SnowPeak {
      x: number;
      y: number;
      l: number;
      r: number;
      leftRidge: [number, number][];  // [t along left slope 0..1, height offset]
      rightRidge: [number, number][]; // [t along right slope 0..1, height offset]
      isMain?: boolean;
    }

    const farPeaks: SnowPeak[] = [
      {
        x: 0.09, y: 0.44, l: -0.05, r: 0.23,
        leftRidge: [[0.25, -0.02], [0.52, 0.03], [0.76, -0.015]],
        rightRidge: [[0.24, 0.02], [0.55, -0.02], [0.78, 0.025]],
      },
      {
        x: 0.25, y: 0.34, l: 0.11, r: 0.39,
        leftRidge: [[0.22, -0.025], [0.46, 0.02], [0.68, -0.03], [0.85, 0.01]],
        rightRidge: [[0.2, 0.018], [0.44, -0.028], [0.72, 0.02]],
      },
      {
        x: 0.42, y: 0.41, l: 0.29, r: 0.56,
        leftRidge: [[0.28, 0.02], [0.55, -0.024], [0.8, 0.012]],
        rightRidge: [[0.3, -0.018], [0.62, 0.022], [0.82, -0.01]],
      },
      // Majestic Gongga-inspired main pyramid summit with jagged shoulder ridges & banner snow plume
      {
        x: 0.65, y: 0.19, l: 0.45, r: 0.86,
        leftRidge: [[0.18, 0.012], [0.36, -0.032], [0.54, 0.018], [0.72, -0.026], [0.87, 0.014]],
        rightRidge: [[0.16, -0.015], [0.34, 0.022], [0.52, -0.034], [0.7, 0.015], [0.86, -0.018]],
        isMain: true,
      },
      {
        x: 0.84, y: 0.32, l: 0.71, r: 0.99,
        leftRidge: [[0.24, -0.02], [0.52, 0.024], [0.78, -0.022]],
        rightRidge: [[0.22, 0.02], [0.48, -0.025], [0.76, 0.018]],
      },
      {
        x: 0.96, y: 0.42, l: 0.86, r: 1.09,
        leftRidge: [[0.32, -0.018], [0.64, 0.018]],
        rightRidge: [[0.35, 0.015], [0.68, -0.015]],
      },
    ];

    const imgData = offCtx.createImageData(LW, LH);
    const pixels = imgData.data;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(Math.floor(rect.width), 320);
      const h = Math.max(Math.floor(rect.height), 240);
      if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
        canvas.width = w * dpr;
        canvas.height = h * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawPeak = (p: SnowPeak, W: number, H: number, isDark: boolean, time: number) => {
      const sx = p.x * W;
      const sy = p.y * H;
      const lx = p.l * W;
      const rx = p.r * W;
      const baseY = H * 0.83;

      const leftPts: [number, number][] = p.leftRidge.map(([u, offY]) => [
        lx + (sx - lx) * u,
        baseY + (sy - baseY) * u + offY * H,
      ]);
      const rightPts: [number, number][] = p.rightRidge.map(([u, offY]) => [
        sx + (rx - sx) * u,
        sy + (baseY - sy) * u + offY * H,
      ]);

      // Subtle wind-blown banner snow plume (贡嘎旗云) streaming off the main peak summit
      if (p.isMain) {
        ctx.save();
        const plumeGrad = ctx.createLinearGradient(sx, sy, sx + W * 0.12, sy - 6);
        if (isDark) {
          plumeGrad.addColorStop(0, 'rgba(255, 214, 176, 0.52)');
          plumeGrad.addColorStop(1, 'rgba(255, 214, 176, 0)');
        } else {
          plumeGrad.addColorStop(0, 'rgba(255, 255, 255, 0.78)');
          plumeGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        }
        ctx.fillStyle = plumeGrad;
        const sway = Math.sin(time * 0.9) * 3.5;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(sx + W * 0.055, sy - 10 + sway, sx + W * 0.13, sy - 4 + sway * 1.4);
        ctx.quadraticCurveTo(sx + W * 0.06, sy + 7 + sway * 0.6, sx + 4, sy + 8);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // 1. Full shaded rock/glacier body
      ctx.beginPath();
      ctx.moveTo(lx, baseY);
      for (const [px, py] of leftPts) ctx.lineTo(px, py);
      ctx.lineTo(sx, sy);
      for (const [px, py] of rightPts) ctx.lineTo(px, py);
      ctx.lineTo(rx, baseY);
      ctx.closePath();
      const shadowGrad = ctx.createLinearGradient(sx, sy, lx, baseY);
      if (isDark) {
        shadowGrad.addColorStop(0, '#442b4f');
        shadowGrad.addColorStop(0.55, '#2e1d37');
        shadowGrad.addColorStop(1, '#211429');
      } else {
        shadowGrad.addColorStop(0, '#6a7099');
        shadowGrad.addColorStop(0.55, '#4f547a');
        shadowGrad.addColorStop(1, '#3e4266');
      }
      ctx.fillStyle = shadowGrad;
      ctx.fill();

      // 2. Organic zigzag central spine separating shadow face from sunlit glacial face
      const spine: [number, number][] = [
        [sx, sy],
        [sx + (rx - sx) * 0.04, sy + (baseY - sy) * 0.2],
        [sx - (sx - lx) * 0.03, sy + (baseY - sy) * 0.38],
        [sx + (rx - sx) * 0.07, sy + (baseY - sy) * 0.58],
        [sx + (rx - sx) * 0.02, sy + (baseY - sy) * 0.78],
        [sx - (sx - lx) * 0.05, baseY],
      ];

      ctx.beginPath();
      ctx.moveTo(sx, sy);
      for (const [px, py] of rightPts) ctx.lineTo(px, py);
      ctx.lineTo(rx - (rx - sx) * 0.06, baseY);
      for (let i = spine.length - 1; i >= 0; i--) {
        ctx.lineTo(spine[i][0], spine[i][1]);
      }
      ctx.closePath();

      const sunGrad = ctx.createLinearGradient(sx, sy, rx, baseY * 0.85);
      if (isDark) {
        // 日照金山 golden-coral alpenglow fading into twilight plum
        sunGrad.addColorStop(0, '#ffe0b2');
        sunGrad.addColorStop(0.24, '#f09a75');
        sunGrad.addColorStop(0.56, '#a54f74');
        sunGrad.addColorStop(1, '#3a2243');
      } else {
        // Crisp glacier white fading into alpine lavender shadow
        sunGrad.addColorStop(0, '#ffffff');
        sunGrad.addColorStop(0.35, '#eff2fc');
        sunGrad.addColorStop(0.7, '#bfc9e6');
        sunGrad.addColorStop(1, '#7884ae');
      }
      ctx.fillStyle = sunGrad;
      ctx.fill();

      // 3. Glacial snow ribs & couloir streaks on the shaded side for tactile painterly realism
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      const midL = leftPts[Math.floor(leftPts.length * 0.55)] || [lx, baseY];
      const highL = leftPts[leftPts.length - 1] || midL;
      ctx.lineTo(highL[0], highL[1]);
      ctx.lineTo(midL[0] + (sx - midL[0]) * 0.35, midL[1] + 10);
      ctx.lineTo(spine[2][0], spine[2][1]);
      ctx.lineTo(spine[1][0], spine[1][1]);
      ctx.closePath();
      ctx.fillStyle = isDark ? 'rgba(244, 166, 134, 0.24)' : 'rgba(240, 244, 255, 0.42)';
      ctx.fill();

      // Secondary rocky dark rib cutting into the bright sunlit face
      if (rightPts.length >= 3) {
        ctx.beginPath();
        ctx.moveTo(rightPts[1][0], rightPts[1][1]);
        ctx.lineTo(rightPts[2][0] - 8, rightPts[2][1] + 22);
        ctx.lineTo(spine[3][0] + 16, spine[3][1] + 8);
        ctx.closePath();
        ctx.fillStyle = isDark ? 'rgba(46, 26, 56, 0.32)' : 'rgba(84, 92, 136, 0.22)';
        ctx.fill();
      }
    };

    const drawStupa = (cx: number, baseY: number, scale: number, fill: string) => {
      ctx.fillStyle = fill;
      // Stepped square base (须弥座)
      ctx.fillRect(cx - 11 * scale, baseY - 5 * scale, 22 * scale, 5 * scale);
      ctx.fillRect(cx - 8.5 * scale, baseY - 9 * scale, 17 * scale, 4.5 * scale);
      // Bell-shaped stupa dome (覆钵塔身)
      ctx.beginPath();
      ctx.moveTo(cx - 7.5 * scale, baseY - 9 * scale);
      ctx.quadraticCurveTo(cx - 8 * scale, baseY - 19 * scale, cx, baseY - 21 * scale);
      ctx.quadraticCurveTo(cx + 8 * scale, baseY - 19 * scale, cx + 7.5 * scale, baseY - 9 * scale);
      ctx.closePath();
      ctx.fill();
      // Tapered spire (相轮塔刹)
      ctx.beginPath();
      ctx.moveTo(cx - 3.2 * scale, baseY - 20.5 * scale);
      ctx.lineTo(cx, baseY - 32 * scale);
      ctx.lineTo(cx + 3.2 * scale, baseY - 20.5 * scale);
      ctx.closePath();
      ctx.fill();
      // Tiny golden finial dot
      ctx.beginPath();
      ctx.arc(cx, baseY - 33 * scale, 1.4 * scale, 0, Math.PI * 2);
      ctx.fill();
    };

    const drawSpruce = (x: number, baseY: number, h: number, color: string) => {
      ctx.fillStyle = color;
      // 3 stacked alpine spruce tiers
      for (let tier = 0; tier < 3; tier++) {
        const ty = baseY - h * (0.28 + tier * 0.25);
        const tw = h * (0.36 - tier * 0.08);
        const th = h * 0.42;
        ctx.beginPath();
        ctx.moveTo(x, ty - th);
        ctx.lineTo(x - tw, ty);
        ctx.lineTo(x + tw, ty);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillRect(x - 1.2, baseY - h * 0.3, 2.4, h * 0.32);
    };

    const drawPrayerFlags = (
      x1: number,
      y1: number,
      x2: number,
      y2: number,
      sag: number,
      time: number,
      isDark: boolean
    ) => {
      // Muted, refined Tibetan five-element colors (Blue, White, Red, Green, Yellow)
      const colors = isDark
        ? ['#6e9ec9', '#e8dfd8', '#dc7561', '#79ad7a', '#e6be60']
        : ['#4a7fb0', '#f9f8fc', '#c75345', '#51925c', '#dfa839'];

      // Rope curve
      ctx.strokeStyle = isDark ? 'rgba(246, 236, 230, 0.38)' : 'rgba(36, 27, 44, 0.42)';
      ctx.lineWidth = 1;
      const mx = (x1 + x2) / 2;
      const my = (y1 + y2) / 2 + sag;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo(mx, my, x2, y2);
      ctx.stroke();

      const count = Math.max(10, Math.floor(Math.hypot(x2 - x1, y2 - y1) / 13));
      for (let i = 1; i < count; i++) {
        const u = i / count;
        const fx = (1 - u) * (1 - u) * x1 + 2 * (1 - u) * u * mx + u * u * x2;
        const fy = (1 - u) * (1 - u) * y1 + 2 * (1 - u) * u * my + u * u * y2;
        const flutter = Math.sin(time * 2.4 + i * 0.65) * 2.6;
        const fw = 7.5;
        const fh = 9.5;

        ctx.fillStyle = colors[i % 5];
        ctx.globalAlpha = isDark ? 0.78 : 0.88;
        ctx.beginPath();
        ctx.moveTo(fx, fy);
        ctx.lineTo(fx + fw, fy + 1);
        ctx.lineTo(fx + fw + flutter, fy + fh);
        ctx.lineTo(fx + flutter * 0.7, fy + fh - 1);
        ctx.closePath();
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    const drawFrame = (time: number) => {
      resize();
      const rect = canvas.getBoundingClientRect();
      const W = Math.max(rect.width, 320);
      const H = Math.max(rect.height, 240);
      const isDark = theme === 'dark';
      const ramp = isDark ? darkRamp : lightRamp;

      // 1. Render posterized drifting plateau sky & high clouds
      const driftX = time * 0.015;
      const driftY = time * 0.003;

      for (let y = 0; y < LH; y++) {
        const ny = y / LH;
        for (let x = 0; x < LW; x++) {
          const nx = x / LW;
          const v =
            fbm(nx * 3.8 + driftX - ny * 0.6, ny * 2.8 + driftY) * 0.65 +
            ny * 0.58;
          const clamped = Math.max(0, Math.min(0.999, (v - 0.16) / 0.84));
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
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(off, 0, 0, W, H);
      ctx.imageSmoothingEnabled = true;

      // 2. High-altitude stars in dark twilight mode
      if (isDark) {
        for (const s of stars) {
          const alpha = 0.22 + 0.68 * (0.5 + 0.5 * Math.sin(time * 0.9 + s.phase));
          ctx.fillStyle = `rgba(255, 246, 244, ${alpha.toFixed(2)})`;
          ctx.fillRect(Math.round(s.x * W), Math.round(s.y * H), s.r, s.r);
        }
      }

      // 3. Western Sichuan Snow-Capped Mountain Range (Gongga / Yala craggy silhouettes)
      for (const p of farPeaks) {
        drawPeak(p, W, H, isDark, time);
      }

      // 4. Mid-altitude Yuzixi Sea of Clouds (鱼子西翻涌云海 drifting across the foothills)
      const drawCloudBand = (baseYFrac: number, amp: number, speed: number, color: string, alpha: number) => {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(0, H);
        const step = 16;
        for (let x = 0; x <= W + step; x += step) {
          const u = x / W;
          const wave =
            Math.sin(u * 9 + time * speed) * amp +
            Math.sin(u * 21 - time * speed * 0.7) * (amp * 0.45);
          ctx.lineTo(x, baseYFrac * H + wave);
        }
        ctx.lineTo(W, H);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      };

      drawCloudBand(0.64, 9, 0.25, isDark ? '#703d66' : '#dfe2f2', isDark ? 0.52 : 0.72);
      drawCloudBand(0.71, 7, 0.36, isDark ? '#4a2949' : '#f2f0f8', isDark ? 0.65 : 0.85);

      // 5. Rolling Highland Meadow Pass (折多山/塔公垭口剪影) + Stupa + Alpine Spruces
      const ridgeColor = isDark ? '#24172a' : '#3a3450';
      ctx.fillStyle = ridgeColor;
      ctx.beginPath();
      ctx.moveTo(0, H);
      ctx.lineTo(0, H * 0.77);
      ctx.quadraticCurveTo(W * 0.16, H * 0.69, W * 0.34, H * 0.78);
      ctx.quadraticCurveTo(W * 0.55, H * 0.85, W * 0.76, H * 0.76);
      ctx.quadraticCurveTo(W * 0.9, H * 0.7, W, H * 0.75);
      ctx.lineTo(W, H);
      ctx.closePath();
      ctx.fill();

      // Alpine spruce cluster on right ridge & left flank
      const treeColor = isDark ? '#1c1222' : '#2c263f';
      const treePositions = [
        [0.04, 0.76, 26],
        [0.075, 0.745, 34],
        [0.11, 0.735, 24],
        [0.86, 0.745, 28],
        [0.895, 0.73, 38],
        [0.935, 0.735, 30],
        [0.97, 0.745, 22],
      ];
      for (const [tx, ty, th] of treePositions) {
        drawSpruce(tx * W, ty * H + 8, th, treeColor);
      }

      // Tibetan White Stupa on the left highland pass (warm pearl white in light, muted silver-lilac in dark)
      const stupaX = W * 0.18;
      const stupaBaseY = H * 0.745;
      drawStupa(stupaX, stupaBaseY, W < 640 ? 0.82 : 1.05, isDark ? '#d9c8cc' : '#fbfafd');

      // Wooden prayer-flag poles & fluttering five-color prayer flags (垭口五彩经幡)
      const pole1X = stupaX + (W < 640 ? 22 : 34);
      const pole1Y = H * 0.75;
      const pole2X = W * (W < 640 ? 0.48 : 0.36);
      const pole2Y = H * 0.79;
      ctx.strokeStyle = treeColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(pole1X, pole1Y + 12);
      ctx.lineTo(pole1X, pole1Y - 26);
      ctx.moveTo(pole2X, pole2Y + 12);
      ctx.lineTo(pole2X, pole2Y - 22);
      ctx.stroke();

      drawPrayerFlags(pole1X, pole1Y - 23, pole2X, pole2Y - 19, 14, time, isDark);
      drawPrayerFlags(pole1X, pole1Y - 13, pole2X, pole2Y - 9, 11, time + 1.2, isDark);

      // Right-side distant prayer flags near the conifer ridge on wider viewports
      if (W >= 720) {
        const rp1X = W * 0.78;
        const rp1Y = H * 0.77;
        const rp2X = W * 0.855;
        const rp2Y = H * 0.745;
        ctx.strokeStyle = treeColor;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(rp1X, rp1Y + 10);
        ctx.lineTo(rp1X, rp1Y - 20);
        ctx.moveTo(rp2X, rp2Y + 10);
        ctx.lineTo(rp2X, rp2Y - 22);
        ctx.stroke();
        drawPrayerFlags(rp1X, rp1Y - 17, rp2X, rp2Y - 19, 10, time + 2.4, isDark);
      }

      // 6. Two serene plateau birds gliding gently across the high sky
      const birdColor = isDark ? 'rgba(246, 236, 230, 0.55)' : 'rgba(36, 27, 44, 0.42)';
      ctx.strokeStyle = birdColor;
      ctx.lineWidth = 1.3;
      for (let b = 0; b < 2; b++) {
        const bx = ((W * (0.34 + b * 0.06) + time * (10 + b * 2.5)) % (W + 80)) - 40;
        const by = H * (0.28 + b * 0.06) + Math.sin(time * 1.4 + b * 2) * 4;
        const wing = Math.sin(time * 3.8 + b * 1.8) * 3;
        ctx.beginPath();
        ctx.moveTo(bx - 6, by + wing);
        ctx.quadraticCurveTo(bx - 2, by - 3, bx, by);
        ctx.quadraticCurveTo(bx + 2, by - 3, bx + 6, by + wing);
        ctx.stroke();
      }

      // 7. Bottom atmospheric mist seamlessly melting into page paper (#f5f3f7 / #18131b)
      const meltGrad = ctx.createLinearGradient(0, H * 0.74, 0, H);
      if (isDark) {
        meltGrad.addColorStop(0, 'rgba(24, 19, 27, 0)');
        meltGrad.addColorStop(0.55, 'rgba(24, 19, 27, 0.72)');
        meltGrad.addColorStop(1, '#18131b');
      } else {
        meltGrad.addColorStop(0, 'rgba(245, 243, 247, 0)');
        meltGrad.addColorStop(0.55, 'rgba(245, 243, 247, 0.74)');
        meltGrad.addColorStop(1, '#f5f3f7');
      }
      ctx.fillStyle = meltGrad;
      ctx.fillRect(0, H * 0.72, W, H * 0.3);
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
    <div className="relative w-full h-[268px] sm:h-[310px] overflow-hidden select-none" aria-hidden="true">
      <canvas ref={canvasRef} className="w-full h-full block" />

      {/* Top-left liquid glass pause/play control tucked cleanly below brand pill */}
      <button
        type="button"
        onClick={onTogglePause}
        className="liquid-glass pressable absolute left-3 sm:left-6 top-15 sm:top-16 z-10 w-8 h-8 rounded-full flex items-center justify-center cursor-pointer"
        style={{ color: 'var(--ink)' }}
        title={paused ? '继续川西云海与经幡动态背景' : '暂停川西云海与经幡动态背景'}
        aria-label={paused ? '继续背景动画' : '暂停背景动画'}
      >
        {paused ? <Play className="w-3.5 h-3.5 ml-0.5" /> : <Pause className="w-3.5 h-3.5" />}
      </button>
    </div>
  );
};
