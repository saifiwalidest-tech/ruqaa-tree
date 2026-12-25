import React, { useMemo, useState } from 'react';
import { BookMarked, Plus, Search } from 'lucide-react';
import { ECO_DATABASE } from '../data/ecoDatabase';
import type { EcoEntry, Language } from '../types/chess';
import { formatEval } from '../lib/tree';

interface EcoDatabaseViewProps {
  lang: Language;
  onAddLineToActive: (entry: EcoEntry) => void;
  onCreateRepertoireFromEntry: (entry: EcoEntry) => void;
}

const CATEGORIES: Array<{ id: 'all' | EcoEntry['category']; labelAr: string; labelEn: string }> = [
  { id: 'all', labelAr: 'الكل', labelEn: 'All' },
  { id: 'open', labelAr: 'مفتوحة (1.e4 e5)', labelEn: 'Open (1.e4 e5)' },
  { id: 'semi-open', labelAr: 'شبه مفتوحة', labelEn: 'Semi-Open' },
  { id: 'closed', labelAr: 'مغلقة (1.d4 d5)', labelEn: 'Closed (1.d4 d5)' },
  { id: 'indian', labelAr: 'الهندية', labelEn: 'Indian Defenses' },
  { id: 'flank', labelAr: 'الجناح', labelEn: 'Flank' },
];

