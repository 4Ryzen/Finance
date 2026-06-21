function formatCurrency(value) {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export default function GoalAlerts({ goals }) {
  const alerts = goals.filter((g) => g.status === 'warning' || g.status === 'exceeded');

  if (alerts.length === 0) return null;

  return (
    <div className="space-y-2 mb-6">
      {alerts.map((goal) => (
        <div
          key={goal.id}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm ${
            goal.status === 'exceeded'
              ? 'bg-red-50 dark:bg-red-950 text-red-700 dark:text-red-300'
              : 'bg-yellow-50 dark:bg-yellow-950 text-yellow-700 dark:text-yellow-300'
          }`}
        >
          <span>{goal.status === 'exceeded' ? '🚨' : '⚠️'}</span>
          <span>
            <strong>{goal.category.name}:</strong>{' '}
            {goal.status === 'exceeded'
              ? `meta excedida — ${formatCurrency(goal.spent)} de ${formatCurrency(goal.amountLimit)}`
              : `chegando no limite — ${goal.percentage.toFixed(0)}% usado`}
          </span>
        </div>
      ))}
    </div>
  );
}
