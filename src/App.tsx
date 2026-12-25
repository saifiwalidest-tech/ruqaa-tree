import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookMarked,
  Check,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Copy,
  FileCode2,
  FlipVertical2,
  GraduationCap,
  LayoutGrid,
  Moon,
  Network,
  Palette,
  Sun,
} from 'lucide-react';
import type {
  BoardArrow,
  BoardHighlight,
  BoardThemeId,
  Color,
  EcoEntry,
  Language,
  NagSymbol,
  Repertoire,
  SpacedRepetitionCard,
  TrainerSessionStats,
  WorkspaceTab,
} from './types/chess';
import { STARTER_REPERTOIRES } from './data/repertoires';
import {
  addLineToTree,
  addMoveToTree,
  clearDrawings,
  collectTranspositions,
  countNodes,
  createRootNode,
  deleteNodeFromTree,
  findNodeById,
  genId,
  getPathToNode,
  promoteNode,
  setNag,
  toggleArrow,
  toggleHighlight,
  updateNode,
} from './lib/tree';
import { importPgnToTree } from './lib/pgn';
import { buildCardsFromRepertoire } from './lib/srs';
import { BOARD_THEMES } from './lib/themes';
import { ChessBoard } from './components/ChessBoard';
import { CandidatesPanel } from './components/CandidatesPanel';
import { NotationPane } from './components/NotationPane';
import { VisualTreeView } from './components/VisualTreeView';
import { TrainerView } from './components/TrainerView';
import { EcoDatabaseView } from './components/EcoDatabaseView';
import { PgnManagerView } from './components/PgnManagerView';

