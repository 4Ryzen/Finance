import api from '../services/api';

export default function ExportButtons({ month, year }) {
  async function handleExport(format) {
    const response = await api.get(`/export/${format}`, {
      params: { month, year },
      responseType: 'blob',
    });

    // Cria um link temporário pra forçar o download do arquivo no navegador
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `relatorio.${format}`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  }

  return (
    <div className="flex gap-2">
      <button
        onClick={() => handleExport('csv')}
        className="text-sm px-3 py-1.5 rounded-lg border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
      >
        Exportar CSV
      </button>
      <button
        onClick={() => handleExport('pdf')}
        className="text-sm px-3 py-1.5 rounded-lg border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
      >
        Exportar PDF
      </button>
    </div>
  );
}
