// svelte/media/imageFiles.ts
export interface ImageDimensions {
  width: number;
  height: number;
}

export async function readImageDimensions(file: File): Promise<ImageDimensions> {
  if (typeof createImageBitmap === 'function') {
    const bitmap = await createImageBitmap(file);
    const dimensions = { width: bitmap.width, height: bitmap.height };
    bitmap.close?.();
    return dimensions;
  }

  if (typeof Image !== 'undefined' && typeof URL.createObjectURL === 'function') {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const image = new Image();
      image.onload = () => {
        URL.revokeObjectURL(url);
        resolve({ width: image.naturalWidth, height: image.naturalHeight });
      };
      image.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('Could not read image dimensions'));
      };
      image.src = url;
    });
  }

  throw new Error('Cannot read image dimensions in this environment');
}

export type ModernImageFormat = 'avif' | 'webp';

export async function convertToModernImage(
  file: File,
  maxWidth = 1920,
  formats: ModernImageFormat[] = ['avif', 'webp'],
): Promise<File> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return file;
  if (typeof createImageBitmap !== 'function' || typeof document === 'undefined') return file;

  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxWidth / bitmap.width);
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) {
      bitmap.close?.();
      return file;
    }
    context.drawImage(bitmap, 0, 0, width, height);
    bitmap.close?.();

    for (const format of formats) {
      const mime = `image/${format}`;
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((value) => resolve(value), mime, format === 'avif' ? 0.8 : 0.85),
      );
      if (!blob || blob.type !== mime) continue;
      const name = file.name.replace(/\.[^.]+$/, '') + `.${format}`;
      return new File([blob], name, { type: mime });
    }

    return file;
  } catch {
    return file;
  }
}

export async function convertToWebp(file: File, maxWidth = 1920): Promise<File> {
  return convertToModernImage(file, maxWidth, ['webp']);
}
