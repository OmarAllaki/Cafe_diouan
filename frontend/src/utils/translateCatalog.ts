import type { Lang } from '../context/LanguageContext';

function normalizeKey(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’`]/g, "'")
    .replace(/\s+/g, ' ');
}

const CATEGORY_AR_MAP: Record<string, string> = {
  'boissons chaudes': 'مشروبات ساخنة',
  jus: 'عصائر طازجة',
  'jus frais': 'عصائر طازجة',
  'boissons froides': 'مشروبات باردة',
  'boissons fraiches': 'مشروبات باردة',
  patisseries: 'معجنات وحلويات',
  desserts: 'حلويات',
  snacks: 'وجبات خفيفة',
};

const PRODUCT_AR_MAP: Record<string, string> = {
  'cafe noir': 'قهوة سوداء',
  'cafe creme': 'قهوة بالحليب',
  'cafe au lait': 'قهوة بالحليب',
  'the marocain': 'أتاي مغربي',
  'the chamali': 'أتاي شمالي',
  'lait au chocolat': 'حليب بالشوكولاتة',
  "jus d'orange": 'عصير البرتقال',
  'jus de banane': 'عصير الموز',
  "jus d'avocat": 'عصير الأفوكادو',
  'jus de pomme': 'عصير التفاح',
  panache: 'باناشي فواكه',
  soda: 'مشروب غازي',
  oulmes: 'ولماس',
  'oulmes tropical': 'ولماس تروبيكال',
  'eau minerale': 'ماء معدني',
  'eau gazeuse': 'ماء غازي',
  espresso: 'إسبريسو',
  expresso: 'إسبريسو',
  cappuccino: 'كابتشينو',
  'nous-nous': 'نص نص',
  'nous nous': 'نص نص',
  'jus de citron': 'عصير الليمون',
  'jus de fraise': 'عصير الفراولة',
};

const COMPETITION_AR_MAP: Record<string, string> = {
  'uefa champions league': 'دوري أبطال أوروبا',
  'champions league': 'دوري أبطال أوروبا',
  'ligue des champions': 'دوري أبطال أوروبا',
  'uefa.champions': 'دوري أبطال أوروبا',

  'uefa europa league': 'الدوري الأوروبي',
  'europa league': 'الدوري الأوروبي',
  'uefa.europa': 'الدوري الأوروبي',

  'uefa conference league': 'دوري المؤتمر الأوروبي',
  'uefa europa conference league': 'دوري المؤتمر الأوروبي',
  'conference league': 'دوري المؤتمر الأوروبي',
  'uefa.europa.conf': 'دوري المؤتمر الأوروبي',

  'english premier league': 'الدوري الإنجليزي الممتاز',
  'premier league': 'الدوري الإنجليزي الممتاز',
  'eng.1': 'الدوري الإنجليزي الممتاز',

  'spanish laliga': 'الدوري الإسباني',
  'spanish la liga': 'الدوري الإسباني',
  'la liga': 'الدوري الإسباني',
  laliga: 'الدوري الإسباني',
  'laliga ea sports': 'الدوري الإسباني',
  'esp.1': 'الدوري الإسباني',

  'french ligue 1': 'الدوري الفرنسي',
  'ligue 1': 'الدوري الفرنسي',
  "ligue 1 mcdonald's": 'الدوري الفرنسي',
  'fra.1': 'الدوري الفرنسي',

  'italian serie a': 'الدوري الإيطالي',
  'serie a': 'الدوري الإيطالي',
  'ita.1': 'الدوري الإيطالي',

  'german bundesliga': 'الدوري الألماني',
  bundesliga: 'الدوري الألماني',
  'ger.1': 'الدوري الألماني',

  'portuguese liga': 'الدوري البرتغالي',
  'portuguese primeira liga': 'الدوري البرتغالي',
  'primeira liga': 'الدوري البرتغالي',
  'liga portugal': 'الدوري البرتغالي',
  'por.1': 'الدوري البرتغالي',

  'dutch eredivisie': 'الدوري الهولندي',
  eredivisie: 'الدوري الهولندي',
  'ned.1': 'الدوري الهولندي',

  'caf champions league': 'دوري أبطال أفريقيا',
  'ligue des champions de la caf': 'دوري أبطال أفريقيا',
  'caf.champions': 'دوري أبطال أفريقيا',

  'africa cup of nations': 'كأس أمم أفريقيا',
  'caf africa cup of nations': 'كأس أمم أفريقيا',
  "coupe d'afrique des nations": 'كأس أمم أفريقيا',
  can: 'كأس أمم أفريقيا',
  'caf.nations': 'كأس أمم أفريقيا',

  'fifa world cup': 'كأس العالم',
  'world cup': 'كأس العالم',
  'coupe du monde': 'كأس العالم',
  'fifa.world': 'كأس العالم',

  'conmebol libertadores': 'كوبا ليبرتادوريس',
  'copa libertadores': 'كوبا ليبرتادوريس',
  'conmebol.libertadores': 'كوبا ليبرتادوريس',

  'botola pro': 'البطولة الاحترافية',
  'botola pro inwi': 'البطولة الاحترافية',
  botola: 'البطولة الاحترافية',
};

const COMPETITION_PARTIAL_AR: Array<[string, string]> = [
  ['conference league', 'دوري المؤتمر الأوروبي'],
  ['europa league', 'الدوري الأوروبي'],
  ['caf champions', 'دوري أبطال أفريقيا'],
  ['champions league', 'دوري أبطال أوروبا'],
  ['premier league', 'الدوري الإنجليزي الممتاز'],
  ['laliga', 'الدوري الإسباني'],
  ['la liga', 'الدوري الإسباني'],
  ['ligue 1', 'الدوري الفرنسي'],
  ['serie a', 'الدوري الإيطالي'],
  ['bundesliga', 'الدوري الألماني'],
  ['primeira liga', 'الدوري البرتغالي'],
  ['portuguese liga', 'الدوري البرتغالي'],
  ['eredivisie', 'الدوري الهولندي'],
  ['africa cup of nations', 'كأس أمم أفريقيا'],
  ['world cup', 'كأس العالم'],
  ['libertadores', 'كوبا ليبرتادوريس'],
  ['botola', 'البطولة الاحترافية'],
];

const ORDER_STATUS_LABELS: Record<string, { fr: string; ar: string }> = {
  PENDING: { fr: 'En attente', ar: 'قيد الانتظار' },
  ACCEPTED: { fr: 'Acceptée', ar: 'مقبول' },
  REFUSED: { fr: 'Refusée', ar: 'مرفوض' },
  PREPARING: { fr: 'En préparation', ar: 'قيد التحضير' },
  READY: { fr: 'Prête', ar: 'جاهز' },
  COMPLETED: { fr: 'Terminée', ar: 'مكتمل' },
  CANCELLED: { fr: 'Annulée', ar: 'ملغي' },
};

const MATCH_STATUS_LABELS: Record<string, { fr: string; ar: string }> = {
  SCHEDULED: { fr: 'À venir', ar: 'قادمة' },
  LIVE: { fr: 'En direct', ar: 'مباشر' },
  FINISHED: { fr: 'Terminé', ar: 'انتهت' },
  POSTPONED: { fr: 'Reporté', ar: 'مؤجلة' },
  CANCELLED: { fr: 'Annulé', ar: 'ملغاة' },
  UNKNOWN: { fr: 'Inconnu', ar: 'غير محدد' },
};

export function translateCategory(name: string, lang: Lang): string {
  if (!name || lang !== 'ar') return name;
  return CATEGORY_AR_MAP[normalizeKey(name)] ?? name;
}

export function translateProduct(name: string, lang: Lang): string {
  if (!name || lang !== 'ar') return name;
  return PRODUCT_AR_MAP[normalizeKey(name)] ?? name;
}

export function translateCompetition(name: string, lang: Lang): string {
  if (!name || lang !== 'ar') return name;
  const key = normalizeKey(name);
  const exact = COMPETITION_AR_MAP[key];
  if (exact) return exact;
  for (const [needle, ar] of COMPETITION_PARTIAL_AR) {
    if (key.includes(needle)) return ar;
  }
  return name;
}

export function translateOrderStatus(status: string, lang: Lang): string {
  if (!status) return status;
  const entry = ORDER_STATUS_LABELS[status.trim().toUpperCase()];
  if (!entry) return status;
  return lang === 'ar' ? entry.ar : entry.fr;
}

export function translateMatchStatus(status: string, lang: Lang): string {
  if (!status) return status;
  const entry = MATCH_STATUS_LABELS[status.trim().toUpperCase()];
  if (!entry) return status;
  return lang === 'ar' ? entry.ar : entry.fr;
}
