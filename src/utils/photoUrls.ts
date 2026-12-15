// Helpers for animals.photo_url. Kept apart from imageCompression.ts so listing pages
// don't download the browser-image-compression library just to read a URL.

/**
 * Parse photo_url field — handles both legacy single URL strings
 * and new JSON array format for multiple photos.
 */
export const parsePhotoUrls = (photoUrl: string | null): string[] => {
  if (!photoUrl) return [];

  // Try to parse as JSON array first
  try {
    const parsed = JSON.parse(photoUrl);
    if (Array.isArray(parsed)) {
      return parsed.filter((url: string) => typeof url === 'string' && url.length > 0);
    }
  } catch {
    // Not JSON — it's a legacy single URL
  }

  // Legacy single URL string
  return [photoUrl];
};

/**
 * Get the primary (first) photo URL for card display.
 */
export const getPrimaryPhotoUrl = (photoUrl: string | null): string | null => {
  const urls = parsePhotoUrls(photoUrl);
  return urls.length > 0 ? urls[0] : null;
};
