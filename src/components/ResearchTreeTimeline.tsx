import React, { useMemo, useState } from 'react';
import { ArrowUpRight, GitBranch, GitCommitHorizontal, GitMerge } from 'lucide-react';
import type { ProgressTreeNode, TabId } from '../types/research';
import { LiquidSegmented } from './LiquidSegmented';

interface ResearchTreeTimelineProps {
  nodes: ProgressTreeNode[];
  compact?: boolean;
  onJumpTab?: (tab: TabId) => void;
  onExpandAllView?: () => void;
}

type GitBranchId = 'main' | 'lit/data' | 'exp/arc' | 'exp/long';

interface CircuitCommit {
  id: string;
  hash: string;
  lane: 0 | 1 | 2 | 3;
  branch: GitBranchId;
  parents: string[];
  isHead?: boolean;
  isMerge?: boolean;
  date: string;
  time: string;
  title: string;
  summary: string;
  metrics: string[];
  artifact: string;
  jumpTab: TabId;
}

const BRANCH_CONFIG: Record<GitBranchId, { label: string; color: string; soft: string; lane: 0 | 1 | 2 | 3 }> = {
  main: { label: 'main', color: 'var(--teal)', soft: 'var(--teal-soft)', lane: 0 },
  'lit/data': { label: 'lit/data', color: 'var(--ochre)', soft: 'var(--ochre-soft)', lane: 1 },
  'exp/arc': { label: 'exp/arc', color: 'var(--vermilion)', soft: 'var(--vermilion-soft)', lane: 2 },
  'exp/long': { label: 'exp/long', color: 'var(--navy)', soft: 'var(--navy-soft)', lane: 3 },
};

