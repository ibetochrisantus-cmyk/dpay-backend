const prisma = require('./prisma');

async function main() {
  const users = await prisma.users.findMany({
    select: { id: true, email: true, balance: true },
  });
  console.log(users);
}

main().finally(() => prisma.$disconnect());
