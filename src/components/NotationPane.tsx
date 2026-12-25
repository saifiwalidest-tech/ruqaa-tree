import React from 'react';
import {
  ArrowUp,
  Eraser,
  GitBranch,
  Repeat2,
  Trash2,
} from 'lucide-react';
import type { Language, MoveNode, NagSymbol } from '../types/chess';
import { NAG_META } from '../lib/themes';

interface NotationPaneProps {
  root: MoveNode;
  activeNode: MoveNode;
  transpositions: Map<string, MoveNode[]>;
  lang: Language;
  onSelectNode: (nodeId: string) => void;
  onUpdateComment: (nodeId: string, comment: string) => void;
  onSetNag: (nodeId: string, nag: NagSymbol) => void;
  onPromote: (nodeId: string) => void;
  onDelete: (nodeId: string) => void;
  onClearDrawings: (nodeId: string) => void;
}

const NAG_BUTTONS: NagSymbol[] = ['!', '!!', '?', '??', '!?', '?!', '±', '=', '∓', '∞'];

export const NotationPane: React.FC<NotationPaneProps> = ({
  root,
  activeNode,
  transpositions,
  lang,
  onSelectNode,
  onUpdateComment,
  onSetNag,
  onPromote,
  onDelete,
  onClearDrawings,
}) => {
  const isAr = lang === 'ar';

  const renderMoveToken = (node: MoveNode, showNumber: boolean, compact = false) => {
    const isActive = activeNode.id === node.id;
    const isTranspo = (transpositions.get(node.epd)?.length ?? 0) > 1;
    const prefix = showNumber
      ? node.turn === 'w'
        ? `${node.moveNumber}.`
        : `${node.moveNumber}...`
      : '';
    const nagInfo = node.nag ? NAG_META[node.nag] : null;

    return (
      <button
        key={node.id}
        type="button"
        onClick={() => onSelectNode(node.id)}
        aria-current={isActive ? 'step' : undefined}
        className={`notation-token ${compact ? 'text-[12px]' : 'text-[13px]'} ${
          isActive
            ? 'chess-node-active font-semibold'
            : 'text-[var(--text-primary)]'
        }`}
      >
        {prefix && (
          <span className={isActive ? 'text-white/80 mr-0.5' : 'text-[var(--text-muted)] mr-0.5'}>
            {prefix}
          </span>
        )}
        <span>{node.san}</span>
        {node.nag && (
          <span
            className="font-bold text-[12px]"
            style={{ color: isActive ? '#FEF08A' : nagInfo?.color }}
          >
            {node.nag}
          </span>
        )}
        {isTranspo && (
          <Repeat2
            className="w-3 h-3 shrink-0 opacity-80"
            aria-label={isAr ? 'تحول نقلي' : 'Transposition'}
          />
        )}
      </button>
    );
  };

  /**
   * Renders ChessBase-style notation: mainline stays continuous, sidelines indent in parentheses.
   */
  const renderLine = (node: MoveNode, depth = 0, isStartOfLine = true): React.ReactNode => {
    if (node.children.length === 0) return null;

    const elements: React.ReactNode[] = [];
    let current: MoveNode | undefined = node.children[0];
    let firstInChunk = isStartOfLine;

    while (current) {
      const currNode: MoveNode = current;
      const showNum = firstInChunk || currNode.turn === 'w';
      elements.push(
        <span key={currNode.id} className="inline-flex flex-wrap items-center gap-0.5">
          {renderMoveToken(currNode, showNum, depth > 0)}
          {currNode.comment && depth === 0 && (
            <span className="text-[12px] text-[var(--text-muted)] px-1.5 italic" dir={isAr ? 'rtl' : 'ltr'}>
              {currNode.comment.length > 68 ? `${currNode.comment.slice(0, 68)}...` : currNode.comment}
            </span>
          )}
        </span>
      );

      // Check sidelines branching off currNode's PARENT (siblings of currNode handled on parent)
      // And sidelines branching from currNode itself:
      if (currNode.children.length > 1) {
        const sidelines = currNode.children.slice(1);
        elements.push(
          <div
            key={`${currNode.id}_vars`}
            className="w-full my-1 ps-3 border-s-2 border-[var(--border-strong)] space-y-1"
            dir="ltr"
          >
            {sidelines.map((side: MoveNode) => (
              <div
                key={side.id}
                className="flex flex-wrap items-center gap-0.5 text-[12px] text-[var(--text-secondary)]"
              >
                <span className="text-[var(--text-muted)] me-0.5 font-mono-chess">(</span>
                {renderMoveToken(side, true, true)}
                {renderLine(side, depth + 1, false)}
                <span className="text-[var(--text-muted)] ms-0.5 font-mono-chess">)</span>
              </div>
            ))}
          </div>
        );
      }

      current = currNode.children[0];
      firstInChunk = currNode.children.length > 1;
    }

    return elements;
  };

  // Root sidelines (if more than 1 first move e.g. 1.e4 and 1.d4)
  const rootMain = root.children[0];
  const rootSidelines = root.children.slice(1);
  const matchingTranspos = (transpositions.get(activeNode.epd) ?? []).filter(
    (n) => n.id !== activeNode.id
  );

  return (
    <div className="flex flex-col h-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
        <div className="flex items-center gap-2">
          <GitBranch className="w-4 h-4 text-[var(--accent-primary)]" />
          <h2 className="text-sm font-semibold">
            {isAr ? 'تدوين التفريعات (PGN)' : 'Notation & Variations'}
          </h2>
        </div>

        {activeNode.id !== 'root' && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onPromote(activeNode.id)}
              title={isAr ? 'ترقية التفريعة للخط الرئيسي' : 'Promote to Mainline'}
              aria-label={isAr ? 'ترقية التفريعة للخط الرئيسي' : 'Promote to Mainline'}
              className="p-1.5 rounded hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onClearDrawings(activeNode.id)}
              title={isAr ? 'مسح الأسهم والتظليل' : 'Clear Arrows & Highlights'}
              aria-label={isAr ? 'مسح الأسهم والتظليل' : 'Clear Arrows & Highlights'}
              className="p-1.5 rounded hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <Eraser className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onDelete(activeNode.id)}
              title={isAr ? 'حذف هذه النقلة وتفريعاتها' : 'Delete branch from here'}
              aria-label={isAr ? 'حذف هذه النقلة وتفريعاتها' : 'Delete branch from here'}
              className="p-1.5 rounded hover:bg-[var(--accent-danger-soft)] text-[var(--text-secondary)] hover:text-[var(--accent-danger)]"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Scrollable Notation Area */}
      <div className="flex-1 overflow-y-auto p-3 min-h-[140px]">
        {root.children.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)] text-center py-6">
            {isAr
              ? 'لا توجد نقلات بعد. حرّك قطعة على الرقعة لبدء بناء الشجرة.'
              : 'No moves yet. Play a move on the board to start building your tree.'}
          </p>
        ) : (
          <div className="flex flex-wrap items-center gap-y-1 gap-x-0.5" dir="ltr">
            {rootMain && (
              <>
                {renderMoveToken(rootMain, true, false)}
                {rootMain.children.length > 1 && (
                  <div className="w-full my-1 ps-3 border-s-2 border-[var(--border-strong)] space-y-1">
                    {rootMain.children.slice(1).map((side) => (
                      <div key={side.id} className="flex flex-wrap items-center gap-0.5 text-[12px]">
                        <span className="text-[var(--text-muted)] me-0.5 font-mono-chess">(</span>
                        {renderMoveToken(side, true, true)}
                        {renderLine(side, 1, false)}
                        <span className="text-[var(--text-muted)] ms-0.5 font-mono-chess">)</span>
                      </div>
                    ))}
                  </div>
                )}
                {renderLine(rootMain, 0, false)}
              </>
            )}

            {rootSidelines.length > 0 && (
              <div className="w-full mt-2 pt-2 border-t border-[var(--border-subtle)] space-y-1.5">
                <div className="text-[11px] font-medium text-[var(--text-muted)]" dir={isAr ? 'rtl' : 'ltr'}>
                  {isAr ? 'تفريعات البداية البديلة:' : 'Alternative First Moves:'}
                </div>
                {rootSidelines.map((side) => (
                  <div
                    key={side.id}
                    className="flex flex-wrap items-center gap-0.5 ps-2.5 border-s-2 border-[var(--accent-gold)]"
                  >
                    {renderMoveToken(side, true, true)}
                    {renderLine(side, 1, false)}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Transposition alert */}
        {matchingTranspos.length > 0 && (
          <div className="mt-3 p-2 rounded-md bg-[var(--accent-gold-soft)] border border-[var(--accent-gold)]/40 text-xs flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-[var(--text-primary)]">
              <Repeat2 className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
              {isAr
                ? `تم رصد تحوّل نقلي! هذا الموقف يتكرر في ${matchingTranspos.length} فرع آخر.`
                : `Transposition detected! This position appears in ${matchingTranspos.length} other branch(es).`}
            </span>
            <button
              type="button"
              onClick={() => onSelectNode(matchingTranspos[0].id)}
              className="text-[11px] font-semibold underline text-[var(--accent-gold)]"
            >
              {isAr ? 'انتقل للفرع' : 'Jump to branch'}
            </button>
          </div>
        )}
      </div>

      {/* Annotation & NAG Editor */}
      <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5 space-y-2">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="text-[11px] font-semibold text-[var(--text-muted)]">
            {activeNode.id === 'root'
              ? isAr
                ? 'ملاحظة الافتتاح العامة'
                : 'Repertoire Overview Note'
              : isAr
                ? `تعليق وتقييم النقلة ${activeNode.san}`
                : `Annotation for ${activeNode.san}`}
          </span>

          {activeNode.id !== 'root' && (
            <div className="flex items-center gap-1 flex-wrap" dir="ltr">
              {NAG_BUTTONS.map((nag) => {
                const selected = activeNode.nag === nag;
                return (
                  <button
                    key={nag}
                    type="button"
                    onClick={() => onSetNag(activeNode.id, nag)}
                    title={isAr ? NAG_META[nag].labelAr : NAG_META[nag].labelEn}
                    aria-pressed={selected}
                    className={`min-w-[26px] h-[24px] px-1 rounded text-[11px] font-mono-chess font-bold border transition-colors ${
                      selected
                        ? 'bg-[var(--accent-primary)] text-white border-[var(--accent-primary)]'
                        : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:bg-[var(--bg-hover)]'
                    }`}
                  >
                    {nag}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <textarea
          value={activeNode.comment}
          onChange={(e) => onUpdateComment(activeNode.id, e.target.value)}
          rows={2}
          placeholder={
            isAr
              ? 'اكتب فكرة الخطة الاستراتيجية أو الفخ التكتيكي هنا...'
              : 'Write strategic plan, motif, or tactical warning...'
          }
          className="w-full rounded-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] resize-none focus:outline-none focus:border-[var(--accent-primary)]"
        />
      </div>
    </div>
  );
};
