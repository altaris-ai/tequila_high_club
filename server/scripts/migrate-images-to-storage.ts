import { db } from '../db';
import { tequilas, brands } from '@shared/schema';
import { sql, eq, like, or, isNull } from 'drizzle-orm';
import { Storage } from '@google-cloud/storage';

const REPLIT_SIDECAR_ENDPOINT = "http://127.0.0.1:1106";
const BUCKET_ID = process.env.DEFAULT_OBJECT_STORAGE_BUCKET_ID || '';
const PUBLIC_DIR = (process.env.PUBLIC_OBJECT_SEARCH_PATHS || '').split(',')[0]?.trim() || '';

const BATCH_SIZE = 50;
const DELAY_MS = 200;
const MAX_RETRIES = 2;
const TIMEOUT_MS = 10000;

const objectStorageClient = new Storage({
  credentials: {
    audience: "replit",
    subject_token_type: "access_token",
    token_url: `${REPLIT_SIDECAR_ENDPOINT}/token`,
    type: "external_account",
    credential_source: {
      url: `${REPLIT_SIDECAR_ENDPOINT}/credential`,
      format: {
        type: "json",
        subject_token_field_name: "access_token",
      },
    },
    universe_domain: "googleapis.com",
  },
  projectId: "",
});

function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function sanitizeFilename(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\-_.]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 100);
}

function getExtensionFromUrl(url: string): string {
  const match = url.match(/\.(jpg|jpeg|png|gif|webp|svg)/i);
  return match ? match[1].toLowerCase() : 'jpg';
}

async function downloadImage(url: string): Promise<{ buffer: Buffer; contentType: string } | null> {
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
      
      const response = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          'Accept': 'image/*',
        },
        signal: controller.signal,
        redirect: 'follow',
      });
      
      clearTimeout(timeout);
      
      if (!response.ok) {
        if (attempt < MAX_RETRIES) {
          await delay(1000 * attempt);
          continue;
        }
        return null;
      }
      
      const arrayBuffer = await response.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      
      if (buffer.length < 100) {
        return null;
      }
      
      const contentType = response.headers.get('content-type') || 'image/jpeg';
      return { buffer, contentType };
    } catch (error) {
      if (attempt < MAX_RETRIES) {
        await delay(1000 * attempt);
        continue;
      }
      return null;
    }
  }
  return null;
}

async function uploadToStorage(buffer: Buffer, objectPath: string, contentType: string): Promise<string | null> {
  try {
    const { bucketName, objectName } = parseObjectPath(objectPath);
    const bucket = objectStorageClient.bucket(bucketName);
    const file = bucket.file(objectName);
    
    await file.save(buffer, {
      metadata: {
        contentType,
        cacheControl: 'public, max-age=31536000',
      },
    });
    
    return objectPath;
  } catch (error: any) {
    console.error(`Upload error for ${objectPath}: ${error.message}`);
    return null;
  }
}

function parseObjectPath(path: string): { bucketName: string; objectName: string } {
  if (!path.startsWith('/')) path = `/${path}`;
  const parts = path.split('/');
  if (parts.length < 3) throw new Error('Invalid path');
  return {
    bucketName: parts[1],
    objectName: parts.slice(2).join('/'),
  };
}

async function migrateTequilaImages() {
  console.log('=== TEQUILA IMAGE MIGRATION ===');
  console.log(`Bucket: ${BUCKET_ID}`);
  console.log(`Public dir: ${PUBLIC_DIR}`);
  
  if (!PUBLIC_DIR) {
    console.error('PUBLIC_OBJECT_SEARCH_PATHS not configured');
    return;
  }
  
  const externalTequilas = await db.select({
    id: tequilas.id,
    name: tequilas.name,
    brand: tequilas.brand,
    imageUrl: tequilas.imageUrl,
  })
  .from(tequilas)
  .where(
    or(
      like(tequilas.imageUrl, '%kuinak.com%'),
      like(tequilas.imageUrl, '%agavematchmaker%')
    )
  );
  
  console.log(`Found ${externalTequilas.length} tequilas with external images to migrate`);
  
  let migrated = 0;
  let failed = 0;
  let skipped = 0;
  
  for (let i = 0; i < externalTequilas.length; i += BATCH_SIZE) {
    const batch = externalTequilas.slice(i, i + BATCH_SIZE);
    
    const results = await Promise.allSettled(
      batch.map(async (tequila) => {
        if (!tequila.imageUrl) {
          skipped++;
          return;
        }
        
        const imageData = await downloadImage(tequila.imageUrl);
        if (!imageData) {
          failed++;
          return;
        }
        
        const ext = getExtensionFromUrl(tequila.imageUrl);
        const brandSlug = sanitizeFilename(tequila.brand || 'unknown');
        const nameSlug = sanitizeFilename(tequila.name || `tequila-${tequila.id}`);
        const objectPath = `${PUBLIC_DIR}/tequilas/${brandSlug}/${nameSlug}.${ext}`;
        
        const uploadedPath = await uploadToStorage(imageData.buffer, objectPath, imageData.contentType);
        if (!uploadedPath) {
          failed++;
          return;
        }
        
        const serveUrl = `/api/storage/tequilas/${brandSlug}/${nameSlug}.${ext}`;
        
        await db.update(tequilas)
          .set({ imageUrl: serveUrl })
          .where(eq(tequilas.id, tequila.id));
        
        migrated++;
      })
    );
    
    const progress = Math.round(((i + batch.length) / externalTequilas.length) * 100);
    console.log(`[${progress}%] Migrated: ${migrated} | Failed: ${failed} | Skipped: ${skipped} | Total: ${i + batch.length}/${externalTequilas.length}`);
    
    if (i + BATCH_SIZE < externalTequilas.length) {
      await delay(DELAY_MS);
    }
  }
  
  console.log(`\n=== TEQUILA MIGRATION COMPLETE ===`);
  console.log(`Migrated: ${migrated}`);
  console.log(`Failed: ${failed}`);
  console.log(`Skipped: ${skipped}`);
  
  return { migrated, failed, skipped };
}

