const { z } = require('zod');
const prisma = require('../config/prisma');

const recurringSchema = z.object({
  description: z.string().min(1, 'Descrição é obrigatória'),
  amount: z.number().positive('Valor precisa ser positivo'),
  type: z.enum(['income', 'expense']),
  frequency: z.enum(['monthly', 'weekly']),
  dayOfMonth: z.number().int().min(1).max(28).optional(),
  startDate: z.string(),
  categoryId: z.string().uuid().nullable().optional(),
});

async function list(req, res, next) {
  try {
    const recurring = await prisma.recurringTransaction.findMany({
      where: { userId: req.userId },
      include: { category: true },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ recurring });
  } catch (err) {
    next(err);
  }
}

async function create(req, res, next) {
  try {
    const data = recurringSchema.parse(req.body);

    if (data.frequency === 'monthly' && !data.dayOfMonth) {
      return res.status(400).json({ error: 'dayOfMonth é obrigatório para frequência mensal' });
    }

    if (data.categoryId) {
      const category = await prisma.category.findFirst({
        where: { id: data.categoryId, userId: req.userId },
      });
      if (!category) {
        return res.status(400).json({ error: 'Categoria inválida' });
      }
    }

    const recurring = await prisma.recurringTransaction.create({
      data: {
        description: data.description,
        amount: data.amount,
        type: data.type,
        frequency: data.frequency,
        dayOfMonth: data.dayOfMonth || null,
        startDate: new Date(data.startDate),
        categoryId: data.categoryId || null,
        userId: req.userId,
      },
      include: { category: true },
    });

    res.status(201).json({ recurring });
  } catch (err) {
    next(err);
  }
}

async function update(req, res, next) {
  try {
    const { id } = req.params;
    const data = recurringSchema.partial().parse(req.body);

    const existing = await prisma.recurringTransaction.findFirst({
      where: { id, userId: req.userId },
    });
    if (!existing) {
      return res.status(404).json({ error: 'Recorrência não encontrada' });
    }

    const recurring = await prisma.recurringTransaction.update({
      where: { id },
      data: {
        ...data,
        startDate: data.startDate ? new Date(data.startDate) : undefined,
      },
      include: { category: true },
    });

    res.json({ recurring });
  } catch (err) {
    next(err);
  }
}

async function toggleActive(req, res, next) {
  try {
    const { id } = req.params;

    const existing = await prisma.recurringTransaction.findFirst({
      where: { id, userId: req.userId },
    });
    if (!existing) {
      return res.status(404).json({ error: 'Recorrência não encontrada' });
    }

    const recurring = await prisma.recurringTransaction.update({
      where: { id },
      data: { active: !existing.active },
      include: { category: true },
    });

    res.json({ recurring });
  } catch (err) {
    next(err);
  }
}

async function remove(req, res, next) {
  try {
    const { id } = req.params;

    const existing = await prisma.recurringTransaction.findFirst({
      where: { id, userId: req.userId },
    });
    if (!existing) {
      return res.status(404).json({ error: 'Recorrência não encontrada' });
    }

    await prisma.recurringTransaction.delete({ where: { id } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}

/**
 * Verifica todas as recorrências ativas do usuário e gera as transações
 * concretas que ainda não foram criadas até a data atual.
 *
 * Estratégia simples e segura para um projeto de prática: ao invés de usar
 * um cron job rodando em background, geramos "sob demanda" toda vez que o
 * usuário abre o dashboard (chamado pelo frontend ao carregar a página).
 * Isso evita complexidade de processos em segundo plano.
 */
async function runDue(req, res, next) {
  try {
    const recurrences = await prisma.recurringTransaction.findMany({
      where: { userId: req.userId, active: true },
    });

    const now = new Date();
    const generated = [];

    for (const r of recurrences) {
      const occurrences = computeDueOccurrences(r, now);

      for (const occurrenceDate of occurrences) {
        const tx = await prisma.transaction.create({
          data: {
            description: r.description,
            amount: r.amount,
            type: r.type,
            date: occurrenceDate,
            categoryId: r.categoryId,
            userId: r.userId,
            recurringTransactionId: r.id,
          },
        });
        generated.push(tx);
      }

      if (occurrences.length > 0) {
        await prisma.recurringTransaction.update({
          where: { id: r.id },
          data: { lastRunDate: now },
        });
      }
    }

    res.json({ generatedCount: generated.length });
  } catch (err) {
    next(err);
  }
}

/**
 * Calcula quais datas de ocorrência ainda não foram geradas para uma
 * recorrência, entre a última execução (ou o início) e agora.
 */
function computeDueOccurrences(recurring, now) {
  const occurrences = [];
  const start = recurring.lastRunDate
    ? new Date(recurring.lastRunDate)
    : new Date(recurring.startDate);

  if (recurring.frequency === 'monthly') {
    let cursor = new Date(start.getFullYear(), start.getMonth(), recurring.dayOfMonth);
    if (cursor <= start) cursor.setMonth(cursor.getMonth() + 1);

    while (cursor <= now) {
      occurrences.push(new Date(cursor));
      cursor.setMonth(cursor.getMonth() + 1);
    }
  } else if (recurring.frequency === 'weekly') {
    let cursor = new Date(start);
    cursor.setDate(cursor.getDate() + 7);

    while (cursor <= now) {
      occurrences.push(new Date(cursor));
      cursor.setDate(cursor.getDate() + 7);
    }
  }

  return occurrences;
}

module.exports = { list, create, update, toggleActive, remove, runDue };
