// Local facts for the 25 district pages (/adopt/:district and /lost-pets/:district):
// the province and some of the main towns, in English, Sinhala and Tamil. Used
// for each page's intro paragraph (browse.districtAbout / browse.lostDistrictAbout),
// so the pages aren't near-duplicates. Geography only — no vets, shelters or
// rescuers are named, since those would need checking by the owner.

type Lang = 'en' | 'si' | 'ta';
type Text = Record<Lang, string>;

const PROVINCES = {
  western: { en: 'Western', si: 'බස්නාහිර', ta: 'மேல்' },
  central: { en: 'Central', si: 'මධ්‍යම', ta: 'மத்திய' },
  southern: { en: 'Southern', si: 'දකුණු', ta: 'தென்' },
  northern: { en: 'Northern', si: 'උතුරු', ta: 'வட' },
  eastern: { en: 'Eastern', si: 'නැගෙනහිර', ta: 'கிழக்கு' },
  northWestern: { en: 'North Western', si: 'වයඹ', ta: 'வடமேல்' },
  northCentral: { en: 'North Central', si: 'උතුරු මැද', ta: 'வடமத்திய' },
  uva: { en: 'Uva', si: 'ඌව', ta: 'ஊவா' },
  sabaragamuwa: { en: 'Sabaragamuwa', si: 'සබරගමුව', ta: 'சப்ரகமுவ' },
} satisfies Record<string, Text>;

interface DistrictInfo {
  name: Text;
  province: keyof typeof PROVINCES;
  towns: Record<Lang, string[]>;
}

