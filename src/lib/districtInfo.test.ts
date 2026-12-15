import { describe, expect, it } from 'vitest';
import { DISTRICTS } from './seo';
import { DISTRICT_INFO, districtAboutValues } from './districtInfo';
import en from '@/i18n/locales/en.json';
import si from '@/i18n/locales/si.json';
import ta from '@/i18n/locales/ta.json';

describe('DISTRICT_INFO', () => {
  it('covers every district page, with the same towns in all three languages', () => {
    expect(Object.keys(DISTRICT_INFO).sort()).toEqual(DISTRICTS.map((d) => d.slug).sort());
    for (const { slug, name } of DISTRICTS) {
      const info = DISTRICT_INFO[slug];
      expect(info.name.en).toBe(name);
      expect(info.towns.en.length).toBeGreaterThanOrEqual(4);
      expect(info.towns.si).toHaveLength(info.towns.en.length);
      expect(info.towns.ta).toHaveLength(info.towns.en.length);
    }
  });

  it('builds the intro values for each language', () => {
    expect(districtAboutValues('galle', 'en')).toEqual({
      district: 'Galle',
      province: 'Southern',
      towns: 'Galle, Hikkaduwa, Ambalangoda, Baddegama, Elpitiya and Unawatuna',
    });
    expect(districtAboutValues('galle', 'si')?.district).toBe('ගාල්ල');
    expect(districtAboutValues('galle', 'ta-LK')?.province).toBe('தென்');
    expect(districtAboutValues('atlantis', 'en')).toBeUndefined();
  });

  it('has the intro sentences in every locale, using all placeholders', () => {
    for (const locale of [en, si, ta]) {
      for (const key of ['districtAbout', 'lostDistrictAbout'] as const) {
        const text = locale.browse[key];
        for (const ph of ['{{district}}', '{{province}}', '{{towns}}']) expect(text).toContain(ph);
      }
    }
  });
});
