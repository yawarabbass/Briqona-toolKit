import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

const NATIVE_CHUNK_SIZE = 256 * 1024;
const NATIVE_EXPORTS_DIRECTORY = 'briqona-exports';

export async function downloadBlob(
  blob: Blob,
  fileName: string
): Promise<void> {
  try {
    if (Capacitor.isNativePlatform()) {
      await saveNativeFile(blob, fileName);
      return;
    }

    saveBrowserFile(blob, fileName);
  } catch (error) {
    console.error('Unable to export file.', error);
    window.alert('Unable to export the file. Please try again.');
  }
}

function saveBrowserFile(blob: Blob, fileName: string): void {
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = fileName;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}

async function saveNativeFile(blob: Blob, fileName: string): Promise<void> {
  const exportId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const exportDirectory = `${NATIVE_EXPORTS_DIRECTORY}/${exportId}`;
  const safeFileName = fileName.replace(/[\\/]/g, '_') || 'download';
  const path = `${exportDirectory}/${safeFileName}`;

  try {
    await Filesystem.writeFile({
      path,
      data: '',
      directory: Directory.Cache,
      recursive: true
    });

    for (let offset = 0; offset < blob.size; offset += NATIVE_CHUNK_SIZE) {
      const end = Math.min(offset + NATIVE_CHUNK_SIZE, blob.size);
      const base64Chunk = await readAsBase64(blob.slice(offset, end));
      await Filesystem.appendFile({
        path,
        data: base64Chunk,
        directory: Directory.Cache
      });
    }

    const { uri } = await Filesystem.getUri({
      path,
      directory: Directory.Cache
    });
    await Share.share({
      files: [uri],
      title: fileName,
      dialogTitle: fileName
    });
  } finally {
    try {
      await Filesystem.rmdir({
        path: exportDirectory,
        directory: Directory.Cache,
        recursive: true
      });
    } catch (cleanupError) {
      console.error('Unable to remove a temporary export.', cleanupError);
    }
  }
}

function readAsBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('The exported file could not be read.'));
        return;
      }

      const separator = reader.result.indexOf(',');
      if (separator < 0) {
        reject(new Error('The exported file could not be encoded.'));
        return;
      }

      resolve(reader.result.slice(separator + 1));
    };
    reader.onerror = () => {
      reject(reader.error ?? new Error('The exported file could not be read.'));
    };
    reader.readAsDataURL(blob);
  });
}
