import React, { useMemo, useRef, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import type { BoardArrow, BoardHighlight, BoardThemeId, Color } from '../types/chess';
import { ARROW_COLORS, BOARD_THEMES, HIGHLIGHT_COLORS } from '../lib/themes';
import { evalToPercent, formatEval } from '../lib/tree';
import { ChessPiece } from './ChessPieces';

interface ChessBoardProps {
  fen: string;
  orientation: Color;
  themeId: BoardThemeId;
  lastMoveUci?: string;
  arrows?: BoardArrow[];
  highlights?: BoardHighlight[];
  evalCp?: number;
  showEvalBar?: boolean;
  interactive?: boolean;
  onMove: (move: { from: string; to: string; promotion?: string }) => boolean;
  onToggleArrow?: (arrow: BoardArrow) => void;
  onToggleHighlight?: (highlight: BoardHighlight) => void;
  customSquareStyles?: Record<string, string>;
  feedbackArrow?: BoardArrow | null;
}

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

function squareToCoords(sq: string, orientation: Color): { x: number; y: number } {
  const fileIdx = FILES.indexOf(sq[0]);
  const rankIdx = RANKS.indexOf(sq[1]);
  const col = orientation === 'w' ? fileIdx : 7 - fileIdx;
  const row = orientation === 'w' ? rankIdx : 7 - rankIdx;
  return { x: col + 0.5, y: row + 0.5 };
}

function getDrawingColor(e: React.MouseEvent): 'green' | 'amber' | 'red' | 'blue' {
  if (e.shiftKey) return 'amber';
  if (e.altKey) return 'red';
  if (e.ctrlKey || e.metaKey) return 'blue';
  return 'green';
}

export const ChessBoard: React.FC<ChessBoardProps> = ({
  fen,
  orientation,
  themeId,
  lastMoveUci,
  arrows = [],
  highlights = [],
  evalCp,
  showEvalBar = true,
  interactive = true,
  onMove,
  onToggleArrow,
  onToggleHighlight,
  customSquareStyles,
  feedbackArrow,
}) => {
  const theme = BOARD_THEMES[themeId];
  const boardRef = useRef<HTMLDivElement>(null);

  const [selectedSquare, setSelectedSquare] = useState<string | null>(null);
  const [rightDragStart, setRightDragStart] = useState<string | null>(null);
  const [draggedFrom, setDraggedFrom] = useState<string | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<{ from: string; to: string; color: Color } | null>(null);

  const chess = useMemo(() => {
    try {
      return new Chess(fen);
    } catch {
      return new Chess();
    }
  }, [fen]);

  const boardMatrix = chess.board();
  const inCheck = chess.inCheck();
  const turn = chess.turn();

  const kingInCheckSquare = useMemo(() => {
    if (!inCheck) return null;
    for (let r = 0; r < 8; r += 1) {
      for (let c = 0; c < 8; c += 1) {
        const p = boardMatrix[r][c];
        if (p && p.type === 'k' && p.color === turn) {
          return `${FILES[c]}${RANKS[r]}`;
        }
      }
    }
    return null;
  }, [boardMatrix, inCheck, turn]);

  const legalTargets = useMemo(() => {
    if (!selectedSquare) return new Map<string, boolean>();
    const moves = chess.moves({ square: selectedSquare as Square, verbose: true });
    const map = new Map<string, boolean>();
    for (const m of moves) {
      map.set(m.to, Boolean(m.captured));
    }
    return map;
  }, [chess, selectedSquare]);

  const attemptMove = (from: string, to: string) => {
    if (!interactive || from === to) return;
    const moves = chess.moves({ square: from as Square, verbose: true });
    const matching = moves.filter((m) => m.to === to);
    if (matching.length === 0) return;

    const isPromotion = matching.some((m) => Boolean(m.promotion));
    if (isPromotion) {
      setPendingPromotion({ from, to, color: chess.turn() });
      return;
    }

    onMove({ from, to });
    setSelectedSquare(null);
  };

  const handleSquareClick = (sq: string) => {
    if (!interactive) return;
    if (selectedSquare && legalTargets.has(sq)) {
      attemptMove(selectedSquare, sq);
      return;
    }
    const piece = chess.get(sq as Square);
    if (piece && piece.color === chess.turn()) {
      setSelectedSquare(selectedSquare === sq ? null : sq);
    } else {
      setSelectedSquare(null);
    }
  };

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
  };

  const handleMouseDown = (e: React.MouseEvent, sq: string) => {
    if (e.button === 2) {
      e.preventDefault();
      setRightDragStart(sq);
    }
  };

  const handleMouseUp = (e: React.MouseEvent, sq: string) => {
    if (e.button === 2 && rightDragStart) {
      const color = getDrawingColor(e);
      if (rightDragStart === sq) {
        onToggleHighlight?.({ square: sq, color });
      } else {
        onToggleArrow?.({ from: rightDragStart, to: sq, color });
      }
      setRightDragStart(null);
    }
  };

  const displayFiles = orientation === 'w' ? FILES : [...FILES].reverse();
  const displayRanks = orientation === 'w' ? RANKS : [...RANKS].reverse();

  const lastFrom = lastMoveUci?.slice(0, 2);
  const lastTo = lastMoveUci?.slice(2, 4);

  const whitePct = evalToPercent(evalCp);
  const evalLabel = formatEval(evalCp);
  const allArrows = feedbackArrow ? [...arrows, feedbackArrow] : arrows;

  return (
    <div className="flex items-stretch gap-2 select-none w-full" dir="ltr">
      {showEvalBar && (
        <div
          className="relative w-6 shrink-0 rounded-md overflow-hidden border border-[var(--border-subtle)] bg-[#1B2228] flex flex-col justify-between"
          aria-label={`Evaluation ${evalLabel}`}
          title={`تقييم الموقف: ${evalLabel}`}
        >
          <div
            className="absolute inset-x-0 transition-all duration-300"
            style={{
              backgroundColor: '#EEF2EF',
              height: `${whitePct}%`,
              bottom: orientation === 'w' ? 0 : undefined,
              top: orientation === 'b' ? 0 : undefined,
            }}
          />
          <span
            className="relative z-10 text-[9px] font-mono-chess font-bold text-center py-1 leading-none"
            style={{
              color:
                orientation === 'w'
                  ? whitePct > 90
                    ? '#1B2228'
                    : '#F1F5F2'
                  : whitePct > 12
                    ? '#1B2228'
                    : '#F1F5F2',
            }}
          >
            {(evalCp ?? 0) < 0 ? evalLabel : ''}
          </span>
          <span
            className="relative z-10 text-[9px] font-mono-chess font-bold text-center py-1 leading-none"
            style={{
              color:
                orientation === 'w'
                  ? whitePct > 12
                    ? '#1B2228'
                    : '#F1F5F2'
                  : whitePct > 90
                    ? '#1B2228'
                    : '#F1F5F2',
            }}
          >
            {(evalCp ?? 0) >= 0 ? evalLabel : ''}
          </span>
        </div>
      )}

      <div
        ref={boardRef}
        className="relative aspect-square flex-1 max-w-[560px] rounded-md overflow-hidden border border-[var(--border-strong)] board-shadow"
        onContextMenu={handleContextMenu}
      >
        <div className="grid grid-cols-8 grid-rows-8 w-full h-full">
          {displayRanks.map((rank, rIdx) =>
            displayFiles.map((file, fIdx) => {
              const sq = `${file}${rank}`;
              const fileAbs = FILES.indexOf(file);
              const rankAbs = RANKS.indexOf(rank);
              const isLight = (fileAbs + rankAbs) % 2 === 0;
              const piece = boardMatrix[rankAbs][fileAbs];
              const isSelected = selectedSquare === sq;
              const isLastMove = sq === lastFrom || sq === lastTo;
              const isLegal = legalTargets.has(sq);
              const isCapture = legalTargets.get(sq) === true;
              const hl = highlights.find((h) => h.square === sq);
              const isKingCheck = kingInCheckSquare === sq;
              const customBg = customSquareStyles?.[sq];

              return (
                <button
                  key={sq}
                  type="button"
                  data-square={sq}
                  onClick={() => handleSquareClick(sq)}
                  onMouseDown={(e) => handleMouseDown(e, sq)}
                  onMouseUp={(e) => handleMouseUp(e, sq)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (draggedFrom) {
                      attemptMove(draggedFrom, sq);
                      setDraggedFrom(null);
                    }
                  }}
                  aria-label={`${sq}${piece ? ` ${piece.color === 'w' ? 'White' : 'Black'} ${piece.type}` : ''}`}
                  className="relative w-full h-full p-0 border-0 flex items-center justify-center focus-visible:z-20 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-amber-500"
                  style={{
                    backgroundColor: isLight ? theme.light : theme.dark,
                  }}
                >
                  {isLastMove && (
                    <span
                      className="absolute inset-0 pointer-events-none"
                      style={{ backgroundColor: theme.highlightLast }}
                    />
                  )}
                  {isSelected && (
                    <span
                      className="absolute inset-0 pointer-events-none"
                      style={{ backgroundColor: theme.selected }}
                    />
                  )}
                  {hl && (
                    <span
                      className="absolute inset-0 pointer-events-none"
                      style={{ backgroundColor: HIGHLIGHT_COLORS[hl.color] }}
                    />
                  )}
                  {customBg && (
                    <span
                      className="absolute inset-0 pointer-events-none"
                      style={{ backgroundColor: customBg }}
                    />
                  )}
                  {isKingCheck && (
                    <span
                      className="absolute inset-0 pointer-events-none"
                      style={{
                        background:
                          'radial-gradient(circle, rgba(239,68,68,0.85) 0%, rgba(239,68,68,0.28) 65%, transparent 100%)',
                      }}
                    />
                  )}

                  {/* Coordinates on outer edge */}
                  {fIdx === 0 && (
                    <span
                      className="absolute top-[2px] left-[3px] text-[10px] font-mono-chess font-bold leading-none pointer-events-none"
                      style={{ color: isLight ? theme.coordLight : theme.coordDark }}
                    >
                      {rank}
                    </span>
                  )}
                  {rIdx === 7 && (
                    <span
                      className="absolute bottom-[2px] right-[3px] text-[10px] font-mono-chess font-bold leading-none pointer-events-none"
                      style={{ color: isLight ? theme.coordLight : theme.coordDark }}
                    >
                      {file}
                    </span>
                  )}

                  {/* Legal move indicator */}
                  {isLegal && !isCapture && (
                    <span
                      className="absolute w-[28%] h-[28%] rounded-full pointer-events-none z-10"
                      style={{ backgroundColor: 'rgba(0, 0, 0, 0.24)' }}
                    />
                  )}
                  {isLegal && isCapture && (
                    <span
                      className="absolute inset-[5%] rounded-full pointer-events-none z-10"
                      style={{ border: '4px solid rgba(0, 0, 0, 0.26)' }}
                    />
                  )}

                  {/* Piece */}
                  {piece && (
                    <div
                      draggable={interactive && piece.color === chess.turn()}
                      onDragStart={() => {
                        if (interactive && piece.color === chess.turn()) {
                          setDraggedFrom(sq);
                          setSelectedSquare(sq);
                        }
                      }}
                      onDragEnd={() => setDraggedFrom(null)}
                      className="relative z-10 w-[86%] h-[86%] flex items-center justify-center transition-transform duration-100 hover:scale-[1.04]"
                    >
                      <ChessPiece piece={`${piece.color}${piece.type.toUpperCase()}`} />
                    </div>
                  )}
                </button>
              );
            })
          )}
        </div>

        {/* SVG Arrows overlay */}
        {allArrows.length > 0 && (
          <svg
            viewBox="0 0 8 8"
            className="absolute inset-0 w-full h-full pointer-events-none z-20"
            aria-hidden="true"
          >
            <defs>
              {(['green', 'amber', 'red', 'blue'] as const).map((c) => (
                <marker
                  key={c}
                  id={`arrow-head-${c}`}
                  markerWidth="3.2"
                  markerHeight="3.2"
                  refX="2.1"
                  refY="1.6"
                  orient="auto"
                >
                  <polygon points="0 0, 3.2 1.6, 0 3.2" fill={ARROW_COLORS[c]} />
                </marker>
              ))}
            </defs>
            {allArrows.map((arrow, i) => {
              const start = squareToCoords(arrow.from, orientation);
              const end = squareToCoords(arrow.to, orientation);
              const dx = end.x - start.x;
              const dy = end.y - start.y;
              const len = Math.hypot(dx, dy) || 1;
              const ux = dx / len;
              const uy = dy / len;
              const x1 = start.x + ux * 0.22;
              const y1 = start.y + uy * 0.22;
              const x2 = end.x - ux * 0.28;
              const y2 = end.y - uy * 0.28;
              return (
                <line
                  key={`${arrow.from}-${arrow.to}-${i}`}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={ARROW_COLORS[arrow.color]}
                  strokeWidth={0.18}
                  strokeLinecap="round"
                  markerEnd={`url(#arrow-head-${arrow.color})`}
                />
              );
            })}
          </svg>
        )}

        {/* Promotion modal */}
        {pendingPromotion && (
          <div className="absolute inset-0 z-30 bg-black/55 flex items-center justify-center p-4">
            <div className="bg-[var(--bg-surface)] border border-[var(--border-strong)] rounded-lg p-3 shadow-2xl">
              <div className="text-xs text-[var(--text-muted)] text-center mb-2 font-medium">
                اختر قطعة الترقية
              </div>
              <div className="flex items-center gap-2">
                {(['q', 'r', 'b', 'n'] as const).map((promo) => (
                  <button
                    key={promo}
                    type="button"
                    onClick={() => {
                      onMove({
                        from: pendingPromotion.from,
                        to: pendingPromotion.to,
                        promotion: promo,
                      });
                      setPendingPromotion(null);
                      setSelectedSquare(null);
                    }}
                    className="w-14 h-14 p-1.5 rounded-md bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)]"
                    aria-label={`Promote to ${promo}`}
                  >
                    <ChessPiece piece={`${pendingPromotion.color}${promo.toUpperCase()}`} />
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
