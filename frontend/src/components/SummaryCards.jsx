function formatCurrency(value) {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export default function SummaryCards({ summary }) {
  const cards = [
    { label: 'Receitas', value: summary.totalIncome, color: 'text-green-600 dark:text-green-400' },
    { label: 'Despesas', value: summary.totalExpense, color: 'text-red-600 dark:text-red-400' },
    {
      label: 'Saldo',
      value: summary.balance,
      color: summary.balance >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      {cards.map((card) => (
        <div
          key={card.label}
          className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4 shadow-sm"
        >
          <p className="text-sm text-gray-500 dark:text-gray-400">{card.label}</p>
          <p className={`text-xl font-semibold ${card.color}`}>
            {formatCurrency(card.value)}
          </p>
        </div>
      ))}
    </div>
  );
}
