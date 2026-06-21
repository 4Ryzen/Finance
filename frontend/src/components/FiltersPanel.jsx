import { useState } from 'react';

const emptyFilters = {
  search: '',
  categoryId: '',
  type: '',
  minAmount: '',
  maxAmount: '',
};

export default function FiltersPanel({ categories, onApply }) {
  const [filters, setFilters] = useState(emptyFilters);
  const [open, setOpen] = useState(false);

  const inputClass =
    'px-3 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100 rounded-lg text-sm';

  function handleChange(field, value) {
    setFilters((prev) => ({ ...prev, [field]: value }));
  }

  function handleApply() {
    onApply(filters);
  }

  function handleClear() {
    setFilters(emptyFilters);
    onApply(emptyFilters);
  }

  return (
    <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-sm">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-4 py-3 text-sm font-medium text-gray-700 dark:text-gray-200"
      >
        Buscar e filtrar
        <span>{open ? '▲' : '▼'}</span>
      </button>

      {open && (
        <div className="px-4 pb-4 space-y-3 border-t border-gray-100 dark:border-gray-700 pt-3">
          <input
            type="text"
            placeholder="Buscar por descrição..."
            value={filters.search}
            onChange={(e) => handleChange('search', e.target.value)}
            className={`w-full ${inputClass}`}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <select
              value={filters.categoryId}
              onChange={(e) => handleChange('categoryId', e.target.value)}
              className={inputClass}
            >
              <option value="">Todas categorias</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </select>

            <select
              value={filters.type}
              onChange={(e) => handleChange('type', e.target.value)}
              className={inputClass}
            >
              <option value="">Receita e despesa</option>
              <option value="income">Só receitas</option>
              <option value="expense">Só despesas</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              step="0.01"
              placeholder="Valor mín."
              value={filters.minAmount}
              onChange={(e) => handleChange('minAmount', e.target.value)}
              className={inputClass}
            />
            <input
              type="number"
              step="0.01"
              placeholder="Valor máx."
              value={filters.maxAmount}
              onChange={(e) => handleChange('maxAmount', e.target.value)}
              className={inputClass}
            />
          </div>

          <div className="flex gap-2">
            <button
              onClick={handleApply}
              className="flex-1 bg-indigo-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-indigo-700"
            >
              Aplicar filtros
            </button>
            <button
              onClick={handleClear}
              className="px-4 py-2 rounded-lg text-sm border border-gray-300 dark:border-gray-600 dark:text-gray-300"
            >
              Limpar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
