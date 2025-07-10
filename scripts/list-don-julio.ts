import { db } from "../server/db.js";
import { tequilas } from "../shared/schema.js";
import { eq } from "drizzle-orm";

async function listDonJulioTequilas() {
  try {
    const donJulios = await db.select().from(tequilas).where(eq(tequilas.brand, 'Don Julio'));
    console.log('Don Julio tequilas found:', donJulios.length);
    donJulios.forEach(t => {
      console.log(`ID: ${t.id}, Name: ${t.name}, Type: ${t.type}`);
    });
  } catch (error) {
    console.error('Error:', error);
  }
  process.exit(0);
}

listDonJulioTequilas();