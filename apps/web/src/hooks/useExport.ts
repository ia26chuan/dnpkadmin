import { useCallback } from 'react';
import toast from 'react-hot-toast';
import * as XLSX from 'xlsx';

interface ExportOptions {
  filename: string;
  headers: string[];
  data: any[];
}

export function useExport() {
  const exportToCSV = useCallback(
    ({ filename, headers, data }: ExportOptions) => {
      try {
        const wb = XLSX.utils.book_new();
        const wsData = [
          headers,
          ...data.map((row) =>
            headers.map((header) => row[header] ?? '')
          ),
        ];
        const ws = XLSX.utils.aoa_to_sheet(wsData);

        ws['!cols'] = headers.map(() => ({ wch: 20 }));

        XLSX.utils.book_append_sheet(wb, ws, 'Datos');
        XLSX.writeFile(wb, `${filename}.xlsx`);

        toast.success(`Archivo ${filename}.xlsx exportado`);
      } catch (error) {
        toast.error('Error al exportar');
      }
    },
    []
  );

  const exportToJSON = useCallback(
    ({ filename, data }: { filename: string; data: any[] }) => {
      try {
        const jsonContent = JSON.stringify(data, null, 2);
        const blob = new Blob([jsonContent], { type: 'application/json' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', `${filename}.json`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        toast.success(`Archivo ${filename}.json exportado`);
      } catch (error) {
        toast.error('Error al exportar');
      }
    },
    []
  );

  return { exportToCSV, exportToJSON };
}
