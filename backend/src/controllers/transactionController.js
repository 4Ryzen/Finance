const { z } = require('zod');
const prisma = require('../config/prisma');

const transactionSchema = z.object({
  description: z.string().min(1, 'Descrição é obrigatória'),
  amount: z.number().positive('Valor precisa ser positivo'),
  type: z.enum(['income', 'expense']),
  date: z.string().datetime().or(z.string()), // aceita ISO string
  categoryId: z.string().uuid().nullable().optional(),
});

async function list(req, res, next) {
  try {
    const {
      month,
      year,
      categoryId,
      type,
      search,      // busca por texto na descrição
      startDate,   // filtro de período customizado (sobrepõe month/year se enviado)
      endDate,
      minAmount,
      maxAmount,
    } = req.query;

    const where = { userId: req.userId };

    if (categoryId) where.categoryId = categoryId;
    if (type) where.type = type;

    if (search) {
      where.description = { contains: search };
    }

    // Período customizado tem prioridade sobre o filtro de mês/ano
    if (startDate || endDate) {
      where.date = {};
      if (startDate) where.date.gte = new Date(startDate);
      if (endDate) where.date.lte = new Date(`${endDate}T23:59:59`);
    } else if (month && year) {
      const start = new Date(Number(year), Number(month) - 1, 1);
      const end = new Date(Number(year), Number(month), 0, 23, 59, 59);
      where.date = { gte: start, lte: end };
    }

    if (minAmount || maxAmount) {
      where.amount = {};
      if (minAmount) where.amount.gte = Number(minAmount);
      if (maxAmount) where.amount.lte = Number(maxAmount);
    }

    const transactions = await prisma.transaction.findMany({
      where,
      include: { category: true },
      orderBy: { date: 'desc' },
    });

    res.json({ transactions });
  } catch (err) {
    next(err);
  }
}

async function create(req, res, next) {
  try {
    const data = transactionSchema.parse(req.body);

    // Garante que a categoria, se enviada, pertence ao usuário
    if (data.categoryId) {
      const category = await prisma.category.findFirst({
        where: { id: data.categoryId, userId: req.userId },
      });
      if (!category) {
        return res.status(400).json({ error: 'Categoria inválida' });
      }
    }

    const transaction = await prisma.transaction.create({
      data: {
        description: data.description,
        amount: data.amount,
        type: data.type,
        date: new Date(data.date),
        categoryId: data.categoryId || null,
        userId: req.userId,
      },
      include: { category: true },
    });

    res.status(201).json({ transaction });
  } catch (err) {
    next(err);
  }
}

async function update(req, res, next) {
  try {
    const { id } = req.params;
    const data = transactionSchema.partial().parse(req.body);

    const existing = await prisma.transaction.findFirst({
      where: { id, userId: req.userId },
    });
    if (!existing) {
      return res.status(404).json({ error: 'Transação não encontrada' });
    }

    const transaction = await prisma.transaction.update({
      where: { id },
      data: {
        ...data,
        date: data.date ? new Date(data.date) : undefined,
      },
      include: { category: true },
    });

    res.json({ transaction });
  } catch (err) {
    next(err);
  }
}

async function remove(req, res, next) {
  try {
    const { id } = req.params;

    const existing = await prisma.transaction.findFirst({
      where: { id, userId: req.userId },
    });
    if (!existing) {
      return res.status(404).json({ error: 'Transação não encontrada' });
    }

    await prisma.transaction.delete({ where: { id } });

    res.status(204).send();
  } catch (err) {
    next(err);
  }
}

/**
 * Resumo financeiro: total de receitas, despesas, saldo,
 * e soma agrupada por categoria (útil para o gráfico de pizza).
 */
