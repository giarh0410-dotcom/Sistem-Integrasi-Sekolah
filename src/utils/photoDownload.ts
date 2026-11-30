import { saveAs } from 'file-saver';
import JSZip from 'jszip';
import { Siswa } from '../types/school';
import { getStudentPhoto } from '../lib/studentPhoto';

/**
 * Converts a data URL to a Blob
 */
function dataUrlToBlob(dataUrl: string): Blob {
  const arr = dataUrl.split(',');
  const mimeMatch = arr[0].match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
  const bstr = atob(arr[1]);
  let n = bstr.length;
  const u8arr = new Uint8Array(n);
  while (n--) {
    u8arr[n] = bstr.charCodeAt(n);
  }
  return new Blob([u8arr], { type: mime });
}

/**
 * Creates a clean filename from student data
 */
export function getStudentPhotoFilename(siswa: Siswa, extension: string = 'jpg'): string {
  const cleanId = (siswa.nis || siswa.nisn || siswa.id || 'siswa').replace(/[^a-zA-Z0-9_-]/g, '_');
  const cleanName = (siswa.nama || 'Tanpa_Nama')
    .replace(/[^a-zA-Z0-9_\s-]/g, '')
    .trim()
    .replace(/\s+/g, '_');
  const cleanKelas = (siswa.kelas || '')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .trim();
  
  if (cleanKelas) {
    return `${cleanKelas}_${cleanId}_${cleanName}.${extension}`;
  }
  return `${cleanId}_${cleanName}.${extension}`;
}

/**
 * Fetches an image URL and returns a Blob with fallbacks
 */
export async function getPhotoBlob(url: string): Promise<Blob> {
  if (url.startsWith('data:')) {
    return dataUrlToBlob(url);
  }

  // Try direct fetch
  try {
    const res = await fetch(url, { mode: 'cors' });
    if (res.ok) {
      return await res.blob();
    }
  } catch {
    // CORS or network fallback via offscreen canvas
  }

  // Fallback via Image element and Canvas
  return new Promise<Blob>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || 300;
        canvas.height = img.naturalHeight || 400;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context not available'));
          return;
        }
        ctx.drawImage(img, 0, 0);
        canvas.toBlob(
          blob => {
            if (blob) resolve(blob);
            else reject(new Error('Failed to generate image blob from canvas'));
          },
          'image/jpeg',
          0.92
        );
      } catch (err) {
        reject(err);
      }
    };
    img.onerror = () => reject(new Error('Failed to load image for download'));
    img.src = url;
  });
}

/**
 * Downloads a single student photo directly to browser
 */
export async function downloadSingleStudentPhoto(siswa: Siswa): Promise<boolean> {
  try {
    const photoUrl = getStudentPhoto(siswa);
    const filename = getStudentPhotoFilename(siswa, 'jpg');

    if (photoUrl.startsWith('data:')) {
      const blob = dataUrlToBlob(photoUrl);
      saveAs(blob, filename);
      return true;
    }

    try {
      const blob = await getPhotoBlob(photoUrl);
      saveAs(blob, filename);
      return true;
    } catch {
      // Direct link fallback
      const link = document.createElement('a');
      link.href = photoUrl;
      link.download = filename;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      return true;
    }
  } catch (err) {
    console.error('Error downloading student photo:', err);
    return false;
  }
}

/**
 * Downloads multiple student photos bundled inside a single ZIP file
 */
export async function downloadBatchStudentPhotos(
  students: Siswa[],
  zipFilename: string = 'Foto_Siswa',
  onProgress?: (processed: number, total: number, currentName: string) => void
): Promise<{ success: boolean; count: number; failed: number }> {
  if (students.length === 0) {
    return { success: false, count: 0, failed: 0 };
  }

  const zip = new JSZip();
  const folder = zip.folder(zipFilename) || zip;
  let successCount = 0;
  let failCount = 0;

  for (let i = 0; i < students.length; i++) {
    const s = students[i];
    if (onProgress) {
      onProgress(i + 1, students.length, s.nama);
    }

    try {
      const photoUrl = getStudentPhoto(s);
      const filename = getStudentPhotoFilename(s, 'jpg');
      const blob = await getPhotoBlob(photoUrl);
      folder.file(filename, blob);
      successCount++;
    } catch (e) {
      console.warn(`Failed to package photo for ${s.nama}:`, e);
      failCount++;
    }
  }

  if (successCount === 0) {
    return { success: false, count: 0, failed: failCount };
  }

  const zipBlob = await zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 }
  });

  const finalZipName = `${zipFilename.replace(/[^a-zA-Z0-9_-]/g, '_')}.zip`;
  saveAs(zipBlob, finalZipName);

  return { success: true, count: successCount, failed: failCount };
}
