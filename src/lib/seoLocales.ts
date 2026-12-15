// Sinhala and Tamil titles, descriptions and breadcrumb names for the translated
// public pages (/si/... and /ta/...). English lives in PAGE_META (seo.ts).
import { DISTRICT_INFO } from './districtInfo';
import type { UrlLang } from './langPath';

type Meta = { title: string; description: string };

const STATIC: Record<UrlLang, Record<string, Meta>> = {
  si: {
    '/': {
      title: 'PawConnect — ශ්‍රී ලංකාවේ නොමිලේ සුරතල් සතුන් හදා වඩා ගැනීම සහ නැතිවූ සතුන්',
      description: 'ශ්‍රී ලංකාව පුරා නොමිලේ හදා වඩා ගත හැකි බලු පැටවුන්, පූස් පැටවුන්, බල්ලන් සහ පූසන්. නැතිවූ සහ අතරමං වූ සතුන් ගැන පළ කර, ඔවුන්ට ආදරණීය නිවසක් සොයා දෙන්න.',
    },
    '/animals': {
      title: 'ශ්‍රී ලංකාවේ නොමිලේ හදා වඩා ගත හැකි බල්ලන් සහ පූසන් | PawConnect',
      description: 'ශ්‍රී ලංකාව පුරා නොමිලේ හදා වඩා ගත හැකි බල්ලන්, පූසන්, බලු පැටවුන් සහ පූස් පැටවුන්. PawConnect හරහා හිමිකරුවන් සහ සතුන් බේරාගන්නන් සමඟ සෘජුවම සම්බන්ධ වන්න.',
    },
    '/adopt/dogs': {
      title: 'ශ්‍රී ලංකාවේ නොමිලේ හදා වඩා ගත හැකි බල්ලන් සහ බලු පැටවුන් | PawConnect',
      description: 'ශ්‍රී ලංකාවේ නොමිලේ බලු පැටවුන් සහ බල්ලන්. කොළඹ, මහනුවර, ගාල්ල ඇතුළු දිවයින පුරා නිවසක් සොයන බේරාගත් බල්ලන්.',
    },
    '/adopt/cats': {
      title: 'ශ්‍රී ලංකාවේ නොමිලේ හදා වඩා ගත හැකි පූසන් සහ පූස් පැටවුන් | PawConnect',
      description: 'ශ්‍රී ලංකාවේ නොමිලේ පූස් පැටවුන් සහ පූසන්. කොළඹ, මහනුවර, ගාල්ල ඇතුළු දිවයින පුරා නිවසක් සොයන බේරාගත් පූසන්.',
    },
    '/lost-pets': {
      title: 'ශ්‍රී ලංකාවේ නැතිවූ සහ හමුවූ බල්ලන් සහ පූසන් | PawConnect',
      description: 'ඔබේ බල්ලා හෝ පූසා නැතිවුණාද? ශ්‍රී ලංකාව පුරා නැතිවූ සතුන් පිළිබඳ දැනුම්දීම් බලන්න, නොමිලේ දැනුම්දීමක් පළ කර සතුන් නැවත ඔවුන්ගේ පවුල් වෙත ගෙන යාමට උදව් කරන්න.',
    },
    '/dashboard': {
      title: 'සත්ව බේරාගැනීම් පිළිබඳ සංඛ්‍යාලේඛන | PawConnect',
      description: 'ශ්‍රී ලංකාව පුරා වාර්තා වූ සහ හදා වඩා ගත් අතරමං සතුන් පිළිබඳ සජීවී සංඛ්‍යාලේඛන.',
    },
  },
  ta: {
    '/': {
      title: 'PawConnect — இலங்கையில் இலவச செல்லப்பிராணி தத்தெடுப்பு மற்றும் காணாமல் போன செல்லப்பிராணிகள்',
      description: 'இலங்கை முழுவதும் இலவசமாகத் தத்தெடுக்கக்கூடிய நாய்க்குட்டிகள், பூனைக்குட்டிகள், நாய்கள் மற்றும் பூனைகள். காணாமல் போன மற்றும் தெருவில் உள்ள விலங்குகளைப் பதிவிட்டு, அவற்றுக்கு அன்பான வீட்டைக் கண்டுபிடியுங்கள்.',
    },
    '/animals': {
      title: 'இலங்கையில் இலவசமாகத் தத்தெடுக்கக்கூடிய நாய்கள் மற்றும் பூனைகள் | PawConnect',
      description: 'இலங்கை முழுவதும் இலவசமாகத் தத்தெடுக்கக்கூடிய நாய்கள், பூனைகள், நாய்க்குட்டிகள் மற்றும் பூனைக்குட்டிகள். PawConnect இல் உரிமையாளர்கள் மற்றும் மீட்பாளர்களை நேரடியாகத் தொடர்புகொள்ளுங்கள்.',
    },
    '/adopt/dogs': {
      title: 'இலங்கையில் இலவசமாகத் தத்தெடுக்கக்கூடிய நாய்கள் மற்றும் நாய்க்குட்டிகள் | PawConnect',
      description: 'இலங்கையில் இலவச நாய்க்குட்டிகள் மற்றும் நாய்கள். கொழும்பு, கண்டி, காலி உட்பட நாடு முழுவதும் வீடு தேடும் மீட்கப்பட்ட நாய்கள்.',
    },
    '/adopt/cats': {
      title: 'இலங்கையில் இலவசமாகத் தத்தெடுக்கக்கூடிய பூனைகள் மற்றும் பூனைக்குட்டிகள் | PawConnect',
      description: 'இலங்கையில் இலவச பூனைக்குட்டிகள் மற்றும் பூனைகள். கொழும்பு, கண்டி, காலி உட்பட நாடு முழுவதும் வீடு தேடும் மீட்கப்பட்ட பூனைகள்.',
    },
    '/lost-pets': {
      title: 'இலங்கையில் காணாமல் போன மற்றும் கண்டெடுக்கப்பட்ட நாய்கள் மற்றும் பூனைகள் | PawConnect',
      description: 'உங்கள் நாய் அல்லது பூனை காணாமல் போனதா? இலங்கை முழுவதும் உள்ள அறிவிப்புகளைப் பாருங்கள், இலவசமாகப் பதிவிட்டு செல்லப்பிராணிகளை அவர்களின் குடும்பங்களுடன் மீண்டும் சேர்க்க உதவுங்கள்.',
    },
    '/dashboard': {
      title: 'விலங்கு மீட்புப் புள்ளிவிவரங்கள் | PawConnect',
      description: 'இலங்கை முழுவதும் பதிவான மற்றும் தத்தெடுக்கப்பட்ட தெருவிலங்குகள் பற்றிய நேரடிப் புள்ளிவிவரங்கள்.',
    },
  },
};

