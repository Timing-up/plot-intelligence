import React, { useMemo, useState } from 'react';
import { ArrowUpRight, BookOpen, ChevronDown, Database, FlaskConical, GitBranch } from 'lucide-react';
import type { ProgressTreeNode, TabId } from '../types/research';

interface ResearchTreeTimelineProps {
  nodes: ProgressTreeNode[];
  compact?: boolean;
  onJumpTab?: (tab: TabId) => void;
  onExpandAllView?: () => void;
}

const BRANCH_META: Record<
  ProgressTreeNode['branch'],
  { label: string; color: string; bg: string; icon: React.ComponentType<{ className?: string }> }
> = {
  experiment: { label: '实验与脚本', color: 'var(--vermilion)', bg: 'var(--vermilion-soft)', icon: FlaskConical },
  audit: { label: '数据审计', color: 'var(--navy)', bg: 'var(--navy-soft)', icon: Database },
  foundation: { label: '语料与文献', color: 'var(--ochre)', bg: 'var(--ochre-soft)', icon: BookOpen },
};

export const ResearchTreeTimeline: React.FC<ResearchTreeTimelineProps> = ({
  nodes,
  compact = false,
  onJumpTab,
  onExpandAllView,
}) => {
  const [filter, setFilter] = useState<'all' | ProgressTreeNode['branch']>('all');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    if (nodes[0]) init[nodes[0].id] = true;
    if (nodes[2]) init[nodes[2].id] = true;
    return init;
  });

  const visibleNodes = useMemo(() => {
    const list = filter === 'all' ? nodes : nodes.filter((n) => n.branch === filter);
    return compact ? list.slice(0, 4) : list;
  }, [nodes, filter, compact]);

  // Group by date so the central trunk shows crisp date medallions
  const groupedByDate = useMemo(() => {
    const groups: { date: string; items: ProgressTreeNode[] }[] = [];
    for (const item of visibleNodes) {
      const existing = groups.find((g) => g.date === item.date);
      if (existing) existing.items.push(item);
      else groups.push({ date: item.date, items: [item] });
    }
    return groups;
  }, [visibleNodes]);

  const toggleNode = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <section className="manuscript-card p-5 sm:p-7 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3 pb-4 border-b" style={{ borderColor: 'var(--border)' }}>
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--teal)' }}>
            <GitBranch className="w-3.5 h-3.5" />
            <span>研究进展树 · 实证脉络</span>
          </div>
          <h2 className="font-editorial text-xl sm:text-2xl font-bold tracking-tight">
            {compact ? '最近研究节点' : '每天做了什么实验、跑出了什么实测成果'}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {!compact ? (
            (
              [
                { id: 'all', label: `全部 (${nodes.length})` },
                { id: 'experiment', label: '实验与脚本' },
                { id: 'audit', label: '数据审计' },
                { id: 'foundation', label: '语料与文献' },
              ] as const
            ).map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className="pressable px-3 py-1 rounded-full text-xs font-medium border cursor-pointer"
                  style={{
                    backgroundColor: active ? 'var(--ink)' : 'var(--bg)',
                    borderColor: active ? 'var(--ink)' : 'var(--border)',
                    color: active ? 'var(--surface)' : 'var(--ink-2)',
                  }}
                >
                  {tab.label}
                </button>
              );
            })
          ) : (
            onExpandAllView && (
              <button
                type="button"
                onClick={onExpandAllView}
                className="pressable px-3 py-1.5 rounded-full text-xs font-medium border inline-flex items-center gap-1 cursor-pointer"
                style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)', color: 'var(--teal)' }}
              >
                <span>查看全部 {nodes.length} 个进展节点</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            )
          )}
        </div>
      </div>

      {/* Vertical Branching Botanical / Architectural Tree */}
      <div className="relative py-2">
        {/* Continuous vertical tree trunk (left-aligned on mobile, centered on desktop!) */}
        <div
          aria-hidden="true"
          className="absolute top-0 bottom-0 left-[15px] lg:left-1/2 lg:-translate-x-1/2 w-[2px]"
          style={{
            background:
              'linear-gradient(180deg, var(--teal) 0%, var(--border-strong) 18%, var(--border-strong) 88%, transparent 100%)',
          }}
        />

        {/* Glowing live growing tip at top of trunk */}
        <div className="relative flex items-center lg:justify-center pl-10 lg:pl-0 mb-5">
          <span
            aria-hidden="true"
            className="lg:hidden absolute left-[10px] w-3 h-3 rounded-full"
            style={{ backgroundColor: 'var(--teal)' }}
          />
          <span
            className="relative z-10 inline-flex items-center gap-2 font-mono-num text-[11px] px-3.5 py-1 rounded-full border"
            style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border-strong)', color: 'var(--teal)' }}
          >
            <span
              className="status-pulse w-2 h-2 rounded-full inline-block shrink-0"
              style={{ backgroundColor: 'var(--teal)', color: 'var(--teal)' }}
            />
            <span>生长中 · 最新同步 {nodes[0]?.date} {nodes[0]?.time}</span>
          </span>
        </div>

        <div className="space-y-8">
          {groupedByDate.map((group) => (
            <div key={group.date} className="space-y-5">
              {/* Date Medallion centered cleanly over the vertical trunk */}
              <div className="relative flex items-center lg:justify-center pl-10 lg:pl-0">
                <span
                  aria-hidden="true"
                  className="lg:hidden absolute left-[11px] w-2.5 h-2.5 rounded-full border-2"
                  style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--ink)' }}
                />
                <span
                  className="relative z-10 font-mono-num text-xs font-bold px-3.5 py-1 rounded-full border"
                  style={{
                    backgroundColor: 'var(--surface)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--ink)',
                    boxShadow: 'var(--shadow-hair)',
                  }}
                >
                  {group.date} · {group.items.length} 项产出
                </span>
              </div>

              {/* Left / Right Alternating Branches along the trunk */}
              <div className="space-y-4">
                {group.items.map((node, idx) => {
                  const meta = BRANCH_META[node.branch];
                  const Icon = meta.icon;
                  const isRight = idx % 2 === 0;
                  const isOpen = Boolean(expandedIds[node.id]);

                  return (
                    <div
                      key={node.id}
                      className="relative grid grid-cols-1 lg:grid-cols-2 gap-4 items-start pl-10 lg:pl-0"
                    >
                      {/* Trunk Junction Dot */}
                      <span
                        aria-hidden="true"
                        className="absolute left-[10px] lg:left-1/2 lg:-translate-x-1/2 top-5 w-3 h-3 rounded-full border-2 z-10"
                        style={{
                          backgroundColor: meta.color,
                          borderColor: 'var(--surface)',
                          boxShadow: `0 0 0 2px ${meta.bg}`,
                        }}
                      />

                      {/* Desktop Curved Branch Stem connecting trunk -> card */}
                      <span
                        aria-hidden="true"
                        className={`hidden lg:block absolute top-[25px] h-[2px] w-7 ${
                          isRight ? 'left-1/2 ml-[6px]' : 'right-1/2 mr-[6px]'
                        }`}
                        style={{ backgroundColor: 'var(--border-strong)' }}
                      />

                      {/* Mobile Short Horizontal Stem */}
                      <span
                        aria-hidden="true"
                        className="lg:hidden absolute left-[22px] top-[25px] h-[2px] w-4"
                        style={{ backgroundColor: 'var(--border-strong)' }}
                      />

                      {/* Empty spacer on opposite side on Desktop */}
                      {isRight && <div className="hidden lg:block" />}

                      {/* Branch Leaf Card */}
                      <div className={isRight ? 'lg:pl-8' : 'lg:pr-8'}>
                        <div
                          className="rounded-xl border transition-all"
                          style={{
                            backgroundColor: 'var(--bg)',
                            borderColor: isOpen ? 'var(--border-strong)' : 'var(--border)',
                            boxShadow: isOpen ? 'var(--shadow-card)' : 'none',
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => toggleNode(node.id)}
                            className="w-full text-left p-4 cursor-pointer space-y-2"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span
                                  className="inline-flex items-center gap-1 text-[10.5px] font-semibold px-2 py-0.5 rounded-full"
                                  style={{ backgroundColor: meta.bg, color: meta.color }}
                                >
                                  <Icon className="w-3 h-3" />
                                  {node.branchZh}
                                </span>
                                <span className="font-mono-num text-[11px]" style={{ color: 'var(--ink-3)' }}>
                                  {node.time}
                                </span>
                              </div>
                              <ChevronDown
                                className="w-4 h-4 shrink-0 transition-transform duration-200"
                                style={{
                                  color: 'var(--ink-3)',
                                  transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                                }}
                              />
                            </div>

                            <h3 className="font-editorial text-[15px] sm:text-base font-bold leading-snug" style={{ color: 'var(--ink)' }}>
                              {node.title}
                            </h3>

                            {/* Quantitative Outcome Chips */}
                            <div className="flex flex-wrap gap-1.5 pt-0.5">
                              {node.metrics.map((m) => (
                                <span
                                  key={m}
                                  className="font-mono-num text-[10.5px] px-2 py-0.5 rounded-md border"
                                  style={{
                                    backgroundColor: 'var(--surface)',
                                    borderColor: 'var(--border)',
                                    color: 'var(--ink-2)',
                                  }}
                                >
                                  {m}
                                </span>
                              ))}
                            </div>
                          </button>

                          {isOpen && (
                            <div
                              className="px-4 pb-4 pt-2.5 border-t space-y-2.5 animate-panel-enter"
                              style={{ borderColor: 'var(--border)' }}
                            >
                              <p className="text-xs leading-relaxed m-0" style={{ color: 'var(--ink-2)' }}>
                                {node.summary}
                              </p>
                              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                                <code
                                  className="font-mono-num px-2 py-0.5 rounded"
                                  style={{ backgroundColor: 'var(--surface)', color: 'var(--ink-3)' }}
                                >
                                  {node.artifact}
                                </code>
                                {onJumpTab && (
                                  <button
                                    type="button"
                                    onClick={() => onJumpTab(node.jumpTab)}
                                    className="pressable inline-flex items-center gap-1 font-semibold cursor-pointer hover:underline"
                                    style={{ color: 'var(--teal)' }}
                                  >
                                    <span>直达对应板块</span>
                                    <ArrowUpRight className="w-3 h-3" />
                                  </button>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
