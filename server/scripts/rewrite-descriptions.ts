import Anthropic from '@anthropic-ai/sdk';
import { db } from '../db';
import { tequilas, brands } from '../../shared/schema';
import { isNotNull, sql } from 'drizzle-orm';

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

const BATCH_SIZE = 25;
const DELAY_MS = 500;

function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

interface DescriptionItem {
  id: number;
  name: string;
  description: string;
}

async function rewriteBatch(items: DescriptionItem[], type: 'tequila' | 'brand'): Promise<Map<number, string>> {
  const itemsJson = items.map(i => ({
    id: i.id,
    name: i.name,
    original: i.description,
  }));

  const systemPrompt = type === 'tequila'
    ? `You are a tequila expert writing original product descriptions for a premium tequila app called Tequila High Club. 
Rewrite each description to be original, engaging, and authentic. 
RULES:
- Preserve ALL factual data: aging periods, barrel types, NOM numbers, regions, production methods, flavor notes
- Keep similar length to original (within 20%)
- Write in a knowledgeable but approachable voice
- Never copy phrases verbatim from the original
- Each description should feel unique and crafted
- Do NOT add marketing hype or superlatives unless the original had them
- Return valid JSON array with id and rewritten fields only`
    : `You are a tequila industry expert writing original brand descriptions for a premium tequila app called Tequila High Club.
Rewrite each brand description to be original, informative, and engaging.
RULES:
- Preserve ALL factual data: founding dates, distillery names, NOM numbers, locations, key people, production methods
- Keep similar length to original (within 20%)
- Write in a knowledgeable but approachable voice
- Never copy phrases verbatim from the original
- Each description should feel unique and well-researched
- Do NOT add marketing hype
- Return valid JSON array with id and rewritten fields only`;

  const userMessage = `Rewrite these ${type} descriptions. Return ONLY a JSON array like [{"id": 1, "rewritten": "new text"}].

${JSON.stringify(itemsJson)}`;

  try {
    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 4096,
      system: systemPrompt,
      messages: [{ role: 'user', content: userMessage }],
    });

    const text = (response.content[0] as any).text;
    const jsonMatch = text.match(/\[[\s\S]*\]/);
    if (!jsonMatch) {
      console.error('Failed to parse JSON from response');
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
    console.error(`API error: ${error.message}`);
    if (error.status === 429) {
      console.log('Rate limited, waiting 30s...');
      await sleep(30000);
    }
    return new Map();
  }
}

async function rewriteTequilaDescriptions() {
  console.log('=== Rewriting Tequila Descriptions ===');

  const allTequilas = await db
    .select({ id: tequilas.id, name: tequilas.name, description: tequilas.description })
    .from(tequilas)
    .where(isNotNull(tequilas.description));

  const items = allTequilas.filter(t => t.description && t.description.length > 20) as DescriptionItem[];
  console.log(`Found ${items.length} tequila descriptions to rewrite`);

  let updated = 0;
  let failed = 0;

  for (let i = 0; i < items.length; i += BATCH_SIZE) {
    const batch = items.slice(i, i + BATCH_SIZE);
    const batchNum = Math.floor(i / BATCH_SIZE) + 1;
    const totalBatches = Math.ceil(items.length / BATCH_SIZE);
    console.log(`Batch ${batchNum}/${totalBatches} (${batch.length} items)...`);

    const rewrites = await rewriteBatch(batch, 'tequila');

    for (const [id, newDesc] of rewrites) {
      try {
        await db.update(tequilas).set({ description: newDesc }).where(sql`${tequilas.id} = ${id}`);
        updated++;
      } catch (err: any) {
        console.error(`Failed to update tequila ${id}: ${err.message}`);
        failed++;
      }
    }

    const batchFailed = batch.length - rewrites.size;
    if (batchFailed > 0) failed += batchFailed;

    console.log(`  Updated: ${rewrites.size}/${batch.length} | Total: ${updated}/${items.length}`);
    await sleep(DELAY_MS);
  }

  console.log(`\nTequila descriptions complete: ${updated} updated, ${failed} failed`);
  return { updated, failed };
}

async function rewriteBrandDescriptions() {
  console.log('\n=== Rewriting Brand Descriptions ===');

  const allBrands = await db
    .select({ id: brands.id, name: brands.name, description: brands.description })
    .from(brands)
    .where(isNotNull(brands.description));

  const items = allBrands.filter(b => b.description && b.description.length > 20) as DescriptionItem[];
  console.log(`Found ${items.length} brand descriptions to rewrite`);

  let updated = 0;
  let failed = 0;

  for (let i = 0; i < items.length; i += BATCH_SIZE) {
    const batch = items.slice(i, i + BATCH_SIZE);
    const batchNum = Math.floor(i / BATCH_SIZE) + 1;
    const totalBatches = Math.ceil(items.length / BATCH_SIZE);
    console.log(`Batch ${batchNum}/${totalBatches} (${batch.length} items)...`);

    const rewrites = await rewriteBatch(batch, 'brand');

    for (const [id, newDesc] of rewrites) {
      try {
        await db.update(brands).set({ description: newDesc }).where(sql`${brands.id} = ${id}`);
        updated++;
      } catch (err: any) {
        console.error(`Failed to update brand ${id}: ${err.message}`);
        failed++;
      }
    }

    const batchFailed = batch.length - rewrites.size;
    if (batchFailed > 0) failed += batchFailed;

    console.log(`  Updated: ${rewrites.size}/${batch.length} | Total: ${updated}/${items.length}`);
    await sleep(DELAY_MS);
  }

  console.log(`\nBrand descriptions complete: ${updated} updated, ${failed} failed`);
  return { updated, failed };
}

async function main() {
  console.log('Starting AI Description Rewrite');
  console.log('Using Claude claude-sonnet-4-20250514 for rewrites\n');

  const tequilaResults = await rewriteTequilaDescriptions();
  const brandResults = await rewriteBrandDescriptions();

  console.log('\n=== FINAL RESULTS ===');
  console.log(`Tequilas: ${tequilaResults.updated} updated, ${tequilaResults.failed} failed`);
  console.log(`Brands: ${brandResults.updated} updated, ${brandResults.failed} failed`);
  console.log(`Total: ${tequilaResults.updated + brandResults.updated} descriptions rewritten`);
}

main().catch(console.error);
