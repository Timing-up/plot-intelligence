import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Compass,
  HelpCircle,
  Link2,
  Pin,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { ClueEdge, ClueNode } from '../types/research';

interface ClueBoardProps {
  nodes: ClueNode[];
  edges: ClueEdge[];
}

const LOCAL_CLUES_KEY = 'plot_studio_local_clues_v1';
const LOCAL_POS_KEY = 'plot_studio_clue_positions_v1';

const KIND_META: Record<
  ClueNode['kind'],
  { label: string; color: string; bg: string; icon: React.ComponentType<{ className?: string }> }
> = {
  hypothesis: { label: '核心猜想', color: 'var(--ochre)', bg: 'var(--ochre-soft)', icon: HelpCircle },
  pitfall: { label: '实测大坑', color: 'var(--vermilion)', bg: 'var(--vermilion-soft)', icon: AlertTriangle },
  bottleneck: { label: '研究瓶颈', color: '#b44834', bg: 'var(--vermilion-soft)', icon: Compass },
  clue: { label: '已验解法', color: 'var(--teal)', bg: 'var(--teal-soft)', icon: CheckCircle2 },
};

const EDGE_TONE_COLOR: Record<ClueEdge['tone'], string> = {
  danger: '#c24634',
  warn: '#b87018',
  solved: '#0f7679',
};

