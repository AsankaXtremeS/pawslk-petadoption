import { useEffect, useState } from 'react';
import { findDistrictByName } from '@/lib/seo';

/**
 * District of a free-text location ("Kulupana, horana" -> Kalutara), as
 * { name, slug }, or undefined. The matcher needs the Sri Lanka address data
 * (~27 KB gzip), so it loads after the page has rendered.
 */
export function useDistrictOf(location: string | null | undefined) {
  const [district, setDistrict] = useState<ReturnType<typeof findDistrictByName>>();
  useEffect(() => {
    let cancelled = false;
    setDistrict(undefined);
    if (!location) return;
    import('@/utils/districtMatch')
      .then(({ districtOf }) => {
        if (!cancelled) setDistrict(findDistrictByName(districtOf(location)));
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [location]);
  return district;
}
