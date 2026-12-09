/**
 * High-performance client-side image compressor.
 * Downscales oversized photos and converts them into compact JPEG data URLs
 * to ensure that browser storage limits (localStorage 5MB limit) are never exceeded.
 */

export async function compressImage(
  input: File | Blob | string,
  maxWidth = 360,
  maxHeight = 360,
  quality = 0.8
): Promise<string> {
  // If it's a standard web URL (http/https), no need to compress base64
  if (typeof input === 'string' && (input.startsWith('http://') || input.startsWith('https://'))) {
    return input;
  }

  return new Promise((resolve) => {
    let sourceUrl = '';
    let isObjectUrl = false;

    if (typeof input === 'string') {
      sourceUrl = input;
    } else if (input && typeof (input as any) === 'object') {
      sourceUrl = URL.createObjectURL(input as Blob);
      isObjectUrl = true;
    } else {
      resolve('');
      return;
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';

    img.onload = () => {
      try {
        let { width, height } = img;

        // Calculate aspect-ratio preserved dimensions
        if (width > maxWidth || height > maxHeight) {
          if (width / height > maxWidth / maxHeight) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          } else {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        // Prevent zero dimensions
        width = Math.max(1, width);
        height = Math.max(1, height);

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          if (isObjectUrl) URL.revokeObjectURL(sourceUrl);
          resolve(sourceUrl);
          return;
        }

        // Fill background white in case of transparent PNG converted to JPEG
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);

        // Draw image smoothly
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, width, height);

        // Convert to optimized JPEG
        const compressedDataUrl = canvas.toDataURL('image/jpeg', quality);

        if (isObjectUrl) {
          URL.revokeObjectURL(sourceUrl);
        }

        resolve(compressedDataUrl);
      } catch (err) {
        console.warn('Image compression fallback to source:', err);
        if (isObjectUrl) URL.revokeObjectURL(sourceUrl);
        resolve(sourceUrl);
      }
    };

    img.onerror = () => {
      if (isObjectUrl) URL.revokeObjectURL(sourceUrl);
      // Return whatever we had if image fails loading
      resolve(typeof input === 'string' ? input : '');
    };

    img.src = sourceUrl;
  });
}
