const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');
const prisma = new PrismaClient();

async function main() {
  const hashedPassword = await bcrypt.hash('password123', 10);
  await prisma.user.update({
    where: { email: 'experto@fosiles.com' },
    data: { password: hashedPassword }
  });
  console.log('Password del experto actualizado a: password123');
}

main()
  .then(() => prisma.disconnect())
  .catch(e => { console.error(e); prisma.disconnect(); process.exit(1); });
