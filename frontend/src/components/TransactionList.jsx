function formatCurrency(value) {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString('pt-BR');
}

export default function TransactionList({ transactions, loading, onDelete }) {
  if (loading) {
    return <p className="text-gray-500 dark:text-gray-400 text-sm">Carregando transações...</p>;
  }

  if (transactions.length === 0) {
    return (
      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-8 text-center text-gray-500 dark:text-gray-400">
        Nenhuma transação neste período ainda.
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-sm divide-y divide-gray-100 dark:divide-gray-700">
      {transactions.map((tx) => (
        <div
          key={tx.id}
          className="flex items-center justify-between gap-2 px-4 sm:px-5 py-3"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{ backgroundColor: tx.category?.color || '#9ca3af' }}
            />
            <div className="min-w-0">
              <p className="font-medium text-sm truncate dark:text-gray-100">{tx.description}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                {tx.category?.name || 'Sem categoria'} · {formatDate(tx.date)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span
              className={`font-semibold text-sm whitespace-nowrap ${
                tx.type === 'income' ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'
              }`}
            >
              {tx.type === 'income' ? '+' : '-'} {formatCurrency(tx.amount)}
            </span>
            <button
              onClick={() => onDelete(tx.id)}
              className="text-gray-400 hover:text-red-600 text-sm"
              title="Excluir"
            >
              ✕
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
