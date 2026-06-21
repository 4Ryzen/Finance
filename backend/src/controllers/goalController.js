const { z } = require('zod');
const prisma = require('../config/prisma');

const goalSchema = z.object({
  categoryId: z.string().uuid(),
  amountLimit: z.number().positive('Limite precisa ser positivo'),
  month: z.number().int().min(1).max(12),
  year: z.number().int().min(2000),
});

async function list(req, res, next) {
  try {
    const { month, year } = req.query;
    const where = { userId: req.userId };
    if (month && year) {
      where.month = Number(month);
      where.year = Number(year);
    }

    const goals = await prisma.goal.findMany({
      where,
      include: { category: true },
    });

    // Para cada meta, calcula quanto já foi gasto na categoria naquele mês
    const goalsWithProgress = await Promise.all(
      goals.map(async (goal) => {
        const start = new Date(goal.year, goal.month - 1, 1);
        const end = new Date(goal.year, goal.month, 0, 23, 59, 59);

        const transactions = await prisma.transaction.findMany({
          where: {
            userId: req.userId,
            categoryId: goal.categoryId,
            type: 'expense',
            date: { gte: start, lte: end },
          },
        });

        const spent = transactions.reduce((sum, t) => sum + t.amount, 0);
        const percentage = (spent / goal.amountLimit) * 100;

        return {
          ...goal,
          spent,
          percentage: Math.min(percentage, 999), // evita número absurdo na UI
          status: percentage >= 100 ? 'exceeded' : percentage >= 80 ? 'warning' : 'ok',
        };
      })
    );

    res.json({ goals: goalsWithProgress });
  } catch (err) {
    next(err);
  }
}

async function create(req, res, next) {
  try {
    const data = goalSchema.parse(req.body);

    const category = await prisma.category.findFirst({
      where: { id: data.categoryId, userId: req.userId },
    });
    if (!category) {
      return res.status(400).json({ error: 'Categoria inválida' });
    }

    const existing = await prisma.goal.findFirst({
      where: {
        userId: req.userId,
        categoryId: data.categoryId,
        month: data.month,
        year: data.year,
      },
    });
    if (existing) {
      return res.status(409).json({ error: 'Já existe uma meta para essa categoria neste mês' });
    }

    const goal = await prisma.goal.create({
      data: { ...data, userId: req.userId },
      include: { category: true },
    });

    res.status(201).json({ goal });
  } catch (err) {
    next(err);
  }
}

async function update(req, res, next) {
  try {
    const { id } = req.params;
    const data = z.object({ amountLimit: z.number().positive() }).parse(req.body);

    const existing = await prisma.goal.findFirst({ where: { id, userId: req.userId } });
    if (!existing) {
      return res.status(404).json({ error: 'Meta não encontrada' });
    }

    const goal = await prisma.goal.update({
      where: { id },
      data,
      include: { category: true },
    });

    res.json({ goal });
  } catch (err) {
    next(err);
  }
}

async function remove(req, res, next) {
  try {
    const { id } = req.params;

    const existing = await prisma.goal.findFirst({ where: { id, userId: req.userId } });
    if (!existing) {
      return res.status(404).json({ error: 'Meta não encontrada' });
    }

    await prisma.goal.delete({ where: { id } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}

module.exports = { list, create, update, remove };
