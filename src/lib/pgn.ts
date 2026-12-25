import type { MoveNode, NagSymbol, Repertoire } from '../types/chess';
import { addMoveToTree, createRootNode } from './tree';

const NAG_TO_PGN: Record<NagSymbol, string> = {
  '!': '$1',
  '?': '$2',
  '!!': '$3',
  '??': '$4',
  '!?': '$5',
  '?!': '$6',
  '=': '$10',
  '∞': '$13',
  '±': '$16',
  '∓': '$17',
  '+−': '$18',
  '−+': '$19',
};

const PGN_TO_NAG: Record<string, NagSymbol> = Object.fromEntries(
  Object.entries(NAG_TO_PGN).map(([k, v]) => [v, k as NagSymbol])
);

function serializeNode(node: MoveNode, isVariationStart: boolean): string {
  const parts: string[] = [];

  if (node.id !== 'root') {
    const movePrefix =
      node.turn === 'w'
        ? `${node.moveNumber}. `
        : isVariationStart
          ? `${node.moveNumber}... `
          : '';
    let token = `${movePrefix}${node.san}`;
    if (node.nag && NAG_TO_PGN[node.nag]) {
      token += ` ${NAG_TO_PGN[node.nag]}`;
    }
    parts.push(token);

    if (node.comment.trim()) {
      const safeComment = node.comment.replace(/[{}]/g, '').trim();
      parts.push(`{ ${safeComment} }`);
    }
  }

  if (node.children.length === 0) return parts.join(' ');

  const [main, ...sidelines] = node.children;
  if (node.id === 'root') {
    parts.push(serializeNode(main, true));
    for (const side of sidelines) {
      parts.push(`(${serializeNode(side, true)})`);
    }
  } else {
    parts.push(serializeNode(main, false));
    for (const side of sidelines) {
      parts.push(`(${serializeNode(side, true)})`);
    }
  }

  return parts.filter(Boolean).join(' ');
}

export function exportRepertoireToPgn(rep: Repertoire): string {
  const headers = [
    `[Event "${rep.name}"]`,
    `[Site "Ruqaa Tree Opening Studio"]`,
    `[Date "${rep.updatedAt.slice(0, 10).replace(/-/g, '.')}"]`,
    `[White "${rep.side === 'w' ? 'Repertoire' : '?'}"]`,
    `[Black "${rep.side === 'b' ? 'Repertoire' : '?'}"]`,
    `[ECO "${rep.eco}"]`,
    `[Result "*"]`,
  ];
  const body = serializeNode(rep.root, true);
  return `${headers.join('\n')}\n\n${body ? `${body} ` : ''}*`;
}

/**
 * Tokenizes PGN movetext supporting nested parentheses, comments, and NAGs.
 */
function tokenizePgn(raw: string): string[] {
  const text = raw
    .replace(/\r/g, '\n')
    .replace(/\[[^\]]*\]/g, ' ') // strip headers
    .replace(/;[^\n]*/g, ' '); // strip line comments

  const tokens: string[] = [];
  let i = 0;
  while (i < text.length) {
    const ch = text[i];
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }
    if (ch === '{') {
      const end = text.indexOf('}', i + 1);
      if (end === -1) {
        tokens.push(text.slice(i));
        break;
      }
      tokens.push(text.slice(i, end + 1));
      i = end + 1;
      continue;
    }
    if (ch === '(' || ch === ')') {
      tokens.push(ch);
      i += 1;
      continue;
    }
    let j = i;
    while (j < text.length && !/[\s(){}]/.test(text[j])) j += 1;
    tokens.push(text.slice(i, j));
    i = j;
  }
  return tokens;
}

export interface PgnImportResult {
  root: MoveNode;
  title?: string;
  eco?: string;
  movesImported: number;
  warnings: string[];
}

export function importPgnToTree(pgn: string, existingRoot?: MoveNode): PgnImportResult {
  const warnings: string[] = [];
  const headerMatches = [...pgn.matchAll(/\[(\w+)\s+"([^"]*)"\]/g)];
  const headers: Record<string, string> = {};
  for (const m of headerMatches) headers[m[1]] = m[2];

  const tokens = tokenizePgn(pgn);
  let root = existingRoot ? existingRoot : createRootNode(headers.FEN);
  let movesImported = 0;

  interface Frame {
    currId: string;
    prevId: string;
  }

  const stack: Frame[] = [{ currId: 'root', prevId: 'root' }];
  let lastMovedNodeId = 'root';

  for (const rawTok of tokens) {
    const frame = stack[stack.length - 1];
    if (!frame) break;

    if (rawTok === '(') {
      // Branch from the position BEFORE the last move played in the parent line
      stack.push({ currId: frame.prevId, prevId: frame.prevId });
      continue;
    }
    if (rawTok === ')') {
      if (stack.length > 1) stack.pop();
      continue;
    }
    if (rawTok.startsWith('{')) {
      const comment = rawTok.replace(/^\{|\}$/g, '').trim();
      if (comment && lastMovedNodeId !== 'root') {
        const update = (n: MoveNode): boolean => {
          if (n.id === lastMovedNodeId) {
            n.comment = n.comment ? `${n.comment} ${comment}` : comment;
            return true;
          }
          return n.children.some(update);
        };
        update(root);
      }
      continue;
    }
    if (rawTok === '*' || rawTok === '1-0' || rawTok === '0-1' || rawTok === '1/2-1/2') {
      continue;
    }
    if (rawTok.startsWith('$')) {
      const nag = PGN_TO_NAG[rawTok];
      if (nag && lastMovedNodeId !== 'root') {
        const update = (n: MoveNode): boolean => {
          if (n.id === lastMovedNodeId) {
            n.nag = nag;
            return true;
          }
          return n.children.some(update);
        };
        update(root);
      }
      continue;
    }
    // Strip move numbers like "1.", "12...", "3.Nf3"
    const cleaned = rawTok.replace(/^\d+\.+/, '').trim();
    if (!cleaned) continue;

    // Detect inline annotation glyphs like "Nf3!" or "e5?!"
    const sanMatch = cleaned.match(/^([A-Za-z0-9=+#-]+)(!!|!\?|\?!|\?\?|!|\?)?$/);
    if (!sanMatch) continue;
    const san = sanMatch[1];
    const inlineNag = sanMatch[2] as NagSymbol | undefined;

    const res = addMoveToTree(root, frame.currId, san, inlineNag ? { nag: inlineNag } : undefined);
    if (!res) {
      warnings.push(`Ignored illegal or unrecognized move: ${rawTok}`);
      continue;
    }
    root = res.root;
    frame.prevId = frame.currId;
    frame.currId = res.nodeId;
    lastMovedNodeId = res.nodeId;
    movesImported += 1;
  }

  return {
    root,
    title: headers.Event && headers.Event !== '?' ? headers.Event : headers.Opening,
    eco: headers.ECO && headers.ECO !== '?' ? headers.ECO : undefined,
    movesImported,
    warnings,
  };
}
