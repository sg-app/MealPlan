/* Seed sample meals for autocomplete */
require("dotenv/config");
const { PrismaBetterSqlite3 } = require("@prisma/adapter-better-sqlite3");
const { PrismaClient } = require("@prisma/client");

const url = process.env.DATABASE_URL;
if (!url) {
  throw new Error("DATABASE_URL is not set");
}

const adapter = new PrismaBetterSqlite3({ url });
const prisma = new PrismaClient({ adapter });

async function main() {
  const mealNames = [
    "Spaghetti Bolognese",
    "Spaghetti Carbonara",
    "Lasagne",
    "Pizza",
    "Hünchen Curry",
    "Cordon Bleu",
    "Sushi",
    "Schnitzel",
    "Kartoffelsuppe",
  ];

  for (const name of mealNames) {
    await prisma.meal.upsert({
      where: { name },
      update: {},
      create: { name },
    });
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
