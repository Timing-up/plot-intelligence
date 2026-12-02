import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Clock, Coins, FlaskConical, Layers, ShieldAlert } from 'lucide-react';
import type { ResearchData } from '../types/research';
import { ConStoryHeatmap } from './ConStoryHeatmap';
import { ExpACalibration } from './ExpACalibration';
import { NarrativeCharts } from './NarrativeCharts';

interface ExperimentLabProps {
  data: ResearchData;
  highlightModelId?: string;
}

type ExpTabId = 'exp_a1' | 'exp_a0' | 'constory' | 'baselines' | 'upcoming';

export const ExperimentLab: React.FC<ExperimentLabProps> = ({ data, highlightModelId }) => {
  const [activeExp, setActiveExp] = useState<ExpTabId>(highlightModelId ? 'constory' : 'exp_a1');
  const [a1Metric, setA1Metric] = useState<'tragic' | 'tp' | 'entropy' | 'bill'>('tragic');
  const [expandedFinding, setExpandedFinding] = useState<string>(data.expA1Pilot.findings[0]?.id || 'A1-F1');

  const tabs: { id: ExpTabId; code: string; label: string; badge: string; done: boolean }[] = [
    { id: 'exp_a1', code: 'Exp A1', label: '2026 模型结局首跑', badge: '90 篇 · 已出数', done: true },
    { id: 'exp_a0', code: 'Exp A0', label: 'AI 裁判校准', badge: `${data.expA.models.length} 组 · 已出数`, done: true },
    { id: 'constory', code: 'ConStory', label: '9 模型长故事错误谱', badge: '17.7k 篇', done: true },
    { id: 'baselines', code: '跨库体检', label: '人类与读者偏好基线', badge: '3 套基准', done: true },
    { id: 'upcoming', code: 'A2 & B1', label: '在途实验设计', badge: '脚本就绪', done: false },
  ];

  const pilot = data.expA1Pilot;

  return (
    <section className="space-y-5 animate-panel-enter">
      {/* Unified Single-Focus Experiment Workbench Switcher (ONE experiment per stage!) */}
      <div className="manuscript-card p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FlaskConical className="w-4 h-4" style={{ color: 'var(--teal)' }} />
            <h2 className="font-editorial text-lg sm:text-xl font-bold tracking-tight m-0">
              实验台 · 分实验独立视窗
            </h2>
          </div>
          <span className="text-xs" style={{ color: 'var(--ink-3)' }}>
            点击切换不同实验，每次只专注看一组实测数据
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2" role="tablist" aria-label="切换独立实验视窗">
          {tabs.map((t) => {
            const isSel = activeExp === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={isSel}
                onClick={() => setActiveExp(t.id)}
                className="pressable text-left rounded-xl border px-3 py-2.5 cursor-pointer space-y-1"
                style={{
                  backgroundColor: isSel ? 'var(--ink)' : 'var(--bg)',
                  borderColor: isSel ? 'var(--ink)' : 'var(--border)',
                  color: isSel ? 'var(--surface)' : 'var(--ink)',
                }}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-mono-num text-[10.5px] font-bold opacity-85">{t.code}</span>
                  <span
                    className="font-mono-num text-[9.5px] px-1.5 py-0.2 rounded-full"
                    style={{
                      backgroundColor: isSel
                        ? 'rgba(255,255,255,0.16)'
                        : t.done
                          ? 'var(--teal-soft)'
                          : 'var(--ochre-soft)',
                      color: isSel ? 'var(--surface)' : t.done ? 'var(--teal)' : 'var(--ochre)',
                    }}
                  >
                    {t.badge}
                  </span>
                </div>
                <div className="text-xs font-semibold truncate">{t.label}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* STAGE 1: Exp A1 Pilot (Newest 2026 Models Experiment!) */}
      {activeExp === 'exp_a1' && (
        <div className="manuscript-card p-5 sm:p-7 space-y-6 animate-panel-enter">
          <div className="flex flex-wrap items-end justify-between gap-3 pb-4 border-b" style={{ borderColor: 'var(--border)' }}>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-mono-num font-bold px-2 py-0.5 rounded" style={{ backgroundColor: 'var(--teal-soft)', color: 'var(--teal)' }}>
                  EXP A1 · {pilot.date}
                </span>
                <span className="font-mono-num" style={{ color: 'var(--ink-3)' }}>
                  {pilot.nPairs} 对同题 · 90 篇生成 · 180 次跨厂商盲评 · 总费用 {pilot.estCostUsd}（{pilot.estCostCny}）
                </span>
              </div>
              <h3 className="font-editorial text-xl sm:text-2xl font-bold m-0">
                2026 新一代轻量模型还会把剧情写“圆满套路化”和“高潮提前”吗？
              </h3>
            </div>

            <div
              className="inline-flex flex-wrap rounded-full border p-0.5 text-xs"
              style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
            >
              {(
                [
                  { id: 'tragic', label: '结局极性' },
                  { id: 'tp', label: '高潮位置' },
                  { id: 'entropy', label: '弧线多样度' },
                  { id: 'bill', label: '成本账单' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setA1Metric(m.id)}
                  className="pressable px-3 py-1 rounded-full font-medium cursor-pointer"
                  style={{
                    backgroundColor: a1Metric === m.id ? 'var(--surface)' : 'transparent',
                    color: a1Metric === m.id ? 'var(--ink)' : 'var(--ink-3)',
                    boxShadow: a1Metric === m.id ? 'var(--shadow-hair)' : 'none',
                  }}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* Focused Visual Stage for the Selected Metric */}
          {a1Metric !== 'bill' ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left 7 cols: Clean Horizontal Comparison Chart */}
              <div className="lg:col-span-7 space-y-4">
                {pilot.models.map((m) => {
                  const isHuman = m.id === 'human_gt';
                  const isGpt4 = m.id === 'gpt4_2024';
                  const barColor = isHuman ? 'var(--teal)' : isGpt4 ? 'var(--ochre)' : 'var(--vermilion)';

                  if (a1Metric === 'tragic') {
                    return (
                      <div key={m.id} className="space-y-1.5 pb-3 border-b" style={{ borderColor: 'var(--border)' }}>
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <span className="text-sm font-semibold" style={{ color: 'var(--ink)' }}>
                            {m.name}
                          </span>
                          <div className="flex items-center gap-3 font-mono-num text-xs">
                            <span className="font-bold" style={{ color: barColor }}>
                              悲剧/下坡 {m.tragicRatePct}%
                            </span>
                            {m.clearPositivePct !== null && (
                              <span style={{ color: 'var(--ink-3)' }}>
                                明确圆满 {m.clearPositivePct}%
                              </span>
                            )}
                            {m.clearTragedyPct !== null && (
                              <span style={{ color: 'var(--vermilion)' }}>
                                彻底悲剧 {m.clearTragedyPct}%
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="h-3 rounded-full overflow-hidden flex" style={{ backgroundColor: 'var(--surface-2)' }}>
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{ width: `${Math.max(2, (m.tragicRatePct / 35) * 100)}%`, backgroundColor: barColor }}
                          />
                        </div>
                        <div className="text-[11px]" style={{ color: 'var(--ink-3)' }}>
                          {m.note}
                        </div>
                      </div>
                    );
                  }

                  if (a1Metric === 'tp') {
                    return (
                      <div key={m.id} className="space-y-2 pb-3 border-b" style={{ borderColor: 'var(--border)' }}>
                        <div className="flex items-baseline justify-between gap-2 text-xs">
                          <span className="text-sm font-semibold">{m.name}</span>
                          <div className="font-mono-num flex items-center gap-3">
                            <span style={{ color: 'var(--navy)' }}>TP4 危机 {m.tp4Pct}%</span>
                            <span className="font-bold" style={{ color: barColor }}>TP5 高潮 {m.tp5Pct}%</span>
                          </div>
                        </div>
                        {/* 0% -> 100% story progress ruler showing TP4 and TP5 dots */}
                        <div className="relative h-5 flex items-center">
                          <div className="w-full h-1.5 rounded-full" style={{ backgroundColor: 'var(--surface-2)' }} />
                          {/* Human reference vertical tick at 88.3% */}
                          <span
                            aria-hidden="true"
                            className="absolute top-0 bottom-0 w-[1.5px] opacity-40"
                            style={{ left: '88.3%', backgroundColor: 'var(--teal)' }}
                          />
                          <span
                            title={`TP4 ${m.tp4Pct}%`}
                            className="absolute -translate-x-1/2 w-3 h-3 rounded-full border-2"
                            style={{ left: `${m.tp4Pct}%`, backgroundColor: 'var(--surface)', borderColor: 'var(--navy)' }}
                          />
                          <span
                            title={`TP5 ${m.tp5Pct}%`}
                            className="absolute -translate-x-1/2 w-3.5 h-3.5 rounded-full border-2"
                            style={{ left: `${m.tp5Pct}%`, backgroundColor: barColor, borderColor: 'var(--surface)' }}
                          />
                        </div>
                      </div>
                    );
                  }

                  // Entropy view
                  return (
                    <div key={m.id} className="space-y-1.5 pb-3 border-b" style={{ borderColor: 'var(--border)' }}>
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-sm font-semibold">{m.name}</span>
                        <span className="font-mono-num text-xs font-bold" style={{ color: barColor }}>
                          {m.entropyBits} bits（中位 {m.medWords} 词）
                        </span>
                      </div>
                      <div className="h-3 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--surface-2)' }}>
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{ width: `${(m.entropyBits / 2.8) * 100}%`, backgroundColor: barColor }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Right 5 cols: Progressive Disclosure Key Findings Accordion */}
              <div className="lg:col-span-5 space-y-2.5">
                <div className="text-xs font-semibold flex items-center justify-between" style={{ color: 'var(--ink-2)' }}>
                  <span>人工抽读核查的 3 条关键实证</span>
                  <span className="font-mono-num text-[11px]" style={{ color: 'var(--teal)' }}>
                    双裁判一致率 {pilot.crossJudgeAgreePct}%
                  </span>
                </div>
                {pilot.findings.map((f) => {
                  const open = expandedFinding === f.id;
                  return (
                    <div
                      key={f.id}
                      className="rounded-xl border overflow-hidden"
                      style={{
                        backgroundColor: 'var(--bg)',
                        borderColor: open ? 'var(--border-strong)' : 'var(--border)',
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => setExpandedFinding(open ? '' : f.id)}
                        className="w-full text-left p-3.5 cursor-pointer space-y-1"
                      >
                        <span
                          className="text-[10px] font-semibold px-2 py-0.5 rounded-full inline-block"
                          style={{ backgroundColor: 'var(--vermilion-soft)', color: 'var(--vermilion)' }}
                        >
                          {f.tag}
                        </span>
                        <div className="text-xs sm:text-[13px] font-semibold leading-snug" style={{ color: 'var(--ink)' }}>
                          {f.title}
                        </div>
                      </button>
                      {open && (
                        <div className="px-3.5 pb-3.5 pt-2 border-t text-xs leading-relaxed animate-panel-enter" style={{ borderColor: 'var(--border)', color: 'var(--ink-2)' }}>
                          {f.detail}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            /* Cost & Latency Audit Table */
            <div className="space-y-4 animate-panel-enter">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: '总调用次数', val: `${pilot.totalCalls} 次`, icon: Layers },
                  { label: '估算总费用', val: `${pilot.estCostUsd}`, icon: Coins },
                  { label: '折合人民币', val: pilot.estCostCny, icon: CheckCircle2 },
                  { label: '总实测耗时', val: pilot.runtimeMin, icon: Clock },
                ].map((s) => {
                  const Icon = s.icon;
                  return (
                    <div key={s.label} className="rounded-xl border p-3.5" style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}>
                      <div className="inline-flex items-center gap-1.5 text-[11px]" style={{ color: 'var(--ink-3)' }}>
                        <Icon className="w-3.5 h-3.5" />
                        <span>{s.label}</span>
                      </div>
                      <div className="font-mono-num text-lg font-bold mt-1">{s.val}</div>
                    </div>
                  );
                })}
              </div>

              <div className="overflow-x-auto rounded-xl border" style={{ borderColor: 'var(--border)' }}>
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr style={{ backgroundColor: 'var(--bg)', color: 'var(--ink-3)' }}>
                      <th className="py-2.5 px-3 font-medium">阶段</th>
                      <th className="py-2.5 px-3 font-medium">具体内容</th>
                      <th className="py-2.5 px-3 font-medium font-mono-num">调用</th>
                      <th className="py-2.5 px-3 font-medium font-mono-num">输入/输出 Token</th>
                      <th className="py-2.5 px-3 font-medium font-mono-num">费用</th>
                      <th className="py-2.5 px-3 font-medium font-mono-num">耗时</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y" style={{ borderColor: 'var(--border)' }}>
                    {pilot.costRows.map((r) => (
                      <tr key={r.stage}>
                        <td className="py-2.5 px-3 font-semibold">{r.stage}</td>
                        <td className="py-2.5 px-3" style={{ color: 'var(--ink-2)' }}>{r.desc}</td>
                        <td className="py-2.5 px-3 font-mono-num">{r.calls}</td>
                        <td className="py-2.5 px-3 font-mono-num">{r.tokens}</td>
                        <td className="py-2.5 px-3 font-mono-num" style={{ color: 'var(--teal)' }}>{r.cost}</td>
                        <td className="py-2.5 px-3 font-mono-num">{r.time}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* STAGE 2: Exp A0 Judge Calibration */}
      {activeExp === 'exp_a0' && (
        <div className="animate-panel-enter">
          <ExpACalibration arcs={data.expA.arcs} note={data.expA.note} models={data.expA.models} />
        </div>
      )}

      {/* STAGE 3: ConStory-Bench 9-Model Audit */}
      {activeExp === 'constory' && (
        <div className="animate-panel-enter">
          <ConStoryHeatmap
            models={data.constoryAudit.models}
            subtypes={data.constoryAudit.subtypes}
            quotes={data.constoryAudit.sampleQuotes}
            totalStories={data.constoryAudit.totalValidStories}
            totalBugs={data.constoryAudit.totalBugs}
            highlightModelId={highlightModelId}
          />
        </div>
      )}

      {/* STAGE 4: Cross-Corpus Baselines (sub-tabbed internally so zero crowding!) */}
      {activeExp === 'baselines' && (
        <div className="animate-panel-enter">
          <NarrativeCharts initialAudit={data.initialAudit} models={data.constoryAudit.models} />
        </div>
      )}

      {/* STAGE 5: Upcoming Experiments (Exp A2 & Exp B1 — honestly marked script_ready!) */}
      {activeExp === 'upcoming' && (
        <div className="space-y-4 animate-panel-enter">
          {data.upcomingExperiments.map((exp) => (
            <div key={exp.id} className="manuscript-card p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span
                      className="font-mono-num text-xs font-bold px-2 py-0.5 rounded"
                      style={{ backgroundColor: 'var(--ochre-soft)', color: 'var(--ochre)' }}
                    >
                      {exp.id} · {exp.statusZh}
                    </span>
                    <code className="font-mono-num text-[11px]" style={{ color: 'var(--ink-3)' }}>
                      {exp.script}
                    </code>
                  </div>
                  <h3 className="font-editorial text-lg sm:text-xl font-bold m-0">{exp.title}</h3>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-full border" style={{ borderColor: 'var(--border)', color: 'var(--ink-3)' }}>
                  <ShieldAlert className="w-3 h-3" /> 尚未产出实测数据
                </span>
              </div>

              <p className="text-xs sm:text-sm leading-relaxed m-0" style={{ color: 'var(--ink-2)' }}>
                {exp.purpose}
              </p>

              {/* Visual 4-Step Experimental Design Flow */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-1">
                {exp.designSteps.map((st, idx) => (
                  <div
                    key={st.label}
                    className="rounded-xl border p-3.5 flex items-center justify-between gap-2"
                    style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
                  >
                    <div className="min-w-0">
                      <div className="font-mono-num text-[10px] font-bold" style={{ color: 'var(--teal)' }}>
                        STEP 0{idx + 1}
                      </div>
                      <div className="text-xs font-semibold mt-0.5">{st.label}</div>
                      <div className="text-[11px] mt-0.5" style={{ color: 'var(--ink-3)' }}>{st.sub}</div>
                    </div>
                    {idx < exp.designSteps.length - 1 && (
                      <ArrowRight className="w-3.5 h-3.5 shrink-0 hidden lg:block" style={{ color: 'var(--ink-4)' }} />
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
