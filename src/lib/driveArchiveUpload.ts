/**
 * Helper upload file dokumen langsung ke Google Drive (scope: drive.file)
 * untuk modul Pengarsipan Dokumen Digital.
 */

const ARCHIVE_FOLDER_NAME = 'Arsip Dokumen Digital - Sisma Pro';

async function findOrCreateArchiveFolder(accessToken: string): Promise<string | null> {
  try {
    const q = encodeURIComponent(
      `name='${ARCHIVE_FOLDER_NAME}' and mimeType='application/vnd.google-apps.folder' and trashed=false`
    );
    const searchRes = await fetch(
      `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name)&spaces=drive`,
      {
        headers: { Authorization: `Bearer ${accessToken}` }
      }
    );
    if (searchRes.ok) {
      const data = await searchRes.json();
      if (Array.isArray(data?.files) && data.files.length > 0 && data.files[0]?.id) {
        return String(data.files[0].id);
      }
    }

    const createRes = await fetch('https://www.googleapis.com/drive/v3/files?fields=id', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        name: ARCHIVE_FOLDER_NAME,
        mimeType: 'application/vnd.google-apps.folder'
      })
    });
    if (!createRes.ok) return null;
    const created = await createRes.json();
    return created?.id ? String(created.id) : null;
  } catch {
    return null;
  }
}

export interface DriveUploadResult {
  fileId: string;
  webViewLink: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
}

export async function uploadDocumentToGoogleDrive(
  file: File,
  accessToken: string,
  customTitle?: string
): Promise<DriveUploadResult> {
  if (!accessToken) {
    throw new Error('Akun Google Drive belum terhubung.');
  }

  const folderId = await findOrCreateArchiveFolder(accessToken);
  const metadata: Record<string, any> = {
    name: customTitle ? `${customTitle} - ${file.name}` : file.name
  };
  if (folderId) {
    metadata.parents = [folderId];
  }

  const boundary = `sisma_archive_${Date.now()}`;
  const metaPart = `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(
    metadata
  )}\r\n`;
  const fileHeader = `--${boundary}\r\nContent-Type: ${
    file.type || 'application/octet-stream'
  }\r\n\r\n`;
  const fileFooter = `\r\n--${boundary}--`;

  const bodyBlob = new Blob([metaPart, fileHeader, file, fileFooter], {
    type: `multipart/related; boundary=${boundary}`
  });

  const res = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,mimeType,size,webViewLink',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`
      },
      body: bodyBlob
    }
  );

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Upload ke Google Drive gagal (${res.status}): ${errText.slice(0, 140)}`);
  }

  const uploaded = await res.json();
  const fileId = String(uploaded.id || '');
  const webViewLink =
    uploaded.webViewLink || `https://drive.google.com/file/d/${encodeURIComponent(fileId)}/view`;

  return {
    fileId,
    webViewLink,
    fileName: String(uploaded.name || file.name),
    mimeType: String(uploaded.mimeType || file.type || 'application/octet-stream'),
    sizeBytes: Number(uploaded.size || file.size || 0)
  };
}
