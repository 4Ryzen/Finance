function formatCurrency(value) {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

const statusStyles = {
  ok: { bar: 'bg-green-500', text: 'text-green-700 dark:text-green-400' },
  warning: { bar: 'bg-yellow-500', text: 'text-yellow-700 dark:text-yellow-400' },
  exceeded: { bar: 'bg-red-500', text: 'text-red-700 dark:text-red-400' },
};

export default function MonthlyReport({ report, loading }) {
  if (loading) {
    return (
      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-6 shadow-sm text-center text-gray-500 dark:text-gray-400 text-sm">
        Carregando relatório...
      </div>
    );
  }

  if (!report) return null;

  const {
    monthLabel,
    totalIncome,
    totalExpense,
    balance,
    transactionCount,
    expenseChangePercentage,
    categoryBreakdown,
    goals,
  } = report;

  const topCategory = categoryBreakdown[0];

  return (
    <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-5 shadow-sm space-y-5">
      <div>
        <h2 className="font-semibold text-gray-800 dark:text-gray-100 capitalize">
          Relatório de {monthLabel}
        </h2>
      </div>

      {/* Frases narrativas — o foco do que foi pedido */}
      <div className="space-y-2 text-sm">
        <p className="text-gray-700 dark:text-gray-300">
          Você gastou{' '}
          <strong className="text-red-600 dark:text-red-400">{formatCurrency(totalExpense)}</strong>{' '}
          em <span className="capitalize">{monthLabel}</span>, em{' '}
          <strong>{transactionCount}</strong> transações registradas.
        </p>

        <p className="text-gray-700 dark:text-gray-300">
          Suas receitas no período somaram{' '}
          <strong className="text-green-600 dark:text-green-400">{formatCurrency(totalIncome)}</strong>,
          resultando num saldo{' '}
          <strong className={balance >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}>
            {balance >= 0 ? 'positivo' : 'negativo'} de {formatCurrency(Math.abs(balance))}
          </strong>
          .
        </p>

        {expenseChangePercentage !== null && (
          <p className="text-gray-700 dark:text-gray-300">
            Isso é{' '}
            <strong className={expenseChangePercentage > 0 ? 'text-red-600 dark:text-red-400' : 'text-green-600 dark:text-green-400'}>
              {expenseChangePercentage > 0 ? Math.abs(expenseChangePercentage).toFixed(0) + '% mais' : Math.abs(expenseChangePercentage).toFixed(0) + '% menos'}
            </strong>{' '}
            do que você gastou no mês anterior.
          </p>
        )}

        {topCategory && (
          <p className="text-gray-700 dark:text-gray-300">
            Sua maior despesa foi com{' '}
            <strong>{topCategory.name}</strong>: {formatCurrency(topCategory.total)} (
            {topCategory.percentage.toFixed(0)}% do total gasto no mês).
          </p>
        )}
      </div>

      {/* Detalhamento por categoria */}
      {categoryBreakdown.length > 0 && (
        <div>
          <h3 className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase mb-2">
            Gastos por categoria
          </h3>
          <div className="space-y-2">
            {categoryBreakdown.map((cat) => (
              <div key={cat.name}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="flex items-center gap-2 dark:text-gray-200">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: cat.color }} />
                    {cat.name}
                  </span>
                  <span className="text-gray-600 dark:text-gray-400">
                    {formatCurrency(cat.total)} · {cat.percentage.toFixed(0)}%
                  </span>
                </div>
                <div className="w-full bg-gray-100 dark:bg-gray-700 rounded-full h-1.5 overflow-hidden">
                  <div
                    className="h-1.5 rounded-full"
                    style={{ width: `${cat.percentage}%`, backgroundColor: cat.color }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Status das metas do mês */}
      {goals.length > 0 && (
        <div>
          <h3 className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase mb-2">
            Metas do mês
          </h3>
          <div className="space-y-2">
            {goals.map((goal) => {
              const style = statusStyles[goal.status];
              return (
                <div key={goal.categoryName} className="text-sm">
                  <div className="flex justify-between mb-1">
                    <span className="flex items-center gap-2 dark:text-gray-200">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: goal.categoryColor }} />
                      {goal.categoryName}
                    </span>
                    <span className={style.text}>
                      {formatCurrency(goal.spent)} / {formatCurrency(goal.amountLimit)}
                    </span>
                  </div>
                  <div className="w-full bg-gray-100 dark:bg-gray-700 rounded-full h-1.5 overflow-hidden">
                    <div
                      className={`h-1.5 rounded-full ${style.bar}`}
                      style={{ width: `${Math.min(goal.percentage, 100)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
