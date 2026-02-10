import OpenAI from 'openai';
import { db } from '../db';
import { tequilas, brands } from '../../shared/schema';
import { isNotNull, sql, gt } from 'drizzle-orm';
import { writeFileSync, readFileSync, existsSync } from 'fs';

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

const BATCH_SIZE = 40;
const DELAY_MS = 300;
const PROGRESS_FILE = '/tmp/rewrite-progress.json';

function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

interface DescriptionItem {
  id: number;
  name: string;
  description: string;
}

interface Progress {
  tequilaLastId: number;
  brandLastId: number;
  tequilasUpdated: number;
  brandsUpdated: number;
}

function loadProgress(): Progress {
  if (existsSync(PROGRESS_FILE)) {
    return JSON.parse(readFileSync(PROGRESS_FILE, 'utf-8'));
  }
  return { tequilaLastId: 0, brandLastId: 0, tequilasUpdated: 0, brandsUpdated: 0 };
}

function saveProgress(p: Progress) {
  writeFileSync(PROGRESS_FILE, JSON.stringify(p));
}

async function rewriteBatch(items: DescriptionItem[], type: 'tequila' | 'brand', retryCount = 0): Promise<Map<number, string>> {
  const itemsJson = items.map(i => ({
    id: i.id,
    name: i.name,
    original: i.description,
  }));

  const systemPrompt = type === 'tequila'
    ? `Rewrite tequila descriptions to be original. Preserve ALL facts (aging, barrels, NOM, regions, methods, flavors). Similar length. Approachable voice. Never copy verbatim. Return ONLY JSON: [{"id":N,"rewritten":"text"}]`
    : `Rewrite brand descriptions to be original. Preserve ALL facts (dates, distilleries, NOM, locations, people, methods). Similar length. Approachable voice. Never copy verbatim. Return ONLY JSON: [{"id":N,"rewritten":"text"}]`;

  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-4.1-nano',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: JSON.stringify(itemsJson) },
      ],
      max_tokens: 8192,
      temperature: 0.7,
    });

    const text = response.choices[0]?.message?.content || '';
    const jsonMatch = text.match(/\[[\s\S]*\]/);
    if (!jsonMatch) {
      console.error('  Parse error');
      return new Map();
    }

    const results: Array<{ id: number; rewritten: string }> = JSON.parse(jsonMatch[0]);
    const map = new Map<number, string>();
    for (const r of results) {
      if (r.id && r.rewritten && r.rewritten.length > 10) {
        map.set(r.id, r.rewritten);
      }
    }
    return map;
  } catch (error: any) {
    if ((error.status === 429 || error.message?.includes('rate')) && retryCount < 5) {
      const waitTime = Math.pow(2, retryCount + 1) * 3000;
      console.log(`  Rate limited, wait ${waitTime / 1000}s...`);
      await sleep(waitTime);
      return rewriteBatch(items, type, retryCount + 1);
    }
    console.error(`  Error: ${error.message}`);
    return new Map();
  }
}

async function main() {
  const progress = loadProgress();
  console.log(`Resuming from: tequila ID>${progress.tequilaLastId}, brand ID>${progress.brandLastId}`);
  console.log(`Already done: ${progress.tequilasUpdated} tequilas, ${progress.brandsUpdated} brands\n`);

  const allTequilas = await db
    .select({ id: tequilas.id, name: tequilas.name, description: tequilas.description })
    .from(tequilas)
    .where(sql`${tequilas.description} IS NOT NULL AND LENGTH(${tequilas.description}) > 20 AND ${tequilas.id} > ${progress.tequilaLastId}`)
    .orderBy(tequilas.id);

  const tequilaItems = allTequilas as DescriptionItem[];
  console.log(`Tequilas remaining: ${tequilaItems.length}`);

  for (let i = 0; i < tequilaItems.length; i += BATCH_SIZE) {
    const batch = tequilaItems.slice(i, i + BATCH_SIZE);
    const batchNum = Math.floor(i / BATCH_SIZE) + 1;
    const totalBatches = Math.ceil(tequilaItems.length / BATCH_SIZE);
    process.stdout.write(`T ${batchNum}/${totalBatches}...`);

    const rewrites = await rewriteBatch(batch, 'tequila');

    for (const [id, newDesc] of rewrites) {
      await db.update(tequilas).set({ description: newDesc }).where(sql`${tequilas.id} = ${id}`);
      progress.tequilasUpdated++;
    }

    progress.tequilaLastId = batch[batch.length - 1].id;
    saveProgress(progress);
    console.log(` ${rewrites.size}/${batch.length} ok (total: ${progress.tequilasUpdated})`);
    await sleep(DELAY_MS);
  }

  const allBrands = await db
    .select({ id: brands.id, name: brands.name, description: brands.description })
    .from(brands)
    .where(sql`${brands.description} IS NOT NULL AND LENGTH(${brands.description}) > 20 AND ${brands.id} > ${progress.brandLastId}`)
    .orderBy(brands.id);

  const brandItems = allBrands as DescriptionItem[];
  console.log(`\nBrands remaining: ${brandItems.length}`);

  for (let i = 0; i < brandItems.length; i += BATCH_SIZE) {
    const batch = brandItems.slice(i, i + BATCH_SIZE);
    const batchNum = Math.floor(i / BATCH_SIZE) + 1;
    const totalBatches = Math.ceil(brandItems.length / BATCH_SIZE);
    process.stdout.write(`B ${batchNum}/${totalBatches}...`);

    const rewrites = await rewriteBatch(batch, 'brand');

    for (const [id, newDesc] of rewrites) {
      await db.update(brands).set({ description: newDesc }).where(sql`${brands.id} = ${id}`);
      progress.brandsUpdated++;
    }

    progress.brandLastId = batch[batch.length - 1].id;
    saveProgress(progress);
    console.log(` ${rewrites.size}/${batch.length} ok (total: ${progress.brandsUpdated})`);
    await sleep(DELAY_MS);
  }

  console.log(`\n=== DONE === ${progress.tequilasUpdated} tequilas + ${progress.brandsUpdated} brands rewritten`);
}

main().catch(console.error);
