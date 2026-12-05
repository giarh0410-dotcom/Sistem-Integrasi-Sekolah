/**
 * Auto Image Compressor Utility
 * Otomatis mengompresi pas foto, gambar produk, logo sekolah, dan stimulus CBT
 * saat diunggah sehingga ukuran file berkurang hingga 90-98% tanpa mengurangi kejernihan visual.
 * Mencegah error HTTP 413 (Payload Too Large) saat sinkronisasi ke server.
 */

export interface ImageCompressorOptions {
  maxWidth?: number;
  maxHeight?: number;
  quality?: number; // 0.1 to 1.0 (default: 0.72)
  mimeType?: 'image/jpeg' | 'image/webp' | 'image/png' | 'auto';
  targetMaxKB?: number; // default: 45KB for avatar, guarantees lightweight storage
  removeLightBg?: boolean; // specifically for logos
}

export interface CompressedImageResult {
  dataUrl: string;
  originalSizeBytes: number;
  compressedSizeBytes: number;
  savingsPercent: number;
  formattedOriginal: string;
  formattedCompressed: string;
  width: number;
  height: number;
}

export function formatBytes(bytes: number, decimals = 1): string {
  if (!bytes || bytes <= 0) return '0 B';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}

function estimateBase64Size(dataUrl: string): number {
  if (!dataUrl) return 0;
  const parts = dataUrl.split(',');
  const base64Str = parts[1] || parts[0] || '';
  return Math.round((base64Str.length * 3) / 4);
}

/**
 * Kompresi otomatis file gambar (File / Blob) ke Base64 Data URL berukuran ultra-ringan
 */
