import { useState, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { productsApi, categoriesApi, stockApi, uploadApi } from '@/lib/api';
import { clsx } from 'clsx';
import {
  Search,
  Plus,
  Edit,
  Trash2,
  Star,
  Package,
  X,
  FlaskConical,
  Minus,
  Power,
  PowerOff,
  Camera,
  Upload,
} from 'lucide-react';
import toast from 'react-hot-toast';
import SearchableSelect from '@/components/ui/SearchableSelect';
import { useForm } from 'react-hook-form';

export default function Products() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<any>(null);
  const [showRecipeModal, setShowRecipeModal] = useState(false);
  const [recipeProduct, setRecipeProduct] = useState<any>(null);
  const [newRecipeIngredient, setNewRecipeIngredient] = useState('');
  const [newRecipeQuantity, setNewRecipeQuantity] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm();

  const watchedCategoryId = watch('categoryId');

  // Fetch categories
  const { data: categoriesData } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoriesApi.list(),
  });

  // Fetch products
  const { data: productsData, isLoading } = useQuery({
    queryKey: ['products', search, selectedCategory, activeFilter],
    queryFn: () =>
      productsApi.list({
        search,
        categoryId: selectedCategory,
        ...(activeFilter !== 'all' && { isActive: activeFilter === 'active' }),
      }),
  });

  // Create/Update product mutation
  const saveMutation = useMutation({
    mutationFn: (data: any) =>
      editingProduct
        ? productsApi.update(editingProduct.id, data)
        : productsApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      toast.success(editingProduct ? 'Producto actualizado' : 'Producto creado');
      closeModal();
    },
    onError: () => {
      toast.error('Error al guardar producto');
    },
  });

  // Delete product mutation
  const deleteMutation = useMutation({
    mutationFn: (id: string) => productsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      toast.success('Producto eliminado');
    },
  });

  // Toggle favorite mutation
  const favoriteMutation = useMutation({
    mutationFn: (id: string) => productsApi.toggleFavorite(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });

  // Toggle active mutation
  const toggleActiveMutation = useMutation({
    mutationFn: (id: string) => stockApi.toggleProductActive(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      toast.success('Estado del producto actualizado');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'Error al cambiar estado');
    },
  });

  // Recipe queries
  const { data: ingredientsData } = useQuery({
    queryKey: ['ingredients'],
    queryFn: () => stockApi.getIngredients(),
  });

  const { data: recipeData } = useQuery({
    queryKey: ['recipes', recipeProduct?.id],
    queryFn: () => stockApi.getProductRecipes(recipeProduct?.id),
    enabled: !!recipeProduct?.id,
  });

  const upsertRecipeMutation = useMutation({
    mutationFn: (data: any) => stockApi.upsertRecipe(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recipes'] });
      toast.success('Ingrediente guardado');
      setNewRecipeIngredient('');
      setNewRecipeQuantity('');
    },
  });

  const deleteRecipeMutation = useMutation({
    mutationFn: ({ productId, ingredientId }: any) =>
      stockApi.deleteRecipeIngredient(productId, ingredientId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recipes'] });
      toast.success('Ingrediente eliminado');
    },
  });

  const categories = categoriesData?.data?.data || [];
  const products = productsData?.data?.data || [];
  const ingredients = ingredientsData || [];
  const recipes = recipeData || [];
  const recipeUnit = recipeProduct?.category?.tipoEntrega === 'COCINA' ? 'gr' : 'ml';

  const openRecipeModal = (product: any) => {
    setRecipeProduct(product);
    setShowRecipeModal(true);
  };

  const closeRecipeModal = () => {
    setShowRecipeModal(false);
    setRecipeProduct(null);
    setNewRecipeIngredient('');
    setNewRecipeQuantity('');
  };

  const handleAddRecipeIngredient = () => {
    if (!newRecipeIngredient || !newRecipeQuantity) {
      toast.error('Seleccioná un ingrediente y cantidad');
      return;
    }
    upsertRecipeMutation.mutate({
      productId: recipeProduct.id,
      ingredientId: newRecipeIngredient,
      quantity: Number(newRecipeQuantity),
    });
  };

  const openModal = (product?: any) => {
    setEditingProduct(product || null);
    setImageFile(null);
    setImagePreview(product?.imageUrl || product?.ingredient?.imageUrl || null);
    if (product) {
      reset({
        name: product.name,
        description: product.description,
        price: product.price,
        cost: product.cost,
        sku: product.sku,
        categoryId: product.categoryId,
        stock: product.stock,
        lowStockAlert: product.lowStockAlert,
        trackStock: product.trackStock,
      });
    } else {
      reset({
        name: '',
        description: '',
        price: 0,
        cost: 0,
        sku: '',
        categoryId: '',
        stock: 0,
        lowStockAlert: 5,
        trackStock: false,
      });
    }
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingProduct(null);
    setImageFile(null);
    setImagePreview(null);
    reset();
  };

  const onSubmit = async (data: any) => {
    try {
      // Upload image if a new file was selected
      if (imageFile) {
        const formData = new FormData();
        formData.append('file', imageFile);
        const uploadRes = await uploadApi.uploadFile(imageFile);
        data.imageUrl = uploadRes.url;
      } else if (imagePreview === null && editingProduct?.imageUrl) {
        // Image was removed
        data.imageUrl = null;
      }
      saveMutation.mutate(data);
    } catch (error) {
      toast.error('Error al subir imagen');
    }
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error('La imagen no puede superar 5MB');
      return;
    }

    setImageFile(file);
    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveImage = () => {
    setImageFile(null);
    setImagePreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-stone-900 dark:text-neutral-50">Productos</h1>
        <button onClick={() => openModal()} className="btn btn-primary">
          <Plus className="mr-2 h-4 w-4" />
          Nuevo Producto
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            placeholder="Buscar productos..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input pl-10"
          />
        </div>
        <SearchableSelect
          options={[{ value: '', label: 'Todas las categorías' }, ...categories.map((cat: any) => ({ value: cat.id, label: cat.name }))]}
          value={selectedCategory || ''}
          onChange={(val) => setSelectedCategory(val || null)}
        />
        <div className="flex gap-1 rounded-lg bg-stone-100 dark:bg-neutral-700 p-1">
          {[
            { value: 'all', label: 'Todos' },
            { value: 'active', label: 'Activos' },
            { value: 'inactive', label: 'Inactivos' },
          ].map((f) => (
            <button
              key={f.value}
              onClick={() => setActiveFilter(f.value as typeof activeFilter)}
              className={clsx(
                'rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
                activeFilter === f.value
                  ? 'bg-white dark:bg-neutral-900 text-stone-900 dark:text-neutral-100 shadow-sm'
                  : 'text-stone-600 dark:text-neutral-400 hover:text-stone-900 dark:hover:text-stone-100'
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Products Table */}
      <div className="card overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-stone-50 dark:bg-neutral-800">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-neutral-400 uppercase">
                  Producto
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-neutral-400 uppercase">
                  Categoría
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-neutral-400 uppercase">
                  Precio
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-neutral-400 uppercase">
                  Costo
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-stone-500 dark:text-neutral-400 uppercase">
                  Stock
                </th>
                <th className="px-4 py-3 text-center text-xs font-medium text-stone-500 dark:text-neutral-400 uppercase">
                  Estado
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium text-stone-500 dark:text-neutral-400 uppercase">
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200 dark:divide-neutral-800">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center">
                    <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-cubo-orange border-t-transparent" />
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-8 text-center text-stone-500 dark:text-neutral-400"
                  >
                    No se encontraron productos
                  </td>
                </tr>
              ) : (
                products.map((product: any) => (
                  <tr key={product.id} className="hover:bg-stone-50 dark:hover:bg-neutral-800/50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {product.imageUrl || product.ingredient?.imageUrl ? (
                          <img
                            src={product.imageUrl || product.ingredient?.imageUrl}
                            alt={product.name}
                            className="h-10 w-10 rounded-lg object-cover"
                          />
                        ) : (
                          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-stone-100 dark:bg-neutral-800">
                            <Package className="h-5 w-5 text-stone-400" />
                          </div>
                        )}
                        <div>
                          <p className="font-medium text-stone-900 dark:text-neutral-50">
                            {product.name}
                          </p>
                          {product.sku && (
                            <p className="text-xs text-stone-500 dark:text-neutral-400">
                              SKU: {product.sku}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-stone-600 dark:text-neutral-400">
                      {product.category?.name || '-'}
                    </td>
                    <td className="px-4 py-3 text-sm font-medium text-stone-900 dark:text-neutral-50">
                      ${Number(product.price).toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-sm text-stone-600 dark:text-neutral-400">
                      {product.cost
                        ? `$${Number(product.cost).toFixed(2)}`
                        : '-'}
                    </td>
                    <td className="px-4 py-3">
                      {product.trackStock ? (
                        <span
                          className={clsx(
                            'badge',
                            product.stock === 0
                              ? 'badge-danger'
                              : product.stock <= product.lowStockAlert
                              ? 'badge-warning'
                              : 'badge-success'
                          )}
                        >
                          {product.stock} uds
                        </span>
                      ) : (
                        <span className="text-stone-400">Sin control</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {product.isActive ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-green-100 dark:bg-green-900/30 px-2 py-1 text-xs font-medium text-green-700 dark:text-green-400">
                          <Power className="h-3 w-3" />
                          Activo
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-red-100 dark:bg-red-900/30 px-2 py-1 text-xs font-medium text-red-700 dark:text-red-400">
                          <PowerOff className="h-3 w-3" />
                          Inactivo
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => openRecipeModal(product)}
                          className="rounded p-1 text-stone-400 hover:text-purple-500"
                          title="Receta"
                        >
                          <FlaskConical className="h-5 w-5" />
                        </button>
                        <button
                          onClick={() =>
                            favoriteMutation.mutate(product.id)
                          }
                          className={clsx(
                            'rounded p-1',
                            product.isFavorite
                              ? 'text-yellow-500'
                              : 'text-stone-400 hover:text-yellow-500'
                          )}
                        >
                          <Star
                            className={clsx(
                              'h-5 w-5',
                              product.isFavorite && 'fill-current'
                            )}
                          />
                        </button>
                        <button
                          onClick={() => openModal(product)}
                          className="rounded p-1 text-stone-400 hover:text-blue-500"
                        >
                          <Edit className="h-5 w-5" />
                        </button>
                        <button
                          onClick={() => toggleActiveMutation.mutate(product.id)}
                          className={clsx(
                            'rounded p-1',
                            product.isActive
                              ? 'text-green-500 hover:text-red-500'
                              : 'text-red-500 hover:text-green-500'
                          )}
                          title={product.isActive ? 'Desactivar' : 'Activar'}
                        >
                          {product.isActive ? <Power className="h-5 w-5" /> : <PowerOff className="h-5 w-5" />}
                        </button>
                        <button
                          onClick={() => {
                            if (
                              window.confirm(
                                '¿Estás seguro de eliminar este producto?'
                              )
                            ) {
                              deleteMutation.mutate(product.id);
                            }
                          }}
                          className="rounded p-1 text-stone-400 hover:text-red-500"
                        >
                          <Trash2 className="h-5 w-5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Product Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="mx-4 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white dark:bg-neutral-900 p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl font-bold text-stone-900 dark:text-neutral-50">
                {editingProduct ? 'Editar Producto' : 'Nuevo Producto'}
              </h2>
              <button
                onClick={closeModal}
                className="text-stone-400 hover:text-stone-600 dark:text-neutral-400"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              {/* Image Upload */}
              <div>
                <label className="label">Imagen del Producto</label>
                <div className="flex items-center gap-4">
                  {imagePreview ? (
                    <div className="relative">
                      <img
                        src={imagePreview}
                        alt="Preview"
                        className="h-20 w-20 rounded-lg object-cover border border-stone-200 dark:border-neutral-700"
                      />
                      <button
                        type="button"
                        onClick={handleRemoveImage}
                        className="absolute -top-2 -right-2 rounded-full bg-red-500 p-1 text-white hover:bg-red-600"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ) : (
                    <div
                      onClick={() => fileInputRef.current?.click()}
                      className="flex h-20 w-20 cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-stone-300 dark:border-neutral-600 hover:border-cubo-orange transition-colors"
                    >
                      <Camera className="h-6 w-6 text-stone-400" />
                      <span className="mt-1 text-[10px] text-stone-400">Subir</span>
                    </div>
                  )}
                  <div className="flex-1">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      onChange={handleImageChange}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="btn btn-secondary text-sm"
                    >
                      <Upload className="mr-2 h-4 w-4" />
                      {imagePreview ? 'Cambiar imagen' : 'Seleccionar imagen'}
                    </button>
                    <p className="mt-1 text-xs text-stone-500 dark:text-neutral-400">
                      JPG, PNG, WebP o GIF. Max 5MB.
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <label className="label">Nombre *</label>
                <input
                  {...register('name', { required: 'Requerido' })}
                  className="input"
                />
                {errors.name && (
                  <p className="mt-1 text-xs text-red-600">
                    {errors.name.message as string}
                  </p>
                )}
              </div>

              <div>
                <label className="label">Descripción</label>
                <textarea
                  {...register('description')}
                  className="input"
                  rows={2}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Precio *</label>
                  <input
                    type="number"
                    step="0.01"
                    {...register('price', { required: 'Requerido' })}
                    className="input"
                  />
                </div>
                <div>
                  <label className="label">Costo</label>
                  <input
                    type="number"
                    step="0.01"
                    {...register('cost')}
                    className="input"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">SKU</label>
                  <input {...register('sku')} className="input" />
                </div>
                <div>
                  <label className="label">Categoría</label>
                  <SearchableSelect
                    options={[{ value: '', label: 'Sin categoría' }, ...categories.map((cat: any) => ({ value: cat.id, label: cat.name }))]}
                    value={watchedCategoryId || ''}
                    onChange={(val) => setValue('categoryId', val)}
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="trackStock"
                  {...register('trackStock')}
                  className="h-4 w-4 rounded border-stone-300 dark:border-neutral-700 text-cubo-orange focus:ring-cubo-orange"
                />
                <label htmlFor="trackStock" className="text-sm text-stone-700 dark:text-neutral-300">
                  Controlar stock
                </label>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Stock Actual</label>
                  <input
                    type="number"
                    {...register('stock')}
                    className="input"
                  />
                </div>
                <div>
                  <label className="label">Alerta Stock Bajo</label>
                  <input
                    type="number"
                    {...register('lowStockAlert')}
                    className="input"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={closeModal}
                  className="btn btn-secondary"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saveMutation.isPending}
                  className="btn btn-primary"
                >
                  {saveMutation.isPending ? 'Guardando...' : 'Guardar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Recipe Modal */}
      {showRecipeModal && recipeProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="mx-4 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white dark:bg-neutral-900 p-6">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-stone-900 dark:text-neutral-50">
                  Receta: {recipeProduct.name}
                </h2>
                <p className="text-sm text-stone-500 dark:text-neutral-400">
                  Ingredientes en {recipeUnit}
                </p>
              </div>
              <button
                onClick={closeRecipeModal}
                className="text-stone-400 hover:text-stone-600 dark:text-neutral-400"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            {/* Current recipe */}
            <div className="mb-4 space-y-2">
              {recipes.length === 0 ? (
                <p className="text-sm text-stone-500 dark:text-neutral-400">
                  Sin receta. Agregá ingredientes para controlar el stock.
                </p>
              ) : (
                recipes.map((r: any) => (
                  <div
                    key={r.id}
                    className="flex items-center justify-between rounded-lg bg-stone-50 dark:bg-neutral-800 p-3"
                  >
                    <div>
                      <p className="font-medium text-stone-900 dark:text-neutral-50">
                        {r.ingredient.name}
                      </p>
                      <p className="text-xs text-stone-500 dark:text-neutral-400">
                        {r.ingredient.category?.name} · ${Number(r.ingredient.costPerUnit).toFixed(4)}/{recipeUnit}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-cubo-orange">
                        {Number(r.quantity)} {recipeUnit}
                      </span>
                      <button
                        onClick={() =>
                          deleteRecipeMutation.mutate({
                            productId: recipeProduct.id,
                            ingredientId: r.ingredientId,
                          })
                        }
                        className="rounded p-1 text-stone-400 hover:text-red-500"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Add ingredient */}
            <div className="border-t border-stone-200 dark:border-neutral-800 pt-4">
              <p className="mb-2 text-sm font-medium text-stone-700 dark:text-neutral-300">
                Agregar ingrediente
              </p>
              <div className="flex gap-2">
                <SearchableSelect
                  options={[{ value: '', label: 'Seleccionar...' }, ...ingredients.map((ing: any) => ({ value: ing.id, label: `${ing.name} (${ing.category?.name})` }))]}
                  value={newRecipeIngredient}
                  onChange={setNewRecipeIngredient}
                  className="flex-1"
                />
                <input
                  type="number"
                  placeholder={recipeUnit}
                  value={newRecipeQuantity}
                  onChange={(e) => setNewRecipeQuantity(e.target.value)}
                  className="input w-24"
                />
                <button
                  onClick={handleAddRecipeIngredient}
                  disabled={upsertRecipeMutation.isPending}
                  className="btn btn-primary"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
