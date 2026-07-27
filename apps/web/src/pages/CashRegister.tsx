import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { cashRegisterApi } from '@/lib/api';
import { ArrowUpRight, ArrowDownRight, Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import { useForm } from 'react-hook-form';
import { format } from 'date-fns';

export default function CashRegister() {
  const queryClient = useQueryClient();
  const [showOpenModal, setShowOpenModal] = useState(false);
  const [showCloseModal, setShowCloseModal] = useState(false);
  const [showMovementModal, setShowMovementModal] = useState(false);
  const [selectedRegister, setSelectedRegister] = useState<any>(null);

  const { register: reg, handleSubmit, reset } = useForm();

  const { data: registersData, isLoading } = useQuery({
    queryKey: ['cashRegisters'],
    queryFn: () => cashRegisterApi.list(),
  });

  const { data: movementsData } = useQuery({
    queryKey: ['cashMovements', selectedRegister?.id],
    queryFn: () => cashRegisterApi.getMovements(selectedRegister?.id),
    enabled: !!selectedRegister,
  });

  const openMutation = useMutation({
    mutationFn: (data: any) => cashRegisterApi.open(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cashRegisters'] });
      toast.success('Caja abierta');
      setShowOpenModal(false);
      reset();
    },
  });

  const closeMutation = useMutation({
    mutationFn: (data: any) => cashRegisterApi.close(data),
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: ['cashRegisters'] });
      const { difference } = response.data.data;
      if (difference !== 0) {
        toast(`Diferencia en caja: $${difference.toFixed(2)}`, {
          icon: difference > 0 ? '📈' : '📉',
        });
      } else {
        toast.success('Caja cerrada correctamente');
      }
      setShowCloseModal(false);
      setSelectedRegister(null);
      reset();
    },
  });

  const movementMutation = useMutation({
    mutationFn: (data: any) => cashRegisterApi.createMovement(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cashMovements'] });
      toast.success('Movimiento registrado');
      setShowMovementModal(false);
      reset();
    },
  });

  const registers = registersData?.data?.data || [];
  const movements = movementsData?.data?.data || [];

  const handleOpen = (data: any) => {
    openMutation.mutate({
      cashRegisterId: selectedRegister.id,
      openingBalance: parseFloat(data.openingBalance),
    });
  };

  const handleClose = (data: any) => {
    closeMutation.mutate({
      cashRegisterId: selectedRegister.id,
      closedBalance: parseFloat(data.closedBalance),
    });
  };

  const handleMovement = (data: any) => {
    movementMutation.mutate({
      cashRegisterId: selectedRegister.id,
      type: data.type,
      amount: parseFloat(data.amount),
      description: data.description,
    });
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-stone-900 dark:text-neutral-50">Gestión de Caja</h1>

      {isLoading ? (
        <div className="flex h-64 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-cubo-orange border-t-transparent" />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {registers.map((register: any) => (
            <div
              key={register.id}
              className={`card cursor-pointer transition-all hover:shadow-md ${
                register.isOpen ? 'border-green-500' : 'border-stone-200 dark:border-neutral-800'
              }`}
              onClick={() => setSelectedRegister(register)}
            >
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-lg font-semibold">{register.name}</h3>
                <span
                  className={`badge ${
                    register.isOpen ? 'badge-success' : 'bg-stone-100 dark:bg-neutral-800 text-stone-800 dark:text-neutral-200'
                  }`}
                >
                  {register.isOpen ? 'Abierta' : 'Cerrada'}
                </span>
              </div>

              {register.isOpen ? (
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-stone-500 dark:text-neutral-400">Saldo actual:</span>
                    <span className="font-bold text-green-600">
                      ${Number(register.currentBalance).toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-stone-500 dark:text-neutral-400">Apertura:</span>
                    <span>${Number(register.openingBalance).toFixed(2)}</span>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-stone-500 dark:text-neutral-400">Caja cerrada</p>
              )}

              <div className="mt-4 flex gap-2">
                {!register.isOpen ? (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedRegister(register);
                      setShowOpenModal(true);
                    }}
                    className="btn btn-primary flex-1"
                  >
                    Abrir Caja
                  </button>
                ) : (
                  <>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedRegister(register);
                        setShowMovementModal(true);
                      }}
                      className="btn btn-secondary flex-1"
                    >
                      <Plus className="mr-1 h-4 w-4" />
                      Movimiento
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedRegister(register);
                        setShowCloseModal(true);
                      }}
                      className="btn btn-danger flex-1"
                    >
                      Cerrar
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Movements List */}
      {selectedRegister && (
        <div className="card">
          <h2 className="mb-4 text-lg font-semibold">
            Movimientos - {selectedRegister.name}
          </h2>
          <div className="max-h-64 overflow-y-auto">
            {movements.length === 0 ? (
              <p className="text-center text-stone-500 dark:text-neutral-400">No hay movimientos</p>
            ) : (
              <div className="space-y-2">
                {movements.map((movement: any) => (
                  <div
                    key={movement.id}
                    className="flex items-center justify-between rounded-lg bg-stone-50 dark:bg-neutral-800 p-3"
                  >
                    <div className="flex items-center gap-3">
                      {['SALE', 'DEPOSIT', 'OPENING'].includes(movement.type) ? (
                        <ArrowUpRight className="h-5 w-5 text-green-500" />
                      ) : (
                        <ArrowDownRight className="h-5 w-5 text-red-500" />
                      )}
                      <div>
                        <p className="font-medium">{movement.description}</p>
                        <p className="text-xs text-stone-500 dark:text-neutral-400">
                          {format(new Date(movement.createdAt), 'dd/MM/yyyy HH:mm')}
                          {movement.user?.name && ` • ${movement.user.name}`}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`font-bold ${
                        ['SALE', 'DEPOSIT', 'OPENING'].includes(movement.type)
                          ? 'text-green-600'
                          : 'text-red-600'
                      }`}
                    >
                      {['SALE', 'DEPOSIT', 'OPENING'].includes(movement.type)
                        ? '+'
                        : '-'}
                      ${Number(movement.amount).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Open Modal */}
      {showOpenModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="mx-4 w-full max-w-md rounded-xl bg-white dark:bg-neutral-900 p-6">
            <h2 className="mb-4 text-xl font-bold">Abrir Caja</h2>
            <form onSubmit={handleSubmit(handleOpen)} className="space-y-4">
              <div>
                <label className="label">Monto de apertura</label>
                <input
                  type="number"
                  step="0.01"
                  {...reg('openingBalance', { required: true })}
                  className="input"
                  defaultValue={0}
                />
              </div>
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowOpenModal(false)}
                  className="btn btn-secondary"
                >
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary">
                  Abrir Caja
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Close Modal */}
      {showCloseModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="mx-4 w-full max-w-md rounded-xl bg-white dark:bg-neutral-900 p-6">
            <h2 className="mb-4 text-xl font-bold">Cerrar Caja</h2>
            <form onSubmit={handleSubmit(handleClose)} className="space-y-4">
              <div>
                <label className="label">Monto final en caja</label>
                <input
                  type="number"
                  step="0.01"
                  {...reg('closedBalance', { required: true })}
                  className="input"
                />
              </div>
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowCloseModal(false)}
                  className="btn btn-secondary"
                >
                  Cancelar
                </button>
                <button type="submit" className="btn btn-danger">
                  Cerrar Caja
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Movement Modal */}
      {showMovementModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="mx-4 w-full max-w-md rounded-xl bg-white dark:bg-neutral-900 p-6">
            <h2 className="mb-4 text-xl font-bold">Nuevo Movimiento</h2>
            <form onSubmit={handleSubmit(handleMovement)} className="space-y-4">
              <div>
                <label className="label">Tipo</label>
                <select {...reg('type', { required: true })} className="input">
                  <option value="EXPENSE">Gasto</option>
                  <option value="DEPOSIT">Depósito</option>
                  <option value="WITHDRAWAL">Retiro</option>
                </select>
              </div>
              <div>
                <label className="label">Monto</label>
                <input
                  type="number"
                  step="0.01"
                  {...reg('amount', { required: true })}
                  className="input"
                />
              </div>
              <div>
                <label className="label">Descripción</label>
                <input {...reg('description', { required: true })} className="input" />
              </div>
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowMovementModal(false)}
                  className="btn btn-secondary"
                >
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary">
                  Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
