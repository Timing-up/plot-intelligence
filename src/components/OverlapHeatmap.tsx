import React, { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import type { OverlapCell, ResearchData } from '../types/research';

interface OverlapHeatmapProps {
  matrix: ResearchData['overlapMatrix'];
}

export const OverlapHeatmap: React.FC<OverlapHeatmapProps> = ({ matrix }) => {
  const [selected, setSelected] = useState<OverlapCell>(matrix.cells[0]);

  const getCell = (rId: string, cId: string) =>
    matrix.cells.find((c) => c.row === rId && c.col === cId);

  const cellStyle = (cell: OverlapCell | undefined, isSelected: boolean): React.CSSProperties => {
    if (!cell || cell.status === 'self') {
      return { backgroundColor: 'var(--surface-2)', color: 'var(--ink-3)' };
    }
    if (cell.status === 'pending') {
      return {
        backgroundColor: 'var(--bg)',
        color: 'var(--ink-3)',
        borderStyle: 'dashed',
        borderColor: isSelected ? 'var(--ink)' : 'var(--border-strong)',
      };
    }
    const pct = cell.pct || 0;
    if (pct >= 50) {
      return {
        backgroundColor: 'var(--vermilion)',
        color: '#FFFFFF',
        borderColor: isSelected ? 'var(--ink)' : 'var(--vermilion)',
        boxShadow: isSelected ? '0 0 0 2px var(--ink)' : 'none',
      };
    }
    if (pct >= 25) {
      return {
        backgroundColor: 'color-mix(in srgb, var(--vermilion) 42%, var(--surface))',
        color: 'var(--ink)',
        borderColor: isSelected ? 'var(--ink)' : 'var(--vermilion)',
      };
    }
    if (pct > 0) {
      return {
        backgroundColor: 'var(--ochre-soft)',
        color: 'var(--ochre)',
        borderColor: isSelected ? 'var(--ink)' : 'var(--ochre)',
      };
    }
    return {
      backgroundColor: 'var(--teal-soft)',
      color: 'var(--teal)',
      borderColor: isSelected ? 'var(--ink)' : 'var(--teal)',
    };
  };

  return (
    <section className="manuscript-card p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--vermilion)' }}>
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>热力图 ④ · 语料库 × 评测集跨库作品重合与防污染审计矩阵</span>
          </div>
          <h3 className="font-editorial text-lg font-bold mt-1">
            严守「同一部作品绝不同时落入训练集与测试集」红线
          </h3>
          <p className="text-xs mt-1" style={{ color: 'var(--ink-3)' }}>
            点击任意交点查看已实测重合部数与训前隔离去重策略；虚线框表示正式训练前待补跑查重。
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-8 overflow-x-auto editorial-scroll">
          <table className="w-full border-collapse text-xs min-w-[540px]">
            <thead>
              <tr>
                <th className="p-2.5 text-left font-semibold" style={{ color: 'var(--ink-3)' }}>
                  训练候选语料 ↓ \ 核查对象 →
                </th>
                {matrix.cols.map((col) => (
                  <th key={col.id} className="p-2 text-center">
                    <div className="font-semibold" style={{ color: 'var(--ink)' }}>{col.label}</div>
                    <div className="font-mono-num text-[10px]" style={{ color: 'var(--ink-3)' }}>{col.size}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {matrix.rows.map((row) => (
                <tr key={row.id}>
                  <td className="p-2.5">
                    <div className="font-semibold">{row.label}</div>
                    <div className="font-mono-num text-[10px]" style={{ color: 'var(--ink-3)' }}>{row.size}</div>
                  </td>
                  {matrix.cols.map((col) => {
                    const cell = getCell(row.id, col.id);
                    const isSel = selected.row === row.id && selected.col === col.id;
                    return (
                      <td key={`${row.id}-${col.id}`} className="p-1.5">
                        <button
                          type="button"
                          onClick={() => cell && setSelected(cell)}
                          className="pressable w-full rounded-lg border py-3 px-2 text-center cursor-pointer min-h-[60px] flex flex-col items-center justify-center"
                          style={cellStyle(cell, isSel)}
                        >
                          {!cell || cell.status === 'self' ? (
                            <span className="text-[11px]">自身</span>
                          ) : cell.status === 'pending' ? (
                            <span className="text-[11px] font-medium">待补查</span>
                          ) : (
                            <>
                              <span className="font-mono-num text-sm font-bold">
                                {cell.pct?.toFixed(1)}%
                              </span>
                              <span className="font-mono-num text-[10px] opacity-90">
                                {cell.count?.toLocaleString()} / {cell.denom?.toLocaleString()}
                              </span>
                            </>
                          )}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Selected Overlap Strategy Box */}
        <div
          className="lg:col-span-4 rounded-xl border p-4 space-y-2.5"
          style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
        >
          <div className="flex items-center justify-between gap-2 pb-2 border-b" style={{ borderColor: 'var(--border)' }}>
            <span className="font-mono-num text-xs font-bold">
              {selected.row} ↔ {selected.col}
            </span>
            <span
              className="text-[10px] px-2 py-0.5 rounded-full font-medium"
              style={{
                backgroundColor: selected.status === 'audited' ? 'var(--vermilion-soft)' : 'var(--surface-2)',
                color: selected.status === 'audited' ? 'var(--vermilion)' : 'var(--ink-3)',
              }}
            >
              {selected.status === 'audited' ? '已实测核查' : selected.status === 'pending' ? '待补查' : '对角项'}
            </span>
          </div>
          {selected.count !== null && (
            <div className="font-mono-num text-2xl font-bold" style={{ color: selected.severity === 'high' ? 'var(--vermilion)' : 'var(--ink)' }}>
              重合 {selected.count.toLocaleString()} 部（{selected.pct}%）
            </div>
          )}
          <p className="text-xs leading-relaxed" style={{ color: 'var(--ink-2)' }}>
            {selected.note}
          </p>
        </div>
      </div>
    </section>
  );
};
