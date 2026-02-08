import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log("Testing DB connection...");
  const start = Date.now();
  try {
    const count = await prisma.word.count();
    const duration = Date.now() - start;
    console.log(`Connection successful! Word count: ${count}. Duration: ${duration}ms`);
  } catch (e) {
    console.error("Connection failed:", e);
  } finally {
    await prisma.$disconnect();
  }
}

main();
