import { useState, useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { stockApi, usersApi } from '@/lib/api';
import { useNavigate } from 'react-router-dom';
import {
  Camera,
  X,
  CheckCircle,
  Loader2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import SearchableSelect from '@/components/ui/SearchableSelect';

export default function InvoiceUpload() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [ocrResult, setOcrResult] = useState<any>(null);

  // Form state
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [invoiceType, setInvoiceType] = useState('Factura B');
  const [supplierName, setSupplierName] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [totalAmount, setTotalAmount] = useState('');
  const [taxAmount, setTaxAmount] = useState('');
  const [items, setItems] = useState<{ description: string; quantity: number; unitPrice: number; total: number }[]>([]);
  const [notes, setNotes] = useState('');
  const [requestedById, setRequestedById] = useState('');

  // Fetch users for "pedido por"
  const { data: usersData } = useQuery({
    queryKey: ['users'],
    queryFn: () => usersApi.list(),
  });
  const users = usersData?.data?.data || [];

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    setFile(selectedFile);

    // Create preview
    const reader = new FileReader();
    reader.onload = (ev) => {
      setPreview(ev.target?.result as string);
    };
    reader.readAsDataURL(selectedFile);

    // Simulate OCR processing
    processImage(selectedFile);
  };

  const processImage = async (_imageFile: File) => {
    setIsProcessing(true);

    // Simulate OCR processing (in real app, this would call an OCR API)
    setTimeout(() => {
      // Mock OCR result
      const mockResult = {
        invoiceNumber: '0003-' + Math.floor(Math.random() * 9000 + 1000),
        invoiceType: 'Factura B',
        supplierName: 'Proveedor Ejemplo S.A.',
        date: new Date().toISOString().split('T')[0],
        totalAmount: (Math.random() * 50000 + 1000).toFixed(2),
        taxAmount: (Math.random() * 10000 + 200).toFixed(2),
        items: [
          { description: 'Producto 1', quantity: 10, unitPrice: 150.00, total: 1500.00 },
          { description: 'Producto 2', quantity: 5, unitPrice: 280.00, total: 1400.00 },
          { description: 'Producto 3', quantity: 20, unitPrice: 75.50, total: 1510.00 },
        ],
      };

      setOcrResult(mockResult);
      setInvoiceNumber(mockResult.invoiceNumber);
      setInvoiceType(mockResult.invoiceType);
      setSupplierName(mockResult.supplierName);
      setDate(mockResult.date);
      setTotalAmount(mockResult.totalAmount);
      setTaxAmount(mockResult.taxAmount);
      setItems(mockResult.items);
      setIsProcessing(false);
      toast.success('Factura procesada correctamente');
    }, 2000);
  };

  const saveMutation = useMutation({
    mutationFn: (data: any) => stockApi.createInvoice(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stock'] });
      toast.success('Factura guardada');
      navigate('/stock');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'Error al guardar');
    },
  });

  const handleSave = () => {
    if (!invoiceNumber || !totalAmount) {
      toast.error('Completa los campos obligatorios');
      return;
    }

    saveMutation.mutate({
      invoiceNumber,
      invoiceType,
      supplierName,
      date,
      totalAmount: parseFloat(totalAmount),
      taxAmount: taxAmount ? parseFloat(taxAmount) : undefined,
      imageUrl: preview || undefined,
      rawText: ocrResult ? JSON.stringify(ocrResult) : undefined,
      items,
      notes,
      requestedById: requestedById || undefined,
    });
  };

  const removeFile = () => {
    setFile(null);
    setPreview(null);
    setOcrResult(null);
    setInvoiceNumber('');
    setInvoiceType('Factura B');
    setSupplierName('');
    setDate(new Date().toISOString().split('T')[0]);
    setTotalAmount('');
    setTaxAmount('');
    setItems([]);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-stone-900 dark:text-neutral-50">Subir Factura / Remito</h1>
        <button onClick={() => navigate('/stock')} className="btn btn-secondary">
          Volver al Stock
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Upload Section */}
        <div className="card">
          <h2 className="mb-4 text-lg font-semibold text-stone-900 dark:text-neutral-50">Imagen de la Factura</h2>

          {!file ? (
            <div
              onClick={() => fileInputRef.current?.click()}
              className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-stone-300 dark:border-neutral-700 p-12 transition-colors hover:border-cubo-orange hover:bg-stone-50 dark:hover:bg-neutral-800/50"
            >
              <Camera className="mb-4 h-12 w-12 text-stone-400" />
              <p className="mb-2 text-sm font-medium text-stone-700 dark:text-neutral-300">
                Subir foto o escanear factura
              </p>
              <p className="text-xs text-stone-500 dark:text-neutral-400">
                JPG, PNG o PDF (máx. 10MB)
              </p>
            </div>
          ) : (
            <div className="relative">
              <button
                onClick={removeFile}
                className="absolute right-2 top-2 z-10 rounded-full bg-red-500 p-1 text-white hover:bg-red-600"
              >
                <X className="h-4 w-4" />
              </button>
              {preview && (
                <img
                  src={preview}
                  alt="Factura"
                  className="w-full rounded-lg object-contain"
                  style={{ maxHeight: '400px' }}
                />
              )}
              {isProcessing && (
                <div className="absolute inset-0 flex items-center justify-center rounded-lg bg-black/50">
                  <div className="text-center">
                    <Loader2 className="mx-auto mb-2 h-8 w-8 animate-spin text-cubo-orange" />
                    <p className="text-sm text-white">Procesando factura...</p>
                  </div>
                </div>
              )}
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,.pdf"
            onChange={handleFileSelect}
            className="hidden"
          />
        </div>

        {/* Invoice Details */}
        <div className="card">
          <h2 className="mb-4 text-lg font-semibold text-stone-900 dark:text-neutral-50">Datos de la Factura</h2>

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Nro Factura *</label>
                <input
                  type="text"
                  value={invoiceNumber}
                  onChange={(e) => setInvoiceNumber(e.target.value)}
                  className="input"
                  placeholder="0001-00012345"
                />
              </div>
              <div>
                <label className="label">Tipo</label>
                <select
                  value={invoiceType}
                  onChange={(e) => setInvoiceType(e.target.value)}
                  className="input"
                >
                  <option>Factura A</option>
                  <option>Factura B</option>
                  <option>Factura C</option>
                  <option>Remito</option>
                  <option>Nota de Crédito</option>
                  <option>Nota de Débito</option>
                </select>
              </div>
            </div>

            <div>
              <label className="label">Proveedor</label>
              <input
                type="text"
                value={supplierName}
                onChange={(e) => setSupplierName(e.target.value)}
                className="input"
                placeholder="Nombre del proveedor"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Fecha</label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="input"
                />
              </div>
              <div>
                <label className="label">Total *</label>
                <input
                  type="number"
                  value={totalAmount}
                  onChange={(e) => setTotalAmount(e.target.value)}
                  className="input"
                  placeholder="0.00"
                  step="0.01"
                />
              </div>
            </div>

            <div>
              <label className="label">IVA</label>
              <input
                type="number"
                value={taxAmount}
                onChange={(e) => setTaxAmount(e.target.value)}
                className="input"
                placeholder="0.00"
                step="0.01"
              />
            </div>

            <div>
              <label className="label">Pedido por (quién realizó el pedido al proveedor)</label>
              <SearchableSelect
                options={[{ value: '', label: 'Seleccionar...' }, ...users.map((u: any) => ({ value: u.id, label: u.name }))]}
                value={requestedById}
                onChange={setRequestedById}
              />
            </div>

            <div>
              <label className="label">Notas</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="input"
                rows={2}
                placeholder="Notas adicionales..."
              />
            </div>

            {/* Items Table */}
            {items.length > 0 && (
              <div>
                <label className="label">Items detectados</label>
                <div className="overflow-hidden rounded-lg border border-stone-200 dark:border-neutral-800">
                  <table className="w-full text-sm">
                    <thead className="bg-stone-50 dark:bg-neutral-800">
                      <tr>
                        <th className="px-3 py-2 text-left text-xs font-medium text-stone-500 dark:text-neutral-400">Descripción</th>
                        <th className="px-3 py-2 text-center text-xs font-medium text-stone-500 dark:text-neutral-400">Cant.</th>
                        <th className="px-3 py-2 text-right text-xs font-medium text-stone-500 dark:text-neutral-400">Precio</th>
                        <th className="px-3 py-2 text-right text-xs font-medium text-stone-500 dark:text-neutral-400">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-200 dark:divide-neutral-800">
                      {items.map((item, i) => (
                        <tr key={i}>
                          <td className="px-3 py-2 text-stone-900 dark:text-neutral-100">{item.description}</td>
                          <td className="px-3 py-2 text-center text-stone-600 dark:text-neutral-400">{item.quantity}</td>
                          <td className="px-3 py-2 text-right text-stone-600 dark:text-neutral-400">${item.unitPrice.toFixed(2)}</td>
                          <td className="px-3 py-2 text-right font-medium text-stone-900 dark:text-neutral-100">${item.total.toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <div className="flex justify-end gap-3 pt-4">
              <button onClick={() => navigate('/stock')} className="btn btn-secondary">
                Cancelar
              </button>
              <button
                onClick={handleSave}
                disabled={!invoiceNumber || !totalAmount || saveMutation.isPending}
                className="btn btn-primary"
              >
                {saveMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Guardando...
                  </>
                ) : (
                  <>
                    <CheckCircle className="mr-2 h-4 w-4" />
                    Guardar Factura
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}