export const EcoDatabaseView: React.FC<EcoDatabaseViewProps> = ({
  lang,
  onAddLineToActive,
  onCreateRepertoireFromEntry,
}) => {
  const isAr = lang === 'ar';
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'all' | EcoEntry['category']>('all');
  const [selectedEco, setSelectedEco] = useState<EcoEntry>(ECO_DATABASE[0]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ECO_DATABASE.filter((entry) => {
      if (category !== 'all' && entry.category !== category) return false;
      if (!q) return true;
      return (
        entry.eco.toLowerCase().includes(q) ||
        entry.name.toLowerCase().includes(q) ||
        entry.nameAr.includes(q) ||
        entry.moves.join(' ').toLowerCase().includes(q)
      );
    });
  }, [query, category]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-4 items-start">
      {/* Left: Searchable ECO List */}
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg overflow-hidden">
        <div className="p-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BookMarked className="w-4 h-4 text-[var(--accent-primary)]" />
              <h2 className="text-sm font-semibold">
                {isAr ? 'موسوعة الافتتاحيات (ECO)' : 'ECO Opening Encyclopedia'}
              </h2>
            </div>
            <span className="text-[11px] text-[var(--text-muted)] font-mono-chess">
              {filtered.length} / {ECO_DATABASE.length}
            </span>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 absolute top-1/2 -translate-y-1/2 start-2.5 text-[var(--text-muted)]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                isAr
                  ? 'ابحث بالاسم أو الرمز (مثل B90 أو صقلي أو London)...'
                  : 'Search by name, ECO code (B90), or moves...'
              }
              className="w-full rounded-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] ps-8 pe-3 py-1.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)]"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategory(c.id)}
                aria-pressed={category === c.id}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors ${
                  category === c.id
                    ? 'bg-[var(--accent-primary)] text-white border-[var(--accent-primary)]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:bg-[var(--bg-hover)]'
                }`}
              >
                {isAr ? c.labelAr : c.labelEn}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-[var(--border-subtle)] max-h-[600px] overflow-y-auto">
          {filtered.length === 0 ? (
            <div className="p-8 text-center text-xs text-[var(--text-muted)]">
              {isAr ? 'لا توجد نتائج مطابقة للبحث.' : 'No openings match your filter.'}
            </div>
          ) : (
            filtered.map((entry) => {
              const isSelected = selectedEco.eco === entry.eco;
              const wPct = Math.round((entry.stats.whiteWins / entry.stats.games) * 100);
              const dPct = Math.round((entry.stats.draws / entry.stats.games) * 100);
              const bPct = Math.max(0, 100 - wPct - dPct);

              return (
                <button
                  key={entry.eco}
                  type="button"
                  onClick={() => setSelectedEco(entry)}
                  className={`w-full text-start p-3 transition-colors flex flex-col gap-1.5 ${
                    isSelected
                      ? 'bg-[var(--accent-primary-soft)] border-s-2 border-[var(--accent-primary)]'
                      : 'hover:bg-[var(--bg-hover)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono-chess text-[11px] font-bold px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--accent-gold)] shrink-0">
                        {entry.eco}
                      </span>
                      <span className="text-sm font-semibold text-[var(--text-primary)] truncate">
                        {isAr ? entry.nameAr : entry.name}
                      </span>
                    </div>
                    <span className="font-mono-chess text-xs text-[var(--text-secondary)] shrink-0">
                      {formatEval(entry.evalCp)}
                    </span>
                  </div>

                  <div className="font-mono-chess text-[11px] text-[var(--text-muted)] truncate" dir="ltr">
                    {entry.moves.slice(0, 10).map((m, i) => (i % 2 === 0 ? `${i / 2 + 1}.${m}` : m)).join(' ')}
                    {entry.moves.length > 10 ? ' ...' : ''}
                  </div>

                  <div className="flex items-center gap-2 pt-0.5">
                    <div className="flex-1 h-1.5 rounded-full overflow-hidden flex border border-[var(--border-subtle)]" dir="ltr">
                      <div style={{ width: `${wPct}%`, backgroundColor: 'var(--wdl-white)' }} />
                      <div style={{ width: `${dPct}%`, backgroundColor: 'var(--wdl-draw)' }} />
                      <div style={{ width: `${bPct}%`, backgroundColor: 'var(--wdl-black)' }} />
                    </div>
                    <span className="text-[10px] font-mono-chess text-[var(--text-muted)] shrink-0" dir="ltr">
                      {wPct}/{dPct}/{bPct}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Right: Detailed Strategic Guide */}
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg p-4 space-y-4">
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono-chess text-xs font-bold px-2 py-0.5 rounded bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]">
              {selectedEco.eco}
            </span>
            <span className="text-[11px] text-[var(--text-muted)]">
              {isAr ? `الحدة التكتيكية: ${selectedEco.sharpness}/5` : `Sharpness: ${selectedEco.sharpness}/5`}
            </span>
          </div>
          <h3 className="text-lg font-display font-bold text-[var(--text-primary)]">
            {isAr ? selectedEco.nameAr : selectedEco.name}
          </h3>
          <p className="text-xs text-[var(--text-muted)] font-medium">
            {isAr ? selectedEco.name : selectedEco.nameAr}
          </p>
        </div>

        <p className="text-xs leading-relaxed text-[var(--text-secondary)] bg-[var(--bg-elevated)] p-3 rounded-md border border-[var(--border-subtle)]">
          {isAr ? selectedEco.summaryAr : selectedEco.summaryEn}
        </p>

        <div className="space-y-1">
          <div className="text-[11px] font-semibold text-[var(--text-muted)]">
            {isAr ? 'تسلسل النقلات المرجعي:' : 'Canonical Move Order:'}
          </div>
          <div
            className="p-2.5 rounded-md bg-[var(--bg-canvas)] border border-[var(--border-subtle)] font-mono-chess text-xs text-[var(--text-primary)] leading-relaxed"
            dir="ltr"
          >
            {selectedEco.moves
              .map((m, i) => (i % 2 === 0 ? `${Math.floor(i / 2) + 1}. ${m}` : m))
              .join(' ')}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="p-3 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-1.5">
            <h4 className="font-semibold text-[var(--text-primary)]">
              {isAr ? 'خطط الأبيض الرئيسية' : 'Key White Plans'}
            </h4>
            <ul className="list-disc list-inside space-y-1 text-[var(--text-muted)]">
              {selectedEco.plansWhiteAr.map((p, i) => (
                <li key={i}>{p}</li>
              ))}
            </ul>
          </div>
          <div className="p-3 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-1.5">
            <h4 className="font-semibold text-[var(--text-primary)]">
              {isAr ? 'خطط الأسود الرئيسية' : 'Key Black Plans'}
            </h4>
            <ul className="list-disc list-inside space-y-1 text-[var(--text-muted)]">
              {selectedEco.plansBlackAr.map((p, i) => (
                <li key={i}>{p}</li>
              ))}
            </ul>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 pt-2 border-t border-[var(--border-subtle)]">
          <button
            type="button"
            onClick={() => onAddLineToActive(selectedEco)}
            className="flex-1 min-w-[160px] px-3 py-2 rounded-md bg-[var(--accent-primary)] text-white text-xs font-semibold hover:bg-[var(--accent-primary-hover)] flex items-center justify-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            {isAr ? 'دمج في المرجع النشط' : 'Merge into Active Repertoire'}
          </button>
          <button
            type="button"
            onClick={() => onCreateRepertoireFromEntry(selectedEco)}
            className="flex-1 min-w-[160px] px-3 py-2 rounded-md bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-strong)] text-xs font-semibold hover:bg-[var(--bg-hover)]"
          >
            {isAr ? 'إنشاء مرجع جديد من الخط' : 'New Repertoire from Line'}
          </button>
        </div>

        <p className="text-[10px] text-[var(--text-muted)]">
          {isAr
            ? 'تنويه: نسب الفوز/التعادل/الخسارة تعكس اتجاهات مرجعية تقريبية للتدريب والدراسة.'
            : 'Note: W/D/L percentages represent approximate classical reference tendencies for study.'}
        </p>
      </div>
    </div>
  );
};
