import type { Repertoire } from '../types/chess';
import { addLineToTree, createRootNode } from '../lib/tree';

function buildWhiteE4Repertoire(): Repertoire {
  let root = createRootNode();

  // Root meta
  root.comment = 'مرجع متكامل للافتتاح بالأبيض 1.e4 يغطي الردود الأكثر شيوعاً: الإيطالي، الإسباني، الصقلي، الفرنسي، وكارو-كان.';

  const lines: Array<{
    sans: string[];
    eco?: string;
    name?: string;
    nameAr?: string;
    comment?: string;
    nag?: '!' | '!!' | '?' | '??' | '!?' | '?!' | '±' | '∓' | '=' | '∞';
    evalCp?: number;
    stats?: { games: number; whiteWins: number; draws: number; blackWins: number };
  }> = [
    // Italian Game Mainline
    {
      sans: ['e4'],
      eco: 'B00',
      name: "King's Pawn Opening",
      nameAr: 'افتتاح بيدق الملك',
      comment: 'يسيطر على المربع d5 ويفتح الطريق للفيل والوزير معاً.',
      evalCp: 25,
      stats: { games: 1450000, whiteWins: 551000, draws: 464000, blackWins: 435000 },
    },
    {
      sans: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'c3', 'Nf6', 'd3', 'd6', 'O-O', 'O-O', 'Re1', 'a6', 'Bb3', 'Ba7', 'Nbd2'],
      eco: 'C53',
      name: 'Italian Game: Giuoco Pianissimo',
      nameAr: 'الإيطالي: جويوكو بيانيسيمو',
      comment: 'مناورة Nbd2-f1-g3 هي الفكرة الاستراتيجية الأساسية للضغط الهادئ على جناح الملك.',
      nag: '!',
      evalCp: 30,
      stats: { games: 34200, whiteWins: 12996, draws: 13680, blackWins: 7524 },
    },
    // Italian Two Knights Defense
    {
      sans: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6', 'd3', 'Be7', 'O-O', 'O-O', 'c3', 'd6', 'Re1'],
      eco: 'C55',
      name: 'Two Knights Defense (Quiet)',
      nameAr: 'دفاع الحصانين (المتزن)',
      comment: 'تجنب التعقيد المؤقت 4.Ng5 يمنح الأبيض موقعاً إيطالياً مريحاً ومتوازناً.',
      evalCp: 25,
      stats: { games: 21800, whiteWins: 8066, draws: 8938, blackWins: 4796 },
    },
    // Ruy Lopez Sideline for switching
    {
      sans: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6', 'O-O', 'Be7', 'Re1', 'b5', 'Bb3', 'd6', 'c3', 'O-O', 'h3'],
      eco: 'C92',
      name: 'Ruy Lopez: Closed Mainline',
      nameAr: 'الإسباني: التفريعة المغلقة الرئيسية',
      comment: 'تمنع h3 الفيل من النزول إلى g4 وتحضّر للخطة الكلاسيكية d4.',
      nag: '!',
      evalCp: 40,
      stats: { games: 41200, whiteWins: 14832, draws: 18540, blackWins: 7828 },
    },
    // Sicilian Open: Najdorf
    {
      sans: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6', 'Be3', 'e5', 'Nb3', 'Be6', 'f3', 'Be7', 'Qd2', 'O-O', 'O-O-O'],
      eco: 'B90',
      name: 'Sicilian Najdorf: English Attack',
      nameAr: 'الصقلي نايدورف: الهجوم الإنجليزي',
      comment: 'الهجوم الإنجليزي سلاح حاد وواضح: تبييت طويل ثم g4-h4 مع ضغط مركزي على d5.',
      nag: '!',
      evalCp: 45,
      stats: { games: 28900, whiteWins: 11560, draws: 9826, blackWins: 7514 },
    },
    // Sicilian Dragon
    {
      sans: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'g6', 'Be3', 'Bg7', 'f3', 'O-O', 'Qd2', 'Nc6', 'Bc4'],
      eco: 'B76',
      name: 'Sicilian Dragon: Yugoslav Attack',
      nameAr: 'التنين: هجوم يوغوسلافيا',
      comment: 'الخطة الأشرس ضد التنين: Bh6 ثم h4-h5 والتبييت الطويل.',
      nag: '!',
      evalCp: 65,
      stats: { games: 19400, whiteWins: 8536, draws: 5432, blackWins: 5432 },
    },
    // Sicilian Classical / 2...Nc6
    {
      sans: ['e4', 'c5', 'Nf3', 'Nc6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'e5', 'Ndb5', 'd6', 'Bg5', 'a6', 'Na3', 'b5', 'Nd5'],
      eco: 'B33',
      name: 'Sicilian Sveshnikov',
      nameAr: 'الصقلي سفيشنيكوف',
      comment: 'السيطرة على المربع الضعيف d5 تعوض الأبيض عن إرجاع الحصان إلى a3.',
      evalCp: 35,
      stats: { games: 24600, whiteWins: 8856, draws: 8856, blackWins: 6888 },
    },
    // French Defense: Advance
    {
      sans: ['e4', 'e6', 'd4', 'd5', 'e5', 'c5', 'c3', 'Nc6', 'Nf3', 'Qb6', 'a3'],
      eco: 'C02',
      name: 'French Advance: Milner-Barry / a3',
      nameAr: 'الفرنسي: تفريعة التقدم (a3)',
      comment: 'تمنع a3 المناورة Nb4 وتجهز لتوسع b4 في جناح الوزير.',
      evalCp: 30,
      stats: { games: 18200, whiteWins: 7280, draws: 5824, blackWins: 5096 },
    },
    // Caro-Kann: Advance Short Variation
    {
      sans: ['e4', 'c6', 'd4', 'd5', 'e5', 'Bf5', 'Nf3', 'e6', 'Be2', 'c5', 'Be3', 'Qb6', 'Nc3'],
      eco: 'B12',
      name: 'Caro-Kann Advance: Short Variation',
      nameAr: 'كارو-كان: تفريعة التقدم (شورت)',
      comment: 'تضحي بالبيدق b2 مؤقتاً إذا أخذ الأسود Qxb2 مقابل انتشار ساحق بعد Nb5!',
      nag: '!?',
      evalCp: 50,
      stats: { games: 15800, whiteWins: 6478, draws: 5372, blackWins: 3950 },
    },
    // Scandinavian
    {
      sans: ['e4', 'd5', 'exd5', 'Qxd5', 'Nc3', 'Qa5', 'd4', 'Nf6', 'Nf3', 'Bf5', 'Ne5'],
      eco: 'B01',
      name: 'Scandinavian Defense',
      nameAr: 'الدفاع الإسكندنافي',
      comment: 'قفزة Ne5 تستهدف المربع c4 وf7 وتفرض ضغطاً عملياً مبكراً على الأسود.',
      nag: '!',
      evalCp: 75,
      stats: { games: 12900, whiteWins: 5934, draws: 3612, blackWins: 3354 },
    },
  ];

  for (const line of lines) {
    root = addLineToTree(root, line.sans, {
      eco: line.eco,
      openingName: line.name,
      openingNameAr: line.nameAr,
      comment: line.comment,
      nag: line.nag,
      evalCp: line.evalCp,
      stats: line.stats,
    }).root;
  }

  // Enrich key branch nodes with book stats so the Candidates Table immediately shines
  const addStats = (sans: string[], stats: { games: number; whiteWins: number; draws: number; blackWins: number }, evalCp: number, nameAr?: string) => {
    root = addLineToTree(root, sans, { stats, evalCp, openingNameAr: nameAr }).root;
  };
  addStats(['e4', 'e5'], { games: 620000, whiteWins: 235600, draws: 204600, blackWins: 179800 }, 25, 'افتتاح بيدق الملك المزدوج');
  addStats(['e4', 'c5'], { games: 510000, whiteWins: 183600, draws: 168300, blackWins: 158100 }, 20, 'الدفاع الصقلي');
  addStats(['e4', 'e6'], { games: 165000, whiteWins: 62700, draws: 57750, blackWins: 44550 }, 35, 'الدفاع الفرنسي');
  addStats(['e4', 'c6'], { games: 118000, whiteWins: 43660, draws: 41300, blackWins: 33040 }, 30, 'دفاع كارو-كان');
  addStats(['e4', 'd5'], { games: 37000, whiteWins: 16280, draws: 10360, blackWins: 10360 }, 60, 'الدفاع الإسكندنافي');

  const now = new Date().toISOString();
  return {
    id: 'rep_white_e4',
    name: 'White 1.e4 Complete Repertoire',
    nameAr: 'مرجع الأبيض 1.e4 الشامل',
    description: 'Practical tournament repertoire built around the Italian, Najdorf English Attack, and Advance lines.',
    descriptionAr: 'مرجع عملي للبطولات يجمع الإيطالي، الهجوم الإنجليزي ضد نايدورف، وتفريعات التقدم ضد الفرنسي وكارو-كان.',
    side: 'w',
    eco: 'C53',
    createdAt: now,
    updatedAt: now,
    root,
    tags: ['أبيض', '1.e4', 'هجومي', 'كلاسيكي'],
  };
}

