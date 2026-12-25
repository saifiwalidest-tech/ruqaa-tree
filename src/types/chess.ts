export type Color = 'w' | 'b';

export type NagSymbol = '!' | '!!' | '?' | '??' | '!?' | '?!' | '±' | '∓' | '=' | '∞' | '+−' | '−+';

export type BoardThemeId = 'felt' | 'walnut' | 'slate' | 'cobalt';

export type WorkspaceTab = 'studio' | 'tree' | 'trainer' | 'database' | 'pgn';

export type Language = 'ar' | 'en';

export interface BoardArrow {
  from: string;
  to: string;
  color: 'green' | 'amber' | 'red' | 'blue';
}

export interface BoardHighlight {
  square: string;
  color: 'green' | 'amber' | 'red' | 'blue';
}

export interface MoveNode {
  id: string;
  san: string;
  uci: string;
  fen: string;
  /** Position key without move clocks for transposition detection */
  epd: string;
  ply: number;
  turn: Color; // color that just moved
  moveNumber: number;
  comment: string;
  nag?: NagSymbol;
  evalCp?: number; // centipawns from White's perspective
  isMainline?: boolean;
  arrows: BoardArrow[];
  highlights: BoardHighlight[];
  /** Book statistics for master/club explorer display */
  stats?: {
    games: number;
    whiteWins: number;
    draws: number;
    blackWins: number;
  };
  eco?: string;
  openingName?: string;
  openingNameAr?: string;
  children: MoveNode[];
  parentId: string | null;
}

export interface Repertoire {
  id: string;
  name: string;
  nameAr: string;
  description: string;
  descriptionAr: string;
  side: Color;
  eco: string;
  createdAt: string;
  updatedAt: string;
  root: MoveNode;
  tags: string[];
}

export interface EcoEntry {
  eco: string;
  name: string;
  nameAr: string;
  category: 'open' | 'semi-open' | 'closed' | 'indian' | 'flank';
  categoryAr: string;
  side: 'w' | 'b' | 'both';
  moves: string[];
  summaryAr: string;
  summaryEn: string;
  plansWhiteAr: string[];
  plansBlackAr: string[];
  sharpness: 1 | 2 | 3 | 4 | 5;
  evalCp: number;
  stats: {
    games: number;
    whiteWins: number;
    draws: number;
    blackWins: number;
  };
}

export interface SpacedRepetitionCard {
  /** Key: repertoireId::nodeId */
  key: string;
  repertoireId: string;
  nodeId: string;
  /** FEN BEFORE the expected move */
  promptFen: string;
  expectedSan: string;
  expectedUci: string;
  openingName: string;
  openingNameAr: string;
  /** SM-2 fields */
  repetitions: number;
  easeFactor: number;
  intervalDays: number;
  dueAt: number; // timestamp ms
  lastReviewedAt?: number;
  lapses: number;
  correctStreak: number;
}

export interface TrainerSessionStats {
  reviewedToday: number;
  correctToday: number;
  incorrectToday: number;
  streak: number;
  bestStreak: number;
}