async function migrateBrandImages() {
  console.log('\n=== BRAND IMAGE MIGRATION ===');
  
  const externalBrands = await db.select({
    id: brands.id,
    name: brands.name,
    imageUrl: brands.imageUrl,
  })
  .from(brands)
  .where(
    or(
      like(brands.imageUrl, '%kuinak.com%'),
      like(brands.imageUrl, '%agavematchmaker%')
    )
  );
  
  console.log(`Found ${externalBrands.length} brands with external images to migrate`);
  
  let migrated = 0;
  let failed = 0;
  let skipped = 0;
  
  for (let i = 0; i < externalBrands.length; i += BATCH_SIZE) {
    const batch = externalBrands.slice(i, i + BATCH_SIZE);
    
    await Promise.allSettled(
      batch.map(async (brand) => {
        if (!brand.imageUrl) {
          skipped++;
          return;
        }
        
        const imageData = await downloadImage(brand.imageUrl);
        if (!imageData) {
          failed++;
          return;
        }
        
        const ext = getExtensionFromUrl(brand.imageUrl);
        const nameSlug = sanitizeFilename(brand.name || `brand-${brand.id}`);
        const objectPath = `${PUBLIC_DIR}/brands/${nameSlug}.${ext}`;
        
        const uploadedPath = await uploadToStorage(imageData.buffer, objectPath, imageData.contentType);
        if (!uploadedPath) {
          failed++;
          return;
        }
        
        const serveUrl = `/api/storage/brands/${nameSlug}.${ext}`;
        
        await db.update(brands)
          .set({ imageUrl: serveUrl })
          .where(eq(brands.id, brand.id));
        
        migrated++;
      })
    );
    
    const progress = Math.round(((i + batch.length) / externalBrands.length) * 100);
    console.log(`[${progress}%] Migrated: ${migrated} | Failed: ${failed} | Skipped: ${skipped} | Total: ${i + batch.length}/${externalBrands.length}`);
    
    if (i + BATCH_SIZE < externalBrands.length) {
      await delay(DELAY_MS);
    }
  }
  
  console.log(`\n=== BRAND MIGRATION COMPLETE ===`);
  console.log(`Migrated: ${migrated}`);
  console.log(`Failed: ${failed}`);
  console.log(`Skipped: ${skipped}`);
  
  return { migrated, failed, skipped };
}

async function main() {
  console.log('========================================');
  console.log('IMAGE MIGRATION TO OBJECT STORAGE');
  console.log(`Started: ${new Date().toISOString()}`);
  console.log('========================================\n');
  
  const tequilaResult = await migrateTequilaImages();
  const brandResult = await migrateBrandImages();
  
  console.log('\n========================================');
  console.log('MIGRATION SUMMARY');
  console.log('========================================');
  console.log(`Tequilas: ${tequilaResult?.migrated || 0} migrated, ${tequilaResult?.failed || 0} failed`);
  console.log(`Brands: ${brandResult?.migrated || 0} migrated, ${brandResult?.failed || 0} failed`);
  console.log(`Completed: ${new Date().toISOString()}`);
  
  const remainingExternal = await db.select({ count: sql<number>`count(*)` })
    .from(tequilas)
    .where(or(
      like(tequilas.imageUrl, '%kuinak.com%'),
      like(tequilas.imageUrl, '%agavematchmaker%')
    ));
  
  console.log(`Remaining external tequila images: ${remainingExternal[0].count}`);
  
  const remainingBrands = await db.select({ count: sql<number>`count(*)` })
    .from(brands)
    .where(or(
      like(brands.imageUrl, '%kuinak.com%'),
      like(brands.imageUrl, '%agavematchmaker%')
    ));
  
  console.log(`Remaining external brand images: ${remainingBrands[0].count}`);
}

main().catch(console.error);
