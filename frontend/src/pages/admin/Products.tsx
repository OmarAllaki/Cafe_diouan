import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Edit2,
  Image as ImageIcon,
  Lock,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  createAdminProduct,
  deleteAdminProduct,
  getAdminCategories,
  getAdminProducts,
  getApiErrorMessage,
  updateAdminProduct,
  uploadAdminImage,
  type AdminCategory,
  type AdminProduct,
} from '../../services/adminApi';
import { formatMoneyMad } from '../../components/admin/formatters';

interface ProductFormState {
  categoryId: string;
  name: string;
  description: string;
  imageUrl: string;
  price: string;
  isAvailable: boolean;
  sortOrder: number;
}

const EMPTY_FORM: ProductFormState = {
  categoryId: '',
  name: '',
  description: '',
  imageUrl: '',
  price: '',
  isAvailable: true,
  sortOrder: 0,
};

export default function Products() {
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [includeArchived, setIncludeArchived] = useState(false);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<AdminProduct | null>(null);
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [cats, prods] = await Promise.all([
        getAdminCategories(),
        getAdminProducts({
          categoryId: categoryFilter || undefined,
          includeArchived,
          search: search.trim() || undefined,
        }),
      ]);
      setCategories(cats);
      setProducts(prods);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Erreur lors du chargement des produits.'));
    } finally {
      setLoading(false);
    }
  }, [categoryFilter, includeArchived, search]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const openCreateModal = () => {
    setEditingProduct(null);
    setForm({
      ...EMPTY_FORM,
      categoryId: categories[0]?.id ?? '',
    });
    setModalOpen(true);
  };

  const openEditModal = (product: AdminProduct) => {
    setEditingProduct(product);
    setForm({
      categoryId: product.categoryId,
      name: product.name,
      description: product.description ?? '',
      imageUrl: product.imageUrl ?? '',
      price: product.price ?? '',
      isAvailable: product.isAvailable,
      sortOrder: product.sortOrder ?? 0,
    });
    setModalOpen(true);
  };

  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const res = await uploadAdminImage(file);
      setForm((prev) => ({ ...prev, imageUrl: res.url }));
      toast.success('Image téléversée.');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Échec du téléversement (JPEG/PNG/WEBP, 5 Mo max).'));
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.categoryId || !form.name.trim()) {
      toast.error('Veuillez renseigner le nom et la catégorie.');
      return;
    }

    setSaving(true);
    const trimmedPrice = form.price.trim();
    const payload = {
      categoryId: form.categoryId,
      name: form.name.trim(),
      description: form.description.trim() || null,
      imageUrl: form.imageUrl.trim() || null,
      price: trimmedPrice === '' ? null : trimmedPrice,
      isAvailable: form.isAvailable,
      sortOrder: Number(form.sortOrder) || 0,
    };

    try {
      if (editingProduct) {
        await updateAdminProduct(editingProduct.id, payload);
        toast.success('Produit mis à jour.');
      } else {
        await createAdminProduct(payload);
        toast.success('Produit créé.');
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Erreur lors de l’enregistrement du produit.'));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleAvailable = async (product: AdminProduct) => {
    try {
      const updated = await updateAdminProduct(product.id, {
        isAvailable: !product.isAvailable,
      });
      setProducts((prev) => prev.map((p) => (p.id === product.id ? updated : p)));
      toast.success(
        updated.isAvailable ? `${updated.name} disponible` : `${updated.name} indisponible`
      );
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Impossible de modifier la disponibilité.'));
    }
  };

  const handleDelete = async (product: AdminProduct) => {
    if (!window.confirm(`Supprimer ou archiver « ${product.name} » ?`)) return;
    try {
      await deleteAdminProduct(product.id);
      toast.success('Produit supprimé / archivé.');
      await loadData();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Erreur lors de la suppression.'));
    }
  };

  const getCategoryLabel = (product: AdminProduct) =>
    product.categoryName ||
    product.category?.name ||
    categories.find((c) => c.id === product.categoryId)?.name ||
    '—';

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#F5EFE6]">Catalogue produits</h1>
          <p className="mt-1 text-sm text-[#F5EFE6]/65">
            Gérez les articles du menu, leur disponibilité et leur tarification interne.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 self-start rounded-xl bg-[#D4AF37] px-4 py-2.5 text-sm font-semibold text-[#0B192C] transition hover:bg-[#e2be49]"
        >
          <Plus className="h-4 w-4" />
          Nouveau produit
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#D4AF37]/15 bg-[#081322]/90 p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#F5EFE6]/45" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher un produit..."
            className="w-full rounded-xl border border-white/10 bg-[#0B192C] py-2 pl-9 pr-3 text-sm text-[#F5EFE6] placeholder:text-[#F5EFE6]/40 focus:border-[#D4AF37] focus:outline-none"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-xl border border-white/10 bg-[#0B192C] px-3 py-2 text-sm text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
        >
          <option value="">Toutes les catégories</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>
        <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#F5EFE6]/75">
          <input
            type="checkbox"
            checked={includeArchived}
            onChange={(e) => setIncludeArchived(e.target.checked)}
            className="h-4 w-4 rounded accent-[#D4AF37]"
          />
          Inclure archivés
        </label>
      </div>

      {/* Products Table */}
      <div className="overflow-hidden rounded-2xl border border-[#D4AF37]/15 bg-[#081322]/90 shadow-lg">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-white/10 bg-[#0B192C]/80 text-xs uppercase tracking-wider text-[#D4AF37]">
              <tr>
                <th className="px-4 py-3.5">Produit</th>
                <th className="px-4 py-3.5">Catégorie</th>
                <th className="px-4 py-3.5">
                  <span className="inline-flex items-center gap-1">
                    <Lock className="h-3 w-3" /> Prix interne
                  </span>
                </th>
                <th className="px-4 py-3.5">Ordre</th>
                <th className="px-4 py-3.5">Disponibilité</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-[#F5EFE6]/60">
                    Chargement des produits...
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-[#F5EFE6]/60">
                    Aucun produit trouvé.
                  </td>
                </tr>
              ) : (
                products.map((product) => (
                  <tr
                    key={product.id}
                    className={`transition hover:bg-white/[0.03] ${
                      product.isArchived ? 'opacity-55' : ''
                    }`}
                  >
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        {product.imageUrl ? (
                          <img
                            src={product.imageUrl}
                            alt={product.name}
                            className="h-11 w-11 rounded-xl border border-white/10 object-cover"
                          />
                        ) : (
                          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-[#F5EFE6]/35">
                            <ImageIcon className="h-5 w-5" />
                          </div>
                        )}
                        <div>
                          <p className="font-semibold text-[#F5EFE6]">
                            {product.name}
                            {product.isArchived && (
                              <span className="ml-2 rounded bg-slate-500/30 px-1.5 py-0.5 text-[10px] text-slate-300">
                                Archivé
                              </span>
                            )}
                          </p>
                          {product.description && (
                            <p className="max-w-xs truncate text-xs text-[#F5EFE6]/55">
                              {product.description}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#F5EFE6]/80">
                      {getCategoryLabel(product)}
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium text-[#D4AF37]">
                      {formatMoneyMad(product.price)}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#F5EFE6]/65">{product.sortOrder}</td>
                    <td className="px-4 py-3.5">
                      <button
                        type="button"
                        disabled={product.isArchived}
                        onClick={() => void handleToggleAvailable(product)}
                        className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                          product.isAvailable
                            ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-300'
                            : 'border-rose-400/30 bg-rose-500/15 text-rose-300'
                        } disabled:opacity-40`}
                      >
                        {product.isAvailable ? 'Disponible' : 'Indisponible'}
                      </button>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(product)}
                          className="rounded-lg border border-white/15 bg-white/5 p-1.5 text-[#F5EFE6]/80 hover:border-[#D4AF37]/40 hover:text-[#D4AF37]"
                          title="Modifier"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(product)}
                          className="rounded-lg border border-rose-500/20 bg-rose-500/10 p-1.5 text-rose-300 hover:bg-rose-500/20"
                          title="Supprimer / Archiver"
                        >
                          <Trash2 className="h-4 w-4" />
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

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#D4AF37]/30 bg-[#081322] p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
              <h2 className="text-lg font-bold text-[#F5EFE6]">
                {editingProduct ? 'Modifier le produit' : 'Nouveau produit'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-[#F5EFE6]/60 hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#F5EFE6]/80">
                  Catégorie *
                </label>
                <select
                  required
                  value={form.categoryId}
                  onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                  className="w-full rounded-xl border border-white/15 bg-[#0B192C] px-3 py-2 text-sm text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
                >
                  <option value="" disabled>
                    Sélectionner une catégorie
                  </option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#F5EFE6]/80">
                  Nom du produit *
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Ex : Thé marocain à la menthe"
                  className="w-full rounded-xl border border-white/15 bg-[#0B192C] px-3 py-2 text-sm text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#F5EFE6]/80">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full rounded-xl border border-white/15 bg-[#0B192C] px-3 py-2 text-sm text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>

              <div className="rounded-xl border border-[#D4AF37]/25 bg-[#0D2622]/40 p-3">
                <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-[#D4AF37]">
                  <Lock className="h-3.5 w-3.5" />
                  Prix interne (MAD, optionnel)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  placeholder="Laisser vide si non défini"
                  className="w-full rounded-lg border border-white/15 bg-[#0B192C] px-3 py-2 text-sm text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
                />
                <p className="mt-1 text-[11px] text-[#F5EFE6]/60">
                  Usage interne uniquement (statistiques &amp; gestion). Jamais affiché aux clients.
                </p>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#F5EFE6]/80">
                  Image du produit
                </label>
                <div className="flex items-center gap-3">
                  {form.imageUrl && (
                    <img
                      src={form.imageUrl}
                      alt="Aperçu"
                      className="h-14 w-14 rounded-xl border border-white/15 object-cover"
                    />
                  )}
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#D4AF37]/30 bg-white/5 px-3.5 py-2 text-xs font-medium text-[#D4AF37] hover:bg-[#D4AF37]/10">
                    <Upload className="h-4 w-4" />
                    {uploading ? 'Téléversement...' : 'Téléverser une image'}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleImageUpload}
                      disabled={uploading}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#F5EFE6]/80">
                    Ordre d&apos;affichage
                  </label>
                  <input
                    type="number"
                    value={form.sortOrder}
                    onChange={(e) =>
                      setForm({ ...form, sortOrder: Number.parseInt(e.target.value || '0', 10) })
                    }
                    className="w-full rounded-xl border border-white/15 bg-[#0B192C] px-3 py-2 text-sm text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
                <div className="flex items-end pb-2">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-[#F5EFE6]">
                    <input
                      type="checkbox"
                      checked={form.isAvailable}
                      onChange={(e) => setForm({ ...form, isAvailable: e.target.checked })}
                      className="h-4 w-4 rounded accent-[#D4AF37]"
                    />
                    Disponible à la commande
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t border-white/10 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-white/15 px-4 py-2 text-xs font-medium text-[#F5EFE6]/80 hover:bg-white/5"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={saving || uploading}
                  className="rounded-xl bg-[#D4AF37] px-5 py-2 text-xs font-semibold text-[#0B192C] hover:bg-[#e2be49] disabled:opacity-50"
                >
                  {saving ? 'Enregistrement...' : 'Enregistrer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
