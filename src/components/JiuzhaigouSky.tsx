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
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'spring', label: '春', tag: '山花初融', icon: Flower2 },
  { id: 'summer', label: '夏', tag: '苍翠五色', icon: Sun },
  { id: 'autumn', label: '秋', tag: '九寨彩林', icon: Leaf },
  { id: 'winter', label: '冬', tag: '蓝冰飞雪', icon: Snowflake },
];

interface SeasonPalette {
  skyTop: string;
  skyMid: string;
  skyHorizon: string;
  cloudLight: string;
  cloudMid: string;
  cloudShadow: string;
  farPeakDark: string;
  farPeakLight: string;
  farSnow: string;
  forestLeftBack: string;
  forestLeftMid: string;
  forestLeftFront: string;
  forestRightBack: string;
  forestRightMid: string;
  forestRightFront: string;
  foliageAccents: string[];
  lakeShallow: string;
  lakeMid: string;
  lakeDeep: string;
  lakeMineral: string;
  particleColor: string;
}

const PALETTES: Record<SeasonId, { light: SeasonPalette; dark: SeasonPalette }> = {
  summer: {
    light: {
      skyTop: '#3e72cc',
      skyMid: '#6ea1e5',
      skyHorizon: '#c4def7',
      cloudLight: '#ffffff',
      cloudMid: '#eff5fc',
      cloudShadow: '#b4c9e4',
      farPeakDark: '#697e99',
      farPeakLight: '#9fb4cb',
      farSnow: '#eef4fa',
      forestLeftBack: '#39682c',
      forestLeftMid: '#48822e',
      forestLeftFront: '#5b9c35',
      forestRightBack: '#264d24',
      forestRightMid: '#2c5a27',
      forestRightFront: '#3e762c',
      foliageAccents: ['#6fb13f', '#82be4d', '#315e24', '#4d8a32'],
      lakeShallow: '#29a3a8',
      lakeMid: '#177d8a',
      lakeDeep: '#0d4e66',
      lakeMineral: 'rgba(104, 214, 198, 0.28)',
      particleColor: 'rgba(255, 255, 255, 0.72)',
    },
    dark: {
      skyTop: '#0b182c',
      skyMid: '#152d4b',
      skyHorizon: '#234a66',
      cloudLight: '#5a7ea4',
      cloudMid: '#37587a',
      cloudShadow: '#1e3550',
      farPeakDark: '#1c2f44',
      farPeakLight: '#3a5772',
      farSnow: '#8fb4cf',
      forestLeftBack: '#13281d',
      forestLeftMid: '#183424',
      forestLeftFront: '#1f422d',
      forestRightBack: '#0d1d17',
      forestRightMid: '#132920',
      forestRightFront: '#193529',
      foliageAccents: ['#244d35', '#1a3a2a', '#2b593c'],
      lakeShallow: '#145b68',
      lakeMid: '#0c3f52',
      lakeDeep: '#082538',
      lakeMineral: 'rgba(76, 201, 192, 0.22)',
      particleColor: 'rgba(180, 238, 240, 0.55)',
    },
  },
  spring: {
    light: {
      skyTop: '#4c86d4',
      skyMid: '#85b9eb',
      skyHorizon: '#d6eaf9',
      cloudLight: '#ffffff',
      cloudMid: '#f2f7fd',
      cloudShadow: '#bed2e8',
      farPeakDark: '#7389a6',
      farPeakLight: '#a9bdd4',
      farSnow: '#f5f9fd',
      forestLeftBack: '#4b7b43',
      forestLeftMid: '#689d4c',
      forestLeftFront: '#86b858',
      forestRightBack: '#315d39',
      forestRightMid: '#447844',
      forestRightFront: '#63974d',
      foliageAccents: ['#a2cb66', '#f2b8c6', '#f9d8df', '#72ab52'], // alpine peach blossoms!
      lakeShallow: '#38b5ac',
      lakeMid: '#1c8c90',
      lakeDeep: '#105c71',
      lakeMineral: 'rgba(130, 228, 210, 0.30)',
      particleColor: '#f7c5d2',
    },
    dark: {
      skyTop: '#101d34',
      skyMid: '#1d3659',
      skyHorizon: '#2f5374',
      cloudLight: '#6b8cb2',
      cloudMid: '#446389',
      cloudShadow: '#233b58',
      farPeakDark: '#23374f',
      farPeakLight: '#496684',
      farSnow: '#b4cce0',
      forestLeftBack: '#1a2f26',
      forestLeftMid: '#243e30',
      forestLeftFront: '#2e4e39',
      forestRightBack: '#12231e',
      forestRightMid: '#1a3128',
      forestRightFront: '#244134',
      foliageAccents: ['#385f44', '#7a5264', '#9e6b7f'],
      lakeShallow: '#196970',
      lakeMid: '#10495a',
      lakeDeep: '#0a2b3d',
      lakeMineral: 'rgba(96, 212, 200, 0.22)',
      particleColor: 'rgba(247, 197, 210, 0.7)',
    },
  },
  autumn: {
    light: {
      skyTop: '#3569c2',
      skyMid: '#689be0',
      skyHorizon: '#cde0f5',
      cloudLight: '#fffdf9',
      cloudMid: '#f4f2f4',
      cloudShadow: '#b8c6df',
      farPeakDark: '#6c7c96',
      farPeakLight: '#a6b4ca',
      farSnow: '#f5f8fc',
      forestLeftBack: '#7b5424',
      forestLeftMid: '#ba6c23',
      forestLeftFront: '#d9932b',
      forestRightBack: '#2d4b2b',
      forestRightMid: '#8a3e28',
      forestRightFront: '#c6502d',
      foliageAccents: ['#e8b638', '#d9672b', '#c63d30', '#3d6b34', '#f2cf5b'],
      lakeShallow: '#28a0a8',
      lakeMid: '#15768a',
      lakeDeep: '#0c4764',
      lakeMineral: 'rgba(232, 182, 56, 0.22)',
      particleColor: '#e67d38',
    },
    dark: {
      skyTop: '#16142a',
      skyMid: '#2d2346',
      skyHorizon: '#5b3957',
      cloudLight: '#9f6c82',
      cloudMid: '#63415c',
      cloudShadow: '#33223d',
      farPeakDark: '#2a2740',
      farPeakLight: '#5a506f',
      farSnow: '#d6c4cf',
      forestLeftBack: '#33211a',
      forestLeftMid: '#4f2d1e',
      forestLeftFront: '#6b3b22',
      forestRightBack: '#182420',
      forestRightMid: '#432122',
      forestRightFront: '#5d2b24',
      foliageAccents: ['#875126', '#7a312a', '#243c2c', '#9c682b'],
      lakeShallow: '#1a5a68',
      lakeMid: '#113c52',
      lakeDeep: '#092236',
      lakeMineral: 'rgba(220, 148, 86, 0.20)',
      particleColor: 'rgba(238, 152, 92, 0.78)',
    },
  },
  winter: {
    light: {
      skyTop: '#5386c7',
      skyMid: '#8db8e6',
      skyHorizon: '#dfeef9',
      cloudLight: '#ffffff',
      cloudMid: '#f0f6fc',
      cloudShadow: '#c1d4e8',
      farPeakDark: '#7f95b0',
      farPeakLight: '#c4d5e8',
      farSnow: '#ffffff',
      forestLeftBack: '#556e80',
      forestLeftMid: '#6c8596',
      forestLeftFront: '#8ba4b4',
      forestRightBack: '#3b5365',
      forestRightMid: '#4f6b7d',
      forestRightFront: '#708c9e',
      foliageAccents: ['#f5faff', '#dcebf6', '#466172', '#edf5fc'],
      lakeShallow: '#58c3d8',
      lakeMid: '#228eb2',
      lakeDeep: '#125a82',
      lakeMineral: 'rgba(220, 248, 255, 0.42)',
      particleColor: '#ffffff',
    },
    dark: {
      skyTop: '#0a1626',
      skyMid: '#162d48',
      skyHorizon: '#2a4d6e',
      cloudLight: '#7ba2c7',
      cloudMid: '#476a8d',
      cloudShadow: '#213a54',
      farPeakDark: '#233a54',
      farPeakLight: '#5a7ea0',
      farSnow: '#dbeaf6',
      forestLeftBack: '#1c2e3d',
      forestLeftMid: '#283f52',
      forestLeftFront: '#38546a',
      forestRightBack: '#142330',
      forestRightMid: '#203546',
      forestRightFront: '#2e485c',
      foliageAccents: ['#6a8aa2', '#90b1c8', '#22394a'],
      lakeShallow: '#216e8a',
      lakeMid: '#124a6a',
      lakeDeep: '#092c46',
      lakeMineral: 'rgba(170, 232, 250, 0.25)',
      particleColor: 'rgba(235, 248, 255, 0.85)',
    },
  },
};