async function summary(req, res, next) {
  try {
    const { month, year } = req.query;

    const where = { userId: req.userId };
    if (month && year) {
      const startDate = new Date(Number(year), Number(month) - 1, 1);
      const endDate = new Date(Number(year), Number(month), 0, 23, 59, 59);
      where.date = { gte: startDate, lte: endDate };
    }

    const transactions = await prisma.transaction.findMany({
      where,
      include: { category: true },
    });

    const totalIncome = transactions
      .filter((t) => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0);

    const totalExpense = transactions
      .filter((t) => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);

    const byCategory = {};
    for (const t of transactions) {
      if (t.type !== 'expense') continue;
      const key = t.category?.name || 'Sem categoria';
      const color = t.category?.color || '#6b7280';
      if (!byCategory[key]) byCategory[key] = { name: key, color, total: 0 };
      byCategory[key].total += t.amount;
    }

    res.json({
      totalIncome,
      totalExpense,
      balance: totalIncome - totalExpense,
      byCategory: Object.values(byCategory),
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Histórico de saldo mês a mês — usado pelo gráfico de linha.
 * Retorna os últimos N meses (padrão 6) com receita, despesa e saldo de cada um.
 */
async function history(req, res, next) {
  try {
    const months = Number(req.query.months) || 6;
    const now = new Date();

    // Monta a lista de meses, do mais antigo para o mais recente
    const ranges = [];
    for (let i = months - 1; i >= 0; i--) {
      const refDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const start = new Date(refDate.getFullYear(), refDate.getMonth(), 1);
      const end = new Date(refDate.getFullYear(), refDate.getMonth() + 1, 0, 23, 59, 59);
      ranges.push({
        label: refDate.toLocaleString('pt-BR', { month: 'short', year: '2-digit' }),
        start,
        end,
      });
    }

    const result = [];
    for (const range of ranges) {
      const transactions = await prisma.transaction.findMany({
        where: {
          userId: req.userId,
          date: { gte: range.start, lte: range.end },
        },
      });

      const income = transactions
        .filter((t) => t.type === 'income')
        .reduce((sum, t) => sum + t.amount, 0);
      const expense = transactions
        .filter((t) => t.type === 'expense')
        .reduce((sum, t) => sum + t.amount, 0);

      result.push({
        month: range.label,
        income,
        expense,
        balance: income - expense,
      });
    }

    res.json({ history: result });
  } catch (err) {
    next(err);
  }
}

/**
 * Relatório mensal detalhado: quanto foi gasto/ganho num mês específico,
 * comparação com o mês anterior, detalhamento por categoria com % do total,
 * e status das metas daquele mês — tudo pensado para alimentar frases tipo
 * "Você gastou R$ 1.200 em Junho de 2026".
 */
async function monthlyReport(req, res, next) {
  try {
    const month = Number(req.query.month);
    const year = Number(req.query.year);

    if (!month || !year) {
      return res.status(400).json({ error: 'month e year são obrigatórios' });
    }

    async function totalsForMonth(m, y) {
      const start = new Date(y, m - 1, 1);
      const end = new Date(y, m, 0, 23, 59, 59);

      const transactions = await prisma.transaction.findMany({
        where: { userId: req.userId, date: { gte: start, lte: end } },
        include: { category: true },
      });

      const totalIncome = transactions
        .filter((t) => t.type === 'income')
        .reduce((sum, t) => sum + t.amount, 0);
      const totalExpense = transactions
        .filter((t) => t.type === 'expense')
        .reduce((sum, t) => sum + t.amount, 0);

      return { transactions, totalIncome, totalExpense };
    }

    const current = await totalsForMonth(month, year);

    // Mês anterior, lidando com a virada de ano (janeiro -> dezembro do ano anterior)
    const prevMonth = month === 1 ? 12 : month - 1;
    const prevYear = month === 1 ? year - 1 : year;
    const previous = await totalsForMonth(prevMonth, prevYear);

    // Detalhamento de despesas por categoria, com % do total gasto no mês
    const byCategory = {};
    for (const t of current.transactions) {
      if (t.type !== 'expense') continue;
      const key = t.category?.name || 'Sem categoria';
      const color = t.category?.color || '#6b7280';
      if (!byCategory[key]) byCategory[key] = { name: key, color, total: 0 };
      byCategory[key].total += t.amount;
    }
    const categoryBreakdown = Object.values(byCategory)
      .map((c) => ({
        ...c,
        percentage: current.totalExpense > 0 ? (c.total / current.totalExpense) * 100 : 0,
      }))
      .sort((a, b) => b.total - a.total);

    // Variação percentual de despesas em relação ao mês anterior
    let expenseChangePercentage = null;
    if (previous.totalExpense > 0) {
      expenseChangePercentage =
        ((current.totalExpense - previous.totalExpense) / previous.totalExpense) * 100;
    }

    // Status das metas daquele mês (reaproveita o mesmo cálculo do goalController)
    const goals = await prisma.goal.findMany({
      where: { userId: req.userId, month, year },
      include: { category: true },
    });
    const goalsWithProgress = goals.map((goal) => {
      const spentInCategory = current.transactions
        .filter((t) => t.type === 'expense' && t.categoryId === goal.categoryId)
        .reduce((sum, t) => sum + t.amount, 0);
      const percentage = (spentInCategory / goal.amountLimit) * 100;
      return {
        categoryName: goal.category.name,
        categoryColor: goal.category.color,
        amountLimit: goal.amountLimit,
        spent: spentInCategory,
        percentage: Math.min(percentage, 999),
        status: percentage >= 100 ? 'exceeded' : percentage >= 80 ? 'warning' : 'ok',
      };
    });

    const monthLabel = new Date(year, month - 1).toLocaleString('pt-BR', {
      month: 'long',
      year: 'numeric',
    });

    res.json({
      month,
      year,
      monthLabel,
      totalIncome: current.totalIncome,
      totalExpense: current.totalExpense,
      balance: current.totalIncome - current.totalExpense,
      transactionCount: current.transactions.length,
      previousMonth: {
        totalIncome: previous.totalIncome,
        totalExpense: previous.totalExpense,
      },
      expenseChangePercentage,
      categoryBreakdown,
      goals: goalsWithProgress,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { list, create, update, remove, summary, history, monthlyReport };
