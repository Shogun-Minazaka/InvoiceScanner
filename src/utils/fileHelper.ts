import type { UploadedDocument } from '../types/voucher';

const MAX_INLINE_BYTES = 18 * 1024 * 1024; // 18 MB safe limit for Gemini inline upload

function fileToBase64(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('No se pudo leer el archivo seleccionado.'));
    reader.readAsDataURL(file);
  });
}

async function compressImageIfNeeded(file: File): Promise<{ blob: Blob; mimeType: string }> {
  // Keep small images untouched to preserve maximum OCR clarity
  if (file.size <= 3.5 * 1024 * 1024) {
    return { blob: file, mimeType: file.type || 'image/jpeg' };
  }

  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const maxDim = 2200;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        const scale = maxDim / Math.max(width, height);
        width = Math.round(width * scale);
        height = Math.round(height * scale);
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve({ blob: file, mimeType: file.type || 'image/jpeg' });
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (blob) {
            resolve({ blob, mimeType: 'image/jpeg' });
          } else {
            resolve({ blob: file, mimeType: file.type || 'image/jpeg' });
          }
        },
        'image/jpeg',
        0.88,
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve({ blob: file, mimeType: file.type || 'image/jpeg' });
    };

    img.src = objectUrl;
  });
}

export async function prepareUploadedDocument(file: File): Promise<UploadedDocument> {
  const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
  const isImage = file.type.startsWith('image/');

  if (!isPdf && !isImage) {
    throw new Error('Formato no soportado. Sube una imagen (JPG, PNG, WebP) o un archivo PDF.');
  }

  let processedBlob: Blob = file;
  let mimeType = isPdf ? 'application/pdf' : file.type || 'image/jpeg';

  if (isImage) {
    const compressed = await compressImageIfNeeded(file);
    processedBlob = compressed.blob;
    mimeType = compressed.mimeType;
  }

  if (processedBlob.size > MAX_INLINE_BYTES) {
    throw new Error('El archivo excede el límite de 18 MB. Comprime el PDF o usa una foto más ligera.');
  }

  const base64Data = await fileToBase64(processedBlob);
  const previewUrl = URL.createObjectURL(processedBlob);

  return {
    fileName: file.name,
    mimeType,
    sizeBytes: processedBlob.size,
    base64Data,
    previewUrl,
    isPdf,
    isDemo: false,
  };
}
