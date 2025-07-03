import { createHash } from 'crypto';
import { promises as fs } from 'fs';
import path from 'path';

const MEDIA_DIR = path.resolve(import.meta.dirname, '..', 'media');

// Ensure media directory exists
async function ensureMediaDir() {
  try {
    await fs.access(MEDIA_DIR);
  } catch {
    await fs.mkdir(MEDIA_DIR, { recursive: true });
  }
}

export async function saveMediaFile(base64Data: string, mediaType: string): Promise<string> {
  await ensureMediaDir();
  
  // Extract the data part (remove data:type;base64, prefix)
  const dataMatch = base64Data.match(/^data:([^;]+);base64,(.+)$/);
  if (!dataMatch) {
    throw new Error('Invalid base64 data format');
  }
  
  const [, mimeType, data] = dataMatch;
  const buffer = Buffer.from(data, 'base64');
  
  // Generate a unique filename based on content hash
  const hash = createHash('sha256').update(buffer).digest('hex');
  const extension = getExtensionFromMimeType(mimeType);
  const filename = `${hash}.${extension}`;
  const filepath = path.join(MEDIA_DIR, filename);
  
  // Check if file already exists
  try {
    await fs.access(filepath);
    // File exists, return the URL
    return `/media/${filename}`;
  } catch {
    // File doesn't exist, save it
    await fs.writeFile(filepath, buffer);
    return `/media/${filename}`;
  }
}

function getExtensionFromMimeType(mimeType: string): string {
  const extensions: Record<string, string> = {
    'image/jpeg': 'jpg',
    'image/jpg': 'jpg',
    'image/png': 'png',
    'image/gif': 'gif',
    'image/webp': 'webp',
    'video/mp4': 'mp4',
    'video/webm': 'webm',
    'video/quicktime': 'mov',
    'video/x-msvideo': 'avi',
  };
  
  return extensions[mimeType] || 'bin';
}

export async function deleteMediaFile(mediaUrl: string): Promise<void> {
  if (!mediaUrl.startsWith('/media/')) {
    return;
  }
  
  const filename = path.basename(mediaUrl);
  const filepath = path.join(MEDIA_DIR, filename);
  
  try {
    await fs.unlink(filepath);
  } catch {
    // File doesn't exist or can't be deleted, ignore
  }
}

// Clean up old media files (optional, for maintenance)
export async function cleanupOldMedia(maxAgeHours: number = 24 * 7): Promise<void> {
  await ensureMediaDir();
  
  const files = await fs.readdir(MEDIA_DIR);
  const cutoffTime = Date.now() - (maxAgeHours * 60 * 60 * 1000);
  
  for (const file of files) {
    const filepath = path.join(MEDIA_DIR, file);
    const stats = await fs.stat(filepath);
    
    if (stats.mtime.getTime() < cutoffTime) {
      await fs.unlink(filepath);
    }
  }
}