const STORAGE_KEYS = {
  repertoires: 'ruqaa_tree_repertoires_v1',
  cards: 'ruqaa_tree_srs_cards_v1',
  stats: 'ruqaa_tree_stats_v1',
  prefs: 'ruqaa_tree_prefs_v1',
};

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [repertoires, setRepertoires] = useState<Repertoire[]>(() =>
    loadJson(STORAGE_KEYS.repertoires, STARTER_REPERTOIRES)
  );
  const [activeRepId, setActiveRepId] = useState<string>(() => {
    const loaded = loadJson<Repertoire[]>(STORAGE_KEYS.repertoires, STARTER_REPERTOIRES);
    return loaded[0]?.id ?? STARTER_REPERTOIRES[0].id;
  });
  const [cardsMap, setCardsMap] = useState<Record<string, SpacedRepetitionCard>>(() =>
    loadJson(STORAGE_KEYS.cards, {})
  );
  const [trainerStats, setTrainerStats] = useState<TrainerSessionStats>(() =>
    loadJson(STORAGE_KEYS.stats, {
      reviewedToday: 0,
      correctToday: 0,
      incorrectToday: 0,
      streak: 0,
      bestStreak: 0,
    })
  );

  const initialPrefs = loadJson<{ theme: 'dark' | 'light'; boardTheme: BoardThemeId; lang: Language }>(
    STORAGE_KEYS.prefs,
    { theme: 'dark', boardTheme: 'felt', lang: 'ar' }
  );

  const [theme, setTheme] = useState<'dark' | 'light'>(initialPrefs.theme);
  const [boardTheme, setBoardTheme] = useState<BoardThemeId>(initialPrefs.boardTheme);
  const [lang, setLang] = useState<Language>(initialPrefs.lang);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('studio');
  const [activeNodeId, setActiveNodeId] = useState<string>('root');
  const [orientation, setOrientation] = useState<Color>('w');
  const [fenCopied, setFenCopied] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const isAr = lang === 'ar';

  const activeRepertoire = useMemo(
    () => repertoires.find((r) => r.id === activeRepId) ?? repertoires[0],
    [repertoires, activeRepId]
  );

  const activeNode = useMemo(
    () => findNodeById(activeRepertoire.root, activeNodeId) ?? activeRepertoire.root,
    [activeRepertoire, activeNodeId]
  );

  const transpositions = useMemo(
    () => collectTranspositions(activeRepertoire.root),
    [activeRepertoire.root]
  );

  const pathNodes = useMemo(
    () => getPathToNode(activeRepertoire.root, activeNode.id),
    [activeRepertoire.root, activeNode.id]
  );

  const activeOpeningLabel = useMemo(() => {
    for (let i = pathNodes.length - 1; i >= 0; i -= 1) {
      const n = pathNodes[i];
      if (n.openingNameAr || n.openingName) {
        return {
          eco: n.eco || activeRepertoire.eco,
          title: isAr ? n.openingNameAr || n.openingName : n.openingName || n.openingNameAr,
        };
      }
    }
    return {
      eco: activeRepertoire.eco,
      title: isAr ? activeRepertoire.nameAr : activeRepertoire.name,
    };
  }, [pathNodes, activeRepertoire, isAr]);

  const dueCount = useMemo(() => {
    const now = Date.now();
    return buildCardsFromRepertoire(activeRepertoire, cardsMap).filter((c) => c.dueAt <= now).length;
  }, [activeRepertoire, cardsMap]);

  // Persist changes
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.repertoires, JSON.stringify(repertoires));
    } catch {
      // ignore quota error
    }
  }, [repertoires]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.cards, JSON.stringify(cardsMap));
    } catch {
      // ignore
    }
  }, [cardsMap]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.stats, JSON.stringify(trainerStats));
    } catch {
      // ignore
    }
  }, [trainerStats]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.setAttribute('lang', lang);
    document.documentElement.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
    try {
      localStorage.setItem(STORAGE_KEYS.prefs, JSON.stringify({ theme, boardTheme, lang }));
    } catch {
      // ignore
    }
  }, [theme, boardTheme, lang]);

  // Sync orientation when changing repertoire
  useEffect(() => {
    setOrientation(activeRepertoire.side);
    setActiveNodeId('root');
  }, [activeRepId]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  }, []);

  const updateActiveRoot = useCallback(
    (updater: (root: Repertoire['root']) => Repertoire['root']) => {
      setRepertoires((prev) =>
        prev.map((rep) =>
          rep.id === activeRepertoire.id
            ? { ...rep, root: updater(rep.root), updatedAt: new Date().toISOString() }
            : rep
        )
      );
    },
    [activeRepertoire.id]
  );

  // Navigation helpers
  const goToStart = useCallback(() => setActiveNodeId('root'), []);
  const goBack = useCallback(() => {
    if (activeNode.parentId) setActiveNodeId(activeNode.parentId);
  }, [activeNode.parentId]);
  const goForward = useCallback(() => {
    if (activeNode.children[0]) setActiveNodeId(activeNode.children[0].id);
  }, [activeNode.children]);
  const goToEnd = useCallback(() => {
    let curr = activeNode;
    while (curr.children[0]) curr = curr.children[0];
    setActiveNodeId(curr.id);
  }, [activeNode]);

  // Keyboard shortcuts inside Studio
  useEffect(() => {
    if (activeTab !== 'studio') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (isAr) goBack();
        else goForward();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (isAr) goForward();
        else goBack();
      } else if (e.key === 'Home') {
        e.preventDefault();
        goToStart();
      } else if (e.key === 'End') {
        e.preventDefault();
        goToEnd();
      } else if (e.key.toLowerCase() === 'f') {
        setOrientation((o) => (o === 'w' ? 'b' : 'w'));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTab, isAr, goBack, goForward, goToStart, goToEnd]);

  // Board actions
  const handleBoardMove = (move: { from: string; to: string; promotion?: string }): boolean => {
    const res = addMoveToTree(activeRepertoire.root, activeNode.id, move);
    if (!res) return false;
    updateActiveRoot(() => res.root);
    setActiveNodeId(res.nodeId);
    return true;
  };

  const handleToggleArrow = (arrow: BoardArrow) => {
    updateActiveRoot((r) => toggleArrow(r, activeNode.id, arrow));
  };

  const handleToggleHighlight = (highlight: BoardHighlight) => {
    updateActiveRoot((r) => toggleHighlight(r, activeNode.id, highlight));
  };

  const handleCopyFen = async () => {
    try {
      await navigator.clipboard.writeText(activeNode.fen);
      setFenCopied(true);
      setTimeout(() => setFenCopied(false), 1600);
    } catch {
      setFenCopied(false);
    }
  };

  // Database actions
  const handleAddEcoLineToActive = (entry: EcoEntry) => {
    const res = addLineToTree(activeRepertoire.root, entry.moves, {
      eco: entry.eco,
      openingName: entry.name,
      openingNameAr: entry.nameAr,
      comment: entry.summaryAr,
      evalCp: entry.evalCp,
      stats: entry.stats,
    });
    updateActiveRoot(() => res.root);
    setActiveNodeId(res.lastNodeId);
    setActiveTab('studio');
    showToast(isAr ? `تم دمج "${entry.nameAr}" في المرجع النشط` : `Merged "${entry.name}" into repertoire`);
  };

  const handleCreateRepFromEco = (entry: EcoEntry) => {
    const now = new Date().toISOString();
    const res = addLineToTree(createRootNode(), entry.moves, {
      eco: entry.eco,
      openingName: entry.name,
      openingNameAr: entry.nameAr,
      comment: entry.summaryAr,
      evalCp: entry.evalCp,
      stats: entry.stats,
    });
    const newRep: Repertoire = {
      id: genId('rep'),
      name: entry.name,
      nameAr: entry.nameAr,
      description: entry.summaryEn,
      descriptionAr: entry.summaryAr,
      side: entry.side === 'b' ? 'b' : 'w',
      eco: entry.eco,
      createdAt: now,
      updatedAt: now,
      root: res.root,
      tags: [entry.eco],
    };
    setRepertoires((prev) => [...prev, newRep]);
    setActiveRepId(newRep.id);
    setActiveNodeId(res.lastNodeId);
    setActiveTab('studio');
    showToast(isAr ? `تم إنشاء مرجع "${entry.nameAr}"` : `Created repertoire "${entry.name}"`);
  };

  // PGN Manager actions
  const handleCreateRepertoire = (nameAr: string, side: Color, eco: string) => {
    const now = new Date().toISOString();
    const rep: Repertoire = {
      id: genId('rep'),
      name: nameAr,
      nameAr,
      description: '',
      descriptionAr: '',
      side,
      eco,
      createdAt: now,
      updatedAt: now,
      root: createRootNode(),
      tags: [eco],
    };
    setRepertoires((prev) => [...prev, rep]);
    setActiveRepId(rep.id);
    setActiveNodeId('root');
    setActiveTab('studio');
    showToast(isAr ? `تم إنشاء المرجع "${nameAr}"` : `Created "${nameAr}"`);
  };

  const handleDeleteRepertoire = (id: string) => {
    if (repertoires.length <= 1) return;
    const remaining = repertoires.filter((r) => r.id !== id);
    setRepertoires(remaining);
    if (activeRepId === id) {
      setActiveRepId(remaining[0].id);
      setActiveNodeId('root');
    }
    showToast(isAr ? 'تم حذف المرجع' : 'Repertoire deleted');
  };

  const handleImportPgn = (pgn: string) => {
    const res = importPgnToTree(pgn, activeRepertoire.root);
    if (res.movesImported > 0) {
      updateActiveRoot(() => res.root);
      showToast(
        isAr
          ? `تم استيراد ${res.movesImported} نقلة إلى الشجرة`
          : `Imported ${res.movesImported} moves into tree`
      );
    }
    return { movesImported: res.movesImported, warnings: res.warnings };
  };

  // Trainer callbacks
  const handleCardReviewed = (updated: SpacedRepetitionCard, wasCorrect: boolean) => {
    setCardsMap((prev) => ({ ...prev, [updated.key]: updated }));
    setTrainerStats((prev) => {
      const nextStreak = wasCorrect ? prev.streak + 1 : 0;
      return {
        reviewedToday: prev.reviewedToday + 1,
        correctToday: prev.correctToday + (wasCorrect ? 1 : 0),
        incorrectToday: prev.incorrectToday + (wasCorrect ? 0 : 1),
        streak: nextStreak,
        bestStreak: Math.max(prev.bestStreak, nextStreak),
      };
    });
  };

  const handleResetProgress = (repertoireId: string) => {
    setCardsMap((prev) => {
      const next = { ...prev };
      for (const k of Object.keys(next)) {
        if (k.startsWith(`${repertoireId}::`)) delete next[k];
      }
      return next;
    });
    showToast(isAr ? 'تمت إعادة تعيين تقدم التدريب لهذا المرجع' : 'Drill progress reset');
  };

  const cycleBoardTheme = () => {
    const order: BoardThemeId[] = ['felt', 'walnut', 'slate', 'cobalt'];
    const idx = order.indexOf(boardTheme);
    setBoardTheme(order[(idx + 1) % order.length]);
  };

  const navItems: Array<{ id: WorkspaceTab; labelAr: string; labelEn: string; icon: React.ReactNode; badge?: number }> = [
    { id: 'studio', labelAr: 'الاستوديو', labelEn: 'Studio', icon: <LayoutGrid className="w-4 h-4" /> },
    { id: 'tree', labelAr: 'شجرة النقلات', labelEn: 'Opening Tree', icon: <Network className="w-4 h-4" /> },
    {
      id: 'trainer',
      labelAr: 'التدريب والحفظ',
      labelEn: 'Drill Trainer',
      icon: <GraduationCap className="w-4 h-4" />,
      badge: dueCount,
    },
    { id: 'database', labelAr: 'موسوعة ECO', labelEn: 'ECO Book', icon: <BookMarked className="w-4 h-4" /> },
    { id: 'pgn', labelAr: 'المراجع و PGN', labelEn: 'PGN & Library', icon: <FileCode2 className="w-4 h-4" /> },
  ];

  const totalMoves = useMemo(() => countNodes(activeRepertoire.root), [activeRepertoire.root]);

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Top Navigation Shell */}
      <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div className="max-w-[1440px] mx-auto px-3 sm:px-4 h-14 flex items-center justify-between gap-3">
          {/* Brand + Active Repertoire Picker */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex items-center gap-2 shrink-0">
              <div
                className="w-8 h-8 rounded-md flex items-center justify-center border border-[var(--accent-primary)]/40"
                style={{ background: 'var(--accent-primary-soft)' }}
                aria-hidden="true"
              >
                <span className="text-[var(--accent-primary)] font-display font-bold text-lg leading-none">
                  ر
                </span>
              </div>
              <div className="leading-tight hidden sm:block">
                <h1 className="font-display font-bold text-base text-[var(--text-primary)] leading-none">
                  {isAr ? 'رُقعة' : 'Ruqaa Tree'}
                </h1>
                <span className="text-[10px] text-[var(--text-muted)]">
                  {isAr ? 'استوديو افتتاحيات الشطرنج' : 'Opening Studio'}
                </span>
              </div>
            </div>

            <select
              value={activeRepertoire.id}
              onChange={(e) => setActiveRepId(e.target.value)}
              aria-label={isAr ? 'اختر المرجع' : 'Select repertoire'}
              className="h-8 max-w-[190px] sm:max-w-[240px] rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-2 text-xs font-medium text-[var(--text-primary)] truncate"
            >
              {repertoires.map((rep) => (
                <option key={rep.id} value={rep.id}>
                  {rep.side === 'w' ? '♔ ' : '♚ '}
                  {isAr ? rep.nameAr : rep.name}
                </option>
              ))}
            </select>
          </div>

          {/* Center Tabs */}
          <nav className="hidden lg:flex items-center gap-1" aria-label={isAr ? 'أقسام المنصة' : 'Workspace navigation'}>
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`h-9 px-3 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors ${
                    active
                      ? 'bg-[var(--accent-primary)] text-white'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {item.icon}
                  <span>{isAr ? item.labelAr : item.labelEn}</span>
                  {typeof item.badge === 'number' && item.badge > 0 && (
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono-chess font-bold leading-none ${
                        active ? 'bg-white/25 text-white' : 'bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Utilities */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={cycleBoardTheme}
              title={
                isAr
                  ? `لون الرقعة: ${BOARD_THEMES[boardTheme].labelAr}`
                  : `Board: ${BOARD_THEMES[boardTheme].labelEn}`
              }
              aria-label={isAr ? 'تغيير لون الرقعة' : 'Cycle board theme'}
              className="h-8 px-2 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:bg-[var(--bg-hover)] flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)]"
            >
              <Palette className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">
                {isAr ? BOARD_THEMES[boardTheme].labelAr : BOARD_THEMES[boardTheme].labelEn}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setLang((l) => (l === 'ar' ? 'en' : 'ar'))}
              title={isAr ? 'Switch to English' : 'التبديل للعربية'}
              aria-label={isAr ? 'تبديل اللغة' : 'Toggle language'}
              className="h-8 px-2.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:bg-[var(--bg-hover)] text-[11px] font-mono-chess font-bold text-[var(--text-primary)]"
            >
              {isAr ? 'EN' : 'ع'}
            </button>

            <button
              type="button"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              title={isAr ? 'تبديل الوضع الداكن/الفاتح' : 'Toggle dark/light theme'}
              aria-label={isAr ? 'تبديل المظهر' : 'Toggle theme'}
              className="h-8 w-8 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:bg-[var(--bg-hover)] flex items-center justify-center text-[var(--text-primary)]"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile/Tablet Navigation Strip */}
        <div className="flex lg:hidden overflow-x-auto border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 gap-1">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`shrink-0 px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 ${
                  active
                    ? 'bg-[var(--accent-primary)] text-white'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                }`}
              >
                {item.icon}
                <span>{isAr ? item.labelAr : item.labelEn}</span>
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span className="px-1.5 rounded-full text-[10px] font-mono-chess bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto p-3 sm:p-4">
        {activeTab === 'studio' && (
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(320px,540px)_1fr] gap-4 items-start">
            {/* Left Column: Board + Controls */}
            <section className="space-y-3" aria-label={isAr ? 'رقعة الشطرنج' : 'Chessboard'}>
              {/* Opening Title Bar */}
              <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-mono-chess text-[11px] font-bold px-1.5 py-0.5 rounded bg-[var(--accent-gold-soft)] text-[var(--accent-gold)] shrink-0">
                    {activeOpeningLabel.eco}
                  </span>
                  <span className="text-sm font-semibold truncate text-[var(--text-primary)]">
                    {activeOpeningLabel.title}
                  </span>
                </div>
                <span className="text-[11px] font-mono-chess text-[var(--text-muted)] shrink-0">
                  {totalMoves} {isAr ? 'نقلة' : 'ply'}
                </span>
              </div>

              <ChessBoard
                fen={activeNode.fen}
                orientation={orientation}
                themeId={boardTheme}
                lastMoveUci={activeNode.uci}
                arrows={activeNode.arrows}
                highlights={activeNode.highlights}
                evalCp={activeNode.evalCp}
                onMove={handleBoardMove}
                onToggleArrow={handleToggleArrow}
                onToggleHighlight={handleToggleHighlight}
              />

              {/* Transport Controls */}
              <div className="flex flex-wrap items-center justify-between gap-2 px-2 py-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                <div className="flex items-center gap-1" dir="ltr">
                  <button
                    type="button"
                    onClick={goToStart}
                    disabled={activeNode.id === 'root'}
                    aria-label={isAr ? 'البداية' : 'Start'}
                    className="p-2 rounded hover:bg-[var(--bg-hover)] disabled:opacity-35"
                  >
                    <ChevronsLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={goBack}
                    disabled={!activeNode.parentId}
                    aria-label={isAr ? 'السابق' : 'Back'}
                    className="p-2 rounded hover:bg-[var(--bg-hover)] disabled:opacity-35"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={goForward}
                    disabled={activeNode.children.length === 0}
                    aria-label={isAr ? 'التالي' : 'Forward'}
                    className="p-2 rounded hover:bg-[var(--bg-hover)] disabled:opacity-35"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={goToEnd}
                    disabled={activeNode.children.length === 0}
                    aria-label={isAr ? 'النهاية' : 'End'}
                    className="p-2 rounded hover:bg-[var(--bg-hover)] disabled:opacity-35"
                  >
                    <ChevronsRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setOrientation((o) => (o === 'w' ? 'b' : 'w'))}
                    className="px-2.5 py-1.5 rounded text-xs bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:bg-[var(--bg-hover)] flex items-center gap-1"
                  >
                    <FlipVertical2 className="w-3.5 h-3.5" />
                    <span>{isAr ? 'قلب' : 'Flip'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyFen}
                    className="px-2.5 py-1.5 rounded text-xs bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:bg-[var(--bg-hover)] flex items-center gap-1 font-mono-chess"
                  >
                    {fenCopied ? <Check className="w-3.5 h-3.5 text-[var(--accent-primary)]" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{fenCopied ? (isAr ? 'تم النسخ' : 'Copied') : 'FEN'}</span>
                  </button>
                </div>
              </div>

              {/* Subtle tip for ChessBase right-click drawing */}
              <p className="text-[11px] text-[var(--text-muted)] px-1">
                {isAr
                  ? 'اختصار: زر الفأرة الأيمن لتظليل مربع أو رسم سهم (Shift أصفر، Alt أحمر، Ctrl أزرق). مفاتيح الأسهم للتنقل.'
                  : 'Tip: Right-click drag to draw arrows or highlight squares (Shift=amber, Alt=red, Ctrl=blue). Use arrow keys to navigate.'}
              </p>
            </section>

            {/* Right Column: Candidates Table + Notation & Annotations */}
            <section className="flex flex-col gap-4 min-h-[540px]">
              <CandidatesPanel
                activeNode={activeNode}
                lang={lang}
                onSelectChild={(id) => setActiveNodeId(id)}
              />

              <div className="flex-1 min-h-[300px]">
                <NotationPane
                  root={activeRepertoire.root}
                  activeNode={activeNode}
                  transpositions={transpositions}
                  lang={lang}
                  onSelectNode={(id) => setActiveNodeId(id)}
                  onUpdateComment={(nodeId, comment) =>
                    updateActiveRoot((r) => updateNode(r, nodeId, (n) => { n.comment = comment; }))
                  }
                  onSetNag={(nodeId, nag: NagSymbol) =>
                    updateActiveRoot((r) => setNag(r, nodeId, nag))
                  }
                  onPromote={(nodeId) => {
                    updateActiveRoot((r) => promoteNode(r, nodeId, true));
                    showToast(isAr ? 'تمت ترقية التفريعة إلى الخط الرئيسي' : 'Variation promoted to mainline');
                  }}
                  onDelete={(nodeId) => {
                    const res = deleteNodeFromTree(activeRepertoire.root, nodeId);
                    updateActiveRoot(() => res.root);
                    setActiveNodeId(res.fallbackId);
                    showToast(isAr ? 'تم حذف الفرع' : 'Branch deleted');
                  }}
                  onClearDrawings={(nodeId) =>
                    updateActiveRoot((r) => clearDrawings(r, nodeId))
                  }
                />
              </div>
            </section>
          </div>
        )}

        {activeTab === 'tree' && (
          <VisualTreeView
            root={activeRepertoire.root}
            activeNodeId={activeNode.id}
            lang={lang}
            onJumpToNode={(id) => {
              setActiveNodeId(id);
              setActiveTab('studio');
            }}
          />
        )}

        {activeTab === 'trainer' && (
          <TrainerView
            repertoire={activeRepertoire}
            cardsMap={cardsMap}
            stats={trainerStats}
            boardTheme={boardTheme}
            lang={lang}
            onCardReviewed={handleCardReviewed}
            onResetProgress={handleResetProgress}
          />
        )}

        {activeTab === 'database' && (
          <EcoDatabaseView
            lang={lang}
            onAddLineToActive={handleAddEcoLineToActive}
            onCreateRepertoireFromEntry={handleCreateRepFromEco}
          />
        )}

        {activeTab === 'pgn' && (
          <PgnManagerView
            repertoires={repertoires}
            activeRepertoire={activeRepertoire}
            lang={lang}
            onSelectRepertoire={(id) => {
              setActiveRepId(id);
              setActiveTab('studio');
            }}
            onCreateRepertoire={handleCreateRepertoire}
            onDeleteRepertoire={handleDeleteRepertoire}
            onImportIntoActive={handleImportPgn}
          />
        )}
      </main>

      {/* Toast */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-4 start-4 z-50 px-4 py-2.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--accent-primary)] text-xs font-medium text-[var(--text-primary)] shadow-xl"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
