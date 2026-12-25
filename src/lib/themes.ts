import type { BoardThemeId, NagSymbol } from '../types/chess';

export interface BoardTheme {
  id: BoardThemeId;
  labelAr: string;
  labelEn: string;
  light: string;
  dark: string;
  highlightLast: string;
  selected: string;
  coordLight: string;
  coordDark: string;
}

export const BOARD_THEMES: Record<BoardThemeId, BoardTheme> = {
  felt: {
    id: 'felt',
    labelAr: 'أخضر البطولة',
    labelEn: 'Tournament Felt',
    light: '#EBECD0',
    dark: '#5E8A56',
    highlightLast: 'rgba(245, 198, 56, 0.45)',
    selected: 'rgba(217, 119, 6, 0.55)',
    coordLight: '#4A6E43',
    coordDark: '#EBECD0',
  },
  walnut: {
    id: 'walnut',
    labelAr: 'خشب الجوز',
    labelEn: 'Walnut Wood',
    light: '#F0D9B5',
    dark: '#B58863',
    highlightLast: 'rgba(246, 234, 113, 0.45)',
    selected: 'rgba(21, 128, 61, 0.52)',
    coordLight: '#8C623F',
    coordDark: '#F0D9B5',
  },
  slate: {
    id: 'slate',
    labelAr: 'أردواز كلاسيكي',
    labelEn: 'Classic Slate',
    light: '#DDE3E8',
    dark: '#6F8091',
    highlightLast: 'rgba(245, 158, 11, 0.42)',
    selected: 'rgba(22, 163, 74, 0.50)',
    coordLight: '#526170',
    coordDark: '#DDE3E8',
  },
  cobalt: {
    id: 'cobalt',
    labelAr: 'أزرق رخامي',
    labelEn: 'Marble Cobalt',
    light: '#E3ECF2',
    dark: '#5B7B99',
    highlightLast: 'rgba(250, 204, 21, 0.42)',
    selected: 'rgba(217, 119, 6, 0.50)',
    coordLight: '#435F78',
    coordDark: '#E3ECF2',
  },
};

export const NAG_META: Record<NagSymbol, { labelAr: string; labelEn: string; color: string }> = {
  '!': { labelAr: 'نقلة قوية', labelEn: 'Good move', color: '#16A34A' },
  '!!': { labelAr: 'نقلة بارعة', labelEn: 'Brilliant move', color: '#06B6D4' },
  '?': { labelAr: 'خطأ', labelEn: 'Mistake', color: '#F59E0B' },
  '??': { labelAr: 'خطأ فادح', labelEn: 'Blunder', color: '#EF4444' },
  '!?': { labelAr: 'نقلة مثيرة للاهتمام', labelEn: 'Interesting move', color: '#38BDF8' },
  '?!': { labelAr: 'نقلة مشكوك فيها', labelEn: 'Dubious move', color: '#FB923C' },
  '±': { labelAr: 'أفضلية واضحة للأبيض', labelEn: 'Clear advantage White', color: '#E2E8F0' },
  '∓': { labelAr: 'أفضلية واضحة للأسود', labelEn: 'Clear advantage Black', color: '#94A3B8' },
  '=': { labelAr: 'تعادل', labelEn: 'Equal position', color: '#94A3B8' },
  '∞': { labelAr: 'موقف غير واضح', labelEn: 'Unclear position', color: '#A78BFA' },
  '+−': { labelAr: 'تفوق حاسم للأبيض', labelEn: 'Winning for White', color: '#22C55E' },
  '−+': { labelAr: 'تفوق حاسم للأسود', labelEn: 'Winning for Black', color: '#EF4444' },
};

export const ARROW_COLORS: Record<'green' | 'amber' | 'red' | 'blue', string> = {
  green: 'rgba(22, 163, 74, 0.82)',
  amber: 'rgba(217, 119, 6, 0.85)',
  red: 'rgba(220, 38, 38, 0.82)',
  blue: 'rgba(2, 132, 199, 0.82)',
};

export const HIGHLIGHT_COLORS: Record<'green' | 'amber' | 'red' | 'blue', string> = {
  green: 'rgba(22, 163, 74, 0.45)',
  amber: 'rgba(217, 119, 6, 0.48)',
  red: 'rgba(220, 38, 38, 0.45)',
  blue: 'rgba(2, 132, 199, 0.45)',
};