/**
 * Jiuzhaigou Five-Color Lake (九寨沟五色海) 4-Season Panoramic Canvas:
 * Directly inspired by the user's reference photo:
 * - Vivid alpine blue sky + billowing cumulus clouds
 * - V-shaped forested mountain valley framing a distant rugged Tibetan peak
 * - Tiny warm shoreline viewing pavilion
 * - Crystal turquoise-emerald-sapphire lake with live sinusoidal water reflections
 * - Iconic mossy deadwood stump with grass tufts in foreground lake water
 * - Interactive Spring / Summer / Autumn / Winter switcher + Light/Dark modes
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

    // Offscreen scene canvas (upper sky + mountains + forest) so we can reflect it smoothly onto the lake!
    const upper = document.createElement('canvas');
    const uCtx = upper.getContext('2d');
    if (!uCtx) return;

    // Deterministic pseudo-random generator for clouds, foliage clusters, and seasonal particles
    const rng = (seed: number) => {
      let s = seed >>> 0;
      return () => {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
      };
    };

    const rCloud = rng(90512);
    const cloudPuffs = Array.from({ length: 24 }, (_, i) => ({
      x: (i / 24) * 1.18 - 0.08 + (rCloud() - 0.5) * 0.07,
      y: 0.14 + rCloud() * 0.42,
      rx: 0.036 + rCloud() * 0.056,
      ry: 0.048 + rCloud() * 0.068, // taller, fluffier cumulus proportions matching the photo!
      speed: 0.0035 + rCloud() * 0.0045,
      layer: i % 3,
      puffs: Array.from({ length: 7 }, (_, j) => ({
        ox: (j / 6 - 0.5) * 1.45 + (rCloud() - 0.5) * 0.25,
        oy: -Math.sin((j / 6) * Math.PI) * 0.55 + (rCloud() - 0.5) * 0.28,
        sr: 0.42 + Math.sin((j / 6) * Math.PI) * 0.42 + rCloud() * 0.22,
      })),
    }));

    const rTree = rng(202605);
    const leftCanopy = Array.from({ length: 92 }, (_, i) => {
      const u = i / 91; // 0..0.58 across left slope
      const x = u * 0.58;
      // Sloping V-valley curve matching the reference photo
      const ridgeY = 0.34 + u * 0.54 + Math.sin(u * 9.5) * 0.035;
      const y = ridgeY + rTree() * Math.max(0.04, 0.98 - ridgeY);
      return {
        x,
        y,
        size: 10 + rTree() * 18,
        accentIdx: Math.floor(rTree() * 5),
        isConifer: rTree() > 0.58,
      };
    });

    const rightCanopy = Array.from({ length: 105 }, (_, i) => {
      const u = i / 104; // 0.46..1.03 across right slope
      const x = 0.46 + u * 0.58;
      // Steeper right conifer slope rising toward top-right corner
      const ridgeY = 0.88 - Math.pow(u, 0.82) * 0.64 + Math.sin(u * 11) * 0.025;
      const y = ridgeY + rTree() * Math.max(0.04, 0.98 - ridgeY);
      return {
        x,
        y,
        size: 11 + rTree() * 20,
        accentIdx: Math.floor(rTree() * 5),
        isConifer: rTree() > 0.28, // Right slope is denser tall pines like the photo!
      };
    });

    const rPart = rng(7741);
    const particles = Array.from({ length: 32 }, () => ({
      x: rPart(),
      y: rPart(),
      vx: 0.008 + rPart() * 0.012,
      vy: 0.018 + rPart() * 0.028,
      size: 1.8 + rPart() * 2.4,
      phase: rPart() * Math.PI * 2,
    }));

    const stars = Array.from({ length: 54 }, (_, i) => ({
      x: ((i * 71.3 + 13) % 100) / 100,
      y: ((i * 39.7 + 7) % 52) / 100,
      r: i % 4 === 0 ? 1.5 : 1.0,
      phase: i * 0.85,
    }));

    const drawCloudCluster = (
      cCtx: CanvasRenderingContext2D,
      cx: number,
      cy: number,
      rx: number,
      ry: number,
      puffs: { ox: number; oy: number; sr: number }[],
      pal: SeasonPalette
    ) => {
      // Cool shaded underside volume
      cCtx.fillStyle = pal.cloudShadow;
      cCtx.globalAlpha = 0.65;
      for (const p of puffs) {
        cCtx.beginPath();
        cCtx.ellipse(cx + p.ox * rx, cy + p.oy * ry + ry * 0.24, rx * p.sr, ry * p.sr * 0.82, 0, 0, Math.PI * 2);
        cCtx.fill();
      }
      // Mid cloud body
      cCtx.fillStyle = pal.cloudMid;
      cCtx.globalAlpha = 0.88;
      for (const p of puffs) {
        cCtx.beginPath();
        cCtx.ellipse(cx + p.ox * rx * 0.95, cy + p.oy * ry + ry * 0.06, rx * p.sr * 0.96, ry * p.sr * 0.88, 0, 0, Math.PI * 2);
        cCtx.fill();
      }
      // Bright sunlit cumulus crest
      cCtx.fillStyle = pal.cloudLight;
      cCtx.globalAlpha = 0.94;
      for (const p of puffs) {
        cCtx.beginPath();
        cCtx.ellipse(cx + p.ox * rx * 0.85, cy + p.oy * ry - ry * 0.08, rx * p.sr * 0.82, ry * p.sr * 0.72, 0, 0, Math.PI * 2);
        cCtx.fill();
      }
      cCtx.globalAlpha = 1;
    };

    const drawUpperScene = (W: number, H_up: number, time: number, pal: SeasonPalette, isDark: boolean) => {
      if (upper.width !== W || upper.height !== H_up) {
        upper.width = W;
        upper.height = H_up;
      }

      // 1. High-altitude sky gradient
      const skyGrad = uCtx.createLinearGradient(0, 0, 0, H_up);
      skyGrad.addColorStop(0, pal.skyTop);
      skyGrad.addColorStop(0.58, pal.skyMid);
      skyGrad.addColorStop(1, pal.skyHorizon);
      uCtx.fillStyle = skyGrad;
      uCtx.fillRect(0, 0, W, H_up);

      // Stars in dark mode
      if (isDark) {
        for (const s of stars) {
          const alpha = 0.22 + 0.68 * (0.5 + 0.5 * Math.sin(time * 0.9 + s.phase));
          uCtx.fillStyle = `rgba(235, 246, 255, ${alpha.toFixed(2)})`;
          uCtx.fillRect(Math.round(s.x * W), Math.round(s.y * H_up), s.r, s.r);
        }
      }

      // High feathery cirrus streaks on upper-left like the photo
      uCtx.save();
      uCtx.strokeStyle = pal.cloudLight;
      uCtx.globalAlpha = isDark ? 0.14 : 0.32;
      uCtx.lineWidth = 3;
      for (let i = 0; i < 4; i++) {
        uCtx.beginPath();
        uCtx.moveTo(-20, H_up * (0.18 + i * 0.055));
        uCtx.quadraticCurveTo(W * 0.15, H_up * (0.24 + i * 0.05), W * 0.3, H_up * (0.34 + i * 0.04));
        uCtx.stroke();
      }
      uCtx.restore();

      // 2. Billowing Jiuzhaigou cumulus clouds drifting smoothly
      for (const c of cloudPuffs) {
        const cx = (((c.x + time * c.speed) % 1.28) + 1.28) % 1.28 - 0.14;
        drawCloudCluster(uCtx, cx * W, c.y * H_up, c.rx * W, c.ry * H_up, c.puffs, pal);
      }

      // 3. Distant rugged alpine peak framed inside the V-valley gap (matching reference photo center-right!)
      const peakX = W * 0.60;
      const peakY = H_up * 0.43;
      uCtx.beginPath();
      uCtx.moveTo(W * 0.36, H_up);
      uCtx.lineTo(W * 0.47, H_up * 0.69);
      uCtx.lineTo(W * 0.54, H_up * 0.55);
      uCtx.lineTo(peakX, peakY);
      uCtx.lineTo(W * 0.68, H_up * 0.49);
      uCtx.lineTo(W * 0.78, H_up);
      uCtx.closePath();
      uCtx.fillStyle = pal.farPeakDark;
      uCtx.fill();

      // Sunlit rock/snow facet on distant peak
      uCtx.beginPath();
      uCtx.moveTo(peakX, peakY);
      uCtx.lineTo(W * 0.68, H_up * 0.49);
      uCtx.lineTo(W * 0.73, H_up * 0.75);
      uCtx.lineTo(W * 0.58, H_up * 0.68);
      uCtx.closePath();
      uCtx.fillStyle = season === 'winter' ? pal.farSnow : pal.farPeakLight;
      uCtx.fill();

      // Distant mid-left wooded knoll behind the left valley
      uCtx.beginPath();
      uCtx.moveTo(W * 0.16, H_up);
      uCtx.quadraticCurveTo(W * 0.31, H_up * 0.56, W * 0.47, H_up * 0.86);
      uCtx.lineTo(W * 0.47, H_up);
      uCtx.closePath();
      uCtx.fillStyle = pal.forestLeftBack;
      uCtx.fill();

      // 4. Left Forested Hillside (lush layered broadleaf & alpine trees sloping toward valley center)
      uCtx.beginPath();
      uCtx.moveTo(0, H_up);
      uCtx.lineTo(0, H_up * 0.35);
      uCtx.quadraticCurveTo(W * 0.16, H_up * 0.52, W * 0.34, H_up * 0.74);
      uCtx.quadraticCurveTo(W * 0.46, H_up * 0.80, W * 0.57, H_up);
      uCtx.closePath();
      uCtx.fillStyle = pal.forestLeftMid;
      uCtx.fill();

      // Textured left canopy crowns
      for (const tr of leftCanopy) {
        const tx = tr.x * W;
        const ty = tr.y * H_up;
        if (ty > H_up + 6) continue;
        const col =
          tr.accentIdx < pal.foliageAccents.length
            ? pal.foliageAccents[tr.accentIdx]
            : pal.forestLeftFront;
        uCtx.fillStyle = col;
        if (tr.isConifer) {
          uCtx.beginPath();
          uCtx.moveTo(tx, ty - tr.size * 1.15);
          uCtx.lineTo(tx - tr.size * 0.48, ty + tr.size * 0.35);
          uCtx.lineTo(tx + tr.size * 0.48, ty + tr.size * 0.35);
          uCtx.closePath();
          uCtx.fill();
        } else {
          uCtx.beginPath();
          uCtx.arc(tx, ty, tr.size * 0.56, 0, Math.PI * 2);
          uCtx.fill();
        }
      }

      // 5. Right Steeper Conifer Mountain (rising dramatically on the right just like the photo!)
      uCtx.beginPath();
      uCtx.moveTo(W * 0.48, H_up);
      uCtx.quadraticCurveTo(W * 0.62, H_up * 0.62, W * 0.78, H_up * 0.40);
      uCtx.quadraticCurveTo(W * 0.90, H_up * 0.28, W, H_up * 0.22);
      uCtx.lineTo(W, H_up);
      uCtx.closePath();
      uCtx.fillStyle = pal.forestRightMid;
      uCtx.fill();

      // Textured right conifer spires + seasonal accents
      for (const tr of rightCanopy) {
        const tx = tr.x * W;
        const ty = tr.y * H_up;
        if (ty > H_up + 6) continue;
        const col =
          tr.accentIdx === 0 && pal.foliageAccents.length > 0
            ? pal.foliageAccents[tr.accentIdx % pal.foliageAccents.length]
            : tr.accentIdx === 1
              ? pal.forestRightFront
              : pal.forestRightBack;
        uCtx.fillStyle = col;
        if (tr.isConifer) {
          uCtx.beginPath();
          uCtx.moveTo(tx, ty - tr.size * 1.35);
          uCtx.lineTo(tx - tr.size * 0.42, ty + tr.size * 0.38);
          uCtx.lineTo(tx + tr.size * 0.42, ty + tr.size * 0.38);
          uCtx.closePath();
          uCtx.fill();
        } else {
          uCtx.beginPath();
          uCtx.arc(tx, ty, tr.size * 0.52, 0, Math.PI * 2);
          uCtx.fill();
        }
      }

      // 6. Subtle warm red-roofed lakeside viewing pavilion along far center shore (nod to photo!)
      const pavX = W * 0.445;
      const pavY = H_up - 4;
      uCtx.fillStyle = isDark ? '#78463e' : '#b85042';
      uCtx.fillRect(pavX - 18, pavY - 4, 36, 3.2);
      uCtx.fillStyle = isDark ? '#c9b49a' : '#f2eadc';
      uCtx.fillRect(pavX - 15, pavY - 1, 30, 2);
    };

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

      const isDark = theme === 'dark';
      const pal = PALETTES[season][isDark ? 'dark' : 'light'];

      // Shoreline sits at 62% of canvas height (sky & forested valley above, Five-Color Lake below!)
      const shoreY = Math.round(H * 0.62);
      const lakeH = H - shoreY;

      // Render upper world into offscreen buffer & draw to main canvas
      drawUpperScene(W, shoreY, time, pal, isDark);
      ctx.drawImage(upper, 0, 0, W, shoreY);

      // 7. Jiuzhaigou Five-Color Lake Water Base (mineral turquoise-emerald-sapphire gradient)
      const lakeGrad = ctx.createLinearGradient(0, shoreY, 0, H);
      lakeGrad.addColorStop(0, pal.lakeMid);
      lakeGrad.addColorStop(0.35, pal.lakeShallow);
      lakeGrad.addColorStop(0.72, pal.lakeMid);
      lakeGrad.addColorStop(1, pal.lakeDeep);
      ctx.fillStyle = lakeGrad;
      ctx.fillRect(0, shoreY, W, lakeH);

      // Horizontal rippled mirror reflection of sky, clouds & forested hills
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, shoreY, W, lakeH);
      ctx.clip();

      const stripH = 2;
      for (let ry = 0; ry < lakeH; ry += stripH) {
        const progress = ry / lakeH; // 0 at shore -> 1 at bottom
        const srcY = Math.max(0, Math.min(shoreY - 2, Math.floor(shoreY * (1 - progress * 0.85))));
        const waveShift =
          Math.sin(ry * 0.24 + time * 1.65) * (1.2 + progress * 3.8) +
          Math.cos(ry * 0.11 - time * 1.1) * (0.8 + progress * 1.5);
        ctx.globalAlpha = 0.44 - progress * 0.12;
        ctx.drawImage(upper, 0, srcY, W, 2, waveShift, shoreY + ry, W, stripH + 0.5);
      }
      ctx.globalAlpha = 1;

      // Luminous underwater mineral travertine / turquoise glow pools (iconic 五色海 color shift!)
      const glowLeft = ctx.createRadialGradient(W * 0.22, shoreY + lakeH * 0.45, 8, W * 0.22, shoreY + lakeH * 0.45, W * 0.26);
      glowLeft.addColorStop(0, pal.lakeMineral);
      glowLeft.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glowLeft;
      ctx.fillRect(0, shoreY, W, lakeH);

      const glowCenter = ctx.createRadialGradient(W * 0.54, shoreY + lakeH * 0.36, 10, W * 0.54, shoreY + lakeH * 0.36, W * 0.28);
      glowCenter.addColorStop(0, isDark ? 'rgba(92, 200, 224, 0.18)' : 'rgba(130, 232, 240, 0.30)');
      glowCenter.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glowCenter;
      ctx.fillRect(0, shoreY, W, lakeH);

      // Delicate sunlit shimmer lines on water surface
      ctx.strokeStyle = isDark ? 'rgba(180, 234, 248, 0.16)' : 'rgba(255, 255, 255, 0.30)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 14; i++) {
        const sy = shoreY + 8 + ((i * 19) % Math.max(lakeH - 16, 10));
        const sx = ((i * 137 + time * (12 + (i % 4) * 4)) % (W + 80)) - 40;
        const len = 18 + (i % 5) * 12;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + len, sy);
        ctx.stroke();
      }

      // 8. Iconic foreground mossy tree stump emerging cleanly in the visible crystal lake zone
      const stumpX = W * 0.50;
      const stumpY = shoreY + lakeH * 0.34;
      // Dark water reflection below stump
      ctx.fillStyle = 'rgba(8, 28, 36, 0.42)';
      ctx.beginPath();
      ctx.ellipse(stumpX, stumpY + 8, 12, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      // Subtle ripple rings around stump
      const ringR = 12 + ((time * 8) % 14);
      ctx.strokeStyle = isDark ? 'rgba(180, 235, 245, 0.22)' : 'rgba(255, 255, 255, 0.38)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(stumpX, stumpY + 4, ringR, ringR * 0.32, 0, 0, Math.PI * 2);
      ctx.stroke();
      // Weathered dark stump body
      ctx.fillStyle = isDark ? '#1a1a16' : '#2d281e';
      ctx.beginPath();
      ctx.moveTo(stumpX - 7, stumpY + 5);
      ctx.lineTo(stumpX - 5.5, stumpY - 9);
      ctx.lineTo(stumpX - 1, stumpY - 12);
      ctx.lineTo(stumpX + 5.5, stumpY - 8);
      ctx.lineTo(stumpX + 7.5, stumpY + 5);
      ctx.closePath();
      ctx.fill();
      // Tiny lush moss / grass tuft crowning the stump
      ctx.strokeStyle = season === 'winter' ? '#e8f4fc' : season === 'autumn' ? '#d49d3a' : '#6cb843';
      ctx.lineWidth = 1.4;
      for (let g = -2; g <= 2; g++) {
        ctx.beginPath();
        ctx.moveTo(stumpX + g * 1.8, stumpY - 9);
        ctx.lineTo(stumpX + g * 2.6 + Math.sin(time * 2 + g) * 1.1, stumpY - 16 - (2 - Math.abs(g)));
        ctx.stroke();
      }
      ctx.restore();

      // 9. Seasonal ambient particles (Spring blossoms / Autumn leaves / Winter snow / Summer air motes)
      if (season !== 'summer') {
        ctx.fillStyle = pal.particleColor;
        for (const pt of particles) {
          const px = (((pt.x + time * pt.vx) % 1) + 1) % 1;
          const py = (((pt.y + time * pt.vy) % 1) + 1) % 1;
          const sway = Math.sin(time * 2.2 + pt.phase) * 4;
          ctx.globalAlpha = season === 'winter' ? 0.85 : 0.78;
          ctx.beginPath();
          if (season === 'winter') {
            ctx.arc(px * W + sway, py * H, pt.size * 0.65, 0, Math.PI * 2);
          } else {
            ctx.ellipse(px * W + sway, py * H, pt.size, pt.size * 0.55, time + pt.phase, 0, Math.PI * 2);
          }
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      // 10. Crisp gentle shore mist dissolve into page paper at the bottom edge
      const meltGrad = ctx.createLinearGradient(0, H * 0.78, 0, H);
      if (isDark) {
        meltGrad.addColorStop(0, 'rgba(15, 22, 29, 0)');
        meltGrad.addColorStop(0.68, 'rgba(15, 22, 29, 0.75)');
        meltGrad.addColorStop(1, '#0f161d');
      } else {
        meltGrad.addColorStop(0, 'rgba(243, 246, 248, 0)');
        meltGrad.addColorStop(0.68, 'rgba(243, 246, 248, 0.78)');
        meltGrad.addColorStop(1, '#f3f6f8');
      }
      ctx.fillStyle = meltGrad;
      ctx.fillRect(0, H * 0.76, W, H * 0.26);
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

  return (
    <div className="relative w-full h-[324px] sm:h-[352px] overflow-hidden select-none">
      <canvas ref={canvasRef} className="w-full h-full block" aria-hidden="true" />

      {/* Top Overlay Row aligned with Header: Left Four-Season Switcher & Right Mechanical Flip-Clock */}
      <div className="absolute inset-x-0 top-15 sm:top-[68px] z-20 pointer-events-none px-3 sm:px-6">
        <div className="max-w-[1400px] mx-auto flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2.5">
          {/* Top-left floating Liquid Glass controls: Pause + Four-Season Jiuzhaigou Switcher */}
          <div className="pointer-events-auto flex items-center gap-2 self-start">
            <button
              type="button"
              onClick={onTogglePause}
              className="liquid-glass pressable w-8 h-8 rounded-full flex items-center justify-center cursor-pointer"
              style={{ color: 'var(--ink)' }}
              title={paused ? '继续九寨沟云海与水波动画' : '暂停背景动画'}
              aria-label={paused ? '继续背景动画' : '暂停背景动画'}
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
