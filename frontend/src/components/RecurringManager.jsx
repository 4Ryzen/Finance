import { useState } from 'react';

function formatCurrency(value) {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export default function RecurringManager({ recurring, categories, onCreate, onToggle, onDelete, onClose }) {
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [type, setType] = useState('expense');
  const [frequency, setFrequency] = useState('monthly');
  const [dayOfMonth, setDayOfMonth] = useState('1');
  const [categoryId, setCategoryId] = useState('');
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    try {
      await onCreate({
        description,
        amount: Number(amount),
        type,
        frequency,
        dayOfMonth: frequency === 'monthly' ? Number(dayOfMonth) : undefined,
        startDate: new Date(startDate).toISOString(),
        categoryId: categoryId || null,
      });
      setDescription('');
      setAmount('');
      setCategoryId('');
    } catch (err) {
      setError(err.response?.data?.error || 'Erro ao criar recorrência');
    }
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center px-4 z-50">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg w-full max-w-lg p-6 max-h-[85vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold dark:text-gray-100">Transações recorrentes</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700 dark:hover:text-gray-200">✕</button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 mb-5">
          <input
            type="text"
            placeholder="Descrição (ex: Netflix, Salário)"
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100 rounded-lg text-sm"
          />

          <div className="grid grid-cols-2 gap-2">
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="px-3 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100 rounded-lg text-sm"
            >
              <option value="expense">Despesa</option>
              <option value="income">Receita</option>
            </select>
            <input
              type="number"
              step="0.01"
              min="0.01"
              placeholder="Valor"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="px-3 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100 rounded-lg text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <select
              value={frequency}
              onChange={(e) => setFrequency(e.target.value)}
              className="px-3 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100 rounded-lg text-sm"
            >
              <option value="monthly">Mensal</option>
              <option value="weekly">Semanal</option>
            </select>

            {frequency === 'monthly' && (
              <input
                type="number"
                min="1"
                max="28"
                placeholder="Dia do mês"
                value={dayOfMonth}
                onChange={(e) => setDayOfMonth(e.target.value)}
                className="px-3 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100 rounded-lg text-sm"
              />
            )}
          </div>

          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100 rounded-lg text-sm"
          >
            <option value="">Sem categoria</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>{cat.name}</option>
            ))}
          </select>

          <div>
            <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Data de início</label>
            <input
              type="date"
              required
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100 rounded-lg text-sm"
            />
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <button
            type="submit"
            className="w-full bg-indigo-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-indigo-700"
          >
            Criar recorrência
          </button>
        </form>

        <div className="space-y-2">
          {recurring.length === 0 && (
            <p className="text-sm text-gray-500 dark:text-gray-400 text-center py-4">
              Nenhuma recorrência cadastrada ainda.
            </p>
          )}
          {recurring.map((r) => (
            <div
              key={r.id}
              className="flex items-center justify-between px-3 py-2 rounded-lg border border-gray-100 dark:border-gray-700"
            >
              <div>
                <p className="text-sm font-medium dark:text-gray-100">
                  {r.description}{' '}
                  <span className={r.type === 'income' ? 'text-green-600' : 'text-red-600'}>
                    {formatCurrency(r.amount)}
                  </span>
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {r.frequency === 'monthly' ? `Mensal · dia ${r.dayOfMonth}` : 'Semanal'} ·{' '}
                  {r.active ? 'Ativa' : 'Pausada'}
                </p>
              </div>
              <div className="flex gap-2 text-sm">
                <button
                  onClick={() => onToggle(r.id)}
                  className="text-gray-500 dark:text-gray-400 hover:text-indigo-600"
                >
                  {r.active ? 'Pausar' : 'Ativar'}
                </button>
                <button
                  onClick={() => onDelete(r.id)}
                  className="text-gray-500 dark:text-gray-400 hover:text-red-600"
                >
                  Excluir
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
