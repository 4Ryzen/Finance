import { useState } from 'react';

const PRESET_COLORS = [
  '#f97316', '#3b82f6', '#8b5cf6', '#22c55e',
  '#ec4899', '#6b7280', '#ef4444', '#06b6d4',
];

export default function CategoryManager({ categories, onCreate, onUpdate, onDelete, onClose }) {
  const [name, setName] = useState('');
  const [color, setColor] = useState(PRESET_COLORS[0]);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    try {
      if (editingId) {
        await onUpdate(editingId, { name, color });
        setEditingId(null);
      } else {
        await onCreate({ name, color });
      }
      setName('');
      setColor(PRESET_COLORS[0]);
    } catch (err) {
      setError(err.response?.data?.error || 'Erro ao salvar categoria');
    }
  }

  function startEdit(cat) {
    setEditingId(cat.id);
    setName(cat.name);
    setColor(cat.color);
  }

  function cancelEdit() {
    setEditingId(null);
    setName('');
    setColor(PRESET_COLORS[0]);
  }

  async function handleDelete(id) {
    if (!confirm('Excluir esta categoria? As transações ligadas a ela ficarão sem categoria.')) return;
    await onDelete(id);
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center px-4 z-50">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg w-full max-w-md p-6 max-h-[85vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold dark:text-gray-100">Categorias</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700 dark:hover:text-gray-200">✕</button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 mb-5">
          <input
            type="text"
            placeholder="Nome da categoria"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100 rounded-lg text-sm"
          />

          <div className="flex gap-2 flex-wrap">
            {PRESET_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                className={`w-7 h-7 rounded-full border-2 ${
                  color === c ? 'border-gray-900 dark:border-gray-100' : 'border-transparent'
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <div className="flex gap-2">
            <button
              type="submit"
              className="flex-1 bg-indigo-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-indigo-700"
            >
              {editingId ? 'Salvar alterações' : 'Adicionar categoria'}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={cancelEdit}
                className="px-4 py-2 rounded-lg text-sm border border-gray-300 dark:border-gray-600 dark:text-gray-300"
              >
                Cancelar
              </button>
            )}
          </div>
        </form>

        <div className="space-y-2">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="flex items-center justify-between px-3 py-2 rounded-lg border border-gray-100 dark:border-gray-700"
            >
              <div className="flex items-center gap-2">
                <span
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: cat.color }}
                />
                <span className="text-sm dark:text-gray-100">{cat.name}</span>
              </div>
              <div className="flex gap-2 text-sm">
                <button onClick={() => startEdit(cat)} className="text-gray-500 dark:text-gray-400 hover:text-indigo-600">
                  Editar
                </button>
                <button onClick={() => handleDelete(cat.id)} className="text-gray-500 dark:text-gray-400 hover:text-red-600">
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