function buildBlackSicilianRepertoire(): Repertoire {
  let root = createRootNode();
  root.comment = 'مرجع قتالي بالأسود ضد 1.e4 يعتمد على الدفاع الصقلي (نايدورف)، وضد 1.d4 يعتمد على الدفاع الهندي الملكي.';

  const lines: Array<{
    sans: string[];
    eco?: string;
    name?: string;
    nameAr?: string;
    comment?: string;
    nag?: '!' | '!!' | '?' | '??' | '!?' | '?!' | '±' | '∓' | '=' | '∞';
    evalCp?: number;
    stats?: { games: number; whiteWins: number; draws: number; blackWins: number };
  }> = [
    {
      sans: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6', 'Bg5', 'e6', 'f4', 'Be7', 'Qf3', 'Qc7', 'O-O-O', 'Nbd7'],
      eco: 'B99',
      name: 'Sicilian Najdorf: Old Main Line (6.Bg5)',
      nameAr: 'نايدورف: الخط القديم 6.Bg5',
      comment: 'موقف غني بالفرص التكتيكية؛ يستعد الأسود لـ b5 وBb7 مع إبقاء الملك في الوسط مؤقتاً.',
      nag: '!',
      evalCp: 25,
      stats: { games: 31400, whiteWins: 11304, draws: 11618, blackWins: 8478 },
    },
    {
      sans: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6', 'Be2', 'e5', 'Nb3', 'Be7', 'O-O', 'O-O', 'Be3', 'Be6'],
      eco: 'B92',
      name: 'Sicilian Najdorf: Opocensky (6.Be2)',
      nameAr: 'نايدورف: 6.Be2 الهادئة',
      comment: 'المناورة النموذجية e5-Be7-O-O-Be6 تمنح الأسود نشاطاً ممتازاً ومضاداً سهلاً.',
      evalCp: 20,
      stats: { games: 22100, whiteWins: 7514, draws: 8398, blackWins: 6188 },
    },
    {
      sans: ['e4', 'c5', 'c3', 'd5', 'exd5', 'Qxd5', 'd4', 'Nf6', 'Nf3', 'e6'],
      eco: 'B22',
      name: 'Sicilian Alapin (2.c3)',
      nameAr: 'الصقلي: ألابين (2.c3)',
      comment: 'ضربة d5 الفورية تحبط هدف الأبيض من c3 وتضمن تعادلاً مريحاً.',
      nag: '!',
      evalCp: 10,
      stats: { games: 19300, whiteWins: 6562, draws: 6755, blackWins: 5983 },
    },
    {
      sans: ['e4', 'c5', 'Nc3', 'd6', 'g3', 'Nc6', 'Bg2', 'g6', 'd3', 'Bg7'],
      eco: 'B25',
      name: 'Closed Sicilian',
      nameAr: 'الصقلي المغلق',
      comment: 'انتشار الفيانكيتو السلس g6-Bg7 يجهز لضغط طويل المدى على المربع d4.',
      evalCp: 15,
      stats: { games: 16800, whiteWins: 5880, draws: 5712, blackWins: 5208 },
    },
    {
      sans: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'Bg7', 'e4', 'd6', 'Nf3', 'O-O', 'Be2', 'e5', 'O-O', 'Nc6', 'd5', 'Ne7'],
      eco: 'E97',
      name: "King's Indian: Mar del Plata",
      nameAr: 'الهندي الملكي: مار ديل بلاتا',
      comment: 'يُعدّ الأسود للخطة الشهيرة Nd7/Ne8 متبوعة بـ f5-f4.',
      nag: '!',
      evalCp: 40,
      stats: { games: 28700, whiteWins: 10906, draws: 9471, blackWins: 8323 },
    },
    {
      sans: ['d4', 'Nf6', 'Nf3', 'g6', 'Bf4', 'Bg7', 'e3', 'O-O', 'h3', 'd6', 'Be2', 'Nbd7', 'O-O', 'b6'],
      eco: 'A48',
      name: 'London vs King’s Indian Setup',
      nameAr: 'مواجهة نظام لندن بالهندي الملكي',
      comment: 'الخطة b6-Bb7 وe5/c5 تضمن توازناً مريحاً ضد نظام لندن.',
      evalCp: 15,
      stats: { games: 14200, whiteWins: 4970, draws: 5112, blackWins: 4118 },
    },
  ];

  for (const line of lines) {
    root = addLineToTree(root, line.sans, {
      eco: line.eco,
      openingName: line.name,
      openingNameAr: line.nameAr,
      comment: line.comment,
      nag: line.nag,
      evalCp: line.evalCp,
      stats: line.stats,
    }).root;
  }

  const now = new Date().toISOString();
  return {
    id: 'rep_black_dynamic',
    name: 'Black Dynamic Defense (Najdorf + KID)',
    nameAr: 'مرجع الأسود الديناميكي (نايدورف والهندي الملكي)',
    description: 'Ambitious counterattacking repertoire for Black against 1.e4 and 1.d4.',
    descriptionAr: 'مرجع هجومي طموح بالأسود يجمع الدفاع الصقلي نايدورف ضد 1.e4 والدفاع الهندي الملكي ضد 1.d4.',
    side: 'b',
    eco: 'B90',
    createdAt: now,
    updatedAt: now,
    root,
    tags: ['أسود', 'نايدورف', 'الهندي الملكي', 'تكتيكي'],
  };
}

export const STARTER_REPERTOIRES: Repertoire[] = [
  buildWhiteE4Repertoire(),
  buildBlackSicilianRepertoire(),
];
