const PDFDocument = require('pdfkit');
const prisma = require('../config/prisma');

function formatCurrency(value) {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatDate(date) {
  return new Date(date).toLocaleDateString('pt-BR');
}

async function getTransactionsForPeriod(userId, month, year) {
  const where = { userId };
  if (month && year) {
    const start = new Date(Number(year), Number(month) - 1, 1);
    const end = new Date(Number(year), Number(month), 0, 23, 59, 59);
    where.date = { gte: start, lte: end };
  }

  return prisma.transaction.findMany({
    where,
    include: { category: true },
    orderBy: { date: 'asc' },
  });
}

/**
 * Gera um CSV simples com todas as transações do período.
 * CSV é só texto — não precisa de biblioteca externa pra um caso simples assim.
 */
async function exportCsv(req, res, next) {
  try {
    const { month, year } = req.query;
    const transactions = await getTransactionsForPeriod(req.userId, month, year);

    const header = 'Data,Descrição,Categoria,Tipo,Valor\n';
    const rows = transactions.map((t) => {
      const tipo = t.type === 'income' ? 'Receita' : 'Despesa';
      const categoria = t.category?.name || 'Sem categoria';
      // Escapa vírgulas na descrição envolvendo em aspas
      const descricao = `"${t.description.replace(/"/g, '""')}"`;
      return `${formatDate(t.date)},${descricao},${categoria},${tipo},${t.amount.toFixed(2)}`;
    });

    const csv = header + rows.join('\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="relatorio.csv"');
    // BOM no início ajuda o Excel a reconhecer UTF-8 corretamente
    res.send('\uFEFF' + csv);
  } catch (err) {
    next(err);
  }
}

/**
 * Gera um PDF de relatório com resumo + tabela de transações.
 */
async function exportPdf(req, res, next) {
  try {
    const { month, year } = req.query;
    const transactions = await getTransactionsForPeriod(req.userId, month, year);

    const totalIncome = transactions
      .filter((t) => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0);
    const totalExpense = transactions
      .filter((t) => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);

    const doc = new PDFDocument({ margin: 40 });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="relatorio.pdf"');
    doc.pipe(res);

    const periodLabel = month && year
      ? new Date(Number(year), Number(month) - 1).toLocaleString('pt-BR', { month: 'long', year: 'numeric' })
      : 'Todos os períodos';

    doc.fontSize(18).text('Relatório Financeiro', { align: 'center' });
    doc.fontSize(11).fillColor('#666').text(periodLabel, { align: 'center' });
    doc.moveDown(1.5);

    doc.fillColor('#000').fontSize(12);
    doc.text(`Total de receitas: ${formatCurrency(totalIncome)}`);
    doc.text(`Total de despesas: ${formatCurrency(totalExpense)}`);
    doc.text(`Saldo: ${formatCurrency(totalIncome - totalExpense)}`);
    doc.moveDown(1.5);

    doc.fontSize(13).text('Transações', { underline: true });
    doc.moveDown(0.5);

    // Cabeçalho da tabela simples
    const startX = doc.x;
    doc.fontSize(9).fillColor('#444');
    doc.text('Data', startX, doc.y, { width: 70, continued: true });
    doc.text('Descrição', startX + 70, doc.y, { width: 180, continued: true });
    doc.text('Categoria', startX + 250, doc.y, { width: 100, continued: true });
    doc.text('Valor', startX + 350, doc.y, { width: 80 });
    doc.moveDown(0.3);
    doc.moveTo(startX, doc.y).lineTo(550, doc.y).strokeColor('#ddd').stroke();
    doc.moveDown(0.3);

    doc.fontSize(9).fillColor('#000');
    for (const t of transactions) {
      const rowY = doc.y;
      const sign = t.type === 'income' ? '+' : '-';
      const valueColor = t.type === 'income' ? '#16a34a' : '#dc2626';

      doc.fillColor('#000').text(formatDate(t.date), startX, rowY, { width: 70, continued: true });
      doc.text(t.description, startX + 70, rowY, { width: 180, continued: true });
      doc.text(t.category?.name || '-', startX + 250, rowY, { width: 100, continued: true });
      doc.fillColor(valueColor).text(`${sign} ${formatCurrency(t.amount)}`, startX + 350, rowY, { width: 80 });

      doc.moveDown(0.4);

      // Quebra de página se necessário
      if (doc.y > 750) {
        doc.addPage();
      }
    }

    doc.end();
  } catch (err) {
    next(err);
  }
}

module.exports = { exportCsv, exportPdf };
