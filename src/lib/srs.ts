import type { Repertoire, SpacedRepetitionCard } from '../types/chess';

const DAY_MS = 24 * 60 * 60 * 1000;

export function makeCardKey(repertoireId: string, nodeId: string): string {
  return `${repertoireId}::${nodeId}`;
}

/**
 * Extracts all positions where it is the repertoire owner's turn to move.
 */
export function buildCardsFromRepertoire(
  rep: Repertoire,
  existingMap: Record<string, SpacedRepetitionCard>
): SpacedRepetitionCard[] {
  const cards: SpacedRepetitionCard[] = [];

  const walk = (node: typeof rep.root, inheritedName: string, inheritedNameAr: string) => {
    const name = node.openingName || inheritedName;
    const nameAr = node.openingNameAr || inheritedNameAr;

    for (const child of node.children) {
      if (child.turn === rep.side) {
        const key = makeCardKey(rep.id, child.id);
        const existing = existingMap[key];
        cards.push(
          existing ?? {
            key,
            repertoireId: rep.id,
            nodeId: child.id,
            promptFen: node.fen,
            expectedSan: child.san,
            expectedUci: child.uci,
            openingName: child.openingName || name,
            openingNameAr: child.openingNameAr || nameAr,
            repetitions: 0,
            easeFactor: 2.5,
            intervalDays: 0,
            dueAt: 0, // immediately due
            lapses: 0,
            correctStreak: 0,
          }
        );
      }
      walk(child, child.openingName || name, child.openingNameAr || nameAr);
    }
  };

  walk(rep.root, rep.name, rep.nameAr);
  return cards;
}

/**
 * SM-2 spaced repetition algorithm.
 * quality: 0 (blackout) .. 5 (instant recall)
 */
export function reviewCardSm2(
  card: SpacedRepetitionCard,
  quality: 0 | 1 | 2 | 3 | 4 | 5,
  now = Date.now()
): SpacedRepetitionCard {
  let { repetitions, easeFactor, intervalDays, lapses, correctStreak } = card;

  if (quality < 3) {
    repetitions = 0;
    intervalDays = 0;
    lapses += 1;
    correctStreak = 0;
    // Re-queue in 2 minutes so the player practices it again shortly
    return {
      ...card,
      repetitions,
      easeFactor: Math.max(1.3, easeFactor - 0.2),
      intervalDays,
      dueAt: now + 2 * 60 * 1000,
      lastReviewedAt: now,
      lapses,
      correctStreak,
    };
  }

  if (repetitions === 0) intervalDays = 1;
  else if (repetitions === 1) intervalDays = 6;
  else intervalDays = Math.round(intervalDays * easeFactor);

  easeFactor = Math.max(
    1.3,
    Number((easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))).toFixed(2))
  );
  repetitions += 1;
  correctStreak += 1;

  return {
    ...card,
    repetitions,
    easeFactor,
    intervalDays,
    dueAt: now + intervalDays * DAY_MS,
    lastReviewedAt: now,
    lapses,
    correctStreak,
  };
}

export function getMasteryStats(cards: SpacedRepetitionCard[], now = Date.now()) {
  const total = cards.length;
  const due = cards.filter((c) => c.dueAt <= now).length;
  const learned = cards.filter((c) => c.repetitions >= 1).length;
  const mastered = cards.filter((c) => c.intervalDays >= 6).length;
  const accuracyPct = total > 0 ? Math.round((learned / total) * 100) : 0;
  return { total, due, learned, mastered, accuracyPct };
}
