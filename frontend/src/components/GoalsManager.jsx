import { useState } from 'react';

function formatCurrency(value) {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

const statusStyles = {
  ok: { bar: 'bg-green-500', text: 'text-green-700 dark:text-green-400' },
  warning: { bar: 'bg-yellow-500', text: 'text-yellow-700 dark:text-yellow-400' },
  exceeded: { bar: 'bg-red-500', text: 'text-red-700 dark:text-red-400' },
};

export default function GoalsManager({ goals, categories, month, year, onCreate, onDelete, onClose }) {
  const [categoryId, setCategoryId] = useState('');
  const [amountLimit, setAmountLimit] = useState('');
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    try {
      await onCreate({
        categoryId,
        amountLimit: Number(amountLimit),
        month,
        year,
      });
      setCategoryId('');
      setAmountLimit('');
    } catch (err) {
      setError(err.response?.data?.error || 'Erro ao criar meta');
    }
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center px-4 z-50">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg w-full max-w-lg p-6 max-h-[85vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold dark:text-gray-100">Metas de gasto</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700 dark:hover:text-gray-200">✕</button>
        </div>

        <form onSubmit={handleSubmit} className="flex gap-2 mb-5">
          <select
            required
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100 rounded-lg text-sm"
          >
            <option value="">Categoria</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>{cat.name}</option>
            ))}
          </select>
          <input
            type="number"
            step="0.01"
            min="0.01"
            placeholder="Limite (R$)"
            required
            value={amountLimit}
            onChange={(e) => setAmountLimit(e.target.value)}
            className="w-32 px-3 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100 rounded-lg text-sm"
          />
          <button
            type="submit"
            className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700"
          >
            Criar
          </button>
        </form>

        {error && <p className="text-sm text-red-600 mb-3">{error}</p>}

        <div className="space-y-3">
          {goals.length === 0 && (
            <p className="text-sm text-gray-500 dark:text-gray-400 text-center py-4">
              Nenhuma meta definida para este mês.
            </p>
          )}
          {goals.map((goal) => {
            const style = statusStyles[goal.status];
            return (
              <div key={goal.id} className="border border-gray-100 dark:border-gray-700 rounded-lg p-3">
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: goal.category.color }}
                    />
                    <span className="text-sm font-medium dark:text-gray-100">{goal.category.name}</span>
                  </div>
                  <button
                    onClick={() => onDelete(goal.id)}
                    className="text-xs text-gray-400 hover:text-red-600"
                  >
                    Excluir
                  </button>
                </div>

                <div className="w-full bg-gray-100 dark:bg-gray-700 rounded-full h-2 mb-1 overflow-hidden">
                  <div
                    className={`h-2 rounded-full ${style.bar}`}
                    style={{ width: `${Math.min(goal.percentage, 100)}%` }}
                  />
                </div>

                <p className={`text-xs ${style.text}`}>
                  {formatCurrency(goal.spent)} de {formatCurrency(goal.amountLimit)} ({goal.percentage.toFixed(0)}%)
                  {goal.status === 'exceeded' && ' — meta excedida!'}
                  {goal.status === 'warning' && ' — quase no limite'}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
