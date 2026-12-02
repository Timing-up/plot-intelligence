import React, { useState } from 'react';
import { ArrowUpRight, CheckCircle2, Compass } from 'lucide-react';
import type { GateItem, ResearchData } from '../types/research';
import { TP_LABELS } from '../utils/format';

interface HeroStoryArcProps {
  data: ResearchData;
  blindMode: boolean;
  onGoExperiments: () => void;
  onGoTimeline: () => void;
  onGoAssets: () => void;
}

export const HeroStoryArc: React.FC<HeroStoryArcProps> = ({
  data,
  blindMode,
  onGoExperiments,
  onGoTimeline,
  onGoAssets,
}) => {
  const [hoveredTp, setHoveredTp] = useState<string>('tp5');
  const [activeGateId, setActiveGateId] = useState<string>('G1A');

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

  const gates: GateItem[] = data.meta.gates;
  const activeGate = gates.find((g) => g.id === activeGateId) || gates[0];

  // Live readiness metrics computed from workspace researchData
  const currentWeek = data.sprintWeeks.find((w) => w.status === 'in_progress') || data.sprintWeeks[0];
  const weekTotal = currentWeek?.tasks.length || 1;
  const weekDone = currentWeek?.tasks.filter((t) => t.done).length || 0;
  const weekPct = Math.round((weekDone / weekTotal) * 100);
  const ringR = 34;
  const ringC = 2 * Math.PI * ringR;
  const ringOffset = ringC * (1 - weekPct / 100);

  const landedDatasets = data.datasets.filter((d) => d.status !== 'planned').length;
  const totalDatasets = data.datasets.length;
  const deepReadPapers = data.papers.filter((p) => p.deepRead).length;
  const totalPapers = data.papers.length;
  const judgeCount = data.expA.models.length;

  const readinessBars = [
    {
      label: '语料与评测落地',
      valueText: `${landedDatasets} / ${totalDatasets}`,
      pct: Math.round((landedDatasets / Math.max(totalDatasets, 1)) * 100),
      color: 'var(--teal)',
      onClick: onGoAssets,
    },
    {
      label: '核心文献精读',
      valueText: `${deepReadPapers} / ${totalPapers}`,
      pct: Math.round((deepReadPapers / Math.max(totalPapers, 1)) * 100),
      color: 'var(--navy)',
      onClick: onGoAssets,
    },
    {
      label: 'Exp A 裁判校准',
      valueText: `${judgeCount} 组已测`,
      pct: Math.min(100, Math.round((judgeCount / 6) * 100)),
      color: 'var(--ochre)',
      onClick: onGoExperiments,
    },
  ];

  const nextTask = currentWeek?.tasks.find((t) => !t.done);

  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
      {/* Left 7 cols: Minimal Title + Interactive Dual-Track Turning Point Arc */}
      <div className="lg:col-span-7 glass-panel p-5 sm:p-6 flex flex-col justify-between gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-[11px]">
              <span
                className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-medium"
                style={{ backgroundColor: 'var(--teal-soft)', color: 'var(--teal)' }}
              >
                <span className="status-pulse w-1.5 h-1.5 rounded-full inline-block" style={{ backgroundColor: 'var(--teal)', color: 'var(--teal)' }} />
                <span>Phase 1–2 · 实证体检期</span>
              </span>
              <span className="font-mono-num" style={{ color: 'var(--ink-3)' }}>
                439 篇专家标注 · 17,707 篇长故事
              </span>
            </div>
            <h1 className="font-editorial text-xl sm:text-2xl font-semibold tracking-tight">
              {blindMode ? '大语言模型情节结构与评测研究' : 'Plot Intelligence · 情节智能研究看板'}
            </h1>
          </div>

          <button
            type="button"
            onClick={onGoExperiments}
            className="pressable inline-flex items-center gap-1 text-xs font-medium px-3 py-1.5 rounded-full border cursor-pointer"
            style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--teal)' }}
          >
            <span>实验看板</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Visual Centerpiece: Dual-Track Turning Point Curve */}
        <div
          className="rounded-2xl border p-4"
          style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5 text-[11px]">
            <span className="font-semibold" style={{ color: 'var(--ink-2)' }}>
              5 转折点位置分布（人类 vs GPT-4）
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

              {/* Soft gradient wash under Human curve */}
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
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setHoveredTp(tpKey);
                      }
                    }}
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
      </div>

      {/* Right 5 cols: Visual Sprint Readiness Gauge + Interactive 33-Day Gate Track */}
      <div className="lg:col-span-5 glass-panel p-5 sm:p-6 flex flex-col justify-between gap-4">
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold min-w-0" style={{ color: 'var(--teal)' }}>
            <Compass className="w-3.5 h-3.5 shrink-0" />
            <span className="whitespace-nowrap">33 天冲刺仪表</span>
            {currentWeek && (
              <span
                className="font-mono-num text-[10px] px-2 py-0.5 rounded-full whitespace-nowrap"
                style={{ backgroundColor: 'var(--surface)', color: 'var(--ink-2)', border: '1px solid var(--border)' }}
              >
                {currentWeek.week}
                <span className="hidden sm:inline"> · {currentWeek.dates}</span>
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onGoTimeline}
            className="pressable font-medium text-[11px] cursor-pointer inline-flex items-center gap-0.5 whitespace-nowrap shrink-0"
            style={{ color: 'var(--teal)' }}
          >
            <span>完整甘特图</span>
            <ArrowUpRight className="w-3 h-3" />
          </button>
        </div>

        {/* Visual Readiness Dashboard: Circular Progress Ring + 3 Live Progress Bars */}
        <div
          className="rounded-2xl border p-4 grid grid-cols-12 gap-4 items-center"
          style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
        >
          {/* Left: Week 1 Radial Ring */}
          <div className="col-span-4 flex flex-col items-center justify-center">
            <div className="relative w-[84px] h-[84px] flex items-center justify-center">
              <svg viewBox="0 0 84 84" className="w-full h-full -rotate-90" aria-label={`本周进度 ${weekPct}%`}>
                <circle
                  cx="42"
                  cy="42"
                  r={ringR}
                  fill="none"
                  stroke="var(--surface-2)"
                  strokeWidth="7"
                />
                <circle
                  cx="42"
                  cy="42"
                  r={ringR}
                  fill="none"
                  stroke="var(--teal)"
                  strokeWidth="7"
                  strokeLinecap="round"
                  strokeDasharray={ringC}
                  strokeDashoffset={ringOffset}
                  style={{ transition: 'stroke-dashoffset 600ms var(--ease-out-expo)' }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-mono-num text-lg font-bold leading-none" style={{ color: 'var(--ink)' }}>
                  {weekPct}%
                </span>
                <span className="font-mono-num text-[9.5px] mt-0.5" style={{ color: 'var(--ink-3)' }}>
                  {weekDone}/{weekTotal} 项
                </span>
              </div>
            </div>
            <span className="text-[10.5px] font-medium mt-1.5" style={{ color: 'var(--ink-3)' }}>
              本周里程碑
            </span>
          </div>

          {/* Right: 3 Clickable Live Readiness Micro-Bars */}
          <div className="col-span-8 space-y-2.5">
            {readinessBars.map((bar) => (
              <button
                key={bar.label}
                type="button"
                onClick={bar.onClick}
                className="w-full text-left group cursor-pointer space-y-1"
              >
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-medium group-hover:underline" style={{ color: 'var(--ink-2)' }}>
                    {bar.label}
                  </span>
                  <span className="font-mono-num font-semibold" style={{ color: 'var(--ink)' }}>
                    {bar.valueText}
                  </span>
                </div>
                <div className="h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--surface-2)' }}>
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${bar.pct}%`, backgroundColor: bar.color }}
                  />
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Interactive 6-Node Horizontal Gate Rail */}
        <div className="space-y-2.5">
          <div className="relative pt-1.5 pb-0.5">
            <div className="absolute left-3 right-3 top-[14px] h-[2px] rounded-full" style={{ backgroundColor: 'var(--border-strong)' }} />
            <div className="absolute left-3 top-[14px] h-[2px] rounded-full w-[14%]" style={{ backgroundColor: 'var(--teal)' }} />
            <div className="relative grid grid-cols-6 gap-1">
              {gates.map((g) => {
                const isSel = g.id === activeGate.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setActiveGateId(g.id)}
                    onMouseEnter={() => setActiveGateId(g.id)}
                    className="flex flex-col items-center gap-1 cursor-pointer group"
                  >
                    <span
                      className="w-4 h-4 rounded-full border-2 transition-transform"
                      style={{
                        backgroundColor: isSel ? 'var(--vermilion)' : g.id === 'G1A' ? 'var(--teal)' : 'var(--surface)',
                        borderColor: isSel ? 'var(--vermilion)' : g.id === 'DDL' ? 'var(--vermilion)' : 'var(--border-strong)',
                        transform: isSel ? 'scale(1.2)' : 'scale(1)',
                      }}
                    />
                    <span
                      className="font-mono-num text-[10px] font-semibold"
                      style={{ color: isSel ? 'var(--vermilion)' : 'var(--ink-3)' }}
                    >
                      {g.date.slice(5)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Single-line active gate readout + next action hint */}
          <div
            className="rounded-xl px-3 py-2 text-xs flex items-center justify-between gap-2"
            style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)' }}
          >
            <span className="font-semibold truncate" style={{ color: 'var(--ink)' }}>
              {activeGate.label} · {activeGate.sub}
            </span>
            <span className="font-mono-num text-[11px] shrink-0" style={{ color: 'var(--ink-3)' }}>
              Day {activeGate.day}/33
            </span>
          </div>

          {nextTask && (
            <button
              type="button"
              onClick={onGoTimeline}
              className="w-full rounded-xl px-3 py-2 text-[11px] flex items-center justify-between gap-2 cursor-pointer transition-colors hover:border-[var(--border-strong)]"
              style={{ backgroundColor: 'var(--teal-soft)', color: 'var(--teal)', border: '1px solid transparent' }}
            >
              <span className="inline-flex items-center gap-1.5 min-w-0">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate font-medium">下一步：{nextTask.text}</span>
              </span>
              <ArrowUpRight className="w-3 h-3 shrink-0" />
            </button>
          )}
        </div>
      </div>
    </section>
  );
};