export const ClueBoard: React.FC<ClueBoardProps> = ({ nodes, edges }) => {
  const boardRef = useRef<HTMLDivElement | null>(null);

  const [localClues, setLocalClues] = useState<ClueNode[]>(() => {
    try {
      const raw = localStorage.getItem(LOCAL_CLUES_KEY);
      if (raw) return JSON.parse(raw) as ClueNode[];
    } catch {
      // ignore
    }
    return [];
  });

  const [positions, setPositions] = useState<Record<string, { x: number; y: number }>>(() => {
    try {
      const raw = localStorage.getItem(LOCAL_POS_KEY);
      if (raw) return JSON.parse(raw) as Record<string, { x: number; y: number }>;
    } catch {
      // ignore
    }
    return {};
  });

  const [kindFilter, setKindFilter] = useState<'all' | ClueNode['kind']>('all');
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const dragStateRef = useRef<{
    id: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    moved: boolean;
  } | null>(null);

  // Quick Pin Composer state
  const [composerOpen, setComposerOpen] = useState(false);
  const [newKind, setNewKind] = useState<ClueNode['kind']>('hypothesis');
  const [newTitle, setNewTitle] = useState('');
  const [newShort, setNewShort] = useState('');
  const [newUnverified, setNewUnverified] = useState('');

  const allNodes = useMemo(() => [...nodes, ...localClues], [nodes, localClues]);

  const getPos = (n: ClueNode) => positions[n.id] || { x: n.x, y: n.y };

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_POS_KEY, JSON.stringify(positions));
    } catch {
      // ignore
    }
  }, [positions]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_CLUES_KEY, JSON.stringify(localClues));
    } catch {
      // ignore
    }
  }, [localClues]);

  useEffect(() => {
    if (!selectedId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedId(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedId]);

  const focusId = draggingId || hoveredId || selectedId;

  const connectedIds = useMemo(() => {
    if (!focusId) return new Set<string>();
    const s = new Set<string>([focusId]);
    for (const e of edges) {
      if (e.from === focusId) s.add(e.to);
      if (e.to === focusId) s.add(e.from);
    }
    return s;
  }, [focusId, edges]);

  const selectedNode = allNodes.find((n) => n.id === selectedId) || null;
  const selectedEdges = useMemo(() => {
    if (!selectedNode) return [];
    return edges.filter((e) => e.from === selectedNode.id || e.to === selectedNode.id);
  }, [selectedNode, edges]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>, node: ClueNode) => {
    if (e.button !== 0) return;
    const rect = boardRef.current?.getBoundingClientRect();
    if (!rect) return;
    const pos = getPos(node);
    dragStateRef.current = {
      id: node.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: pos.x,
      origY: pos.y,
      moved: false,
    };
    setDraggingId(node.id);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    const rect = boardRef.current?.getBoundingClientRect();
    if (!drag || !rect) return;

    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      drag.moved = true;
    }

    const nextX = Math.max(13, Math.min(87, drag.origX + (dx / rect.width) * 100));
    const nextY = Math.max(15, Math.min(86, drag.origY + (dy / rect.height) * 100));
    setPositions((prev) => ({ ...prev, [drag.id]: { x: nextX, y: nextY } }));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>, node: ClueNode) => {
    const drag = dragStateRef.current;
    if (drag && !drag.moved) {
      setSelectedId(node.id);
    }
    dragStateRef.current = null;
    setDraggingId(null);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const handleAddClue = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const pinColors: Record<ClueNode['kind'], string> = {
      hypothesis: '#c9851e',
      pitfall: '#c24532',
      bottleneck: '#b84b39',
      clue: '#117578',
    };
    const item: ClueNode = {
      id: `LOCAL-${Date.now()}`,
      kind: newKind,
      kindZh: KIND_META[newKind].label,
      pinColor: pinColors[newKind],
      code: `NEW-${localClues.length + 1}`,
      title: newTitle.trim(),
      short: newShort.trim() || '本地钉上的研究新线索（点击打开卷宗补充细节）',
      statusZh: '本地新记录 · 待验证',
      x: 34 + ((localClues.length * 17) % 34),
      y: 32 + ((localClues.length * 13) % 36),
      tilt: localClues.length % 2 === 0 ? -1.4 : 1.3,
      verified: '暂无真数据验证记录（刚记下的本地线索）。',
      unverified: newUnverified.trim() || '待设计小样本实验验证真伪。',
      source: '浏览器本地暂存（仅本机可见）',
      isLocal: true,
    };
    setLocalClues((prev) => [...prev, item]);
    setNewTitle('');
    setNewShort('');
    setNewUnverified('');
    setComposerOpen(false);
    setSelectedId(item.id);
  };

  const handleDeleteLocal = (id: string) => {
    setLocalClues((prev) => prev.filter((c) => c.id !== id));
    if (selectedId === id) setSelectedId(null);
  };

  return (
    <section className="space-y-5 animate-panel-enter">
      {/* Editorial Header + Pin Filter Controls */}
      <div className="manuscript-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--vermilion)' }}>
              <Pin className="w-3.5 h-3.5" />
              <span>研究线索板 · 猜想、踩坑与瓶颈推演墙</span>
            </div>
            <h2 className="font-editorial text-xl sm:text-2xl font-bold tracking-tight">
              把所有未解猜想、实测大坑与解法钉在同一块软木板上
            </h2>
            <p className="text-xs m-0" style={{ color: 'var(--ink-3)' }}>
              悬停点亮因果红线 · 按住图钉便签可自由拖拽排布 · 点击任意便签翻开完整研究卷宗
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {Object.keys(positions).length > 0 && (
              <button
                type="button"
                onClick={() => setPositions({})}
                className="pressable inline-flex items-center gap-1 px-3 py-1.5 rounded-full border text-xs cursor-pointer"
                style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)', color: 'var(--ink-2)' }}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>重置排布</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setComposerOpen((v) => !v)}
              className="pressable inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer"
              style={{ backgroundColor: 'var(--ink)', color: 'var(--surface)' }}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>钉上新线索</span>
            </button>
          </div>
        </div>

        {/* Pin Legend & Filter Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t text-xs" style={{ borderColor: 'var(--border)' }}>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setKindFilter('all')}
              className="pressable px-3 py-1 rounded-full border font-medium cursor-pointer"
              style={{
                backgroundColor: kindFilter === 'all' ? 'var(--ink)' : 'var(--bg)',
                borderColor: kindFilter === 'all' ? 'var(--ink)' : 'var(--border)',
                color: kindFilter === 'all' ? 'var(--surface)' : 'var(--ink-2)',
              }}
            >
              全部 ({allNodes.length})
            </button>
            {(['hypothesis', 'pitfall', 'bottleneck', 'clue'] as const).map((k) => {
              const meta = KIND_META[k];
              const cnt = allNodes.filter((n) => n.kind === k).length;
              const active = kindFilter === k;
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => setKindFilter(active ? 'all' : k)}
                  className="pressable inline-flex items-center gap-1.5 px-3 py-1 rounded-full border font-medium cursor-pointer"
                  style={{
                    backgroundColor: active ? meta.bg : 'var(--bg)',
                    borderColor: active ? meta.color : 'var(--border)',
                    color: active ? meta.color : 'var(--ink-2)',
                  }}
                >
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: meta.color }} />
                  <span>{meta.label}</span>
                  <span className="font-mono-num text-[11px]">{cnt}</span>
                </button>
              );
            })}
          </div>

          <div className="hidden sm:flex items-center gap-3 text-[11px]" style={{ color: 'var(--ink-3)' }}>
            <span className="inline-flex items-center gap-1">
              <span className="w-3 h-[2px] inline-block" style={{ backgroundColor: '#c24634' }} /> 干扰/阻塞
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-3 h-[2px] inline-block border-t-2 border-dashed" style={{ borderColor: '#b87018' }} /> 衍生关联
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-3 h-[2px] inline-block" style={{ backgroundColor: '#0f7679' }} /> 修复/支撑
            </span>
          </div>
        </div>

        {/* Inline Composer to Pin a New Local Clue */}
        {composerOpen && (
          <form
            onSubmit={handleAddClue}
            className="rounded-xl border p-4 space-y-3 animate-panel-enter"
            style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border-strong)' }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold">钉上一张新的猜想 / 踩坑 / 瓶颈便签（保存在本机浏览器）</span>
              <div className="inline-flex items-center gap-1">
                {(['hypothesis', 'pitfall', 'bottleneck', 'clue'] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setNewKind(k)}
                    className="px-2.5 py-0.5 rounded-full text-[11px] border cursor-pointer"
                    style={{
                      backgroundColor: newKind === k ? KIND_META[k].bg : 'var(--surface)',
                      borderColor: newKind === k ? KIND_META[k].color : 'var(--border)',
                      color: newKind === k ? KIND_META[k].color : 'var(--ink-3)',
                    }}
                  >
                    {KIND_META[k].label}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="一句话标题（如：长文伏笔超过 12k 词后回调断崖下降？）"
                className="px-3 py-2 rounded-lg border text-xs outline-none"
                style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--ink)' }}
              />
              <input
                type="text"
                value={newShort}
                onChange={(e) => setNewShort(e.target.value)}
                placeholder="便签摘要（15–30 字直观线索）"
                className="px-3 py-2 rounded-lg border text-xs outline-none"
                style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--ink)' }}
              />
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <input
                type="text"
                value={newUnverified}
                onChange={(e) => setNewUnverified(e.target.value)}
                placeholder="打算怎么用真数据验证？（可选）"
                className="flex-1 min-w-[200px] px-3 py-2 rounded-lg border text-xs outline-none"
                style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--ink)' }}
              />
              <button
                type="submit"
                className="pressable px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer"
                style={{ backgroundColor: 'var(--teal)', color: '#fff' }}
              >
                钉到板上
              </button>
            </div>
          </form>
        )}

        {/* DESKTOP: Interactive Oak-Framed Physical Corkboard with Draggable Pinned Slips & Live Yarn Strings */}
        <div className="hidden md:block oak-cabinet rounded-2xl p-2 sm:p-2.5">
          <div
            ref={boardRef}
            className="corkboard-surface relative w-full h-[580px] rounded-[10px] overflow-hidden select-none"
            role="region"
            aria-label="可拖拽的研究线索软木板"
          >
            {/* SVG Investigation Yarn Strings connecting Pinned Clues LIVE */}
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="absolute inset-0 w-full h-full pointer-events-none z-10"
              aria-hidden="true"
            >
              {edges.map((edge, idx) => {
                const a = allNodes.find((n) => n.id === edge.from);
                const b = allNodes.find((n) => n.id === edge.to);
                if (!a || !b) return null;
                const pa = getPos(a);
                const pb = getPos(b);
                const yA = Math.max(4, pa.y - 8);
                const yB = Math.max(4, pb.y - 8);
                const isLit = !focusId || edge.from === focusId || edge.to === focusId;
                const isDirect = Boolean(focusId && (edge.from === focusId || edge.to === focusId));
                // Natural hanging string sag anchored directly between 3D pushpins!
                const mx = (pa.x + pb.x) / 2;
                const my = (yA + yB) / 2 + 5;
                const color = EDGE_TONE_COLOR[edge.tone];
                return (
                  <path
                    key={`${edge.from}-${edge.to}-${idx}`}
                    d={`M ${pa.x} ${yA} Q ${mx} ${my}, ${pb.x} ${yB}`}
                    fill="none"
                    stroke={color}
                    strokeWidth={isDirect ? 0.55 : 0.32}
                    strokeDasharray={edge.tone === 'warn' ? '1.2 0.9' : undefined}
                    opacity={isDirect ? 0.95 : isLit ? 0.52 : 0.14}
                    style={{ transition: 'opacity 180ms ease, stroke-width 180ms ease' }}
                  />
                );
              })}
            </svg>

            {/* Floating Mid-String Relationship Labels when a pin is focused */}
            {focusId &&
              edges
                .filter((e) => e.from === focusId || e.to === focusId)
                .map((edge, idx) => {
                  const a = allNodes.find((n) => n.id === edge.from);
                  const b = allNodes.find((n) => n.id === edge.to);
                  if (!a || !b) return null;
                  const pa = getPos(a);
                  const pb = getPos(b);
                  const lx = (pa.x + pb.x) / 2;
                  const ly = (Math.max(4, pa.y - 8) + Math.max(4, pb.y - 8)) / 2 + 2.5;
                  return (
                    <span
                      key={`lbl-${idx}`}
                      className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 z-30 text-[10px] font-medium px-2 py-0.5 rounded-full whitespace-nowrap shadow-sm"
                      style={{
                        left: `${lx}%`,
                        top: `${ly}%`,
                        backgroundColor: 'var(--surface)',
                        color: EDGE_TONE_COLOR[edge.tone],
                        border: `1px solid ${EDGE_TONE_COLOR[edge.tone]}`,
                      }}
                    >
                      {edge.label}
                    </span>
                  );
                })}

            {/* Pinned Index Slips */}
            {allNodes.map((node) => {
              const pos = getPos(node);
              const meta = KIND_META[node.kind];
              const isDragging = draggingId === node.id;
              const isFocus = focusId === node.id;
              const dimmedByFilter = kindFilter !== 'all' && node.kind !== kindFilter;
              const dimmedByTrace = Boolean(focusId && !connectedIds.has(node.id));
              const dimmed = dimmedByFilter || dimmedByTrace;

              return (
                <div
                  key={node.id}
                  onPointerDown={(e) => handlePointerDown(e, node)}
                  onPointerMove={handlePointerMove}
                  onPointerUp={(e) => handlePointerUp(e, node)}
                  onMouseEnter={() => !draggingId && setHoveredId(node.id)}
                  onMouseLeave={() => !draggingId && setHoveredId((prev) => (prev === node.id ? null : prev))}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedId(node.id);
                    }
                  }}
                  className="absolute w-[212px] lg:w-[232px] rounded-[6px] p-3 pt-4 border cursor-grab active:cursor-grabbing"
                  style={{
                    left: `${pos.x}%`,
                    top: `${pos.y}%`,
                    zIndex: isDragging ? 40 : isFocus ? 28 : 20,
                    backgroundColor: 'var(--surface)',
                    borderColor: isFocus ? meta.color : 'var(--border-strong)',
                    opacity: dimmed ? 0.28 : 1,
                    transform: isDragging
                      ? 'translate(-50%, -50%) scale(1.04) rotate(0deg)'
                      : isFocus
                        ? 'translate(-50%, -50%) scale(1.02) rotate(0deg)'
                        : `translate(-50%, -50%) rotate(${node.tilt}deg)`,
                    boxShadow: isDragging
                      ? '0 22px 38px -10px rgba(20, 24, 30, 0.36)'
                      : isFocus
                        ? '0 14px 28px -10px rgba(20, 24, 30, 0.28)'
                        : '0 6px 16px -8px rgba(34, 28, 18, 0.24), 0 1px 2px rgba(34, 28, 18, 0.10)',
                    transition: isDragging
                      ? 'box-shadow 120ms ease'
                      : 'transform 220ms var(--ease-out-expo), opacity 180ms ease, box-shadow 200ms ease',
                  }}
                  aria-label={`线索便签 ${node.code}：${node.title}`}
                >
                  {/* Authentic 3D Colored Pushpin centered at top edge */}
                  <span
                    aria-hidden="true"
                    className="absolute -top-2 left-1/2 -translate-x-1/2 w-4 h-4 rounded-full flex items-center justify-center"
                    style={{
                      background: `radial-gradient(circle at 35% 30%, #ffffff 0%, ${node.pinColor} 38%, rgba(20,16,12,0.75) 100%)`,
                      boxShadow: '0 3px 5px rgba(20, 14, 10, 0.38)',
                    }}
                  />

                  <div className="flex items-center justify-between gap-1.5 mb-1">
                    <span
                      className="font-mono-num text-[10px] font-bold px-1.5 py-0.2 rounded"
                      style={{ backgroundColor: meta.bg, color: meta.color }}
                    >
                      {node.code} · {node.kindZh}
                    </span>
                    <span className="text-[9.5px] font-mono-num" style={{ color: 'var(--ink-4)' }}>
                      点开卷宗
                    </span>
                  </div>

                  <h3 className="font-editorial text-[13px] font-bold leading-snug m-0" style={{ color: 'var(--ink)' }}>
                    {node.title}
                  </h3>
                  <p className="text-[11px] leading-snug mt-1 mb-0 line-clamp-2" style={{ color: 'var(--ink-3)' }}>
                    {node.short}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* MOBILE (< md): Tactile Corkboard Pinned Slip List with Zero Horizontal Overflow */}
        <div className="md:hidden oak-cabinet rounded-2xl p-2">
          <div className="corkboard-surface rounded-[10px] p-3 space-y-3">
            {allNodes
              .filter((n) => kindFilter === 'all' || n.kind === kindFilter)
              .map((node) => {
                const meta = KIND_META[node.kind];
                const relCount = edges.filter((e) => e.from === node.id || e.to === node.id).length;
                return (
                  <button
                    key={node.id}
                    type="button"
                    onClick={() => setSelectedId(node.id)}
                    className="relative w-full text-left rounded-lg border p-3.5 pt-4 cursor-pointer"
                    style={{
                      backgroundColor: 'var(--surface)',
                      borderColor: 'var(--border-strong)',
                      boxShadow: '0 4px 12px -6px rgba(34, 28, 18, 0.22)',
                    }}
                  >
                    <span
                      aria-hidden="true"
                      className="absolute -top-1.5 left-4 w-3.5 h-3.5 rounded-full"
                      style={{
                        background: `radial-gradient(circle at 35% 30%, #ffffff 0%, ${node.pinColor} 40%, rgba(20,16,12,0.75) 100%)`,
                        boxShadow: '0 2px 4px rgba(20,14,10,0.35)',
                      }}
                    />
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span
                        className="font-mono-num text-[10px] font-bold px-1.5 py-0.5 rounded"
                        style={{ backgroundColor: meta.bg, color: meta.color }}
                      >
                        {node.code} · {node.kindZh}
                      </span>
                      {relCount > 0 && (
                        <span className="font-mono-num text-[10px] inline-flex items-center gap-1" style={{ color: 'var(--ink-3)' }}>
                          <Link2 className="w-3 h-3" /> {relCount} 条连线
                        </span>
                      )}
                    </div>
                    <div className="font-editorial text-sm font-bold" style={{ color: 'var(--ink)' }}>
                      {node.title}
                    </div>
                    <div className="text-xs mt-1" style={{ color: 'var(--ink-3)' }}>
                      {node.short}
                    </div>
                  </button>
                );
              })}
          </div>
        </div>
      </div>

      {/* Editorial Case Dossier Side Drawer (Portaled to document.body) */}
      {selectedNode &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex justify-end"
            style={{ backgroundColor: 'rgba(18, 22, 26, 0.42)', backdropFilter: 'blur(4px)' }}
            onClick={() => setSelectedId(null)}
            role="dialog"
            aria-modal="true"
            aria-label={`线索卷宗 ${selectedNode.title}`}
          >
            <div
              className="relative w-full max-w-lg h-full overflow-y-auto editorial-scroll border-l p-6 sm:p-8 flex flex-col justify-between gap-6 animate-drawer-in"
              style={{
                backgroundColor: 'var(--surface)',
                borderColor: 'var(--border-strong)',
                boxShadow: 'var(--shadow-drawer)',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Swallowtail Silk Bookmark Ribbon matching Open Book Reader! */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-0 right-14 w-3.5 h-10"
                style={{
                  backgroundColor: selectedNode.pinColor,
                  clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 80%, 0 100%)',
                }}
              />

              <div className="space-y-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <span
                        className="font-mono-num text-xs font-bold px-2 py-0.5 rounded"
                        style={{
                          backgroundColor: KIND_META[selectedNode.kind].bg,
                          color: KIND_META[selectedNode.kind].color,
                        }}
                      >
                        {selectedNode.code} · {selectedNode.kindZh}
                      </span>
                      <span className="text-xs font-medium" style={{ color: 'var(--ink-3)' }}>
                        {selectedNode.statusZh}
                      </span>
                    </div>
                    <h3 className="font-editorial text-xl font-bold leading-snug" style={{ color: 'var(--ink)' }}>
                      {selectedNode.title}
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedId(null)}
                    className="pressable p-1.5 rounded-full border cursor-pointer shrink-0"
                    style={{ borderColor: 'var(--border)', color: 'var(--ink-3)' }}
                    aria-label="关闭卷宗"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Strict Evidence Split: Verified vs Unverified */}
                <div
                  className="rounded-xl border p-4 space-y-1.5"
                  style={{ backgroundColor: 'var(--teal-soft)', borderColor: 'color-mix(in srgb, var(--teal) 24%, transparent)' }}
                >
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--teal)' }}>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>已在真数据上验证</span>
                  </div>
                  <p className="text-xs sm:text-[13px] leading-relaxed m-0" style={{ color: 'var(--ink)' }}>
                    {selectedNode.verified}
                  </p>
                </div>

                <div
                  className="rounded-xl border p-4 space-y-1.5"
                  style={{ backgroundColor: 'var(--ochre-soft)', borderColor: 'color-mix(in srgb, var(--ochre) 26%, transparent)' }}
                >
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--ochre)' }}>
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>尚未检验 / 待推进突破口</span>
                  </div>
                  <p className="text-xs sm:text-[13px] leading-relaxed m-0" style={{ color: 'var(--ink)' }}>
                    {selectedNode.unverified}
                  </p>
                </div>

                {/* Connected Yarn Links */}
                {selectedEdges.length > 0 && (
                  <div className="space-y-2 pt-2 border-t" style={{ borderColor: 'var(--border)' }}>
                    <div className="text-xs font-semibold" style={{ color: 'var(--ink-2)' }}>
                      板上红线关联（{selectedEdges.length} 条）
                    </div>
                    <div className="space-y-2">
                      {selectedEdges.map((ed, idx) => {
                        const otherId = ed.from === selectedNode.id ? ed.to : ed.from;
                        const other = allNodes.find((n) => n.id === otherId);
                        if (!other) return null;
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setSelectedId(other.id)}
                            className="pressable w-full text-left rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-2 cursor-pointer hover:border-[var(--border-strong)]"
                            style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
                          >
                            <div className="min-w-0">
                              <div className="text-[11px] font-semibold" style={{ color: EDGE_TONE_COLOR[ed.tone] }}>
                                {ed.label}
                              </div>
                              <div className="text-xs font-medium truncate mt-0.5" style={{ color: 'var(--ink)' }}>
                                {other.code} · {other.title}
                              </div>
                            </div>
                            <Link2 className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--ink-3)' }} />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Footer Source Provenance & Optional Local Delete */}
              <div className="pt-4 border-t flex items-center justify-between gap-2 text-xs" style={{ borderColor: 'var(--border)' }}>
                <span className="font-mono-num text-[11px] truncate" style={{ color: 'var(--ink-3)' }}>
                  来源：{selectedNode.source}
                </span>
                {selectedNode.isLocal && (
                  <button
                    type="button"
                    onClick={() => handleDeleteLocal(selectedNode.id)}
                    className="pressable inline-flex items-center gap-1 text-xs cursor-pointer shrink-0"
                    style={{ color: 'var(--vermilion)' }}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>移除此便签</span>
                  </button>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </section>
  );
};