export async function compressImageFile(
  file: File | Blob,
  options: ImageCompressorOptions = {}
): Promise<CompressedImageResult> {
  const originalSize = file.size || 0;
  const maxWidth = options.maxWidth ?? 360;
  const maxHeight = options.maxHeight ?? 420;
  let quality = options.quality ?? 0.72;
  const targetMaxKB = options.targetMaxKB ?? 45;
  const removeLightBg = options.removeLightBg ?? false;

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Gagal membaca file gambar'));
    reader.readAsDataURL(file);
  });

  // SVG images do not need canvas rasterization unless specified
  if ((file as File).type === 'image/svg+xml') {
    const compSize = estimateBase64Size(rawDataUrl);
    return {
      dataUrl: rawDataUrl,
      originalSizeBytes: originalSize,
      compressedSizeBytes: compSize,
      savingsPercent: 0,
      formattedOriginal: formatBytes(originalSize),
      formattedCompressed: formatBytes(compSize),
      width: 300,
      height: 300,
    };
  }

  return new Promise<CompressedImageResult>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';

    img.onload = () => {
      try {
        let curWidth = img.naturalWidth || img.width || maxWidth;
        let curHeight = img.naturalHeight || img.height || maxHeight;

        // Proportional scale
        const scale = Math.min(maxWidth / curWidth, maxHeight / curHeight, 1);
        curWidth = Math.max(1, Math.round(curWidth * scale));
        curHeight = Math.max(1, Math.round(curHeight * scale));

        const canvas = document.createElement('canvas');
        canvas.width = curWidth;
        canvas.height = curHeight;
        const ctx = canvas.getContext('2d', { willReadFrequently: removeLightBg });

        if (!ctx) {
          const compSize = estimateBase64Size(rawDataUrl);
          resolve({
            dataUrl: rawDataUrl,
            originalSizeBytes: originalSize,
            compressedSizeBytes: compSize,
            savingsPercent: 0,
            formattedOriginal: formatBytes(originalSize),
            formattedCompressed: formatBytes(compSize),
            width: curWidth,
            height: curHeight,
          });
          return;
        }

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';

        // Choose format
        let outputMime = options.mimeType === 'auto' || !options.mimeType
          ? ((file as File).type === 'image/png' || removeLightBg ? 'image/png' : 'image/jpeg')
          : options.mimeType;

        if (outputMime === 'image/jpeg') {
          // Fill white background for JPEGs
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, curWidth, curHeight);
        }

        ctx.drawImage(img, 0, 0, curWidth, curHeight);

        // Optional background removal for school logos
        if (removeLightBg) {
          try {
            const imgData = ctx.getImageData(0, 0, curWidth, curHeight);
            const data = imgData.data;
            const r0 = data[0];
            const g0 = data[1];
            const b0 = data[2];
            const isLightBg = r0 > 220 && g0 > 220 && b0 > 220;

            if (isLightBg) {
              for (let i = 0; i < data.length; i += 4) {
                const r = data[i];
                const g = data[i + 1];
                const b = data[i + 2];
                if (r > 215 && g > 215 && b > 215) {
                  data[i + 3] = 0;
                }
              }
              ctx.putImageData(imgData, 0, 0);
              outputMime = 'image/png';
            }
          } catch {
            // Ignore cross-origin canvas security errors
          }
        }

        let resultDataUrl = canvas.toDataURL(outputMime, quality);
        let resultSize = estimateBase64Size(resultDataUrl);

        // Iterative reduction if targetMaxKB exceeded and not PNG
        const targetMaxBytes = targetMaxKB * 1024;
        let passes = 0;
        while (resultSize > targetMaxBytes && passes < 3) {
          passes++;
          quality = Math.max(0.45, quality - 0.15);
          curWidth = Math.round(curWidth * 0.85);
          curHeight = Math.round(curHeight * 0.85);

          const tempCanvas = document.createElement('canvas');
          tempCanvas.width = curWidth;
          tempCanvas.height = curHeight;
          const tempCtx = tempCanvas.getContext('2d');
          if (tempCtx) {
            tempCtx.imageSmoothingEnabled = true;
            tempCtx.imageSmoothingQuality = 'high';
            if (outputMime === 'image/jpeg') {
              tempCtx.fillStyle = '#FFFFFF';
              tempCtx.fillRect(0, 0, curWidth, curHeight);
            }
            tempCtx.drawImage(canvas, 0, 0, curWidth, curHeight);
            resultDataUrl = tempCanvas.toDataURL(outputMime, quality);
            resultSize = estimateBase64Size(resultDataUrl);
          } else {
            break;
          }
        }

        const savings = originalSize > 0
          ? Math.max(0, Math.round(((originalSize - resultSize) / originalSize) * 100))
          : 0;

        resolve({
          dataUrl: resultDataUrl,
          originalSizeBytes: originalSize,
          compressedSizeBytes: resultSize,
          savingsPercent: savings,
          formattedOriginal: formatBytes(originalSize),
          formattedCompressed: formatBytes(resultSize),
          width: curWidth,
          height: curHeight,
        });
      } catch (err) {
        console.warn('[ImageCompressor] Canvas compression fallback:', err);
        const compSize = estimateBase64Size(rawDataUrl);
        resolve({
          dataUrl: rawDataUrl,
          originalSizeBytes: originalSize,
          compressedSizeBytes: compSize,
          savingsPercent: 0,
          formattedOriginal: formatBytes(originalSize),
          formattedCompressed: formatBytes(compSize),
          width: 300,
          height: 300,
        });
      }
    };

    img.onerror = () => {
      const compSize = estimateBase64Size(rawDataUrl);
      resolve({
        dataUrl: rawDataUrl,
        originalSizeBytes: originalSize,
        compressedSizeBytes: compSize,
        savingsPercent: 0,
        formattedOriginal: formatBytes(originalSize),
        formattedCompressed: formatBytes(compSize),
        width: 300,
        height: 300,
      });
    };

    img.src = rawDataUrl;
  });
}

/**
 * Kompresi ulang base64 string yang sudah tersimpan agar tidak melebihi batas ukuran
 */
export async function compressBase64String(
  base64Url: string,
  options: ImageCompressorOptions = {}
): Promise<string> {
  if (!base64Url || !base64Url.startsWith('data:image/')) return base64Url;

  const currentSize = estimateBase64Size(base64Url);
  const targetMaxBytes = (options.targetMaxKB ?? 45) * 1024;

  // Jika ukuran sudah kecil, tidak perlu dikompresi lagi
  if (currentSize <= targetMaxBytes) {
    return base64Url;
  }

  try {
    return new Promise<string>((resolve) => {
      const img = new Image();
      img.onload = () => {
        try {
          const maxWidth = options.maxWidth ?? 320;
          const maxHeight = options.maxHeight ?? 360;
          const scale = Math.min(maxWidth / img.width, maxHeight / img.height, 1);
          const w = Math.max(1, Math.round(img.width * scale));
          const h = Math.max(1, Math.round(img.height * scale));

          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) return resolve(base64Url);

          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', options.quality ?? 0.7));
        } catch {
          resolve(base64Url);
        }
      };
      img.onerror = () => resolve(base64Url);
      img.src = base64Url;
    });
  } catch {
    return base64Url;
  }
}
