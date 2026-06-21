import { useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import TransactionForm from '../components/TransactionForm';
import TransactionList from '../components/TransactionList';
import SummaryCards from '../components/SummaryCards';
import CategoryManager from '../components/CategoryManager';
import CategoryPieChart from '../components/CategoryPieChart';
import BalanceLineChart from '../components/BalanceLineChart';
import FiltersPanel from '../components/FiltersPanel';
import RecurringManager from '../components/RecurringManager';
import GoalsManager from '../components/GoalsManager';
import GoalAlerts from '../components/GoalAlerts';
import ExportButtons from '../components/ExportButtons';
import ThemeToggle from '../components/ThemeToggle';
import MonthlyReport from '../components/MonthlyReport';

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [transactions, setTransactions] = useState([]);
  const [categories, setCategories] = useState([]);
  const [summary, setSummary] = useState(null);
  const [history, setHistory] = useState([]);
  const [recurring, setRecurring] = useState([]);
  const [goals, setGoals] = useState([]);
  const [monthlyReport, setMonthlyReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({});

  const [activeModal, setActiveModal] = useState(null); // 'categories' | 'recurring' | 'goals' | null

  const today = new Date();
  const [month, setMonth] = useState(today.getMonth() + 1);
  const [year, setYear] = useState(today.getFullYear());

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      // Antes de carregar, gera quaisquer transações recorrentes pendentes
      await api.post('/recurring/run-due');

      const params = { month, year, ...filters };
      Object.keys(params).forEach((key) => {
        if (!params[key]) delete params[key];
      });

      const [txRes, catRes, summaryRes, historyRes, recurringRes, goalsRes, reportRes] = await Promise.all([
        api.get('/transactions', { params }),
        api.get('/categories'),
        api.get('/transactions/summary', { params: { month, year } }),
        api.get('/transactions/history', { params: { months: 6 } }),
        api.get('/recurring'),
        api.get('/goals', { params: { month, year } }),
        api.get('/transactions/monthly-report', { params: { month, year } }),
      ]);

      setTransactions(txRes.data.transactions);
      setCategories(catRes.data.categories);
      setSummary(summaryRes.data);
      setHistory(historyRes.data.history);
      setRecurring(recurringRes.data.recurring);
      setGoals(goalsRes.data.goals);
      setMonthlyReport(reportRes.data);
    } finally {
      setLoading(false);
    }
  }, [month, year, filters]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // --- Transações ---
  async function handleCreate(data) {
    await api.post('/transactions', data);
    loadData();
  }

  async function handleDelete(id) {
    await api.delete(`/transactions/${id}`);
    loadData();
  }

  // --- Categorias ---
  async function handleCreateCategory(data) {
    await api.post('/categories', data);
    const res = await api.get('/categories');
    setCategories(res.data.categories);
  }

  async function handleUpdateCategory(id, data) {
    await api.put(`/categories/${id}`, data);
    const res = await api.get('/categories');
    setCategories(res.data.categories);
    loadData();
  }

  async function handleDeleteCategory(id) {
    await api.delete(`/categories/${id}`);
    const res = await api.get('/categories');
    setCategories(res.data.categories);
    loadData();
  }

  // --- Recorrências ---
  async function handleCreateRecurring(data) {
    await api.post('/recurring', data);
    const res = await api.get('/recurring');
    setRecurring(res.data.recurring);
  }

  async function handleToggleRecurring(id) {
    await api.patch(`/recurring/${id}/toggle`);
    const res = await api.get('/recurring');
    setRecurring(res.data.recurring);
  }

  async function handleDeleteRecurring(id) {
    await api.delete(`/recurring/${id}`);
    const res = await api.get('/recurring');
    setRecurring(res.data.recurring);
  }

  // --- Metas ---
  async function handleCreateGoal(data) {
    await api.post('/goals', data);
    const res = await api.get('/goals', { params: { month, year } });
    setGoals(res.data.goals);
  }

  async function handleDeleteGoal(id) {
    await api.delete(`/goals/${id}`);
    const res = await api.get('/goals', { params: { month, year } });
    setGoals(res.data.goals);
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 sm:py-8">
      <header className="flex items-center justify-between mb-6 sm:mb-8 flex-wrap gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold dark:text-gray-100">Olá, {user?.name}</h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm">Seu controle financeiro</p>
        </div>
        <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
          <ThemeToggle />
          <button
            onClick={() => setActiveModal('categories')}
            className="text-sm text-indigo-600 dark:text-indigo-400 font-medium"
          >
            Categorias
          </button>
          <button
            onClick={() => setActiveModal('recurring')}
            className="text-sm text-indigo-600 dark:text-indigo-400 font-medium"
          >
            Recorrências
          </button>
          <button
            onClick={() => setActiveModal('goals')}
            className="text-sm text-indigo-600 dark:text-indigo-400 font-medium"
          >
            Metas
          </button>
          <button onClick={logout} className="text-sm text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200">
            Sair
          </button>
        </div>
      </header>

      <GoalAlerts goals={goals} />

      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div className="flex gap-2">
          <select
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
            className="border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100 rounded-lg px-3 py-2 text-sm"
          >
            {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
              <option key={m} value={m}>
                {new Date(2000, m - 1).toLocaleString('pt-BR', { month: 'long' })}
              </option>
            ))}
          </select>
          <select
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100 rounded-lg px-3 py-2 text-sm"
          >
            {[year - 1, year, year + 1].map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
        </div>

        <ExportButtons month={month} year={year} />
      </div>

      {summary && <SummaryCards summary={summary} />}

      <div className="mt-6">
        <MonthlyReport report={monthlyReport} loading={loading && !monthlyReport} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
        <CategoryPieChart data={summary?.byCategory} />
        <BalanceLineChart data={history} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
        <div className="md:col-span-1 space-y-4">
          <TransactionForm categories={categories} onSubmit={handleCreate} />
        </div>
        <div className="md:col-span-2 space-y-4">
          <FiltersPanel categories={categories} onApply={setFilters} />
          <TransactionList
            transactions={transactions}
            loading={loading}
            onDelete={handleDelete}
          />
        </div>
      </div>

      {activeModal === 'categories' && (
        <CategoryManager
          categories={categories}
          onCreate={handleCreateCategory}
          onUpdate={handleUpdateCategory}
          onDelete={handleDeleteCategory}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'recurring' && (
        <RecurringManager
          recurring={recurring}
          categories={categories}
          onCreate={handleCreateRecurring}
          onToggle={handleToggleRecurring}
          onDelete={handleDeleteRecurring}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'goals' && (
        <GoalsManager
          goals={goals}
          categories={categories}
          month={month}
          year={year}
          onCreate={handleCreateGoal}
          onDelete={handleDeleteGoal}
          onClose={() => setActiveModal(null)}
        />
      )}
    </div>
  );
}