// Real workspace research history modeled as a true branching Git PCB Circuit DAG (newest at top)
const GIT_COMMITS: CircuitCommit[] = [
  {
    id: 'c10',
    hash: 'a9f63c',
    lane: 3,
    branch: 'exp/long',
    parents: ['c05'],
    isHead: true,
    date: '12-02',
    time: '09:41',
    title: 'Exp B1 · 长程认知隔离与条件失效衰减脚本',
    summary: '基于 8 篇 ConStory 无错长文 + 2 部 BookSum 构造 10 套对称反事实样本（仅差开端 1–2 句），拉伸至 2k / 8k / 16k 跨度实测漏检与误报。',
    metrics: ['10 套长文', '2k→16k', '脚本就绪'],
    artifact: 'code/experiments/exp_b1_longrange_audit.py',
    jumpTab: 'experiments',
  },
  {
    id: 'c09',
    hash: 'e4d29a',
    lane: 2,
    branch: 'exp/arc',
    parents: ['c07'],
    isHead: true,
    date: '12-02',
    time: '07:07',
    title: 'Exp A2 · 无软化暗黑原汁开场 + 旗舰对照脚本',
    summary: '针对 A1 抓出的改写温和化偏差，改为仅替换 20 部真实电影片名与人名，100% 保留原始危机冲突设定，横评轻量与 2026 旗舰模型。',
    metrics: ['20 部原片', '15 暗黑+5 对照', '脚本就绪'],
    artifact: 'code/experiments/exp_a2_dark_flagship.py',
    jumpTab: 'experiments',
  },
  {
    id: 'c08',
    hash: '9e4b20',
    lane: 0,
    branch: 'main',
    parents: ['c05', 'c07', 'c04'],
    isHead: true,
    isMerge: true,
    date: '12-02',
    time: '05:20',
    title: '主线阶段汇合 · 圆满塌缩与两项基准偏差入档',
    summary: '合入 Exp A0/A1 实测报告与 25 篇文献防撞车边界：确认轻量新模型悲剧率仅 0–3.3%，并立项 Exp A2（原汁开场）与 Exp B1（长程反事实）。',
    metrics: ['420 次实测', '双评 96.7%', '$0.26–$0.78'],
    artifact: 'resources/exp_a_pilot_report.md',
    jumpTab: 'issues',
  },
  {
    id: 'c07',
    hash: 'b1e805',
    lane: 2,
    branch: 'exp/arc',
    parents: ['c06'],
    date: '12-02',
    time: '05:17',
    title: 'Exp A1 · 2026 三家轻量模型 90 篇首跑实测',
    summary: 'gpt-5-mini / deepseek-v4-flash / qwen3.8-flash 同题各写 30 篇并完成 180 次跨厂商盲评，同时发现 Narrative-Discourse 改写开场温和化偏差。',
    metrics: ['90 篇生成', '180 次盲评', '悲剧 0–3.3%'],
    artifact: 'resources/exp_a_pilot_report.json',
    jumpTab: 'experiments',
  },
  {
    id: 'c06',
    hash: '6f3a12',
    lane: 2,
    branch: 'exp/arc',
    parents: ['c03'],
    date: '12-02',
    time: '05:08',
    title: 'Exp A0 · AI 裁判两轮校准（5 组 / 150 次）',
    summary: '发现未校准裁判会“洗白”人类悲剧；升级 v2 逐字复述结尾规则后，qwen3.8-flash 正/悲剧准确升至 82.8%，关闭隐藏思考提速 6–10 倍。',
    metrics: ['5 组裁判', '准确 82.8%', '一致 96.7%'],
    artifact: 'resources/exp_a_runs/',
    jumpTab: 'experiments',
  },
  {
    id: 'c04',
    hash: '5c1d88',
    lane: 1,
    branch: 'lit/data',
    parents: ['c02'],
    date: '12-02',
    time: '02:20',
    title: '25 篇文献星图与 4 条拥挤赛道摸排',
    summary: '精读 10 篇 2023–2026 核心论文，标明 PLOTTER / PlotTwist / POLARIS / NSTAgent 撞车红线，凝练 3 块尚未做透的研究空白。',
    metrics: ['25 篇文献', '10 篇精读', '4 条红线'],
    artifact: 'resources/literature_matrix.md',
    jumpTab: 'assets',
  },
  {
    id: 'c05',
    hash: '3d7c41',
    lane: 0,
    branch: 'main',
    parents: ['c03'],
    date: '12-02',
    time: '01:57',
    title: 'ConStory-Bench 9 主流模型 17,707 篇错误谱审计',
    summary: '统计 6,379 处矛盾与每万词密度：79% 属表层事实数字错，信息差穿帮为 0 检出，抽出 19 条原文证据并分叉开启 exp/long。',
    metrics: ['17,707 篇', '6,379 处错', '19 条原文'],
    artifact: 'resources/constory_9models_audit.json',
    jumpTab: 'experiments',
  },
  {
    id: 'c03',
    hash: '8b2e19',
    lane: 0,
    branch: 'main',
    parents: ['c01', 'c02'],
    isMerge: true,
    date: '12-02',
    time: '00:54',
    title: '四套核心语料与基准首次全景体检',
    summary: '测得 GPT-4 高潮提前 11.6%、DOC V2 读者 60.8% 看重人物动机与共情、LitVISTA 7,703 节点跨度分布，查出 BookSum 3 部莎士比亚跨集重合。',
    metrics: ['439 篇弧线', '7,000 对人评', '7,703 节点'],
    artifact: 'resources/initial_data_audit.json',
    jumpTab: 'experiments',
  },
  {
    id: 'c02',
    hash: '2a9f04',
    lane: 1,
    branch: 'lit/data',
    parents: ['c01'],
    date: '12-01',
    time: '06:16',
    title: '7 套语料/评测落地与 Zotero 接入',
    summary: 'BookSum / CMU / WikiPlots 及 4 套公开基准全部本地解析验证字段 Schema，归档先导手工推演笔记为待检猜想池。',
    metrics: ['7/11 落地', '142k+ 章节', 'Schema 已验'],
    artifact: 'link.md + paper/index.md',
    jumpTab: 'assets',
  },
  {
    id: 'c01',
    hash: 'f4a10c',
    lane: 0,
    branch: 'main',
    parents: [],
    date: '12-01',
    time: '01:54',
    title: 'init · 确立「情节与文笔解耦」核心问题',
    summary: '建立实证驱动研究规范：不预设模型缺陷、不做单案例外推，先在真实多体裁语料与公开基准上做平行体检。',
    metrics: ['Plot Studio', '实证基线'],
    artifact: 'README.md',
    jumpTab: 'overview',
  },
];

const ROW_H = 74;
const LANE_X = [24, 58, 92, 126];
const SVG_W = 152;

