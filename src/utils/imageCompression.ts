import imageCompression from 'browser-image-compression';

/**
 * Compress an image file before uploading to Cloudinary storage.
 * Converts to WebP format, targets ~300KB, and resizes to max 1200px.
 */
export const compressImage = async (file: File): Promise<File> => {
  const options = {
    maxSizeMB: 0.3,              // target ~300KB
    maxWidthOrHeight: 1200,      // resize to fit within 1200px
    useWebWorker: true,          // faster, no UI freeze
    fileType: 'image/webp' as const, // smaller than jpeg
  };

  try {
    const compressedFile = await imageCompression(file, options);
    return compressedFile;
  } catch (err) {
    console.error('Compression error:', err);
    throw err;
  }
};

/**
 * Validate file size before compression (max 5MB).
 */
export const validateImageSize = (file: File): boolean => {
  return file.size <= 5 * 1024 * 1024; // 5MB
};

// Photo URL helpers moved to ./photoUrls (no compression library), re-exported for existing imports.
export { parsePhotoUrls, getPrimaryPhotoUrl } from './photoUrls';
