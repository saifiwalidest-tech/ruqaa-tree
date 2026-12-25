import React, { useEffect, useMemo, useState } from 'react';
import { Chess } from 'chess.js';
import {
  CheckCircle2,
  Eye,
  Flame,
  GraduationCap,
  RefreshCw,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import type {
  BoardArrow,
  BoardThemeId,
  Language,
  Repertoire,
  SpacedRepetitionCard,
  TrainerSessionStats,
} from '../types/chess';
import { buildCardsFromRepertoire, getMasteryStats, reviewCardSm2 } from '../lib/srs';
import { ChessBoard } from './ChessBoard';

interface TrainerViewProps {
  repertoire: Repertoire;
  cardsMap: Record<string, SpacedRepetitionCard>;
  stats: TrainerSessionStats;
  boardTheme: BoardThemeId;
  lang: Language;
  onCardReviewed: (updated: SpacedRepetitionCard, wasCorrect: boolean) => void;
  onResetProgress: (repertoireId: string) => void;
}

type DrillState = 'prompt' | 'correct' | 'wrong' | 'revealed';

export const TrainerView: React.FC<TrainerViewProps> = ({
  repertoire,
  cardsMap,
  stats,
  boardTheme,
  lang,
  onCardReviewed,
  onResetProgress,
}) => {
  const isAr = lang === 'ar';

  const allCards = useMemo(
    () => buildCardsFromRepertoire(repertoire, cardsMap),
    [repertoire, cardsMap]
  );

  const mastery = useMemo(() => getMasteryStats(allCards), [allCards]);

  const dueQueue = useMemo(() => {
    const now = Date.now();
    return allCards
      .filter((c) => c.dueAt <= now)
      .sort((a, b) => a.dueAt - b.dueAt || a.repetitions - b.repetitions);
  }, [allCards]);

  const [practiceAllMode, setPracticeAllMode] = useState(false);
  const [cursorIndex, setCursorIndex] = useState(0);
  const [drillState, setDrillState] = useState<DrillState>('prompt');
  const [wrongMoveSan, setWrongMoveSan] = useState<string | null>(null);
  const [hintLevel, setHintLevel] = useState<0 | 1 | 2>(0);
  const [mistakeOnCard, setMistakeOnCard] = useState(false);

  const activePool = practiceAllMode ? allCards : dueQueue;
  const activeCard = activePool[cursorIndex % Math.max(activePool.length, 1)] ?? null;

  useEffect(() => {
    setDrillState('prompt');
    setWrongMoveSan(null);
    setHintLevel(0);
    setMistakeOnCard(false);
  }, [activeCard?.key, repertoire.id]);

  const feedbackArrow: BoardArrow | null = useMemo(() => {
    if (!activeCard) return null;
    if (drillState === 'correct' || drillState === 'revealed' || hintLevel === 2) {
      return {
        from: activeCard.expectedUci.slice(0, 2),
        to: activeCard.expectedUci.slice(2, 4),
        color: drillState === 'correct' ? 'green' : 'amber',
      };
    }
    return null;
  }, [activeCard, drillState, hintLevel]);

  const customSquareStyles = useMemo(() => {
    if (!activeCard || hintLevel === 0 || drillState !== 'prompt') return undefined;
    const fromSq = activeCard.expectedUci.slice(0, 2);
    return { [fromSq]: 'rgba(217, 119, 6, 0.55)' };
  }, [activeCard, hintLevel, drillState]);

  const handleMove = (move: { from: string; to: string; promotion?: string }): boolean => {
    if (!activeCard || drillState === 'correct' || drillState === 'revealed') return false;
    const chess = new Chess(activeCard.promptFen);
    let played;
    try {
      played = chess.move(move);
    } catch {
      return false;
    }
    if (!played) return false;

    if (played.san === activeCard.expectedSan) {
      setDrillState('correct');
      setWrongMoveSan(null);
      const q = mistakeOnCard || hintLevel > 0 ? 3 : 5;
      const updated = reviewCardSm2(activeCard, q);
      onCardReviewed(updated, !mistakeOnCard);
      return true;
    } else {
      setWrongMoveSan(played.san);
      setMistakeOnCard(true);
      setDrillState('wrong');
      return false;
    }
  };

  const handleGradeAndNext = (quality: 1 | 3 | 4 | 5) => {
    if (!activeCard) return;
    if (drillState !== 'correct') {
      const updated = reviewCardSm2(activeCard, quality);
      onCardReviewed(updated, quality >= 3);
    }
    setCursorIndex((i) => i + 1);
    setDrillState('prompt');
    setWrongMoveSan(null);
    setHintLevel(0);
    setMistakeOnCard(false);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(320px,520px)_1fr] gap-5 items-start">
      {/* Left: Interactive Training Board */}
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg p-3 sm:p-4 space-y-3">
        {activeCard ? (
          <>
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[var(--text-primary)] truncate">
                {isAr ? activeCard.openingNameAr : activeCard.openingName}
              </span>
              <span className="px-2 py-0.5 rounded bg-[var(--accent-gold-soft)] text-[var(--accent-gold)] font-medium shrink-0">
                {repertoire.side === 'w'
                  ? isAr
                    ? 'دورك: الأبيض'
                    : 'Your turn: White'
                  : isAr
                    ? 'دورك: الأسود'
                    : 'Your turn: Black'}
              </span>
            </div>

            <ChessBoard
              fen={
                drillState === 'correct' || drillState === 'revealed'
                  ? (() => {
                      const c = new Chess(activeCard.promptFen);
                      c.move(activeCard.expectedSan);
                      return c.fen();
                    })()
                  : activeCard.promptFen
              }
              orientation={repertoire.side}
              themeId={boardTheme}
              showEvalBar={false}
              interactive={drillState === 'prompt' || drillState === 'wrong'}
              onMove={handleMove}
              feedbackArrow={feedbackArrow}
              customSquareStyles={customSquareStyles}
            />

            {/* Feedback Banner */}
            {drillState === 'prompt' && (
              <div className="p-2.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)] flex items-center justify-between gap-2">
                <span>
                  {isAr
                    ? 'ما هي النقلة الصحيحة في مرجعك من هذا الموقف؟'
                    : 'Play the repertoire move from this position.'}
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setHintLevel((h) => (h < 2 ? ((h + 1) as 0 | 1 | 2) : 2))}
                    className="px-2.5 py-1 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:bg-[var(--bg-hover)] text-[var(--accent-gold)] font-medium"
                  >
                    {hintLevel === 0
                      ? isAr
                        ? 'تلميح قطعة'
                        : 'Hint'
                      : isAr
                        ? 'إظهار السهم'
                        : 'Arrow'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDrillState('revealed')}
                    className="px-2.5 py-1 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] flex items-center gap-1"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    {isAr ? 'الإجابة' : 'Reveal'}
                  </button>
                </div>
              </div>
            )}

            {drillState === 'wrong' && (
              <div className="p-2.5 rounded-md bg-[var(--accent-danger-soft)] border border-[var(--accent-danger)]/40 text-xs flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-[var(--accent-danger)] font-medium">
                  <XCircle className="w-4 h-4 shrink-0" />
                  {isAr
                    ? `النقلة ${wrongMoveSan} غير مطابقة للمرجع. حاول مجدداً أو اطلب تلميحاً.`
                    : `${wrongMoveSan} is not the repertoire move. Try again or take a hint.`}
                </span>
                <button
                  type="button"
                  onClick={() => setDrillState('revealed')}
                  className="px-2.5 py-1 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-primary)] font-medium shrink-0"
                >
                  {isAr ? 'أظهر الحل' : 'Show solution'}
                </button>
              </div>
            )}

            {(drillState === 'correct' || drillState === 'revealed') && (
              <div className="space-y-2.5">
                <div
                  className={`p-2.5 rounded-md border text-xs flex items-center justify-between ${
                    drillState === 'correct'
                      ? 'bg-[var(--accent-primary-soft)] border-[var(--accent-primary)]/40 text-[var(--accent-primary)]'
                      : 'bg-[var(--accent-gold-soft)] border-[var(--accent-gold)]/40 text-[var(--accent-gold)]'
                  }`}
                >
                  <span className="flex items-center gap-1.5 font-semibold">
                    {drillState === 'correct' ? (
                      <CheckCircle2 className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                    {drillState === 'correct'
                      ? isAr
                        ? `أحسنت! النقلة الصحيحة هي ${activeCard.expectedSan}`
                        : `Correct! ${activeCard.expectedSan}`
                      : isAr
                        ? `النقلة المطلوبة هي ${activeCard.expectedSan}`
                        : `Expected move: ${activeCard.expectedSan}`}
                  </span>
                  <span className="font-mono-chess font-bold">{activeCard.expectedSan}</span>
                </div>

                {/* SM-2 Scheduling buttons */}
                <div className="grid grid-cols-4 gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => handleGradeAndNext(1)}
                    className="py-2 rounded-md bg-[var(--accent-danger-soft)] border border-[var(--accent-danger)]/40 text-[var(--accent-danger)] font-semibold hover:opacity-90"
                  >
                    {isAr ? 'أعد لاحقاً' : 'Again'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleGradeAndNext(3)}
                    className="py-2 rounded-md bg-[var(--accent-gold-soft)] border border-[var(--accent-gold)]/40 text-[var(--accent-gold)] font-semibold hover:opacity-90"
                  >
                    {isAr ? 'صعبة (1ي)' : 'Hard (1d)'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleGradeAndNext(4)}
                    className="py-2 rounded-md bg-[var(--accent-primary-soft)] border border-[var(--accent-primary)]/40 text-[var(--accent-primary)] font-semibold hover:opacity-90"
                  >
                    {isAr ? 'جيدة' : 'Good'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleGradeAndNext(5)}
                    className="py-2 rounded-md bg-[var(--accent-primary)] text-white font-semibold hover:bg-[var(--accent-primary-hover)]"
                  >
                    {isAr ? 'متقنة →' : 'Easy →'}
                  </button>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="py-16 px-4 text-center space-y-3">
            <CheckCircle2 className="w-12 h-12 text-[var(--accent-primary)] mx-auto" />
            <h3 className="text-base font-bold">
              {isAr ? 'أنهيت جميع المراجعات المستحقة اليوم!' : 'All due cards completed!'}
            </h3>
            <p className="text-xs text-[var(--text-muted)] max-w-sm mx-auto">
              {isAr
                ? 'نظام التكرار المتباعد SM-2 سيعرض عليك النقلات عند اقتراب موعد نسيانها. يمكنك أيضاً التدرب الحر على جميع المواقف.'
                : 'SM-2 spaced repetition will re-queue moves before you forget them. You can also drill the full repertoire freely.'}
            </p>
            <button
              type="button"
              onClick={() => {
                setPracticeAllMode(true);
                setCursorIndex(0);
              }}
              className="px-4 py-2 rounded-md bg-[var(--accent-primary)] text-white text-sm font-semibold hover:bg-[var(--accent-primary-hover)]"
            >
              {isAr ? 'تدريب حر على كامل المرجع' : 'Practice Full Repertoire'}
            </button>
          </div>
        )}
      </div>

      {/* Right: SM-2 Mastery Analytics & Controls */}
      <div className="space-y-4">
        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg p-4 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <GraduationCap className="w-5 h-5 text-[var(--accent-primary)]" />
              <h2 className="text-base font-bold">
                {isAr ? 'مدرب الحفظ بالتكرار المتباعد (SM-2)' : 'SM-2 Spaced Repetition Trainer'}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onResetProgress(repertoire.id)}
              title={isAr ? 'إعادة تعيين تقدم هذا المرجع' : 'Reset repertoire drill progress'}
              className="text-xs text-[var(--text-muted)] hover:text-[var(--accent-danger)] flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {isAr ? 'إعادة التعيين' : 'Reset'}
            </button>
          </div>

          {/* Progress Bar */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-[var(--text-secondary)]">
                {isAr ? 'نسبة الإتقان الأولي للمرجع' : 'Repertoire Coverage'}
              </span>
              <span className="font-mono-chess font-bold text-[var(--accent-primary)]">
                {mastery.accuracyPct}% ({mastery.learned}/{mastery.total})
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
              <div
                className="h-full bg-[var(--accent-primary)] transition-all duration-300"
                style={{ width: `${mastery.accuracyPct}%` }}
              />
            </div>
          </div>

          {/* Key Real Session Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
            <div className="p-3 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
              <div className="text-lg font-mono-chess font-bold text-[var(--accent-gold)]">
                {dueQueue.length}
              </div>
              <div className="text-[11px] text-[var(--text-muted)]">
                {isAr ? 'مستحقة الآن' : 'Due Now'}
              </div>
            </div>
            <div className="p-3 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
              <div className="text-lg font-mono-chess font-bold text-[var(--accent-primary)]">
                {mastery.mastered}
              </div>
              <div className="text-[11px] text-[var(--text-muted)]">
                {isAr ? 'مواقف متقنة' : 'Mastered'}
              </div>
            </div>
            <div className="p-3 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
              <div className="text-lg font-mono-chess font-bold text-[var(--text-primary)]">
                {stats.reviewedToday}
              </div>
              <div className="text-[11px] text-[var(--text-muted)]">
                {isAr ? 'راجعت اليوم' : 'Reviewed'}
              </div>
            </div>
            <div className="p-3 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
              <div className="text-lg font-mono-chess font-bold text-[var(--accent-gold)] flex items-center justify-center gap-1">
                <Flame className="w-4 h-4" />
                {stats.streak}
              </div>
              <div className="text-[11px] text-[var(--text-muted)]">
                {isAr ? 'سلسلة متتالية' : 'Streak'}
              </div>
            </div>
          </div>

          {/* Mode switch */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-subtle)]">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setPracticeAllMode(false);
                  setCursorIndex(0);
                }}
                aria-pressed={!practiceAllMode}
                className={`px-3 py-1.5 rounded-md text-xs font-medium border ${
                  !practiceAllMode
                    ? 'bg-[var(--accent-primary)] text-white border-[var(--accent-primary)]'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
                }`}
              >
                {isAr ? `المستحقة (${dueQueue.length})` : `Due Queue (${dueQueue.length})`}
              </button>
              <button
                type="button"
                onClick={() => {
                  setPracticeAllMode(true);
                  setCursorIndex(0);
                }}
                aria-pressed={practiceAllMode}
                className={`px-3 py-1.5 rounded-md text-xs font-medium border ${
                  practiceAllMode
                    ? 'bg-[var(--accent-primary)] text-white border-[var(--accent-primary)]'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
                }`}
              >
                {isAr ? `تدريب حر (${allCards.length})` : `Free Drill (${allCards.length})`}
              </button>
            </div>

            {activeCard && (
              <button
                type="button"
                onClick={() => setCursorIndex((i) => i + 1)}
                className="px-3 py-1.5 rounded-md text-xs bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:bg-[var(--bg-hover)] flex items-center gap-1"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                {isAr ? 'تخطي' : 'Skip'}
              </button>
            )}
          </div>
        </div>

        {/* How SM-2 works note */}
        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg p-4 text-xs text-[var(--text-secondary)] space-y-2">
          <h3 className="font-semibold text-[var(--text-primary)]">
            {isAr ? 'لماذا يتفوق نظام الحفظ هنا على المذاكرة التقليدية؟' : 'How SM-2 builds lasting recall'}
          </h3>
          <ul className="list-disc list-inside space-y-1 text-[var(--text-muted)]">
            <li>
              {isAr
                ? 'كل نقلة من نقلاتك داخل الشجرة تتحول تلقائياً إلى بطاقة اختبار تفاعلية على الرقعة.'
                : 'Every move you play inside your tree automatically becomes an interactive board quiz.'}
            </li>
            <li>
              {isAr
                ? 'النقلات التي تخطئ فيها تُعاد خلال دقائق، بينما النقلات المتقنة تتباعد فترات مراجعتها (1 يوم ← 6 أيام ← أضعاف).'
                : 'Missed moves return within minutes; mastered lines stretch exponentially (1d, 6d, 15d+).'}
            </li>
            <li>
              {isAr
                ? 'جميع نتائج التدريب محفوظة محلياً على جهازك وتعمل دون اتصال بالإنترنت.'
                : 'All drill history persists locally in your browser storage, completely offline.'}
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};
