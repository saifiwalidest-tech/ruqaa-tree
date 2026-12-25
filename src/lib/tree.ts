import { Chess } from 'chess.js';
import type { BoardArrow, BoardHighlight, Color, MoveNode, NagSymbol } from '../types/chess';

export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

let idCounter = 1;
export function genId(prefix = 'n'): string {
  idCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${idCounter.toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export function fenToEpd(fen: string): string {
  return fen.split(' ').slice(0, 4).join(' ');
}

export function createRootNode(fen = START_FEN): MoveNode {
  return {
    id: 'root',
    san: '',
    uci: '',
    fen,
    epd: fenToEpd(fen),
    ply: 0,
    turn: 'b',
    moveNumber: 0,
    comment: '',
    arrows: [],
    highlights: [],
    children: [],
    parentId: null,
  };
}

export function cloneTree(node: MoveNode): MoveNode {
  return {
    ...node,
    arrows: node.arrows.map((a) => ({ ...a })),
    highlights: node.highlights.map((h) => ({ ...h })),
    stats: node.stats ? { ...node.stats } : undefined,
    children: node.children.map(cloneTree),
  };
}

export function findNodeById(root: MoveNode, id: string): MoveNode | null {
  if (root.id === id) return root;
  for (const child of root.children) {
    const found = findNodeById(child, id);
    if (found) return found;
  }
  return null;
}

export function getPathToNode(root: MoveNode, targetId: string): MoveNode[] {
  const path: MoveNode[] = [];
  const dfs = (curr: MoveNode): boolean => {
    path.push(curr);
    if (curr.id === targetId) return true;
    for (const child of curr.children) {
      if (dfs(child)) return true;
    }
    path.pop();
    return false;
  };
  return dfs(root) ? path : [root];
}

export function countNodes(root: MoveNode): number {
  let count = 0;
  const walk = (n: MoveNode) => {
    if (n.id !== 'root') count += 1;
    n.children.forEach(walk);
  };
  walk(root);
  return count;
}

export function getMaxDepth(root: MoveNode): number {
  if (root.children.length === 0) return root.ply;
  return Math.max(...root.children.map(getMaxDepth));
}

export function collectTranspositions(root: MoveNode): Map<string, MoveNode[]> {
  const byEpd = new Map<string, MoveNode[]>();
  const walk = (n: MoveNode) => {
    const arr = byEpd.get(n.epd) ?? [];
    arr.push(n);
    byEpd.set(n.epd, arr);
    n.children.forEach(walk);
  };
  walk(root);
  const transpositions = new Map<string, MoveNode[]>();
  for (const [epd, nodes] of byEpd.entries()) {
    if (nodes.length > 1) transpositions.set(epd, nodes);
  }
  return transpositions;
}

/**
 * Adds a legal move under parentId. If the SAN already exists as a child,
 * returns the existing child node ID without duplicating.
 */
export function addMoveToTree(
  root: MoveNode,
  parentId: string,
  moveInput: string | { from: string; to: string; promotion?: string },
  meta?: Partial<Pick<MoveNode, 'comment' | 'nag' | 'evalCp' | 'stats' | 'eco' | 'openingName' | 'openingNameAr'>>
): { root: MoveNode; nodeId: string } | null {
  const nextRoot = cloneTree(root);
  const parent = findNodeById(nextRoot, parentId);
  if (!parent) return null;

  const chess = new Chess(parent.fen);
  let played;
  try {
    played = chess.move(moveInput);
  } catch {
    return null;
  }
  if (!played) return null;

  const existing = parent.children.find((c) => c.san === played.san);
  if (existing) {
    if (meta) {
      if (meta.comment && !existing.comment) existing.comment = meta.comment;
      if (meta.nag && !existing.nag) existing.nag = meta.nag;
      if (typeof meta.evalCp === 'number' && typeof existing.evalCp !== 'number') existing.evalCp = meta.evalCp;
      if (meta.stats && !existing.stats) existing.stats = meta.stats;
      if (meta.eco && !existing.eco) existing.eco = meta.eco;
      if (meta.openingName && !existing.openingName) existing.openingName = meta.openingName;
      if (meta.openingNameAr && !existing.openingNameAr) existing.openingNameAr = meta.openingNameAr;
    }
    return { root: nextRoot, nodeId: existing.id };
  }

  const nextFen = chess.fen();
  const moveTurn: Color = played.color === 'w' ? 'w' : 'b';
  const ply = parent.ply + 1;
  const moveNumber = Math.floor((ply + 1) / 2);

  const child: MoveNode = {
    id: genId('m'),
    san: played.san,
    uci: `${played.from}${played.to}${played.promotion ?? ''}`,
    fen: nextFen,
    epd: fenToEpd(nextFen),
    ply,
    turn: moveTurn,
    moveNumber,
    comment: meta?.comment ?? '',
    nag: meta?.nag,
    evalCp: meta?.evalCp,
    isMainline: parent.children.length === 0,
    arrows: [],
    highlights: [],
    stats: meta?.stats,
    eco: meta?.eco,
    openingName: meta?.openingName,
    openingNameAr: meta?.openingNameAr,
    children: [],
    parentId: parent.id,
  };

  parent.children.push(child);
  return { root: nextRoot, nodeId: child.id };
}

/**
 * Adds a full sequence of SAN moves starting at root (or parentId), attaching metadata to the last move.
 */
export function addLineToTree(
  root: MoveNode,
  sans: string[],
  finalMeta?: Partial<Pick<MoveNode, 'comment' | 'nag' | 'evalCp' | 'stats' | 'eco' | 'openingName' | 'openingNameAr'>>,
  startParentId = 'root'
): { root: MoveNode; lastNodeId: string } {
  let currRoot = root;
  let currId = startParentId;
  for (let i = 0; i < sans.length; i += 1) {
    const isLast = i === sans.length - 1;
    const res = addMoveToTree(currRoot, currId, sans[i], isLast ? finalMeta : undefined);
    if (!res) break;
    currRoot = res.root;
    currId = res.nodeId;
  }
  return { root: currRoot, lastNodeId: currId };
}

export function updateNode(
  root: MoveNode,
  nodeId: string,
  updater: (node: MoveNode) => void
): MoveNode {
  const nextRoot = cloneTree(root);
  const target = findNodeById(nextRoot, nodeId);
  if (target) updater(target);
  return nextRoot;
}

export function deleteNodeFromTree(root: MoveNode, nodeId: string): { root: MoveNode; fallbackId: string } {
  if (nodeId === 'root') return { root, fallbackId: 'root' };
  const nextRoot = cloneTree(root);
  let fallbackId = 'root';

  const walk = (node: MoveNode): boolean => {
    const idx = node.children.findIndex((c) => c.id === nodeId);
    if (idx !== -1) {
      node.children.splice(idx, 1);
      fallbackId = node.id;
      return true;
    }
    for (const child of node.children) {
      if (walk(child)) return true;
    }
    return false;
  };

  walk(nextRoot);
  return { root: nextRoot, fallbackId };
}

/**
 * Promotes a variation one step up (or all the way to mainline) like ChessBase.
 */
export function promoteNode(root: MoveNode, nodeId: string, toTop = true): MoveNode {
  if (nodeId === 'root') return root;
  const nextRoot = cloneTree(root);

  const walk = (node: MoveNode): boolean => {
    const idx = node.children.findIndex((c) => c.id === nodeId);
    if (idx > 0) {
      const [item] = node.children.splice(idx, 1);
      if (toTop) {
        node.children.unshift(item);
      } else {
        node.children.splice(idx - 1, 0, item);
      }
      return true;
    }
    if (idx === 0) return true;
    for (const child of node.children) {
      if (walk(child)) return true;
    }
    return false;
  };

  walk(nextRoot);
  return nextRoot;
}

export function toggleArrow(root: MoveNode, nodeId: string, arrow: BoardArrow): MoveNode {
  return updateNode(root, nodeId, (node) => {
    const idx = node.arrows.findIndex((a) => a.from === arrow.from && a.to === arrow.to);
    if (idx !== -1) {
      if (node.arrows[idx].color === arrow.color) {
        node.arrows.splice(idx, 1);
      } else {
        node.arrows[idx] = arrow;
      }
    } else {
      node.arrows.push(arrow);
    }
  });
}

export function toggleHighlight(root: MoveNode, nodeId: string, highlight: BoardHighlight): MoveNode {
  return updateNode(root, nodeId, (node) => {
    const idx = node.highlights.findIndex((h) => h.square === highlight.square);
    if (idx !== -1) {
      if (node.highlights[idx].color === highlight.color) {
        node.highlights.splice(idx, 1);
      } else {
        node.highlights[idx] = highlight;
      }
    } else {
      node.highlights.push(highlight);
    }
  });
}

export function clearDrawings(root: MoveNode, nodeId: string): MoveNode {
  return updateNode(root, nodeId, (node) => {
    node.arrows = [];
    node.highlights = [];
  });
}

export function setNag(root: MoveNode, nodeId: string, nag?: NagSymbol): MoveNode {
  return updateNode(root, nodeId, (node) => {
    node.nag = node.nag === nag ? undefined : nag;
  });
}

export function formatEval(cp?: number): string {
  if (typeof cp !== 'number') return '0.0';
  if (Math.abs(cp) >= 9000) return cp > 0 ? '+M' : '-M';
  const val = cp / 100;
  return `${val >= 0 ? '+' : ''}${val.toFixed(1)}`;
}

/** Converts centipawns to White bar percentage [5..95] using smooth tanh curve */
export function evalToPercent(cp?: number): number {
  if (typeof cp !== 'number') return 50;
  const clamped = Math.max(-1000, Math.min(1000, cp));
  return 50 + 45 * Math.tanh(clamped / 380);
}

/** Builds a flat list of all FEN positions inside a tree for lookup/transpositions */
export function findByEpd(root: MoveNode, epd: string): MoveNode[] {
  const results: MoveNode[] = [];
  const walk = (n: MoveNode) => {
    if (n.epd === epd) results.push(n);
    n.children.forEach(walk);
  };
  walk(root);
  return results;
}
