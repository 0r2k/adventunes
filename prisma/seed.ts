import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import "dotenv/config";

const connectionString = process.env.DATABASE_URL;
const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  await prisma.$executeRawUnsafe(`CREATE EXTENSION IF NOT EXISTS pg_trgm;`);

  await prisma.category.upsert({
    where: { slug: "himno" },
    update: { name: "Himno", isDefault: true },
    create: { name: "Himno", slug: "himno", isDefault: true },
  });

  await prisma.$executeRawUnsafe(`
    CREATE INDEX IF NOT EXISTS hymn_title_trgm_idx
    ON "Hymn"
    USING GIN (title gin_trgm_ops);
  `);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
