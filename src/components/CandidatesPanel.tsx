import React from 'react';
import { BookOpen, ChevronRight, Plus } from 'lucide-react';
import type { Language, MoveNode } from '../types/chess';
import { formatEval } from '../lib/tree';
import { NAG_META } from '../lib/themes';

interface CandidatesPanelProps {
  activeNode: MoveNode;
  lang: Language;
  onSelectChild: (childId: string) => void;
  onQuickExploreSan?: (san: string) => void;
}

function fmtGames(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

/**
 * Computes approximate subtree stats when a branch node doesn't carry explicit book counts.
 */
function aggregateStats(node: MoveNode): { games: number; whiteWins: number; draws: number; blackWins: number } | null {
  if (node.stats) return node.stats;
  let games = 0;
  let whiteWins = 0;
  let draws = 0;
  let blackWins = 0;
  let found = false;
  const walk = (n: MoveNode) => {
    if (n.stats) {
      games += n.stats.games;
      whiteWins += n.stats.whiteWins;
      draws += n.stats.draws;
      blackWins += n.stats.blackWins;
      found = true;
      return;
    }
    n.children.forEach(walk);
  };
  node.children.forEach(walk);
  return found ? { games, whiteWins, draws, blackWins } : null;
}

export const CandidatesPanel: React.FC<CandidatesPanelProps> = ({
  activeNode,
  lang,
  onSelectChild,
}) => {
  const isAr = lang === 'ar';

  const rows = activeNode.children.map((child, idx) => ({
    node: child,
    isMain: idx === 0,
    stats: aggregateStats(child),
  }));

  return (
    <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg overflow-hidden">
      <div className="flex items-center justify-between px-3 py-2 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
        <div className="flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-[var(--accent-gold)]" />
          <h2 className="text-sm font-semibold">
            {isAr ? 'النقلات المرشحة وإحصاءات الشجرة' : 'Candidate Moves & Tree Stats'}
          </h2>
        </div>
        <span className="text-[10px] text-[var(--text-muted)]">
          {isAr ? 'مؤشرات مرجعية تقريبية' : 'Reference book tendencies'}
        </span>
      </div>

      {rows.length === 0 ? (
        <div className="p-4 text-center text-xs text-[var(--text-muted)] space-y-1">
          <p>
            {isAr
              ? 'وصلت إلى نهاية هذا الفرع في مرجعك.'
              : 'End of stored branch in this repertoire.'}
          </p>
          <p className="opacity-80">
            {isAr
              ? 'حرّك قطعة على الرقعة لإضافة نقلة جديدة وتوسيع الشجرة.'
              : 'Play any legal move on the board to extend this line.'}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="text-[11px] text-[var(--text-muted)] border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/40">
                <th className="py-1.5 px-3 text-start font-medium">{isAr ? 'النقلة' : 'Move'}</th>
                <th className="py-1.5 px-2 text-end font-medium">{isAr ? 'مباريات' : 'Games'}</th>
                <th className="py-1.5 px-3 text-start font-medium min-w-[140px]">
                  {isAr ? 'أبيض / تعادل / أسود' : 'White / Draw / Black'}
                </th>
                <th className="py-1.5 px-2 text-end font-medium">{isAr ? 'التقييم' : 'Eval'}</th>
                <th className="py-1.5 px-2 w-8" />
              </tr>
            </thead>
            <tbody>
              {rows.map(({ node, isMain, stats }) => {
                const total = stats?.games || 0;
                const wPct = total ? Math.round((stats!.whiteWins / total) * 100) : 33;
                const dPct = total ? Math.round((stats!.draws / total) * 100) : 34;
                const bPct = total ? Math.max(0, 100 - wPct - dPct) : 33;
                const nagInfo = node.nag ? NAG_META[node.nag] : null;

                return (
                  <tr
                    key={node.id}
                    onClick={() => onSelectChild(node.id)}
                    className="border-b border-[var(--border-subtle)]/60 last:border-b-0 hover:bg-[var(--bg-hover)] cursor-pointer transition-colors"
                  >
                    <td className="py-2 px-3">
                      <div className="flex items-center gap-1.5" dir="ltr">
                        <span
                          className={`font-mono-chess font-bold text-[13px] ${
                            isMain ? 'text-[var(--accent-primary)]' : 'text-[var(--text-primary)]'
                          }`}
                        >
                          {node.turn === 'w' ? `${node.moveNumber}.` : `${node.moveNumber}...`}
                          {node.san}
                        </span>
                        {node.nag && (
                          <span className="font-bold text-[11px]" style={{ color: nagInfo?.color }}>
                            {node.nag}
                          </span>
                        )}
                        {isMain && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] font-medium">
                            {isAr ? 'رئيسي' : 'Main'}
                          </span>
                        )}
                      </div>
                      {(isAr ? node.openingNameAr : node.openingName) && (
                        <div className="text-[10px] text-[var(--text-muted)] truncate max-w-[180px] mt-0.5">
                          {isAr ? node.openingNameAr : node.openingName}
                        </div>
                      )}
                    </td>

                    <td className="py-2 px-2 text-end font-mono-chess text-[var(--text-secondary)]">
                      {stats ? fmtGames(stats.games) : '—'}
                    </td>

                    <td className="py-2 px-3">
                      {stats ? (
                        <div className="space-y-0.5">
                          <div className="flex h-3 rounded-sm overflow-hidden border border-[var(--border-subtle)]" dir="ltr">
                            <div
                              style={{ width: `${wPct}%`, backgroundColor: 'var(--wdl-white)' }}
                              title={`White ${wPct}%`}
                            />
                            <div
                              style={{ width: `${dPct}%`, backgroundColor: 'var(--wdl-draw)' }}
                              title={`Draw ${dPct}%`}
                            />
                            <div
                              style={{ width: `${bPct}%`, backgroundColor: 'var(--wdl-black)' }}
                              title={`Black ${bPct}%`}
                            />
                          </div>
                          <div className="flex justify-between text-[9px] font-mono-chess text-[var(--text-muted)]" dir="ltr">
                            <span>{wPct}%</span>
                            <span>{dPct}%</span>
                            <span>{bPct}%</span>
                          </div>
                        </div>
                      ) : (
                        <span className="text-[10px] text-[var(--text-muted)] flex items-center gap-1">
                          <Plus className="w-3 h-3" />
                          {isAr ? 'فرع مخصص' : 'Custom line'}
                        </span>
                      )}
                    </td>

                    <td className="py-2 px-2 text-end font-mono-chess font-semibold text-[var(--text-secondary)]">
                      {typeof node.evalCp === 'number' ? formatEval(node.evalCp) : '—'}
                    </td>

                    <td className="py-2 px-2 text-center">
                      <ChevronRight
                        className={`w-3.5 h-3.5 text-[var(--text-muted)] ${isAr ? 'rotate-180' : ''}`}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