const DISTRICT: Record<UrlLang, { adopt: (d: string) => Meta; lost: (d: string) => Meta }> = {
  si: {
    adopt: (d) => ({
      title: `${d} දිස්ත්‍රික්කයේ නොමිලේ හදා වඩා ගත හැකි බල්ලන් සහ පූසන් | PawConnect`,
      description: `${d} දිස්ත්‍රික්කයේ නොමිලේ හදා වඩා ගත හැකි බල්ලන්, බලු පැටවුන්, පූසන් සහ පූස් පැටවුන්, බේරාගත් අතරමං සතුන් ද ඇතුළුව. PawConnect හරහා හිමිකරුවන් සමඟ සෘජුවම සම්බන්ධ වන්න.`,
    }),
    lost: (d) => ({
      title: `${d} දිස්ත්‍රික්කයේ නැතිවූ සහ හමුවූ සුරතල් සතුන් | PawConnect`,
      description: `${d} දිස්ත්‍රික්කයේදී බල්ලෙකු හෝ පූසෙකු නැතිවුණාද, හමුවුණාද? ඔබ අසල නැතිවූ සතුන් පිළිබඳ දැනුම්දීම් බලා, PawConnect හි නොමිලේ පළ කරන්න.`,
    }),
  },
  ta: {
    adopt: (d) => ({
      title: `${d} மாவட்டத்தில் இலவசமாகத் தத்தெடுக்கக்கூடிய நாய்கள் மற்றும் பூனைகள் | PawConnect`,
      description: `${d} மாவட்டத்தில் இலவசமாகத் தத்தெடுக்கக்கூடிய நாய்கள், நாய்க்குட்டிகள், பூனைகள் மற்றும் பூனைக்குட்டிகள், மீட்கப்பட்ட தெருவிலங்குகள் உட்பட. PawConnect இல் உரிமையாளர்களை நேரடியாகத் தொடர்புகொள்ளுங்கள்.`,
    }),
    lost: (d) => ({
      title: `${d} மாவட்டத்தில் காணாமல் போன மற்றும் கண்டெடுக்கப்பட்ட செல்லப்பிராணிகள் | PawConnect`,
      description: `${d} மாவட்டத்தில் நாய் அல்லது பூனை காணாமல் போனதா அல்லது கண்டெடுத்தீர்களா? உங்கள் அருகிலுள்ள அறிவிப்புகளைப் பார்த்து, PawConnect இல் இலவசமாகப் பதிவிடுங்கள்.`,
    }),
  },
};

/** Breadcrumb names used in PAGE_META, translated. District crumbs are "<name> District". */
const CRUMBS: Record<UrlLang, Record<string, string>> = {
  si: {
    Home: 'මුල් පිටුව',
    'Pets for Adoption': 'හදා වඩා ගත හැකි සතුන්',
    'Dogs for Adoption': 'හදා වඩා ගත හැකි බල්ලන්',
    'Cats for Adoption': 'හදා වඩා ගත හැකි පූසන්',
    'Lost Pets': 'නැතිවූ සතුන්',
  },
  ta: {
    Home: 'முகப்பு',
    'Pets for Adoption': 'தத்தெடுக்கக்கூடிய செல்லப்பிராணிகள்',
    'Dogs for Adoption': 'தத்தெடுக்கக்கூடிய நாய்கள்',
    'Cats for Adoption': 'தத்தெடுக்கக்கூடிய பூனைகள்',
    'Lost Pets': 'காணாமல் போன செல்லப்பிராணிகள்',
  },
};
const DISTRICT_CRUMB: Record<UrlLang, (d: string) => string> = {
  si: (d) => `${d} දිස්ත්‍රික්කය`,
  ta: (d) => `${d} மாவட்டம்`,
};

/** Translated title + description for a translated page (path without prefix), or undefined. */
export function localizedMeta(path: string, lang: UrlLang): Meta | undefined {
  if (STATIC[lang][path]) return STATIC[lang][path];
  const m = /^\/(adopt|lost-pets)\/([^/]+)$/.exec(path);
  const info = m && DISTRICT_INFO[m[2]];
  if (!m || !info) return undefined;
  return DISTRICT[lang][m[1] === 'lost-pets' ? 'lost' : 'adopt'](info.name[lang]);
}

/** A PAGE_META breadcrumb name in `lang` (unchanged if unknown). */
export function localizedCrumbName(name: string, lang: UrlLang, path: string): string {
  if (CRUMBS[lang][name]) return CRUMBS[lang][name];
  const slug = /^\/(?:adopt|lost-pets)\/([^/]+)$/.exec(path)?.[1];
  const info = slug && DISTRICT_INFO[slug];
  return info && name.endsWith(' District') ? DISTRICT_CRUMB[lang](info.name[lang]) : name;
}
