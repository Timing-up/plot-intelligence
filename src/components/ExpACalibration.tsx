import React, { useMemo, useState } from 'react';
import { Activity, Coins, Grid3X3, Timer } from 'lucide-react';
import type { ExpAJudgeModel } from '../types/research';
import { ARC_ZH_MAP } from '../utils/format';

interface ExpACalibrationProps {
  arcs: string[];
  note: string;
  models: ExpAJudgeModel[];
}

export const ExpACalibration: React.FC<ExpACalibrationProps> = ({ arcs, note, models }) => {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [selectedCell, setSelectedCell] = useState<{ gt: string; pred: string } | null>(null);

  const active = models[selectedIdx] || models[0];

  const matchingSamples = useMemo(() => {
    if (!active || !selectedCell) return [];
    return active.samples.filter(
      (s) => s.gtArc === selectedCell.gt && s.predArc === selectedCell.pred
    );
  }, [active, selectedCell]);

  if (!active) {
    return (
      <section className="manuscript-card p-6 text-sm" style={{ color: 'var(--ink-3)' }}>
        暂无实验 A 校准运行记录。
      </section>
    );
  }

  return (
    <section className="manuscript-card p-5 sm:p-6 space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--navy)' }}>
            <Grid3X3 className="w-3.5 h-3.5" />
            <span>热力图 ③ · 实验 A 自动裁判校准 7×7 混淆矩阵</span>
          </div>
          <h3 className="font-editorial text-xl font-bold mt-1">
            便宜裁判标转折点很准，但七类故事弧容易偏向“正能量圆满”
          </h3>
          <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--ink-3)' }}>
            {note} 行 = 专家真值标签，列 = 自动裁判预测标签；点击任意有数字的格子查看裁判原始判断理由。
          </p>
        </div>

        {/* Judge Switcher */}
        <div className="flex flex-wrap gap-1.5 shrink-0" role="tablist" aria-label="切换实验 A 校准裁判模型">
          {models.map((m, idx) => {
            const isSel = idx === selectedIdx;
            return (
              <button
                key={`${m.judgeModel}-${idx}`}
                type="button"
                role="tab"
                aria-selected={isSel}
                onClick={() => {
                  setSelectedIdx(idx);
                  setSelectedCell(null);
                }}
                className="pressable px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer"
                style={{
                  backgroundColor: isSel ? 'var(--vermilion-soft)' : 'var(--bg)',
                  borderColor: isSel ? 'var(--vermilion)' : 'var(--border)',
                  color: isSel ? 'var(--vermilion)' : 'var(--ink-2)',
                }}
              >
                <span>{m.judgeModel}</span>
                <span className="font-mono-num ml-1.5 opacity-80">
                  (n={m.n}{m.n < 30 ? '/30 跑测中' : ''})
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Metrics Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        <div className="rounded-xl border p-3" style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}>
          <div className="text-[11px]" style={{ color: 'var(--ink-3)' }}>7 类精确匹配</div>
          <div className="font-mono-num text-xl font-bold mt-0.5" style={{ color: active.exactMatchPct >= 40 ? 'var(--teal)' : 'var(--vermilion)' }}>
            {active.exactMatchPct}%
          </div>
          <div className="font-mono-num text-[10px]" style={{ color: 'var(--ink-3)' }}>{active.exactCount}/{active.n} 条</div>
        </div>

        <div className="rounded-xl border p-3" style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}>
          <div className="text-[11px]" style={{ color: 'var(--ink-3)' }}>近邻软匹配</div>
          <div className="font-mono-num text-xl font-bold mt-0.5" style={{ color: 'var(--navy)' }}>
            {active.softMatchPct}%
          </div>
          <div className="font-mono-num text-[10px]" style={{ color: 'var(--ink-3)' }}>{active.softCount}/{active.n}（含难分对）</div>
        </div>

        <div className="rounded-xl border p-3" style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}>
          <div className="text-[11px]" style={{ color: 'var(--ink-3)' }}>正/悲结局二分类</div>
          <div className="font-mono-num text-xl font-bold mt-0.5" style={{ color: active.tragicBinaryPct >= 80 ? 'var(--teal)' : 'var(--ochre)' }}>
            {active.tragicBinaryPct}%
          </div>
          <div className="font-mono-num text-[10px]" style={{ color: 'var(--ink-3)' }}>{active.tragicBinaryCount}/{active.n} 条</div>
        </div>

        <div className="rounded-xl border p-3" style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}>
          <div className="text-[11px]" style={{ color: 'var(--ink-3)' }}>5 转折点平均误差</div>
          <div className="font-mono-num text-xl font-bold mt-0.5" style={{ color: 'var(--teal)' }}>
            ±{active.avgTpMaePct}%
          </div>
          <div className="font-mono-num text-[10px]" style={{ color: 'var(--ink-3)' }}>TP5 误差 ±{active.tpMaePct.tp5}%</div>
        </div>

        <div className="rounded-xl border p-3" style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}>
          <div className="text-[11px] flex items-center gap-1" style={{ color: 'var(--ink-3)' }}>
            <Timer className="w-3 h-3" />
            <span>单条平均耗时</span>
          </div>
          <div className="font-mono-num text-xl font-bold mt-0.5">{active.avgLatencySec}s</div>
          <div className="font-mono-num text-[10px] truncate" style={{ color: 'var(--ink-3)' }}>{active.resolvedModel}</div>
        </div>

        <div className="rounded-xl border p-3" style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}>
          <div className="text-[11px] flex items-center gap-1" style={{ color: 'var(--ink-3)' }}>
            <Coins className="w-3 h-3" />
            <span>本轮 Token / 估费</span>
          </div>
          <div className="font-mono-num text-xl font-bold mt-0.5">${active.estCostUsd.toFixed(3)}</div>
          <div className="font-mono-num text-[10px]" style={{ color: 'var(--ink-3)' }}>
            {Math.round((active.promptTokens + active.completionTokens) / 1000)}k tok
            {active.reasoningTokens > 0 ? ` (含思考 ${Math.round(active.reasoningTokens / 1000)}k)` : ''}
          </div>
        </div>
      </div>

      {/* 7x7 Confusion Matrix + Sample Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-8 overflow-x-auto editorial-scroll rounded-xl border" style={{ borderColor: 'var(--border)' }}>
          <table className="w-full border-collapse text-xs min-w-[580px]">
            <thead>
              <tr style={{ backgroundColor: 'var(--surface-2)' }}>
                <th
                  className="px-3 py-2 text-left font-semibold border-b border-r"
                  style={{ borderColor: 'var(--border)', color: 'var(--ink-2)' }}
                >
                  专家真值 ↓ \ 裁判预测 →
                </th>
                {arcs.map((pr) => (
                  <th
                    key={pr}
                    className="px-2 py-2 text-center font-medium border-b"
                    style={{ borderColor: 'var(--border)', color: 'var(--ink)' }}
                    title={pr}
                  >
                    <div className="text-[11px] leading-tight">{ARC_ZH_MAP[pr]?.shortZh || pr}</div>
                    <div className="font-mono-num text-[10px]" style={{ color: 'var(--ink-3)' }}>
                      ({active.predDist[pr] || 0})
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {arcs.map((gt) => (
                <tr key={gt}>
                  <td
                    className="px-3 py-2 font-medium border-b border-r whitespace-nowrap"
                    style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
                  >
                    <span>{ARC_ZH_MAP[gt]?.shortZh || gt}</span>
                    <span className="font-mono-num text-[10px] ml-1.5" style={{ color: 'var(--ink-3)' }}>
                      ({active.gtDist[gt] || 0})
                    </span>
                  </td>
                  {arcs.map((pr) => {
                    const count = active.confusion[gt]?.[pr] || 0;
                    const isDiag = gt === pr;
                    const isPicked = selectedCell?.gt === gt && selectedCell?.pred === pr;

                    let bg = 'var(--bg)';
                    let fg = 'var(--ink-3)';
                    if (count > 0) {
                      if (isDiag) {
                        bg = count >= 3 ? 'var(--teal)' : 'var(--teal-soft)';
                        fg = count >= 3 ? '#FFFFFF' : 'var(--teal)';
                      } else {
                        bg = count >= 3 ? 'var(--vermilion)' : 'var(--vermilion-soft)';
                        fg = count >= 3 ? '#FFFFFF' : 'var(--vermilion)';
                      }
                    }

                    return (
                      <td key={`${gt}-${pr}`} className="p-1 border-b text-center" style={{ borderColor: 'var(--border)' }}>
                        <button
                          type="button"
                          disabled={count === 0}
                          onClick={() => setSelectedCell({ gt, pred: pr })}
                          className="w-full h-9 rounded-md font-mono-num text-xs font-semibold flex items-center justify-center transition-transform"
                          style={{
                            backgroundColor: bg,
                            color: fg,
                            cursor: count > 0 ? 'pointer' : 'default',
                            boxShadow: isPicked ? '0 0 0 2px var(--ink)' : 'none',
                          }}
                        >
                          {count > 0 ? count : '·'}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Selected Cell Rationale Inspector */}
        <div
          className="xl:col-span-4 rounded-xl border p-4 space-y-3 min-h-[260px]"
          style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
        >
          <div className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--navy)' }}>
            <Activity className="w-3.5 h-3.5" />
            <span>裁判逐条归因抽查</span>
          </div>

          {!selectedCell ? (
            <div className="text-xs leading-relaxed space-y-2 py-4" style={{ color: 'var(--ink-3)' }}>
              <p>点击左侧 7×7 矩阵中任意有数字的格子（绿色对角线 = 判对，朱红非对角 = 判偏），即可查看模型对该批电影梗概的具体推理理由与 TP5 高潮误差。</p>
              <div className="pt-2 border-t font-mono-num text-[11px]" style={{ borderColor: 'var(--border)' }}>
                预测分布熵：{active.predEntropyBits} bits（真值均衡熵：{active.gtEntropyBits} bits）
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="text-xs pb-2 border-b" style={{ borderColor: 'var(--border)' }}>
                真值 <strong>{ARC_ZH_MAP[selectedCell.gt]?.shortZh}</strong> → 裁判判为{' '}
                <strong style={{ color: selectedCell.gt === selectedCell.pred ? 'var(--teal)' : 'var(--vermilion)' }}>
                  {ARC_ZH_MAP[selectedCell.pred]?.shortZh}
                </strong>{' '}
                <span className="font-mono-num">({matchingSamples.length} 条)</span>
              </div>
              <div className="space-y-2 max-h-[260px] overflow-y-auto editorial-scroll pr-1">
                {matchingSamples.map((s) => (
                  <div
                    key={s.calibId}
                    className="rounded-lg border p-2.5 text-[11px] space-y-1"
                    style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
                  >
                    <div className="flex items-center justify-between font-mono-num">
                      <span className="font-semibold">{s.calibId}</span>
                      <span style={{ color: 'var(--ink-3)' }}>
                        TP5: 真 {s.gtTp5Pct}% / 测 {s.predTp5Pct}%
                      </span>
                    </div>
                    <p className="leading-relaxed" style={{ color: 'var(--ink-2)' }}>
                      {s.briefReason}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
