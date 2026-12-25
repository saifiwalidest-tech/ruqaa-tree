import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileCode2,
  FolderPlus,
  Trash2,
  Upload,
} from 'lucide-react';
import type { Color, Language, Repertoire } from '../types/chess';
import { exportRepertoireToPgn, importPgnToTree } from '../lib/pgn';
import { countNodes, getMaxDepth } from '../lib/tree';

interface PgnManagerViewProps {
  repertoires: Repertoire[];
  activeRepertoire: Repertoire;
  lang: Language;
  onSelectRepertoire: (id: string) => void;
  onCreateRepertoire: (nameAr: string, side: Color, eco: string) => void;
  onDeleteRepertoire: (id: string) => void;
  onImportIntoActive: (pgn: string) => { movesImported: number; warnings: string[] };
}

export const PgnManagerView: React.FC<PgnManagerViewProps> = ({
  repertoires,
  activeRepertoire,
  lang,
  onSelectRepertoire,
  onCreateRepertoire,
  onDeleteRepertoire,
  onImportIntoActive,
}) => {
  const isAr = lang === 'ar';
  const [pgnInput, setPgnInput] = useState('');
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Create new repertoire form
  const [newName, setNewName] = useState('');
  const [newSide, setNewSide] = useState<Color>('w');
  const [newEco, setNewEco] = useState('C50');

  const exportedPgn = useMemo(() => exportRepertoireToPgn(activeRepertoire), [activeRepertoire]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(exportedPgn);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleDownload = (ext: 'pgn' | 'json') => {
    const content =
      ext === 'pgn' ? exportedPgn : JSON.stringify(activeRepertoire, null, 2);
    const mime = ext === 'pgn' ? 'application/x-chess-pgn' : 'application/json';
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeRepertoire.id}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportSubmit = () => {
    if (!pgnInput.trim()) return;
    const res = onImportIntoActive(pgnInput);
    if (res.movesImported === 0) {
      setImportStatus(
        isAr
          ? 'لم يتم العثور على نقلات قانونية. تأكد من تنسيق PGN.'
          : 'No legal moves found. Check your PGN syntax.'
      );
    } else {
      setImportStatus(
        isAr
          ? `تم دمج ${res.movesImported} نقلة في المرجع "${activeRepertoire.nameAr}" بنجاح.`
          : `Merged ${res.movesImported} moves into "${activeRepertoire.name}".`
      );
      setPgnInput('');
    }
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    onCreateRepertoire(newName.trim(), newSide, newEco.trim() || 'A00');
    setNewName('');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
      {/* Left: Repertoire Library & Creator */}
      <div className="space-y-4">
        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg overflow-hidden">
          <div className="px-4 py-2.5 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-center gap-2">
            <FolderPlus className="w-4 h-4 text-[var(--accent-primary)]" />
            <h2 className="text-sm font-semibold">
              {isAr ? 'مكتبة مراجعي الافتتاحية' : 'My Repertoire Library'}
            </h2>
          </div>

          <div className="divide-y divide-[var(--border-subtle)]">
            {repertoires.map((rep) => {
              const isCurrent = rep.id === activeRepertoire.id;
              const nodes = countNodes(rep.root);
              const depth = getMaxDepth(rep.root);

              return (
                <div
                  key={rep.id}
                  className={`p-3 flex items-center justify-between gap-3 ${
                    isCurrent ? 'bg-[var(--accent-primary-soft)]' : ''
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectRepertoire(rep.id)}
                    className="flex-1 text-start min-w-0"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={`w-2.5 h-2.5 rounded-full border shrink-0 ${
                          rep.side === 'w'
                            ? 'bg-white border-neutral-500'
                            : 'bg-neutral-900 border-neutral-400'
                        }`}
                      />
                      <span className="text-sm font-semibold truncate text-[var(--text-primary)]">
                        {isAr ? rep.nameAr : rep.name}
                      </span>
                      <span className="font-mono-chess text-[10px] px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--accent-gold)] shrink-0">
                        {rep.eco}
                      </span>
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)] mt-1 flex items-center gap-3">
                      <span>
                        {nodes} {isAr ? 'نقلة' : 'moves'}
                      </span>
                      <span>
                        {isAr ? `أقصى عمق: ${depth}` : `Max depth: ${depth}`}
                      </span>
                    </div>
                  </button>

                  {repertoires.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onDeleteRepertoire(rep.id)}
                      title={isAr ? 'حذف المرجع' : 'Delete repertoire'}
                      aria-label={isAr ? 'حذف المرجع' : 'Delete repertoire'}
                      className="p-1.5 rounded hover:bg-[var(--accent-danger-soft)] text-[var(--text-muted)] hover:text-[var(--accent-danger)]"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Create Form */}
        <form
          onSubmit={handleCreate}
          className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg p-4 space-y-3"
        >
          <h3 className="text-sm font-semibold">
            {isAr ? 'إنشاء مرجع افتتاحيات جديد' : 'Create New Repertoire'}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_110px_80px] gap-2">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder={isAr ? 'مثال: نظام لندن للبطولات' : 'e.g. London System'}
              required
              className="rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)]"
            />
            <select
              value={newSide}
              onChange={(e) => setNewSide(e.target.value as Color)}
              className="rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-2 py-2 text-xs text-[var(--text-primary)]"
            >
              <option value="w">{isAr ? 'الأبيض' : 'White'}</option>
              <option value="b">{isAr ? 'الأسود' : 'Black'}</option>
            </select>
            <input
              type="text"
              value={newEco}
              onChange={(e) => setNewEco(e.target.value)}
              placeholder="ECO"
              className="rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-2 py-2 text-xs font-mono-chess text-[var(--text-primary)]"
              dir="ltr"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-md bg-[var(--accent-primary)] text-white text-xs font-semibold hover:bg-[var(--accent-primary-hover)]"
          >
            {isAr ? 'إنشاء المرجع' : 'Create Repertoire'}
          </button>
        </form>
      </div>

      {/* Right: PGN Import & Export */}
      <div className="space-y-4">
        {/* Import */}
        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Upload className="w-4 h-4 text-[var(--accent-gold)]" />
            <h3 className="text-sm font-semibold">
              {isAr ? 'استيراد PGN مع التفريعات والتعليقات' : 'Import PGN (variations & comments)'}
            </h3>
          </div>
          <textarea
            value={pgnInput}
            onChange={(e) => setPgnInput(e.target.value)}
            rows={5}
            dir="ltr"
            placeholder="1. e4 e5 2. Nf3 Nc6 3. Bb5 (3. Bc4 Bc5 4. c3) 3... a6 {Morphy Defense} 4. Ba4 Nf6"
            className="w-full rounded-md bg-[var(--bg-canvas)] border border-[var(--border-subtle)] p-2.5 text-xs font-mono-chess text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)]"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleImportSubmit}
              className="px-4 py-2 rounded-md bg-[var(--accent-primary)] text-white text-xs font-semibold hover:bg-[var(--accent-primary-hover)]"
            >
              {isAr ? 'دمج في الشجرة النشطة' : 'Merge into Active Tree'}
            </button>
            {importStatus && (
              <span className="text-xs text-[var(--accent-primary)] font-medium">
                {importStatus}
              </span>
            )}
          </div>
        </div>

        {/* Export */}
        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <FileCode2 className="w-4 h-4 text-[var(--accent-primary)]" />
              <h3 className="text-sm font-semibold">
                {isAr ? 'تصدير المرجع الحالي' : 'Export Active Repertoire'}
              </h3>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleCopy}
                className="px-2.5 py-1.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs flex items-center gap-1 hover:bg-[var(--bg-hover)]"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-[var(--accent-primary)]" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? (isAr ? 'تم النسخ' : 'Copied') : isAr ? 'نسخ PGN' : 'Copy PGN'}
              </button>
              <button
                type="button"
                onClick={() => handleDownload('pgn')}
                className="px-2.5 py-1.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs flex items-center gap-1 hover:bg-[var(--bg-hover)]"
              >
                <Download className="w-3.5 h-3.5" />
                .pgn
              </button>
              <button
                type="button"
                onClick={() => handleDownload('json')}
                className="px-2.5 py-1.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs flex items-center gap-1 hover:bg-[var(--bg-hover)]"
              >
                <Download className="w-3.5 h-3.5" />
                .json
              </button>
            </div>
          </div>

          <pre
            dir="ltr"
            className="max-h-[240px] overflow-auto rounded-md bg-[var(--bg-canvas)] border border-[var(--border-subtle)] p-3 text-[11px] font-mono-chess text-[var(--text-secondary)] whitespace-pre-wrap break-words"
          >
            {exportedPgn}
          </pre>
        </div>
      </div>
    </div>
  );
};
