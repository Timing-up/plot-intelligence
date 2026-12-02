import React, { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import type { ResearchData } from '../types/research';
import { TP_LABELS } from '../utils/format';
import { ActivityHeatmap } from './ActivityHeatmap';

interface HeroStoryArcProps {
  data: ResearchData;
  blindMode: boolean;
  onGoExperiments: () => void;
  onGoProgressTree: () => void;
}

export const HeroStoryArc: React.FC<HeroStoryArcProps> = ({
  data,
  blindMode,
  onGoExperiments,
  onGoProgressTree,
}) => {
  const [heroView, setHeroView] = useState<'arc' | 'expA1'>('arc');
  const [hoveredTp, setHoveredTp] = useState<string>('tp5');

  const tpHuman = data.initialAudit.narrative_discourse.turning_point_relative_pos.Human;
  const tpGpt = data.initialAudit.narrative_discourse.turning_point_relative_pos.GPT;

  const mapX = (frac: number) => 22 + frac * 516;
  const humanPts = [
    { key: 'start', x: mapX(0), y: 112 },
    { key: 'tp1', x: mapX(tpHuman.tp1.mean), y: 94 },
    { key: 'tp2', x: mapX(tpHuman.tp2.mean), y: 74 },
    { key: 'tp3', x: mapX(tpHuman.tp3.mean), y: 58 },
    { key: 'tp4', x: mapX(tpHuman.tp4.mean), y: 118 },
    { key: 'tp5', x: mapX(tpHuman.tp5.mean), y: 26 },
    { key: 'end', x: mapX(1), y: 54 },
  ];
  const gptPts = [
    { key: 'start', x: mapX(0), y: 112 },
    { key: 'tp1', x: mapX(tpGpt.tp1.mean), y: 98 },
    { key: 'tp2', x: mapX(tpGpt.tp2.mean), y: 80 },
    { key: 'tp3', x: mapX(tpGpt.tp3.mean), y: 68 },
    { key: 'tp4', x: mapX(tpGpt.tp4.mean), y: 114 },
    { key: 'tp5', x: mapX(tpGpt.tp5.mean), y: 42 },
    { key: 'end', x: mapX(1), y: 50 },
  ];

  const toSmoothPath = (pts: { x: number; y: number }[]) => {
    let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const cx = ((p0.x + p1.x) / 2).toFixed(1);
      d += ` C ${cx} ${p0.y.toFixed(1)}, ${cx} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
    }
    return d;
  };

  const activeTpKey = hoveredTp as keyof typeof tpHuman;
  const hTp = tpHuman[activeTpKey];
  const gTp = tpGpt[activeTpKey];
  const deltaPct = ((gTp.mean - hTp.mean) * 100).toFixed(1);

  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
      {/* Left 7 cols: Research Studio Title + Interactive Core Evidence Switcher */}
      <div className="lg:col-span-7 glass-panel p-5 sm:p-6 flex flex-col justify-between gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              <span
                className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-medium"
                style={{ backgroundColor: 'var(--teal-soft)', color: 'var(--teal)' }}
              >
                <span
                  className="status-pulse w-1.5 h-1.5 rounded-full inline-block"
                  style={{ backgroundColor: 'var(--teal)', color: 'var(--teal)' }}
                />
                <span>实证研究进行中</span>
              </span>
              <span className="font-mono-num" style={{ color: 'var(--ink-3)' }}>
                17,707 篇长故事 · Exp A1 首跑完成
              </span>
            </div>
            <h1 className="font-editorial text-2xl sm:text-[26px] font-bold tracking-tight leading-snug">
              {blindMode ? '大语言模型情节结构与评测手记' : 'Plot Studio · 情节智能研究手记'}
            </h1>
          </div>

          <div className="flex items-center gap-1.5">
            <div
              className="inline-flex rounded-full border p-0.5 text-[11px]"
              style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
            >
              <button
                type="button"
                onClick={() => setHeroView('arc')}
                className="pressable px-2.5 py-1 rounded-full font-medium cursor-pointer"
                style={{
                  backgroundColor: heroView === 'arc' ? 'var(--surface)' : 'transparent',
                  color: heroView === 'arc' ? 'var(--ink)' : 'var(--ink-3)',
                  boxShadow: heroView === 'arc' ? 'var(--shadow-hair)' : 'none',
                }}
              >
                5 转折点弧线
              </button>
              <button
                type="button"
                onClick={() => setHeroView('expA1')}
                className="pressable px-2.5 py-1 rounded-full font-medium cursor-pointer"
                style={{
                  backgroundColor: heroView === 'expA1' ? 'var(--surface)' : 'transparent',
                  color: heroView === 'expA1' ? 'var(--ink)' : 'var(--ink-3)',
                  boxShadow: heroView === 'expA1' ? 'var(--shadow-hair)' : 'none',
                }}
              >
                Exp A1 新结果
              </button>
            </div>
            <button
              type="button"
              onClick={onGoExperiments}
              className="pressable inline-flex items-center gap-1 text-xs font-medium px-3 py-1.5 rounded-full border cursor-pointer"
              style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--teal)' }}
            >
              <span>实验台</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Centerpiece Visualization */}
        {heroView === 'arc' ? (
          <div
            className="rounded-xl border p-4 animate-panel-enter"
            style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5 text-[11px]">
              <span className="font-semibold" style={{ color: 'var(--ink-2)' }}>
                5 转折点位置分布（人类 vs GPT-4 · 439 篇专家标注）
              </span>
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-0.5 rounded-full inline-block" style={{ backgroundColor: 'var(--navy)' }} />
                  <span style={{ color: 'var(--ink-3)' }}>人类</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-0.5 rounded-full inline-block border-t-2 border-dashed" style={{ borderColor: 'var(--ochre)' }} />
                  <span style={{ color: 'var(--ink-3)' }}>GPT-4</span>
                </span>
              </div>
            </div>

            <div className="w-full overflow-x-auto">
              <svg viewBox="0 0 560 156" className="w-full min-w-[420px] h-auto" role="img" aria-label="人类与大模型五个转折点位置对比弧线图">
                <defs>
                  <linearGradient id="humanAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--navy)" stopOpacity="0.14" />
                    <stop offset="100%" stopColor="var(--navy)" stopOpacity="0" />
                  </linearGradient>
                </defs>

                <rect
                  x={mapX(tpGpt.tp5.mean)}
                  y={18}
                  width={mapX(tpHuman.tp5.mean) - mapX(tpGpt.tp5.mean)}
                  height={114}
                  fill="var(--vermilion-soft)"
                  rx="6"
                />
                <text
                  x={(mapX(tpGpt.tp5.mean) + mapX(tpHuman.tp5.mean)) / 2}
                  y={92}
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="700"
                  fill="var(--vermilion)"
                  className="font-mono-num"
                >
                  -11.6%
                </text>
                <text
                  x={(mapX(tpGpt.tp5.mean) + mapX(tpHuman.tp5.mean)) / 2}
                  y={104}
                  textAnchor="middle"
                  fontSize="8.5"
                  fill="var(--vermilion)"
                  opacity="0.85"
                >
                  高潮提前
                </text>

                {[0, 0.25, 0.5, 0.75, 1].map((tick) => (
                  <g key={tick}>
                    <line x1={mapX(tick)} y1={16} x2={mapX(tick)} y2={132} stroke="var(--border)" strokeDasharray="2 3" />
                    <text x={mapX(tick)} y={148} textAnchor="middle" fontSize="10" fill="var(--ink-3)" className="font-mono-num">
                      {Math.round(tick * 100)}%
                    </text>
                  </g>
                ))}

                <path
                  d={`${toSmoothPath(humanPts)} L ${humanPts[humanPts.length - 1].x} 132 L ${humanPts[0].x} 132 Z`}
                  fill="url(#humanAreaGrad)"
                />
                <path
                  d={toSmoothPath(gptPts)}
                  fill="none"
                  stroke="var(--ochre)"
                  strokeWidth="2.1"
                  strokeDasharray="5 4"
                  strokeLinecap="round"
                  className="animate-arc-draw"
                />
                <path
                  d={toSmoothPath(humanPts)}
                  fill="none"
                  stroke="var(--navy)"
                  strokeWidth="2.7"
                  strokeLinecap="round"
                  className="animate-arc-draw"
                />

                {(['tp1', 'tp2', 'tp3', 'tp4', 'tp5'] as const).map((tpKey, idx) => {
                  const hp = humanPts[idx + 1];
                  const gp = gptPts[idx + 1];
                  const isSelected = hoveredTp === tpKey;
                  return (
                    <g
                      key={tpKey}
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredTp(tpKey)}
                      onClick={() => setHoveredTp(tpKey)}
                      tabIndex={0}
                      role="button"
                      aria-label={`查看 ${TP_LABELS[tpKey].zh}`}
                    >
                      <line
                        x1={hp.x}
                        y1={hp.y}
                        x2={gp.x}
                        y2={gp.y}
                        stroke={isSelected ? 'var(--vermilion)' : 'var(--border-strong)'}
                        strokeWidth={isSelected ? 1.5 : 1}
                        strokeDasharray="2 2"
                      />
                      <circle cx={gp.x} cy={gp.y} r={isSelected ? 5 : 3.8} fill="var(--surface)" stroke="var(--ochre)" strokeWidth="2.1" />
                      <circle cx={hp.x} cy={hp.y} r={isSelected ? 6 : 4.4} fill={isSelected ? 'var(--vermilion)' : 'var(--navy)'} stroke="var(--surface)" strokeWidth="2" />
                      <text
                        x={hp.x}
                        y={hp.y < 60 ? hp.y - 10 : hp.y + 15}
                        textAnchor="middle"
                        fontSize="10"
                        fontWeight={isSelected ? '700' : '500'}
                        fill={isSelected ? 'var(--vermilion)' : 'var(--ink-2)'}
                        className="font-mono-num"
                      >
                        {TP_LABELS[tpKey].short}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            <div className="mt-2 pt-2 border-t flex flex-wrap items-center justify-between gap-2 text-xs" style={{ borderColor: 'var(--border)' }}>
              <span className="font-semibold" style={{ color: 'var(--ink)' }}>
                {TP_LABELS[hoveredTp].short} · {TP_LABELS[hoveredTp].zh}
              </span>
              <div className="flex items-center gap-3 font-mono-num text-[11px]">
                <span style={{ color: 'var(--navy)' }}>人类 {(hTp.mean * 100).toFixed(1)}%</span>
                <span style={{ color: 'var(--ochre)' }}>GPT {(gTp.mean * 100).toFixed(1)}%</span>
                <span className="font-bold" style={{ color: Number(deltaPct) < -3 ? 'var(--vermilion)' : 'var(--ink-3)' }}>
                  {Number(deltaPct) > 0 ? `+${deltaPct}` : deltaPct} pp
                </span>
              </div>
            </div>
          </div>
        ) : (
          <div
            className="rounded-xl border p-4 space-y-3 animate-panel-enter"
            style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
          >
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="font-semibold" style={{ color: 'var(--ink-2)' }}>
                Exp A1 最新实测：2026 轻量模型悲剧/下坡类占比 vs 人类真值（n=30 同题）
              </span>
              <span className="font-mono-num" style={{ color: 'var(--teal)' }}>
                双裁判一致率 {data.expA1Pilot.crossJudgeAgreePct}%
              </span>
            </div>

            <div className="space-y-2.5">
              {data.expA1Pilot.models.map((m) => (
                <div key={m.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium" style={{ color: 'var(--ink)' }}>
                      {m.name}
                    </span>
                    <div className="flex items-center gap-3 font-mono-num text-[11px]">
                      <span style={{ color: m.id === 'human_gt' ? 'var(--teal)' : 'var(--vermilion)' }}>
                        悲剧/下坡 {m.tragicRatePct}%
                      </span>
                      <span style={{ color: 'var(--ink-3)' }}>TP5 {m.tp5Pct}%</span>
                    </div>
                  </div>
                  <div className="h-2.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--surface-2)' }}>
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.max(2, (m.tragicRatePct / 35) * 100)}%`,
                        backgroundColor:
                          m.id === 'human_gt'
                            ? 'var(--teal)'
                            : m.id === 'gpt4_2024'
                              ? 'var(--ochre)'
                              : 'var(--vermilion)',
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-2 border-t text-[11px] flex items-center justify-between gap-2" style={{ borderColor: 'var(--border)', color: 'var(--ink-3)' }}>
              <span>90 篇新生成故事里，明确悲剧仅 1–2 篇（gpt-5-mini 为 0/30）</span>
              <button
                type="button"
                onClick={onGoExperiments}
                className="font-medium cursor-pointer hover:underline shrink-0"
                style={{ color: 'var(--teal)' }}
              >
                看完整实验数据 →
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Right 5 cols: Authentic GitHub-Style Daily Research Activity Heatmap */}
      <div className="lg:col-span-5 glass-panel p-5 sm:p-6">
        <ActivityHeatmap days={data.dailyActivity} onGoProgressTree={onGoProgressTree} />
      </div>
    </section>
  );
};