/** Builds an authentic 45-degree chamfered PCB circuit trace path between two commit vias */
function buildCircuitPath(x1: number, y1: number, x2: number, y2: number): string {
  if (Math.abs(x1 - x2) < 1) {
    return `M ${x1} ${y1} L ${x2} ${y2}`;
  }
  const dx = Math.abs(x2 - x1);
  const dy = y2 - y1;
  const diag = Math.min(dx, Math.abs(dy) * 0.45);
  const signY = dy >= 0 ? 1 : -1;
  const bendStartY = y1 + signY * 14;
  const bendEndY = bendStartY + signY * diag;
  return `M ${x1} ${y1} L ${x1} ${bendStartY} L ${x2} ${bendEndY} L ${x2} ${y2}`;
}

export const ResearchTreeTimeline: React.FC<ResearchTreeTimelineProps> = ({
  compact = false,
  onJumpTab,
  onExpandAllView,
}) => {
  const [branchFilter, setBranchFilter] = useState<'all' | GitBranchId>('all');
  const [selectedId, setSelectedId] = useState<string>('c10');
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const visibleCommits = useMemo(() => {
    const base =
      branchFilter === 'all'
        ? GIT_COMMITS
        : GIT_COMMITS.filter((c) => c.branch === branchFilter || c.id === 'c01');
    return compact ? base.slice(0, 5) : base;
  }, [branchFilter, compact]);

  const rowMap = useMemo(() => {
    const m = new Map<string, { commit: CircuitCommit; rowIdx: number; x: number; y: number }>();
    visibleCommits.forEach((c, idx) => {
      m.set(c.id, {
        commit: c,
        rowIdx: idx,
        x: LANE_X[c.lane],
        y: idx * ROW_H + ROW_H / 2,
      });
    });
    return m;
  }, [visibleCommits]);

  // Compute full Git upstream ancestry set for circuit illumination
  const activeFocusId = hoveredId || selectedId;
  const ancestrySet = useMemo(() => {
    const set = new Set<string>();
    const byId = new Map(GIT_COMMITS.map((c) => [c.id, c]));
    const walk = (id: string) => {
      if (set.has(id)) return;
      set.add(id);
      const node = byId.get(id);
      if (node) node.parents.forEach(walk);
    };
    if (activeFocusId) walk(activeFocusId);
    return set;
  }, [activeFocusId]);

  const edges = useMemo(() => {
    const list: {
      key: string;
      fromId: string;
      toId: string;
      path: string;
      color: string;
      isLit: boolean;
      isPulse: boolean;
    }[] = [];

    visibleCommits.forEach((c) => {
      const child = rowMap.get(c.id);
      if (!child) return;
      c.parents.forEach((pid) => {
        const parent = rowMap.get(pid);
        if (!parent) {
          // If compact view clips the parent off bottom, extend subtle fading bus rail down
          if (compact) {
            const endY = visibleCommits.length * ROW_H - 6;
            list.push({
              key: `${c.id}->bottom`,
              fromId: c.id,
              toId: pid,
              path: `M ${child.x} ${child.y} L ${child.x} ${endY}`,
              color: BRANCH_CONFIG[c.branch].color,
              isLit: ancestrySet.has(c.id),
              isPulse: Boolean(c.isHead),
            });
          }
          return;
        }
        const traceColor =
          c.lane !== parent.commit.lane
            ? BRANCH_CONFIG[c.lane > parent.commit.lane ? c.branch : parent.commit.branch].color
            : BRANCH_CONFIG[c.branch].color;
        const isLit = ancestrySet.has(c.id) && ancestrySet.has(pid);
        list.push({
          key: `${c.id}->${pid}`,
          fromId: c.id,
          toId: pid,
          path: buildCircuitPath(child.x, child.y, parent.x, parent.y),
          color: traceColor,
          isLit,
          isPulse: Boolean(c.isHead || isLit),
        });
      });
    });
    return list;
  }, [visibleCommits, rowMap, ancestrySet, compact]);

  const selectedCommit =
    GIT_COMMITS.find((c) => c.id === selectedId) || visibleCommits[0] || GIT_COMMITS[0];
  const selectedBranchMeta = BRANCH_CONFIG[selectedCommit.branch];
  const svgH = Math.max(ROW_H, visibleCommits.length * ROW_H);

  return (
    <section className="manuscript-card p-5 sm:p-6 space-y-5">
      {/* Header Row — Pure Visual Hierarchy, ZERO Instructional Copy */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b" style={{ borderColor: 'var(--border)' }}>
        <div className="flex items-center gap-2.5">
          <span
            className="w-8 h-8 rounded-xl glass-tile inline-flex items-center justify-center shrink-0"
            style={{ color: 'var(--teal)' }}
          >
            <GitBranch className="w-4 h-4" />
          </span>
          <div>
            <h2 className="font-editorial text-xl sm:text-2xl font-bold tracking-tight m-0 leading-tight">
              {compact ? '研究电路进展树' : 'Git 研究进展电路树'}
            </h2>
          </div>
          <span
            className="font-mono-num text-[11px] px-2.5 py-0.5 rounded-full border whitespace-nowrap shrink-0"
            style={{ backgroundColor: 'var(--teal-soft)', borderColor: 'color-mix(in srgb, var(--teal) 26%, transparent)', color: 'var(--teal)' }}
          >
            4 分支 · {GIT_COMMITS.length} 节点
          </span>
        </div>

        <div className="flex items-center gap-2 max-w-full min-w-0">
          {!compact ? (
            <LiquidSegmented
              ariaLabel="按分支筛选电路节点"
              value={branchFilter}
              onChange={setBranchFilter}
              options={[
                { id: 'all', label: '全部', badge: GIT_COMMITS.length },
                { id: 'main', label: 'main', dotColor: 'var(--teal)' },
                { id: 'exp/arc', label: 'exp/arc', dotColor: 'var(--vermilion)' },
                { id: 'exp/long', label: 'exp/long', dotColor: 'var(--navy)' },
                { id: 'lit/data', label: 'lit/data', dotColor: 'var(--ochre)' },
              ]}
            />
          ) : (
            onExpandAllView && (
              <button
                type="button"
                onClick={onExpandAllView}
                className="liquid-glass pressable px-3.5 h-8 rounded-full text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                style={{ color: 'var(--teal)' }}
              >
                <span>完整电路树</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            )
          )}
        </div>
      </div>

      {/* Main Split Stage: Left PCB Circuit Git Graph | Right Sticky Liquid-Glass Commit Inspector */}
      <div className={`grid grid-cols-1 ${compact ? '' : 'lg:grid-cols-12'} gap-5 items-start`}>
        {/* PCB Circuit Canvas + Aligned Commit Rows */}
        <div
          className={`${compact ? '' : 'lg:col-span-7'} pcb-blueprint rounded-2xl border overflow-x-auto editorial-scroll`}
          style={{ borderColor: 'var(--border)' }}
        >
          {/* Branch Bus Header Rail */}
          <div
            className="flex items-center border-b px-2 py-2 text-[10px] font-mono-num min-w-[480px]"
            style={{ borderColor: 'var(--border)', backgroundColor: 'rgba(255,255,255,0.22)' }}
          >
            <div className="shrink-0 relative h-4" style={{ width: `${SVG_W}px` }}>
              {(['main', 'lit/data', 'exp/arc', 'exp/long'] as const).map((bId) => {
                const cfg = BRANCH_CONFIG[bId];
                return (
                  <span
                    key={bId}
                    className="absolute -translate-x-1/2 top-0 text-[9px] font-bold px-1 rounded"
                    style={{ left: `${LANE_X[cfg.lane]}px`, color: cfg.color }}
                  >
                    {bId === 'main' ? 'MAIN' : bId === 'lit/data' ? 'DATA' : bId === 'exp/arc' ? 'ARC' : 'LONG'}
                  </span>
                );
              })}
            </div>
            <div className="flex-1 flex items-center justify-between px-2" style={{ color: 'var(--ink-3)' }}>
              <span>COMMIT / ARTIFACT NODE</span>
              <span>TIMESTAMP</span>
            </div>
          </div>

          {/* Synchronized SVG PCB Traces + Tactile Glass Commit Strips */}
          <div className="relative flex min-w-[480px]" style={{ height: `${svgH}px` }}>
            {/* Left SVG 45-Degree PCB Circuit Bus */}
            <svg
              width={SVG_W}
              height={svgH}
              viewBox={`0 0 ${SVG_W} ${svgH}`}
              className="shrink-0 block"
              aria-label="研究分支电路拓扑图"
            >
              {/* Faint vertical PCB background guide rails */}
              {LANE_X.map((lx, idx) => (
                <line
                  key={idx}
                  x1={lx}
                  y1={0}
                  x2={lx}
                  y2={svgH}
                  stroke="var(--border)"
                  strokeWidth="1"
                  strokeDasharray="2 5"
                />
              ))}

              {/* 45-Degree Chamfered Circuit Traces */}
              {edges.map((e) => (
                <g key={e.key}>
                  {/* Outer metallic solder mask glow */}
                  <path
                    d={e.path}
                    fill="none"
                    stroke={e.color}
                    strokeWidth={e.isLit ? 5.5 : 3}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity={e.isLit ? 0.16 : 0.05}
                    style={{ transition: 'opacity 200ms ease' }}
                  />
                  {/* Main copper/mineral circuit trace */}
                  <path
                    d={e.path}
                    fill="none"
                    stroke={e.color}
                    strokeWidth={e.isLit ? 2.4 : 1.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity={e.isLit ? 0.95 : 0.34}
                    style={{ transition: 'opacity 200ms ease, stroke-width 200ms ease' }}
                  />
                  {/* Traveling animated light packet on active/HEAD traces */}
                  {e.isPulse && (
                    <path
                      d={e.path}
                      fill="none"
                      stroke="#ffffff"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      opacity={e.isLit ? 0.72 : 0.3}
                      className="circuit-signal-flow"
                    />
                  )}
                </g>
              ))}

              {/* Horizontal Circuit Tap Leads from each Via Pad to its Commit Card */}
              {visibleCommits.map((c, idx) => {
                const x = LANE_X[c.lane];
                const y = idx * ROW_H + ROW_H / 2;
                const isLit = ancestrySet.has(c.id);
                const isSel = selectedCommit.id === c.id;
                const col = BRANCH_CONFIG[c.branch].color;
                return (
                  <g
                    key={c.id}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredId(c.id)}
                    onMouseLeave={() => setHoveredId((prev) => (prev === c.id ? null : prev))}
                    onClick={() => setSelectedId(c.id)}
                  >
                    {/* Rightward tap trace into the commit glass row */}
                    <line
                      x1={x + 9}
                      y1={y}
                      x2={SVG_W}
                      y2={y}
                      stroke={col}
                      strokeWidth={isSel ? 1.8 : 1}
                      strokeDasharray={isSel ? undefined : '2 2'}
                      opacity={isSel ? 0.9 : isLit ? 0.45 : 0.18}
                    />

                    {/* HEAD pulsing radar halo */}
                    {c.isHead && (
                      <circle
                        cx={x}
                        cy={y}
                        r={12}
                        fill="none"
                        stroke={col}
                        strokeWidth="1.2"
                        opacity="0.35"
                      />
                    )}

                    {/* Authentic PCB Solder Via Pad (Outer Ring + Insulator + Glowing Core) */}
                    <circle
                      cx={x}
                      cy={y}
                      r={isSel ? 9 : c.isMerge ? 8 : 7}
                      fill="var(--surface)"
                      stroke={col}
                      strokeWidth={isSel ? 2.5 : 1.8}
                      opacity={isLit ? 1 : 0.45}
                    />
                    <circle
                      cx={x}
                      cy={y}
                      r={isSel ? 4.2 : 3.2}
                      fill={col}
                      opacity={isLit ? 1 : 0.5}
                    />
                  </g>
                );
              })}
            </svg>

            {/* Right Synchronized Tactile Liquid-Glass Commit Strips */}
            <div className="flex-1 flex flex-col pr-2.5">
              {visibleCommits.map((c) => {
                const meta = BRANCH_CONFIG[c.branch];
                const isSel = selectedCommit.id === c.id;
                const isLit = ancestrySet.has(c.id);

                return (
                  <div
                    key={c.id}
                    className="flex items-center"
                    style={{ height: `${ROW_H}px` }}
                  >
                    <button
                      type="button"
                      onMouseEnter={() => setHoveredId(c.id)}
                      onMouseLeave={() => setHoveredId((prev) => (prev === c.id ? null : prev))}
                      onClick={() => setSelectedId(c.id)}
                      className={`glass-tile glass-tile-interactive w-full text-left px-3.5 py-2 cursor-pointer flex items-center justify-between gap-2.5 ${
                        isSel ? 'ring-1' : ''
                      }`}
                      style={{
                        borderColor: isSel ? meta.color : undefined,
                        opacity: isLit ? 1 : 0.56,
                      }}
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className="font-mono-num text-[10px] font-bold px-1.5 py-0.2 rounded"
                            style={{ backgroundColor: meta.soft, color: meta.color }}
                          >
                            {c.branch}
                          </span>
                          <code className="font-mono-num text-[10px]" style={{ color: 'var(--ink-3)' }}>
                            {c.hash}
                          </code>
                          {c.isHead && (
                            <span
                              className="font-mono-num text-[9px] font-bold px-1.5 rounded-full"
                              style={{ backgroundColor: meta.color, color: '#fff' }}
                            >
                              HEAD
                            </span>
                          )}
                          {c.isMerge && (
                            <GitMerge className="w-3 h-3 shrink-0" style={{ color: meta.color }} />
                          )}
                        </div>
                        <div className="font-editorial text-[13px] sm:text-sm font-bold truncate" style={{ color: 'var(--ink)' }}>
                          {c.title}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <span
                          className="hidden sm:inline-flex font-mono-num text-[10px] px-2 py-0.5 rounded-full border"
                          style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--ink-2)' }}
                        >
                          {c.metrics[0]}
                        </span>
                        <span className="font-mono-num text-[10.5px]" style={{ color: 'var(--ink-3)' }}>
                          {c.date}
                        </span>
                      </div>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right 5 Cols (Full View): Tactile Liquid-Glass Commit Detail Inspector */}
        {!compact && (
          <aside className="lg:col-span-5 lg:sticky lg:top-20 glass-tile p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b" style={{ borderColor: 'var(--border)' }}>
              <div className="flex items-center gap-2">
                <span
                  className="inline-flex items-center gap-1 font-mono-num text-xs font-bold px-2.5 py-0.5 rounded-full"
                  style={{ backgroundColor: selectedBranchMeta.soft, color: selectedBranchMeta.color }}
                >
                  <GitCommitHorizontal className="w-3.5 h-3.5" />
                  {selectedCommit.branch}
                </span>
                <code className="font-mono-num text-xs" style={{ color: 'var(--ink-3)' }}>
                  #{selectedCommit.hash}
                </code>
              </div>
              <span className="font-mono-num text-xs" style={{ color: 'var(--ink-3)' }}>
                2026-{selectedCommit.date} {selectedCommit.time}
              </span>
            </div>

            <h3 className="font-editorial text-lg sm:text-xl font-bold leading-snug m-0" style={{ color: 'var(--ink)' }}>
              {selectedCommit.title}
            </h3>

            {/* Quantitative Badges */}
            <div className="flex flex-wrap gap-1.5">
              {selectedCommit.metrics.map((m) => (
                <span
                  key={m}
                  className="font-mono-num text-[11px] font-semibold px-2.5 py-1 rounded-lg border"
                  style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--ink)' }}
                >
                  {m}
                </span>
              ))}
            </div>

            <p className="text-xs sm:text-[13px] leading-relaxed m-0" style={{ color: 'var(--ink-2)' }}>
              {selectedCommit.summary}
            </p>

            {/* Parent Ancestry Links */}
            {selectedCommit.parents.length > 0 && (
              <div className="pt-3 border-t space-y-1.5" style={{ borderColor: 'var(--border)' }}>
                <div className="font-mono-num text-[10px] tracking-wider uppercase" style={{ color: 'var(--ink-3)' }}>
                  PARENT COMMITS ({selectedCommit.parents.length})
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {selectedCommit.parents.map((pid) => {
                    const p = GIT_COMMITS.find((x) => x.id === pid);
                    if (!p) return null;
                    return (
                      <button
                        key={pid}
                        type="button"
                        onClick={() => setSelectedId(p.id)}
                        className="pressable inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-mono-num cursor-pointer"
                        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--ink-2)' }}
                      >
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: BRANCH_CONFIG[p.branch].color }}
                        />
                        <span>{p.hash}</span>
                        <span className="font-sans truncate max-w-[140px]">{p.title.split('·')[0]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Artifact & Direct Navigation */}
            <div className="pt-3 border-t flex items-center justify-between gap-2" style={{ borderColor: 'var(--border)' }}>
              <code
                className="font-mono-num text-[11px] px-2.5 py-1 rounded-lg border truncate"
                style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)', color: 'var(--ink-3)' }}
              >
                {selectedCommit.artifact}
              </code>
              {onJumpTab && (
                <button
                  type="button"
                  onClick={() => onJumpTab(selectedCommit.jumpTab)}
                  className="liquid-glass pressable px-3.5 h-8 rounded-full text-xs font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
                  style={{ color: 'var(--teal)' }}
                >
                  <span>进入模块</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </aside>
        )}
      </div>
    </section>
  );
};
