import React, { useMemo, useState } from 'react';
import { Maximize2, Minimize2, Network, RotateCcw } from 'lucide-react';
import type { Language, MoveNode } from '../types/chess';
import { NAG_META } from '../lib/themes';

interface VisualTreeViewProps {
  root: MoveNode;
  activeNodeId: string;
  lang: Language;
  onJumpToNode: (nodeId: string) => void;
}

interface LayoutNode {
  node: MoveNode;
  x: number;
  y: number;
  depth: number;
  parentX?: number;
  parentY?: number;
  isMainBranch: boolean;
}

const NODE_W = 86;
const NODE_H = 40;
const COL_GAP = 114;
const ROW_GAP = 54;

export const VisualTreeView: React.FC<VisualTreeViewProps> = ({
  root,
  activeNodeId,
  lang,
  onJumpToNode,
}) => {
  const isAr = lang === 'ar';
  const [maxDepth, setMaxDepth] = useState<number>(10);
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 24, y: 24 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);

  const { nodes, width, height } = useMemo(() => {
    let nextRow = 0;
    const placed: LayoutNode[] = [];
    let maxCol = 0;

    const layout = (
      node: MoveNode,
      depth: number,
      isMainBranch: boolean
    ): { x: number; y: number } => {
      if (depth > maxCol) maxCol = depth;
      const x = depth * COL_GAP;

      const visibleChildren = depth < maxDepth ? node.children : [];
      if (visibleChildren.length === 0) {
        const y = nextRow * ROW_GAP;
        nextRow += 1;
        placed.push({ node, x, y, depth, isMainBranch });
        return { x, y };
      }

      const childCoords = visibleChildren.map((child, idx) => {
        const cPos = layout(child, depth + 1, isMainBranch && idx === 0);
        return cPos;
      });

      const y = (childCoords[0].y + childCoords[childCoords.length - 1].y) / 2;
      placed.push({ node, x, y, depth, isMainBranch });

      for (const c of placed) {
        if (visibleChildren.some((ch) => ch.id === c.node.id)) {
          c.parentX = x;
          c.parentY = y;
        }
      }
      return { x, y };
    };

    layout(root, 0, true);
    return {
      nodes: placed,
      width: (maxCol + 1) * COL_GAP + NODE_W + 60,
      height: Math.max(nextRow, 4) * ROW_GAP + NODE_H + 60,
    };
  }, [root, maxDepth]);

  const handlePointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button')) return;
    setIsDragging(true);
    setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging || !dragStart) return;
    setPan({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
  };

  const handlePointerUp = () => {
    setIsDragging(false);
    setDragStart(null);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-110px)] min-h-[520px] bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg overflow-hidden">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
        <div className="flex items-center gap-2">
          <Network className="w-4 h-4 text-[var(--accent-primary)]" />
          <h2 className="text-sm font-semibold">
            {isAr ? 'شجرة الافتتاحيات التفاعلية' : 'Interactive Visual Opening Tree'}
          </h2>
          <span className="text-[11px] text-[var(--text-muted)] font-mono-chess">
            ({nodes.length} {isAr ? 'عقدة' : 'nodes'})
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <label className="flex items-center gap-2 text-[var(--text-secondary)]">
            <span>{isAr ? 'العمق:' : 'Depth:'}</span>
            <input
              type="range"
              min={3}
              max={20}
              value={maxDepth}
              onChange={(e) => setMaxDepth(Number(e.target.value))}
              className="w-24 accent-[var(--accent-primary)]"
            />
            <span className="font-mono-chess w-5">{maxDepth}</span>
          </label>

          <div className="flex items-center gap-1 border border-[var(--border-subtle)] rounded-md bg-[var(--bg-surface)] p-0.5">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.45, Number((z - 0.15).toFixed(2))))}
              className="px-2 py-1 rounded hover:bg-[var(--bg-hover)]"
              aria-label={isAr ? 'تصغير' : 'Zoom out'}
            >
              <Minimize2 className="w-3.5 h-3.5" />
            </button>
            <span className="px-1.5 font-mono-chess text-[11px]">{Math.round(zoom * 100)}%</span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.6, Number((z + 0.15).toFixed(2))))}
              className="px-2 py-1 rounded hover:bg-[var(--bg-hover)]"
              aria-label={isAr ? 'تكبير' : 'Zoom in'}
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setZoom(1);
                setPan({ x: 24, y: 24 });
              }}
              className="px-2 py-1 rounded hover:bg-[var(--bg-hover)]"
              title={isAr ? 'إعادة ضبط العرض' : 'Reset view'}
              aria-label={isAr ? 'إعادة ضبط العرض' : 'Reset view'}
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Pan/Zoom Graph Canvas */}
      <div
        className={`flex-1 overflow-auto relative bg-[var(--bg-canvas)] ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
        dir="ltr"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
      >
        <div
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: 'top left',
            width,
            height,
            position: 'relative',
          }}
        >
          {/* SVG Connectors */}
          <svg
            width={width}
            height={height}
            className="absolute inset-0 pointer-events-none"
            aria-hidden="true"
          >
            {nodes.map((ln) => {
              if (ln.parentX === undefined || ln.parentY === undefined) return null;
              const x1 = ln.parentX + NODE_W;
              const y1 = ln.parentY + NODE_H / 2;
              const x2 = ln.x;
              const y2 = ln.y + NODE_H / 2;
              const mx = (x1 + x2) / 2;
              const isSelected = ln.node.id === activeNodeId;
              return (
                <path
                  key={`edge_${ln.node.id}`}
                  d={`M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`}
                  fill="none"
                  stroke={
                    isSelected
                      ? 'var(--accent-gold)'
                      : ln.isMainBranch
                        ? 'var(--accent-primary)'
                        : 'var(--border-strong)'
                  }
                  strokeWidth={ln.isMainBranch || isSelected ? 2.2 : 1.4}
                  strokeOpacity={ln.isMainBranch || isSelected ? 0.9 : 0.7}
                />
              );
            })}
          </svg>

          {/* Interactive Node Cards */}
          {nodes.map((ln) => {
            const isActive = ln.node.id === activeNodeId;
            const isRoot = ln.node.id === 'root';
            const nagInfo = ln.node.nag ? NAG_META[ln.node.nag] : null;
            const label = isRoot
              ? isAr
                ? 'البداية'
                : 'START'
              : `${ln.node.turn === 'w' ? `${ln.node.moveNumber}.` : `${ln.node.moveNumber}...`}${ln.node.san}`;

            return (
              <button
                key={ln.node.id}
                type="button"
                onClick={() => onJumpToNode(ln.node.id)}
                title={
                  (isAr ? ln.node.openingNameAr : ln.node.openingName) ||
                  ln.node.comment ||
                  label
                }
                style={{
                  position: 'absolute',
                  left: ln.x,
                  top: ln.y,
                  width: NODE_W,
                  height: NODE_H,
                }}
                className={`rounded-md border px-1.5 py-1 flex flex-col items-center justify-center text-center transition-colors shadow-sm ${
                  isActive
                    ? 'bg-[var(--accent-primary)] text-white border-[var(--accent-gold)] ring-2 ring-[var(--accent-gold)]/50'
                    : isRoot
                      ? 'bg-[var(--accent-gold-soft)] text-[var(--text-primary)] border-[var(--accent-gold)]'
                      : ln.isMainBranch
                        ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--accent-primary)]/70 hover:bg-[var(--bg-hover)]'
                        : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:bg-[var(--bg-hover)]'
                }`}
              >
                <span className="font-mono-chess text-[11px] font-bold leading-tight flex items-center gap-0.5">
                  <span>{label}</span>
                  {ln.node.nag && (
                    <span
                      style={{ color: isActive ? '#FEF08A' : nagInfo?.color }}
                      className="text-[10px]"
                    >
                      {ln.node.nag}
                    </span>
                  )}
                </span>
                {ln.node.eco ? (
                  <span
                    className={`text-[9px] font-mono-chess leading-none mt-0.5 ${
                      isActive ? 'text-white/85' : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {ln.node.eco}
                  </span>
                ) : ln.node.comment ? (
                  <span
                    className={`text-[8px] leading-none mt-0.5 truncate max-w-full ${
                      isActive ? 'text-white/80' : 'text-[var(--accent-gold)]'
                    }`}
                  >
                    {isAr ? 'ملاحظة' : 'note'}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      {/* Footer legend */}
      <div className="px-4 py-2 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-[var(--accent-primary)] inline-block" />
            {isAr ? 'الخط الرئيسي' : 'Mainline'}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-[var(--border-strong)] inline-block" />
            {isAr ? 'تفريعة جانبية' : 'Sideline'}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-2 rounded-sm border border-[var(--accent-gold)] bg-[var(--accent-gold-soft)] inline-block" />
            {isAr ? 'انقر أي عقدة للانتقال إليها في الاستوديو' : 'Click any node to open it in Studio'}
          </span>
        </div>
        <span>{isAr ? 'اسحب الخلفية للتنقل' : 'Drag canvas to pan'}</span>
      </div>
    </div>
  );
};
