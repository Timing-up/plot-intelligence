import React, { useEffect, useState } from 'react';
import { ArrowUpRight, Clock, ExternalLink, Sparkles } from 'lucide-react';
import type { DeadlineItem, GateItem, ResearchData } from '../types/research';
import { getCountdownParts, pad2, TP_LABELS } from '../utils/format';

interface HeroStoryArcProps {
  data: ResearchData;
  blindMode: boolean;
  onGoExperiments: () => void;
  onGoTimeline: () => void;
}

export const HeroStoryArc: React.FC<HeroStoryArcProps> = ({
  data,
  blindMode,
  onGoExperiments,
  onGoTimeline,
}) => {
  const [selectedDeadlineId, setSelectedDeadlineId] = useState<string>(data.meta.deadlines[0].id);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [hoveredTp, setHoveredTp] = useState<string>('tp5');

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const activeDeadline: DeadlineItem =
    data.meta.deadlines.find((d) => d.id === selectedDeadlineId) || data.meta.deadlines[0];
  const countdown = getCountdownParts(activeDeadline.isoUtc, nowMs);

  const tpHuman = data.initialAudit.narrative_discourse.turning_point_relative_pos.Human;
  const tpGpt = data.initialAudit.narrative_discourse.turning_point_relative_pos.GPT;

  const mapX = (frac: number) => 24 + frac * 512;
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

  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
      {/* Left 7 cols: Translucent Frosted Studio Hero + Signature Interactive Story Arc */}
      <div className="lg:col-span-7 glass-panel p-5 sm:p-7 flex flex-col justify-between gap-5">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span
              className="inline-flex items-center gap-2 px-3 py-1 rounded-full font-medium"
              style={{ backgroundColor: 'var(--teal-soft)', color: 'var(--teal)' }}
            >
              <span className="status-pulse w-2 h-2 rounded-full inline-block" style={{ backgroundColor: 'var(--teal)', color: 'var(--teal)' }} />
              <span>{data.meta.currentPhase}</span>
            </span>
            <span
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium"
              style={{ backgroundColor: 'var(--lilac-soft)', color: 'var(--lilac)' }}
            >
              <Sparkles className="w-3 h-3" />
              <span>实证驱动 · 不预设结论</span>
            </span>
          </div>

          <h1 className="font-editorial text-2xl sm:text-[30px] font-semibold leading-snug tracking-tight">
            {blindMode
              ? '面向大语言模型的情节结构、生成与评测研究档案'
              : 'Plot Intelligence：把“情节本身”从表层文笔里拆出来研究'}
          </h1>

          <p className="text-sm leading-relaxed" style={{ color: 'var(--ink-2)' }}>
            {data.meta.coreQuestion} 我们先在跨体裁真实小说、电影梗概与 9 个主流模型的 17,707 篇长故事上做平行实证体检，让真实数据决定最终主攻路线。
          </p>
        </div>

        {/* Signature Dual-Track Narrative Tension Wave */}
        <div
          className="rounded-2xl border p-4"
          style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div>
              <h2 className="text-xs font-semibold tracking-wide" style={{ color: 'var(--ink-2)' }}>
                核心已测信号 · 5 个转折点位置对比（Narrative-Discourse 439 篇专家标注）
              </h2>
              <p className="text-[11px] mt-0.5" style={{ color: 'var(--ink-3)' }}>
                悬停或点击节点查看位置均值：GPT 高潮提前 11.6 个百分点，留下近四分之一“大团圆拖尾巴”
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-0.5 rounded-full inline-block" style={{ backgroundColor: 'var(--navy)' }} />
                <span style={{ color: 'var(--ink-2)' }}>人类 (n=202)</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="w-3 h-0.5 rounded-full inline-block border-t-2 border-dashed"
                  style={{ borderColor: 'var(--ochre)' }}
                />
                <span style={{ color: 'var(--ink-2)' }}>GPT-4 (n=237)</span>
              </span>
            </div>
          </div>

          <div className="w-full overflow-x-auto">
            <svg viewBox="0 0 560 156" className="w-full min-w-[440px] h-auto" role="img" aria-label="人类与大模型五个转折点位置对比弧线图">
              {/* Trailing epilogue shaded zone */}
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
                提前 11.6%
              </text>
              <text
                x={(mapX(tpGpt.tp5.mean) + mapX(tpHuman.tp5.mean)) / 2}
                y={105}
                textAnchor="middle"
                fontSize="9"
                fill="var(--vermilion)"
                opacity="0.88"
              >
                高潮空窗区
              </text>

              {/* Axis guidelines */}
              {[0, 0.25, 0.5, 0.75, 1].map((tick) => (
                <g key={tick}>
                  <line
                    x1={mapX(tick)}
                    y1={16}
                    x2={mapX(tick)}
                    y2={132}
                    stroke="var(--border)"
                    strokeDasharray="2 3"
                  />
                  <text
                    x={mapX(tick)}
                    y={148}
                    textAnchor="middle"
                    fontSize="10"
                    fill="var(--ink-3)"
                    className="font-mono-num"
                  >
                    {Math.round(tick * 100)}%
                  </text>
                </g>
              ))}

              {/* GPT Curve */}
              <path
                d={toSmoothPath(gptPts)}
                fill="none"
                stroke="var(--ochre)"
                strokeWidth="2.2"
                strokeDasharray="5 4"
                strokeLinecap="round"
                className="animate-arc-draw"
              />

              {/* Human Curve */}
              <path
                d={toSmoothPath(humanPts)}
                fill="none"
                stroke="var(--navy)"
                strokeWidth="2.8"
                strokeLinecap="round"
                className="animate-arc-draw"
              />

              {/* Interactive Turning Point nodes */}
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
                    aria-label={`查看 ${TP_LABELS[tpKey].zh} 对比`}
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
                      strokeWidth={isSelected ? 1.6 : 1}
                      strokeDasharray="2 2"
                    />
                    <circle
                      cx={gp.x}
                      cy={gp.y}
                      r={isSelected ? 5.5 : 4}
                      fill="var(--surface)"
                      stroke="var(--ochre)"
                      strokeWidth="2.2"
                    />
                    <circle
                      cx={hp.x}
                      cy={hp.y}
                      r={isSelected ? 6.5 : 4.5}
                      fill={isSelected ? 'var(--vermilion)' : 'var(--navy)'}
                      stroke="var(--surface)"
                      strokeWidth="2"
                    />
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

          {/* Live Readout Strip */}
          <div
            className="mt-2 pt-2.5 border-t flex flex-wrap items-center justify-between gap-2 text-xs"
            style={{ borderColor: 'var(--border)' }}
          >
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="font-semibold" style={{ color: 'var(--ink)' }}>
                {TP_LABELS[hoveredTp].short} · {TP_LABELS[hoveredTp].zh}
              </span>
              <span className="font-mono-num" style={{ color: 'var(--navy)' }}>
                人类 {(hTp.mean * 100).toFixed(1)}% (±{(hTp.std * 100).toFixed(1)}%)
              </span>
              <span className="font-mono-num" style={{ color: 'var(--ochre)' }}>
                GPT {(gTp.mean * 100).toFixed(1)}% (±{(gTp.std * 100).toFixed(1)}%)
              </span>
              <span
                className="font-mono-num font-semibold"
                style={{ color: Number(deltaPct) < -3 ? 'var(--vermilion)' : 'var(--ink-3)' }}
              >
                差值 {Number(deltaPct) > 0 ? `+${deltaPct}` : deltaPct} pp
              </span>
            </div>
            <button
              type="button"
              onClick={onGoExperiments}
              className="pressable inline-flex items-center gap-1 font-medium cursor-pointer"
              style={{ color: 'var(--vermilion)' }}
            >
              <span>看全部实验与热力图</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Right 5 cols: Frosted Glass Multi-Conference Countdown & 3x2 Gate Deck */}
      <div className="lg:col-span-5 glass-panel p-5 sm:p-7 flex flex-col justify-between gap-4">
        <div className="space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide" style={{ color: 'var(--vermilion)' }}>
              <Clock className="w-3.5 h-3.5" />
              <span>投稿倒计时 · 实时 AoE 锚点</span>
            </div>
            {activeDeadline.url && (
              <a
                href={activeDeadline.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[11px] hover:underline"
                style={{ color: 'var(--ink-3)' }}
              >
                <span>官网</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>

          {/* Switchable Conference Pills */}
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="切换关注会议与节点">
            {data.meta.deadlines.map((dl) => {
              const active = dl.id === activeDeadline.id;
              return (
                <button
                  key={dl.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedDeadlineId(dl.id)}
                  className="pressable px-2.5 py-1 rounded-full text-[11px] font-medium border cursor-pointer"
                  style={{
                    backgroundColor: active ? 'var(--vermilion)' : 'var(--surface)',
                    borderColor: active ? 'var(--vermilion)' : 'var(--border)',
                    color: active ? '#FFFFFF' : 'var(--ink-2)',
                  }}
                >
                  {dl.name.split(' ')[0]} {dl.id === 'gate_1b' ? '1B 锁定门' : dl.id === 'acl2027_kyoto' ? '京都主会' : dl.id === 'arr_mar2027' ? '3月备选' : '2027 截稿'}
                </button>
              );
            })}
          </div>

          {/* Active Deadline Headline */}
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="font-editorial text-xl font-semibold">{activeDeadline.name}</h2>
              <span
                className="text-[11px] px-2.5 py-0.5 rounded-full font-medium shrink-0"
                style={{ backgroundColor: 'var(--vermilion-soft)', color: 'var(--vermilion)' }}
              >
                {activeDeadline.role}
              </span>
            </div>
            <p className="text-xs mt-1 font-mono-num" style={{ color: 'var(--ink-3)' }}>
              {activeDeadline.displayAoE} · {activeDeadline.displayLocalHint}
            </p>
          </div>

          {/* Tactile Studio Flip-Clock Counter */}
          <div className="grid grid-cols-4 gap-2.5">
            {[
              { val: String(countdown.days), unit: '天 DAYS' },
              { val: pad2(countdown.hours), unit: '时 HRS' },
              { val: pad2(countdown.minutes), unit: '分 MIN' },
              { val: pad2(countdown.seconds), unit: '秒 SEC' },
            ].map((slot, i) => (
              <div
                key={slot.unit}
                className="rounded-2xl border py-3 px-2 text-center relative overflow-hidden"
                style={{
                  backgroundColor: 'var(--surface)',
                  borderColor: i === 0 ? 'color-mix(in srgb, var(--vermilion) 45%, var(--border))' : 'var(--border)',
                  boxShadow: 'var(--shadow-hair)',
                }}
              >
                <div
                  className="font-mono-num text-2xl sm:text-3xl font-bold leading-none"
                  style={{ color: i === 0 ? 'var(--vermilion)' : 'var(--ink)' }}
                >
                  {countdown.expired ? '00' : slot.val}
                </div>
                <div className="text-[10px] font-mono-num mt-1.5 tracking-wider" style={{ color: 'var(--ink-3)' }}>
                  {slot.unit}
                </div>
              </div>
            ))}
          </div>

          <p className="text-xs leading-relaxed" style={{ color: 'var(--ink-2)' }}>
            {activeDeadline.note}
          </p>
        </div>

        {/* 33-Day Sprint Gate Deck (3x2) */}
        <div className="pt-3.5 border-t" style={{ borderColor: 'var(--border)' }}>
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-xs font-semibold" style={{ color: 'var(--ink-2)' }}>
              33 天冲刺阶段门控（12/02 → 01/04）
            </span>
            <button
              type="button"
              onClick={onGoTimeline}
              className="pressable text-[11px] font-medium cursor-pointer inline-flex items-center gap-0.5"
              style={{ color: 'var(--navy)' }}
            >
              <span>展开排期</span>
              <ArrowUpRight className="w-3 h-3" />
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {gates.map((g) => (
              <div
                key={g.id}
                className="rounded-xl border px-2.5 py-2 text-left"
                style={{
                  backgroundColor: g.id === 'G1A' ? 'var(--vermilion-soft)' : 'var(--surface)',
                  borderColor: g.id === 'G1A' ? 'color-mix(in srgb, var(--vermilion) 42%, transparent)' : 'var(--border)',
                }}
              >
                <div className="flex items-center justify-between gap-1">
                  <span
                    className="font-mono-num text-[10px] font-bold"
                    style={{ color: g.id === 'G1A' || g.id === 'DDL' ? 'var(--vermilion)' : 'var(--navy)' }}
                  >
                    {g.date.slice(5)}
                  </span>
                  <span className="text-[11px] font-semibold" style={{ color: 'var(--ink)' }}>
                    {g.label}
                  </span>
                </div>
                <div className="text-[11px] mt-0.5 leading-snug" style={{ color: 'var(--ink-3)' }}>
                  {g.sub}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
