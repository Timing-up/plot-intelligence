import React, { useState } from 'react';
import { BarChart3, Layers, ScatterChart, Users } from 'lucide-react';
import type { ConStoryModel, ResearchData } from '../types/research';
import { ARC_ZH_MAP, DOC_THEME_ZH } from '../utils/format';

interface NarrativeChartsProps {
  initialAudit: ResearchData['initialAudit'];
  models: ConStoryModel[];
}

const ARC_ORDER = [
  'Man in Hole',
  'Cinderella',
  'Double Man in Hole',
  'Rags to Riches',
  'Riches to Rags',
  'Oedipus',
  'Icarus',
];

export const NarrativeCharts: React.FC<NarrativeChartsProps> = ({ initialAudit, models }) => {
  const [subTab, setSubTab] = useState<'arcs' | 'doc' | 'bubble' | 'litvista'>('arcs');
  const [selectedModelId, setSelectedModelId] = useState<string>('gpt5_reasoning');
  const activeModel = models.find((m) => m.id === selectedModelId) || models[0];

  // 1) Narrative-Discourse 7 Arcs
  const nd = initialAudit.narrative_discourse;
  const humanTotal = Object.values(nd.arc_counts_by_source.Human).reduce((a, b) => a + b, 0);
  const gptTotal = Object.values(nd.arc_counts_by_source.GPT).reduce((a, b) => a + b, 0);

  // 2) DOC V2 Themes
  const doc = initialAudit.doc_v2;
  const docThemes = Object.entries(doc.q2_theme_mentions).sort((a, b) => b[1].pct - a[1].pct);

  // 3) LitVISTA
  const lv = initialAudit.litvista;
  const lvRoles = [
    { key: 'Impulse', label: '推动主线（Impulse）', count: lv.role_counts.Impulse, color: 'var(--vermilion)' },
    { key: 'Resonance', label: '呼应与背景展开（Resonance）', count: lv.role_counts.Resonance, color: 'var(--navy)' },
    { key: 'Pause', label: '暂停深挖心理/细节（Pause）', count: lv.role_counts.Pause, color: 'var(--ochre)' },
  ];

  // 4) Bubble Scatter dimensions
  const scatterW = 540;
  const scatterH = 260;
  const padL = 46;
  const padR = 24;
  const padT = 20;
  const padB = 36;
  const xMax = 10000;
  const yMax = 4.5;
  const mapSX = (words: number) => padL + (Math.min(words, xMax) / xMax) * (scatterW - padL - padR);
  const mapSY = (rate: number) => scatterH - padB - (Math.min(rate, yMax) / yMax) * (scatterH - padT - padB);

  return (
    <div className="space-y-4">
      {/* Focused Sub-View Switcher (1 clean chart on stage at a time!) */}
      <div className="flex flex-wrap items-center gap-1.5">
        {(
          [
            { id: 'arcs', label: '7 类故事弧（439 篇）' },
            { id: 'doc', label: 'DOC V2 读者偏好（7,000 对）' },
            { id: 'bubble', label: '9 模型篇幅 × 错误率气泡图' },
            { id: 'litvista', label: 'LitVISTA 小说骨架与跨度' },
          ] as const
        ).map((t) => {
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className="pressable px-3.5 py-1.5 rounded-full text-xs font-medium border cursor-pointer"
              style={{
                backgroundColor: active ? 'var(--teal)' : 'var(--surface)',
                borderColor: active ? 'var(--teal)' : 'var(--border)',
                color: active ? '#fff' : 'var(--ink-2)',
              }}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Chart A: Vonnegut 7 Story Arcs Comparison */}
      {subTab === 'arcs' && (
      <section className="manuscript-card p-5 sm:p-7 flex flex-col justify-between gap-5 animate-panel-enter">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--navy)' }}>
            <BarChart3 className="w-3.5 h-3.5" />
            <span>故事弧塌缩实测 · Narrative-Discourse（439 篇专家标注）</span>
          </div>
          <h3 className="font-editorial text-lg font-bold mt-1">
            GPT 51.1% 扎堆“先跌再爬”，三类悲剧仅剩人类四分之一
          </h3>
          <div className="mt-2 flex flex-wrap gap-3 text-xs">
            <span className="font-mono-num px-2 py-0.5 rounded" style={{ backgroundColor: 'var(--navy-soft)', color: 'var(--navy)' }}>
              人类熵 {nd.arc_entropy_bits.Human} bits · 悲剧 28.2%
            </span>
            <span className="font-mono-num px-2 py-0.5 rounded" style={{ backgroundColor: 'var(--ochre-soft)', color: 'var(--ochre)' }}>
              GPT 熵 {nd.arc_entropy_bits.GPT} bits · 悲剧 5.9%
            </span>
          </div>
        </div>

        <div className="space-y-2.5">
          {ARC_ORDER.map((arc) => {
            const hCount = nd.arc_counts_by_source.Human[arc] || 0;
            const gCount = nd.arc_counts_by_source.GPT[arc] || 0;
            const hPct = (hCount / humanTotal) * 100;
            const gPct = (gCount / gptTotal) * 100;
            const meta = ARC_ZH_MAP[arc];
            const maxScale = 55;

            return (
              <div key={arc} className="grid grid-cols-12 gap-2 items-center text-xs">
                <div className="col-span-5 sm:col-span-4 flex items-center gap-2 min-w-0">
                  <svg viewBox="0 0 52 32" className="w-10 h-6 shrink-0" aria-hidden="true">
                    <line x1="2" y1="16" x2="50" y2="16" stroke="var(--border)" strokeWidth="1" strokeDasharray="2 2" />
                    <path
                      d={meta.path}
                      fill="none"
                      stroke={meta.polarity === 'tragic' ? 'var(--vermilion)' : 'var(--navy)'}
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </svg>
                  <div className="min-w-0">
                    <div className="font-medium truncate" style={{ color: 'var(--ink)' }}>
                      {meta.shortZh}
                    </div>
                    <div className="text-[10px] truncate" style={{ color: meta.polarity === 'tragic' ? 'var(--vermilion)' : 'var(--ink-3)' }}>
                      {arc} {meta.polarity === 'tragic' ? '· 悲剧' : ''}
                    </div>
                  </div>
                </div>

                <div className="col-span-7 sm:col-span-8 space-y-1">
                  {/* Human Bar */}
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-2.5 rounded-sm overflow-hidden" style={{ backgroundColor: 'var(--surface-2)' }}>
                      <div
                        className="h-full rounded-sm transition-all duration-300"
                        style={{ width: `${Math.min((hPct / maxScale) * 100, 100)}%`, backgroundColor: 'var(--navy)' }}
                      />
                    </div>
                    <span className="font-mono-num text-[11px] w-24 text-right shrink-0 whitespace-nowrap" style={{ color: 'var(--navy)' }}>
                      {hPct.toFixed(1)}% ({hCount})
                    </span>
                  </div>
                  {/* GPT Bar */}
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-2.5 rounded-sm overflow-hidden" style={{ backgroundColor: 'var(--surface-2)' }}>
                      <div
                        className="h-full rounded-sm transition-all duration-300"
                        style={{ width: `${Math.min((gPct / maxScale) * 100, 100)}%`, backgroundColor: 'var(--ochre)' }}
                      />
                    </div>
                    <span className="font-mono-num text-[11px] w-24 text-right shrink-0 whitespace-nowrap" style={{ color: 'var(--ochre)' }}>
                      {gPct.toFixed(1)}% ({gCount})
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="pt-2 border-t flex items-center justify-between text-[11px]" style={{ borderColor: 'var(--border)', color: 'var(--ink-3)' }}>
          <span>共同 0%–55% 基线对比 · 上条藏青为人类，下条琥珀为 GPT-4</span>
          <span>n = 202 vs 237</span>
        </div>
      </section>
      )}

      {/* Chart B: DOC V2 Real Reader Preferences */}
      {subTab === 'doc' && (
      <section className="manuscript-card p-5 sm:p-7 flex flex-col justify-between gap-5 animate-panel-enter">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--teal)' }}>
            <Users className="w-3.5 h-3.5" />
            <span>真实读者审美拆解 · DOC V2（7,000 对人工偏好与手写理由）</span>
          </div>
          <h3 className="font-editorial text-lg font-bold mt-1">
            单查“逻辑漏洞”只覆盖约 20%，人物牵挂才是 60.8% 的大头
          </h3>
          <p className="text-xs mt-1" style={{ color: 'var(--ink-3)' }}>
            统计 7,000 条人类手写评判理由（中位数 61 词，一条理由可同时命中多个关注维度）。
          </p>
        </div>

        <div className="space-y-3">
          {docThemes.map(([key, stat], idx) => {
            const meta = DOC_THEME_ZH[key] || { label: key, desc: '' };
            const isLogic = key === 'logic_coherence_plot_holes';
            return (
              <div key={key} className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono-num text-[11px] w-4 shrink-0" style={{ color: 'var(--ink-3)' }}>
                      {idx + 1}.
                    </span>
                    <span
                      className="font-medium truncate"
                      style={{ color: isLogic ? 'var(--vermilion)' : 'var(--ink)' }}
                    >
                      {meta.label}
                    </span>
                  </div>
                  <span
                    className="font-mono-num text-xs font-semibold shrink-0"
                    style={{ color: isLogic ? 'var(--vermilion)' : idx === 0 ? 'var(--teal)' : 'var(--ink-2)' }}
                  >
                    {stat.pct.toFixed(1)}% ({stat.count.toLocaleString()})
                  </span>
                </div>
                <div className="h-2.5 rounded-sm overflow-hidden" style={{ backgroundColor: 'var(--surface-2)' }}>
                  <div
                    className="h-full rounded-sm transition-all duration-300"
                    style={{
                      width: `${(stat.pct / 65) * 100}%`,
                      backgroundColor: isLogic ? 'var(--vermilion)' : idx === 0 ? 'var(--teal)' : 'var(--navy)',
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Agreement with Q1 Overall */}
        <div className="pt-3 border-t space-y-2" style={{ borderColor: 'var(--border)' }}>
          <div className="text-[11px] font-semibold" style={{ color: 'var(--ink-2)' }}>
            明确分出 A/B 胜负时，各单项与“整体更有趣（Q1）”的一致率：
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
            {[
              { k: 'Q3_book_movie', label: '适合改编影视' },
              { k: 'Q5_characters', label: '角色让人牵挂' },
              { k: 'Q4_suspense', label: '悬念与惊喜' },
              { k: 'Q6_ending', label: '结局满意度' },
            ].map((item) => {
              const val = doc.agreement_with_Q1_decisive_AB_pct[item.k];
              return (
                <div
                  key={item.k}
                  className="rounded-lg border p-2"
                  style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
                >
                  <div className="font-mono-num text-sm font-bold" style={{ color: 'var(--teal)' }}>
                    {val.pct}%
                  </div>
                  <div className="text-[10px] mt-0.5" style={{ color: 'var(--ink-3)' }}>
                    {item.label}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
      )}

      {/* Chart C: 9 Models Length vs Error Density Bubble Chart */}
      {subTab === 'bubble' && (
      <section className="manuscript-card p-5 sm:p-7 flex flex-col justify-between gap-5 animate-panel-enter">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--vermilion)' }}>
            <ScatterChart className="w-3.5 h-3.5" />
            <span>篇幅 × 错误密度双维定位 · ConStory-Bench 9 模型</span>
          </div>
          <h3 className="font-editorial text-lg font-bold mt-1">
            同样写到 9,000 词，旗舰模型之间的出错率仍相差近 5 倍
          </h3>
          <p className="text-xs mt-1" style={{ color: 'var(--ink-3)' }}>
            横轴为英文词数中位数（越右越长），纵轴为每万词报错数（越低越稳），圆面积对应「至少出 1 错的故事占比」；点击气泡看四类写作任务明细。
          </p>
        </div>

        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${scatterW} ${scatterH}`}
            className="w-full min-w-[460px] h-auto"
            role="img"
            aria-label="9 个主流模型英文篇幅中位数与每万词错误密度气泡散点图"
          >
            {/* Horizontal grid lines */}
            {[0, 1, 2, 3, 4].map((yVal) => (
              <g key={yVal}>
                <line
                  x1={padL}
                  y1={mapSY(yVal)}
                  x2={scatterW - padR}
                  y2={mapSY(yVal)}
                  stroke="var(--border)"
                  strokeDasharray={yVal === 0 ? undefined : '2 3'}
                />
                <text
                  x={padL - 8}
                  y={mapSY(yVal) + 3.5}
                  textAnchor="end"
                  fontSize="10"
                  fill="var(--ink-3)"
                  className="font-mono-num"
                >
                  {yVal.toFixed(1)}
                </text>
              </g>
            ))}

            {/* Vertical grid lines */}
            {[0, 2500, 5000, 7500, 10000].map((xVal) => (
              <g key={xVal}>
                <line
                  x1={mapSX(xVal)}
                  y1={padT}
                  x2={mapSX(xVal)}
                  y2={scatterH - padB}
                  stroke="var(--border)"
                  strokeDasharray="2 3"
                />
                <text
                  x={mapSX(xVal)}
                  y={scatterH - 14}
                  textAnchor="middle"
                  fontSize="10"
                  fill="var(--ink-3)"
                  className="font-mono-num"
                >
                  {xVal === 0 ? '0' : `${xVal / 1000}k词`}
                </text>
              </g>
            ))}

            {/* Ideal Zone label */}
            <rect
              x={mapSX(7000)}
              y={mapSY(0.85)}
              width={mapSX(10000) - mapSX(7000)}
              height={mapSY(0) - mapSY(0.85)}
              fill="var(--teal-soft)"
              rx="6"
            />
            <text
              x={mapSX(7150)}
              y={mapSY(0.68)}
              textAnchor="start"
              fontSize="9.5"
              fill="var(--teal)"
              fontWeight="600"
            >
              长篇低错区
            </text>

            {/* Bubbles (area proportional to buggyRatePct) */}
            {models.map((m) => {
              const cx = mapSX(m.medianWords);
              const cy = mapSY(m.bugsPer10k);
              const r = 5 + Math.sqrt(m.buggyRatePct) * 2.1;
              const isSelected = activeModel.id === m.id;
              const fill =
                m.bugsPer10k <= 0.3
                  ? 'var(--teal)'
                  : m.bugsPer10k <= 0.9
                    ? 'var(--navy)'
                    : 'var(--vermilion)';

              // Hand-tuned non-overlapping label placements per model
              const labelPos: Record<string, { dx: number; dy: number; anchor: 'start' | 'middle' | 'end' }> = {
                deepseek_r1: { dx: r + 6, dy: 4, anchor: 'start' },
                gpt4o_1120: { dx: 0, dy: -r - 6, anchor: 'middle' },
                deepseek_v32_exp: { dx: -r - 5, dy: 3, anchor: 'end' },
                qwen3_4b_instruct_2507: { dx: 0, dy: -r - 6, anchor: 'middle' },
                gemini_25_pro: { dx: -6, dy: r + 12, anchor: 'middle' },
                qwen3_235b_thinking: { dx: -6, dy: -r - 6, anchor: 'end' },
                superwriter: { dx: 0, dy: -r - 9, anchor: 'middle' },
                claude_sonnet_45: { dx: 12, dy: -r - 6, anchor: 'end' },
                gpt5_reasoning: { dx: -r - 6, dy: 4, anchor: 'end' },
              };
              const lp = labelPos[m.id] || { dx: 0, dy: -r - 6, anchor: 'middle' };

              return (
                <g
                  key={m.id}
                  className="cursor-pointer"
                  onClick={() => setSelectedModelId(m.id)}
                  tabIndex={0}
                  role="button"
                  aria-label={`查看 ${m.name} 详细统计`}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedModelId(m.id);
                    }
                  }}
                >
                  <circle
                    cx={cx}
                    cy={cy}
                    r={r}
                    fill={fill}
                    fillOpacity={isSelected ? 0.88 : 0.45}
                    stroke={isSelected ? 'var(--ink)' : fill}
                    strokeWidth={isSelected ? 2.2 : 1.4}
                  />
                  <text
                    x={cx + lp.dx}
                    y={cy + lp.dy}
                    textAnchor={lp.anchor}
                    fontSize="10"
                    fontWeight={isSelected ? '700' : '500'}
                    fill={isSelected ? 'var(--ink)' : 'var(--ink-2)'}
                  >
                    {m.name.replace(' (Agent)', '').replace('-Instruct', '').replace('-Thinking', '')}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Selected Model Task Breakdown */}
        <div
          className="rounded-xl border p-3.5 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
        >
          <div>
            <div className="font-semibold text-sm">{activeModel.name}</div>
            <div className="font-mono-num mt-0.5" style={{ color: 'var(--ink-3)' }}>
              中位 {activeModel.medianWords.toLocaleString()} 词 · 出错故事 {activeModel.buggyRatePct}% · {activeModel.bugsPer10k} 错/万词
            </div>
          </div>
          <div className="grid grid-cols-4 gap-2 text-center">
            {(['generation', 'continuation', 'expansion', 'completion'] as const).map((tk) => {
              const item = activeModel.byTask[tk];
              const tkZh = tk === 'generation' ? '从头写' : tk === 'continuation' ? '续写' : tk === 'expansion' ? '扩写' : '补全';
              return (
                <div key={tk} className="px-2 py-1 rounded border" style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}>
                  <div className="text-[10px]" style={{ color: 'var(--ink-3)' }}>{tkZh}</div>
                  <div className="font-mono-num font-bold text-xs mt-0.5">
                    {item ? `${item.buggy_rate_pct}%` : '—'}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
      )}

      {/* Chart D: LitVISTA Narrative Functions & Dependency Span + CMU Genres */}
      {subTab === 'litvista' && (
      <section className="manuscript-card p-5 sm:p-7 flex flex-col justify-between gap-5 animate-panel-enter">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--ochre)' }}>
            <Layers className="w-3.5 h-3.5" />
            <span>真实小说骨架解剖 · LitVISTA & CMU Book Summary</span>
          </div>
          <h3 className="font-editorial text-lg font-bold mt-1">
            驱动情节的“关键事件”不到两成，长程依赖是关键少数
          </h3>
        </div>

        {/* 100% Stacked Bar for LitVISTA */}
        <div className="space-y-2">
          <div className="text-xs font-semibold" style={{ color: 'var(--ink-2)' }}>
            99 部经典小说 7,703 个事件锚点的叙事功能组成：
          </div>
          <div className="h-5 rounded-md overflow-hidden flex border" style={{ borderColor: 'var(--border)' }}>
            {lvRoles.map((r) => {
              const pct = (r.count / lv.total_nodes) * 100;
              return (
                <div
                  key={r.key}
                  style={{ width: `${pct}%`, backgroundColor: r.color }}
                  title={`${r.label}: ${r.count} (${pct.toFixed(1)}%)`}
                />
              );
            })}
          </div>
          <div className="grid grid-cols-3 gap-2 text-[11px]">
            {lvRoles.map((r) => (
              <div key={r.key} className="flex items-start gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm mt-0.5 shrink-0" style={{ backgroundColor: r.color }} />
                <div>
                  <div className="font-mono-num font-bold">{((r.count / lv.total_nodes) * 100).toFixed(1)}%</div>
                  <div className="text-[10px]" style={{ color: 'var(--ink-3)' }}>{r.label.split('（')[0]}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Dependency Distance Ladder */}
        <div className="rounded-xl border p-3.5 space-y-2" style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}>
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold">7,604 条事件父子依赖跨度（字符数）</span>
            <span className="font-mono-num text-[11px]" style={{ color: 'var(--vermilion)' }}>
              ≥1k 字符占 {lv.edges_ge_1k_chars_pct}%
            </span>
          </div>
          <div className="grid grid-cols-5 gap-1.5 text-center">
            {[
              { label: '中位数', val: `${Math.round(lv.char_span_median)}` },
              { label: '75%分位', val: `${Math.round(lv.char_span_p75)}` },
              { label: '90%分位', val: `${Math.round(lv.char_span_p90)}` },
              { label: '95%分位', val: `${Math.round(lv.char_span_p95)}` },
              { label: '最大跨度', val: '10.6k' },
            ].map((p) => (
              <div key={p.label} className="rounded-lg border py-1.5 px-1" style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}>
                <div className="font-mono-num text-xs font-bold">{p.val}</div>
                <div className="text-[10px]" style={{ color: 'var(--ink-3)' }}>{p.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* CMU Genre Reality Check */}
        <div className="pt-3 border-t text-xs space-y-1.5" style={{ borderColor: 'var(--border)' }}>
          <div className="flex items-center justify-between">
            <span className="font-semibold">CMU 12,841 本带标签真实图书题材切片</span>
            <span className="font-mono-num text-[11px]" style={{ color: 'var(--ink-3)' }}>
              BookSum 压缩比 ≈ 10:1
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-lg border p-2.5" style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}>
              <div className="font-mono-num font-bold text-sm" style={{ color: 'var(--navy)' }}>
                {initialAudit.cmu_and_booksum.cmu_speculative_scifi_fantasy_books.pct_of_genred_books}%
              </div>
              <div className="text-[11px]" style={{ color: 'var(--ink-3)' }}>
                科幻 / 奇幻 / 幻想（6,011 本）
              </div>
            </div>
            <div className="rounded-lg border p-2.5" style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}>
              <div className="font-mono-num font-bold text-sm" style={{ color: 'var(--ochre)' }}>
                {initialAudit.cmu_and_booksum.cmu_mystery_crime_thriller_books.pct_of_genred_books}%
              </div>
              <div className="text-[11px]" style={{ color: 'var(--ink-3)' }}>
                悬疑 / 推理 / 犯罪（2,410 本）
              </div>
            </div>
          </div>
        </div>
      </section>
      )}
    </div>
  );
};
