const { PrismaClient } = require('@prisma/client');

// Reaproveita uma única instância do Prisma Client em toda a app,
// evitando abrir múltiplas conexões com o banco em dev (hot reload).
const prisma = new PrismaClient();

module.exports = prisma;