/** Keyed by the district slug used in the URLs (see DISTRICTS in seo.ts). */
export const DISTRICT_INFO: Record<string, DistrictInfo> = {
  colombo: {
    name: { en: 'Colombo', si: 'කොළඹ', ta: 'கொழும்பு' },
    province: 'western',
    towns: {
      en: ['Dehiwala-Mount Lavinia', 'Moratuwa', 'Sri Jayawardenepura Kotte', 'Maharagama', 'Kaduwela', 'Homagama', 'Avissawella'],
      si: ['දෙහිවල-ගල්කිස්ස', 'මොරටුව', 'ශ්‍රී ජයවර්ධනපුර කෝට්ටේ', 'මහරගම', 'කඩුවෙල', 'හෝමාගම', 'අවිස්සාවේල්ල'],
      ta: ['தெஹிவளை-கல்கிசை', 'மொரட்டுவை', 'ஸ்ரீ ஜயவர்தனபுர கோட்டை', 'மகரகம', 'கடுவெல', 'ஹோமாகம', 'அவிசாவளை'],
    },
  },
  gampaha: {
    name: { en: 'Gampaha', si: 'ගම්පහ', ta: 'கம்பஹா' },
    province: 'western',
    towns: {
      en: ['Negombo', 'Gampaha', 'Ja-Ela', 'Wattala', 'Kelaniya', 'Minuwangoda', 'Kadawatha'],
      si: ['මීගමුව', 'ගම්පහ', 'ජා-ඇල', 'වත්තල', 'කැලණිය', 'මිනුවන්ගොඩ', 'කඩවත'],
      ta: ['நீர்கொழும்பு', 'கம்பஹா', 'ஜா-எல', 'வத்தளை', 'களனி', 'மினுவாங்கொடை', 'கடவத்த'],
    },
  },
  kalutara: {
    name: { en: 'Kalutara', si: 'කළුතර', ta: 'களுத்துறை' },
    province: 'western',
    towns: {
      en: ['Kalutara', 'Panadura', 'Horana', 'Beruwala', 'Matugama', 'Bandaragama'],
      si: ['කළුතර', 'පානදුර', 'හොරණ', 'බේරුවල', 'මතුගම', 'බණ්ඩාරගම'],
      ta: ['களுத்துறை', 'பாணந்துறை', 'ஹொரணை', 'பேருவளை', 'மத்துகம', 'பண்டாரகம'],
    },
  },
  kandy: {
    name: { en: 'Kandy', si: 'මහනුවර', ta: 'கண்டி' },
    province: 'central',
    towns: {
      en: ['Kandy', 'Peradeniya', 'Katugastota', 'Gampola', 'Nawalapitiya', 'Kundasale', 'Digana'],
      si: ['මහනුවර', 'පේරාදෙණිය', 'කටුගස්තොට', 'ගම්පොළ', 'නාවලපිටිය', 'කුණ්ඩසාලේ', 'දිගන'],
      ta: ['கண்டி', 'பேராதனை', 'கட்டுகஸ்தோட்டை', 'கம்பளை', 'நாவலப்பிட்டி', 'குண்டசாலை', 'திகன'],
    },
  },
  matale: {
    name: { en: 'Matale', si: 'මාතලේ', ta: 'மாத்தளை' },
    province: 'central',
    towns: {
      en: ['Matale', 'Dambulla', 'Sigiriya', 'Galewela', 'Ukuwela', 'Rattota'],
      si: ['මාතලේ', 'දඹුල්ල', 'සීගිරිය', 'ගලේවෙල', 'උකුවෙල', 'රත්තොට'],
      ta: ['மாத்தளை', 'தம்புள்ளை', 'சிகிரியா', 'கலேவெல', 'உகுவெல', 'ரத்தோட்டை'],
    },
  },
  'nuwara-eliya': {
    name: { en: 'Nuwara Eliya', si: 'නුවරඑළිය', ta: 'நுவரெலியா' },
    province: 'central',
    towns: {
      en: ['Nuwara Eliya', 'Hatton', 'Talawakele', 'Maskeliya', 'Walapane', 'Kotagala'],
      si: ['නුවරඑළිය', 'හැටන්', 'තලවකැලේ', 'මස්කෙළිය', 'වලපනේ', 'කොටගල'],
      ta: ['நுவரெலியா', 'ஹட்டன்', 'தலவாக்கலை', 'மஸ்கெலியா', 'வலப்பனை', 'கொட்டகலை'],
    },
  },
  galle: {
    name: { en: 'Galle', si: 'ගාල්ල', ta: 'காலி' },
    province: 'southern',
    towns: {
      en: ['Galle', 'Hikkaduwa', 'Ambalangoda', 'Baddegama', 'Elpitiya', 'Unawatuna'],
      si: ['ගාල්ල', 'හික්කඩුව', 'අම්බලන්ගොඩ', 'බද්දේගම', 'ඇල්පිටිය', 'උණවටුන'],
      ta: ['காலி', 'ஹிக்கடுவை', 'அம்பலாங்கொடை', 'பத்தேகம', 'எல்பிட்டிய', 'உனவட்டுன'],
    },
  },
  matara: {
    name: { en: 'Matara', si: 'මාතර', ta: 'மாத்தறை' },
    province: 'southern',
    towns: {
      en: ['Matara', 'Weligama', 'Akuressa', 'Dikwella', 'Hakmana', 'Kamburupitiya'],
      si: ['මාතර', 'වැලිගම', 'අකුරැස්ස', 'දික්වැල්ල', 'හක්මන', 'කඹුරුපිටිය'],
      ta: ['மாத்தறை', 'வெலிகம', 'அக்குரஸ்ஸ', 'திக்வெல்ல', 'ஹக்மண', 'கம்புருபிட்டிய'],
    },
  },
  hambantota: {
    name: { en: 'Hambantota', si: 'හම්බන්තොට', ta: 'அம்பாந்தோட்டை' },
    province: 'southern',
    towns: {
      en: ['Hambantota', 'Tangalle', 'Tissamaharama', 'Ambalantota', 'Beliatta', 'Weerawila'],
      si: ['හම්බන්තොට', 'තංගල්ල', 'තිස්සමහාරාමය', 'අම්බලන්තොට', 'බෙලිඅත්ත', 'වීරවිල'],
      ta: ['அம்பாந்தோட்டை', 'தங்காலை', 'திஸ்ஸமகாராமை', 'அம்பலாந்தோட்டை', 'பெலியத்த', 'வீரவில'],
    },
  },
  jaffna: {
    name: { en: 'Jaffna', si: 'යාපනය', ta: 'யாழ்ப்பாணம்' },
    province: 'northern',
    towns: {
      en: ['Jaffna', 'Chavakachcheri', 'Point Pedro', 'Nallur', 'Kopay', 'Chunnakam'],
      si: ['යාපනය', 'චාවකච්චේරි', 'පේදුරුතුඩුව', 'නල්ලූර්', 'කෝපායි', 'චුන්නාකම්'],
      ta: ['யாழ்ப்பாணம்', 'சாவகச்சேரி', 'பருத்தித்துறை', 'நல்லூர்', 'கோப்பாய்', 'சுன்னாகம்'],
    },
  },
  kilinochchi: {
    name: { en: 'Kilinochchi', si: 'කිලිනොච්චි', ta: 'கிளிநொச்சி' },
    province: 'northern',
    towns: {
      en: ['Kilinochchi', 'Paranthan', 'Pallai', 'Poonakary'],
      si: ['කිලිනොච්චි', 'පරන්තන්', 'පල්ලේ', 'පූනකරි'],
      ta: ['கிளிநொச்சி', 'பரந்தன்', 'பளை', 'பூநகரி'],
    },
  },
  mannar: {
    name: { en: 'Mannar', si: 'මන්නාරම', ta: 'மன்னார்' },
    province: 'northern',
    towns: {
      en: ['Mannar', 'Talaimannar', 'Pesalai', 'Murunkan', 'Madhu'],
      si: ['මන්නාරම', 'තලෙයිමන්නාරම', 'පේසාලේ', 'මුරුන්කන්', 'මඩු'],
      ta: ['மன்னார்', 'தலைமன்னார்', 'பேசாலை', 'முருங்கன்', 'மடு'],
    },
  },
  vavuniya: {
    name: { en: 'Vavuniya', si: 'වවුනියාව', ta: 'வவுனியா' },
    province: 'northern',
    towns: {
      en: ['Vavuniya', 'Cheddikulam', 'Nedunkeni', 'Omanthai'],
      si: ['වවුනියාව', 'චෙට්ටිකුලම්', 'නෙඩුන්කේනි', 'ඕමන්තේ'],
      ta: ['வவுனியா', 'செட்டிகுளம்', 'நெடுங்கேணி', 'ஓமந்தை'],
    },
  },
  mullaitivu: {
    name: { en: 'Mullaitivu', si: 'මුලතිව්', ta: 'முல்லைத்தீவு' },
    province: 'northern',
    towns: {
      en: ['Mullaitivu', 'Puthukudiyiruppu', 'Oddusuddan', 'Mankulam'],
      si: ['මුලතිව්', 'පුදුකුඩියිරුප්පු', 'ඔඩ්ඩුසුද්දාන්', 'මාන්කුලම්'],
      ta: ['முல்லைத்தீவு', 'புதுக்குடியிருப்பு', 'ஒட்டுசுட்டான்', 'மாங்குளம்'],
    },
  },
  batticaloa: {
    name: { en: 'Batticaloa', si: 'මඩකලපුව', ta: 'மட்டக்களப்பு' },
    province: 'eastern',
    towns: {
      en: ['Batticaloa', 'Kattankudy', 'Eravur', 'Valaichchenai', 'Kaluwanchikudy'],
      si: ['මඩකලපුව', 'කාත්තන්කුඩි', 'ඒරාවූර්', 'වාලච්චේනේ', 'කළුවාංචිකුඩි'],
      ta: ['மட்டக்களப்பு', 'காத்தான்குடி', 'ஏறாவூர்', 'வாழைச்சேனை', 'களுவாஞ்சிக்குடி'],
    },
  },
  ampara: {
    name: { en: 'Ampara', si: 'අම්පාර', ta: 'அம்பாறை' },
    province: 'eastern',
    towns: {
      en: ['Ampara', 'Kalmunai', 'Akkaraipattu', 'Sammanthurai', 'Pottuvil', 'Uhana'],
      si: ['අම්පාර', 'කල්මුණේ', 'අක්කරේපත්තුව', 'සම්මාන්තුරේ', 'පොතුවිල්', 'උහන'],
      ta: ['அம்பாறை', 'கல்முனை', 'அக்கரைப்பற்று', 'சம்மாந்துறை', 'பொத்துவில்', 'உகன'],
    },
  },
  trincomalee: {
    name: { en: 'Trincomalee', si: 'ත්‍රිකුණාමලය', ta: 'திருகோணமலை' },
    province: 'eastern',
    towns: {
      en: ['Trincomalee', 'Kinniya', 'Kantale', 'Mutur', 'Nilaveli'],
      si: ['ත්‍රිකුණාමලය', 'කින්නියා', 'කන්තලේ', 'මූදූර්', 'නිලාවැලි'],
      ta: ['திருகோணமலை', 'கிண்ணியா', 'கந்தளாய்', 'மூதூர்', 'நிலாவெளி'],
    },
  },
  kurunegala: {
    name: { en: 'Kurunegala', si: 'කුරුණෑගල', ta: 'குருநாகல்' },
    province: 'northWestern',
    towns: {
      en: ['Kurunegala', 'Kuliyapitiya', 'Pannala', 'Narammala', 'Polgahawela', 'Wariyapola', 'Nikaweratiya'],
      si: ['කුරුණෑගල', 'කුලියාපිටිය', 'පන්නල', 'නාරම්මල', 'පොල්ගහවෙල', 'වාරියපොල', 'නිකවැරටිය'],
      ta: ['குருநாகல்', 'குளியாப்பிட்டி', 'பன்னல', 'நாரம்மல', 'பொல்கஹவெல', 'வாரியபொல', 'நிக்கவெரட்டிய'],
    },
  },
  puttalam: {
    name: { en: 'Puttalam', si: 'පුත්තලම', ta: 'புத்தளம்' },
    province: 'northWestern',
    towns: {
      en: ['Puttalam', 'Chilaw', 'Wennappuwa', 'Marawila', 'Nattandiya', 'Anamaduwa'],
      si: ['පුත්තලම', 'හලාවත', 'වෙන්නප්පුව', 'මාරවිල', 'නාත්තන්ඩිය', 'ආනමඩුව'],
      ta: ['புத்தளம்', 'சிலாபம்', 'வென்னப்புவ', 'மாரவில', 'நாத்தாண்டிய', 'ஆனமடுவ'],
    },
  },
  anuradhapura: {
    name: { en: 'Anuradhapura', si: 'අනුරාධපුරය', ta: 'அனுராதபுரம்' },
    province: 'northCentral',
    towns: {
      en: ['Anuradhapura', 'Kekirawa', 'Medawachchiya', 'Mihintale', 'Thambuttegama', 'Eppawala'],
      si: ['අනුරාධපුරය', 'කැකිරාව', 'මැදවච්චිය', 'මිහින්තලේ', 'තඹුත්තේගම', 'එප්පාවල'],
      ta: ['அனுராதபுரம்', 'கெக்கிராவ', 'மதவாச்சி', 'மிகிந்தலை', 'தம்புத்தேகம', 'எப்பாவல'],
    },
  },
  polonnaruwa: {
    name: { en: 'Polonnaruwa', si: 'පොළොන්නරුව', ta: 'பொலன்னறுவை' },
    province: 'northCentral',
    towns: {
      en: ['Polonnaruwa', 'Kaduruwela', 'Hingurakgoda', 'Medirigiriya', 'Minneriya', 'Aralaganwila'],
      si: ['පොළොන්නරුව', 'කදුරුවෙල', 'හිඟුරක්ගොඩ', 'මැදිරිගිරිය', 'මින්නේරිය', 'අරලගංවිල'],
      ta: ['பொலன்னறுவை', 'கதுருவெல', 'ஹிங்குராக்கொட', 'மெதிரிகிரிய', 'மின்னேரியா', 'அரலகங்வில'],
    },
  },
  badulla: {
    name: { en: 'Badulla', si: 'බදුල්ල', ta: 'பதுளை' },
    province: 'uva',
    towns: {
      en: ['Badulla', 'Bandarawela', 'Haputale', 'Ella', 'Welimada', 'Mahiyanganaya', 'Passara'],
      si: ['බදුල්ල', 'බණ්ඩාරවෙල', 'හපුතලේ', 'ඇල්ල', 'වැලිමඩ', 'මහියංගනය', 'පස්සර'],
      ta: ['பதுளை', 'பண்டாரவளை', 'அப்புத்தளை', 'எல்ல', 'வெலிமடை', 'மஹியங்கனை', 'பசறை'],
    },
  },
  monaragala: {
    name: { en: 'Monaragala', si: 'මොණරාගල', ta: 'மொனராகலை' },
    province: 'uva',
    towns: {
      en: ['Monaragala', 'Wellawaya', 'Buttala', 'Bibile', 'Kataragama', 'Siyambalanduwa'],
      si: ['මොණරාගල', 'වැල්ලවාය', 'බුත්තල', 'බිබිලේ', 'කතරගම', 'සියඹලාණ්ඩුව'],
      ta: ['மொனராகலை', 'வெல்லவாய', 'புத்தல', 'பிபிலை', 'கதிர்காமம்', 'சியம்பலாண்டுவ'],
    },
  },
  ratnapura: {
    name: { en: 'Ratnapura', si: 'රත්නපුරය', ta: 'இரத்தினபுரி' },
    province: 'sabaragamuwa',
    towns: {
      en: ['Ratnapura', 'Embilipitiya', 'Balangoda', 'Pelmadulla', 'Eheliyagoda', 'Kuruwita'],
      si: ['රත්නපුරය', 'ඇඹිලිපිටිය', 'බලංගොඩ', 'පෙල්මඩුල්ල', 'ඇහැළියගොඩ', 'කුරුවිට'],
      ta: ['இரத்தினபுரி', 'எம்பிலிப்பிட்டிய', 'பலாங்கொடை', 'பெல்மதுளை', 'எஹெலியகொடை', 'குருவிட்ட'],
    },
  },
  kegalle: {
    name: { en: 'Kegalle', si: 'කෑගල්ල', ta: 'கேகாலை' },
    province: 'sabaragamuwa',
    towns: {
      en: ['Kegalle', 'Mawanella', 'Warakapola', 'Rambukkana', 'Ruwanwella', 'Yatiyantota'],
      si: ['කෑගල්ල', 'මාවනැල්ල', 'වරකාපොල', 'රඹුක්කන', 'රුවන්වැල්ල', 'යටියන්තොට'],
      ta: ['கேகாலை', 'மாவனெல்லை', 'வரக்காப்பொல', 'ரம்புக்கனை', 'ருவன்வெல்ல', 'யட்டியாந்தோட்டை'],
    },
  },
};

const asLang = (lng: string | undefined): Lang => {
  const base = (lng || 'en').split('-')[0];
  return base === 'si' || base === 'ta' ? base : 'en';
};

/** i18n values for a district's intro paragraph in `lng`, or undefined for an unknown slug. */
export function districtAboutValues(slug: string, lng: string | undefined) {
  const info = DISTRICT_INFO[slug];
  if (!info) return undefined;
  const lang = asLang(lng);
  const towns = info.towns[lang];
  return {
    district: info.name[lang],
    province: PROVINCES[info.province][lang],
    // "A, B, C and D" in English; comma-separated in Sinhala and Tamil
    towns: lang === 'en' ? `${towns.slice(0, -1).join(', ')} and ${towns[towns.length - 1]}` : towns.join(', '),
  };
}

/** A district's name in `lng` (English, Sinhala or Tamil), or undefined for an unknown slug. */
export function districtName(slug: string, lng: string | undefined): string | undefined {
  return DISTRICT_INFO[slug]?.name[asLang(lng)];
}
