# Ruqaa Tree (رُقعة) Design System

Derived via `ui-ux-pro-max-skill` (`Card & Board Game` palette + `Arabic Elegant` typography + `Data-Dense Dashboard` layout discipline).

## Design Read
Data-dense chess opening repertoire, branching tree explorer, and spaced-repetition trainer for Arabic and English players, in a felt-green, warm parchment/slate, and brass-gold classic studio aesthetic.
Dial: `ENERGY 2 / RHYTHM 2 / MOTION 1`.

## Core Palette
### Dark Mode (default for extended opening study)
- `--bg-canvas`: `#0F1419`
- `--bg-surface`: `#161E24`
- `--bg-elevated`: `#1E2830`
- `--border-subtle`: `#2A3640`
- `--text-primary`: `#F1F5F2`
- `--text-muted`: `#9FB0A8`
- `--accent-primary`: `#16A34A` (felt green)
- `--accent-primary-hover`: `#15803D`
- `--accent-gold`: `#D97706` (brass accent, reserved for key focus & due drills)
- `--accent-danger`: `#DC2626`

### Light Mode (warm study desk)
- `--bg-canvas`: `#F6F4EE`
- `--bg-surface`: `#FFFFFF`
- `--bg-elevated`: `#EFECE3`
- `--border-subtle`: `#D6D1C4`
- `--text-primary`: `#1B2220`
- `--text-muted`: `#52605A`
- `--accent-primary`: `#15803D`
- `--accent-primary-hover`: `#166534`
- `--accent-gold`: `#B45309`
- `--accent-danger`: `#B91C1C`

## Typography
- Display / Brand / Opening Headers: `'Noto Naskh Arabic', Georgia, serif`
- UI Body / Arabic Plans: `'Noto Sans Arabic', system-ui, sans-serif`
- Chess Notation / SAN / FEN / Eval / Metrics: `'JetBrains Mono', ui-monospace, monospace` (always `dir="ltr"` and `tabular-nums`)

## Layout Architecture
1. Single compact top toolbar (brand mark, repertoire selector, workspace mode tabs: Studio / Tree / Trainer / Database / PGN, theme toggle, language toggle, board theme picker).
2. Studio workspace (ChessBase + Opening Tree hybrid):
   - Board column: interactive SVG chessboard with drag-drop + click-to-move, right-click arrows/highlights, eval bar, flip/reset/undo/hint controls.
   - Center/Right split:
     - **Candidates & Opening Stats Table** (ChessBase reference book style: Move, Games/Weight, W/D/L stacked bar, Eval, NAG badge, In-Repertoire marker).
     - **Annotation & Variation Tree Pane** (ChessBase rich PGN notation with nested sidelines, comments, NAG symbols `!`, `!!`, `?`, `?!`, `!?`, `±`, `=`, `∓`, transpositions).
3. Interactive Visual Tree tab: expandable horizontal/top-down SVG branching move graph with pan/zoom, keyboard navigation, and click-to-jump.
4. Spaced-Repetition Drill Trainer tab (SM-2 algorithm): White/Black repertoire selection, move quizzing, mistake feedback, hint reveal, scheduling intervals, streak tracking persisted in `localStorage`.
5. Opening Database & ECO Explorer tab: searchable/filterable ECO catalog with strategic plans, key themes, typical structures, and one-click load into workspace or repertoire.
6. PGN Import / Export & Custom Repertoire Manager: paste multi-variation PGN, export full repertoire tree as PGN/JSON, create/delete custom repertoires.

## Reasons (Antislop R-31)
- Felt green `#15803D` + slate/parchment neutrals: directly evokes tournament chess tables and classic ChessBase ergonomics without neon or purple-blue AI gradients.
- Brass gold `#D97706`: reserved strictly for active drill due indicators, brilliant/key move markers, and focus emphasis.
- Strictly LTR notation inside an RTL Arabic shell: chess SAN/FEN coordinates break if mirrored; isolating `dir="ltr"` preserves universal readability.
- Custom inline SVG chess pieces (Staunton silhouette): crisp at every DPR, zero external image CDN failures, works offline immediately.
