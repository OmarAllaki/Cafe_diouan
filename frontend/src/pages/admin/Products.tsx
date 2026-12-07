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
import { useLanguage } from '../../context/LanguageContext';
import { translateCategory, translateProduct } from '../../utils/translateCatalog';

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
  const { lang, t } = useLanguage();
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

  const formatMoney = (amount: string | number | null | undefined) => {
    if (amount === null || amount === undefined || amount === '' || Number.isNaN(Number(amount))) {
      return t('Non défini', 'غير محدد');
    }
    return formatMoneyMad(amount);
  };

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
      toast.error(
        getApiErrorMessage(
          err,
          t('Erreur lors du chargement des produits.', 'حدث خطأ أثناء تحميل المنتجات.')
        )
      );
    } finally {
      setLoading(false);
    }
  }, [categoryFilter, includeArchived, search, t]);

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
      toast.success(t('Image téléversée.', 'تم رفع الصورة بنجاح.'));
    } catch (err) {
      toast.error(
        getApiErrorMessage(
          err,
          t(
            'Échec du téléversement (JPEG/PNG/WEBP, 5 Mo max).',
            'فشل رفع الصورة (JPEG/PNG/WEBP، الحد الأقصى 5 ميغابايت).'
          )
        )
      );
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.categoryId || !form.name.trim()) {
      toast.error(
        t('Veuillez renseigner le nom et la catégorie.', 'يرجى إدخال اسم المنتج والفئة.')
      );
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
        toast.success(t('Produit mis à jour.', 'تم تحديث المنتج.'));
      } else {
        await createAdminProduct(payload);
        toast.success(t('Produit créé.', 'تمت إضافة المنتج.'));
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      toast.error(
        getApiErrorMessage(
          err,
          t('Erreur lors de l’enregistrement du produit.', 'حدث خطأ أثناء حفظ المنتج.')
        )
      );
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
      const displayName = translateProduct(updated.name, lang);
      toast.success(
        updated.isAvailable
          ? t(`${displayName} disponible`, `${displayName} متوفر الآن`)
          : t(`${displayName} indisponible`, `${displayName} غير متوفر الآن`)
      );
    } catch (err) {
      toast.error(
        getApiErrorMessage(
          err,
          t('Impossible de modifier la disponibilité.', 'تعذر تغيير حالة التوفر.')
        )
      );
    }
  };

  const handleDelete = async (product: AdminProduct) => {
    const displayName = translateProduct(product.name, lang);
    if (
      !window.confirm(
        t(
          `Supprimer ou archiver « ${displayName} » ?`,
          `هل تريد حذف أو أرشفة « ${displayName} »؟`
        )
      )
    ) {
      return;
    }
    try {
      await deleteAdminProduct(product.id);
      toast.success(t('Produit supprimé / archivé.', 'تم حذف / أرشفة المنتج.'));
      await loadData();
    } catch (err) {
      toast.error(
        getApiErrorMessage(err, t('Erreur lors de la suppression.', 'حدث خطأ أثناء الحذف.'))
      );
    }
  };

  const getCategoryLabel = (product: AdminProduct) => {
    const raw =
      product.categoryName ||
      product.category?.name ||
      categories.find((c) => c.id === product.categoryId)?.name;
    return raw ? translateCategory(raw, lang) : '—';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#F5EFE6]">
            {t('Catalogue produits', 'المنتجات')}
          </h1>
          <p className="mt-1 text-sm text-[#F5EFE6]/65">
            {t(
              'Gérez les articles du menu, leur disponibilité et leur tarification interne.',
              'إدارة عناصر القائمة وتوفرها والأسعار الداخلية.'
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 self-start rounded-xl bg-[#D4AF37] px-4 py-2.5 text-sm font-semibold text-[#0B192C] transition hover:bg-[#e2be49]"
        >
          <Plus className="h-4 w-4" />
          {t('Nouveau produit', 'إضافة منتج')}
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#D4AF37]/15 bg-[#081322]/90 p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#F5EFE6]/45" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('Rechercher un produit...', 'البحث عن منتج...')}
            className="w-full rounded-xl border border-white/10 bg-[#0B192C] py-2 ps-9 pe-3 text-sm text-[#F5EFE6] placeholder:text-[#F5EFE6]/40 focus:border-[#D4AF37] focus:outline-none"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-xl border border-white/10 bg-[#0B192C] px-3 py-2 text-sm text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
        >
          <option value="">{t('Toutes les catégories', 'جميع الفئات')}</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {translateCategory(cat.name, lang)}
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
          {t('Inclure archivés', 'تضمين المؤرشفة')}
        </label>
      </div>

      {/* Products Table */}
      <div className="overflow-hidden rounded-2xl border border-[#D4AF37]/15 bg-[#081322]/90 shadow-lg">
        <div className="overflow-x-auto">
          <table className="w-full text-start text-sm">
            <thead className="border-b border-white/10 bg-[#0B192C]/80 text-xs uppercase tracking-wider text-[#D4AF37]">
              <tr>
                <th className="px-4 py-3.5">{t('Produit', 'المنتج')}</th>
                <th className="px-4 py-3.5">{t('Catégorie', 'الفئة')}</th>
                <th className="px-4 py-3.5">
                  <span className="inline-flex items-center gap-1">
                    <Lock className="h-3 w-3" /> {t('Prix interne', 'السعر الداخلي')}
                  </span>
                </th>
                <th className="px-4 py-3.5">{t('Ordre', 'الترتيب')}</th>
                <th className="px-4 py-3.5">{t('Disponibilité', 'التوفر')}</th>
                <th className="px-4 py-3.5 text-end">{t('Actions', 'الإجراءات')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-[#F5EFE6]/60">
                    {t('Chargement des produits...', 'جاري تحميل المنتجات...')}
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-[#F5EFE6]/60">
                    {t('Aucun produit trouvé.', 'لم يتم العثور على أي منتج.')}
                  </td>
                </tr>
              ) : (
                products.map((product) => {
                  const displayName = translateProduct(product.name, lang);
                  return (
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
                              alt={displayName}
                              className="h-11 w-11 rounded-xl border border-white/10 object-cover"
                            />
                          ) : (
                            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-[#F5EFE6]/35">
                              <ImageIcon className="h-5 w-5" />
                            </div>
                          )}
                          <div>
                            <p className="font-semibold text-[#F5EFE6]">
                              {displayName}
                              {product.isArchived && (
                                <span className="ms-2 rounded bg-slate-500/30 px-1.5 py-0.5 text-[10px] text-slate-300">
                                  {t('Archivé', 'مؤرشف')}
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
                        {formatMoney(product.price)}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#F5EFE6]/65">
                        {product.sortOrder}
                      </td>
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
                          {product.isAvailable
                            ? t('Disponible', 'متوفر')
                            : t('Indisponible', 'غير متوفر')}
                        </button>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => openEditModal(product)}
                            className="rounded-lg border border-white/15 bg-white/5 p-1.5 text-[#F5EFE6]/80 hover:border-[#D4AF37]/40 hover:text-[#D4AF37]"
                            title={t('Modifier', 'تعديل')}
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDelete(product)}
                            className="rounded-lg border border-rose-500/20 bg-rose-500/10 p-1.5 text-rose-300 hover:bg-rose-500/20"
                            title={t('Supprimer / Archiver', 'حذف / أرشفة')}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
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
                {editingProduct
                  ? t('Modifier le produit', 'تعديل المنتج')
                  : t('Nouveau produit', 'منتج جديد')}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label={t('Fermer', 'إغلاق')}
                className="rounded-lg p-1 text-[#F5EFE6]/60 hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#F5EFE6]/80">
                  {t('Catégorie *', 'الفئة *')}
                </label>
                <select
                  required
                  value={form.categoryId}
                  onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                  className="w-full rounded-xl border border-white/15 bg-[#0B192C] px-3 py-2 text-sm text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
                >
                  <option value="" disabled>
                    {t('Sélectionner une catégorie', 'اختر فئة')}
                  </option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {translateCategory(cat.name, lang)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#F5EFE6]/80">
                  {t('Nom du produit *', 'اسم المنتج *')}
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder={t('Ex : Thé marocain à la menthe', 'مثال: أتاي مغربي بالنعناع')}
                  className="w-full rounded-xl border border-white/15 bg-[#0B192C] px-3 py-2 text-sm text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#F5EFE6]/80">
                  {t('Description', 'الوصف')}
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
                  {t('Prix interne (MAD, optionnel)', 'السعر الداخلي (درهم، اختياري)')}
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  placeholder={t('Laisser vide si non défini', 'اتركه فارغاً إذا كان غير محدد')}
                  className="w-full rounded-lg border border-white/15 bg-[#0B192C] px-3 py-2 text-sm text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
                />
                <p className="mt-1 text-[11px] text-[#F5EFE6]/60">
                  {t(
                    'Usage interne uniquement (statistiques & gestion). Jamais affiché aux clients.',
                    'للاستخدام الداخلي فقط (الإحصائيات والإدارة). لا يظهر للزبائن أبداً.'
                  )}
                </p>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#F5EFE6]/80">
                  {t('Image du produit', 'صورة المنتج')}
                </label>
                <div className="flex items-center gap-3">
                  {form.imageUrl && (
                    <img
                      src={form.imageUrl}
                      alt={t('Aperçu', 'معاينة')}
                      className="h-14 w-14 rounded-xl border border-white/15 object-cover"
                    />
                  )}
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#D4AF37]/30 bg-white/5 px-3.5 py-2 text-xs font-medium text-[#D4AF37] hover:bg-[#D4AF37]/10">
                    <Upload className="h-4 w-4" />
                    {uploading
                      ? t('Téléversement...', 'جاري الرفع...')
                      : t('Téléverser une image', 'رفع صورة')}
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
                    {t("Ordre d'affichage", 'ترتيب العرض')}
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
                    {t('Disponible à la commande', 'متوفر للطلب')}
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t border-white/10 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-white/15 px-4 py-2 text-xs font-medium text-[#F5EFE6]/80 hover:bg-white/5"
                >
                  {t('Annuler', 'إلغاء')}
                </button>
                <button
                  type="submit"
                  disabled={saving || uploading}
                  className="rounded-xl bg-[#D4AF37] px-5 py-2 text-xs font-semibold text-[#0B192C] hover:bg-[#e2be49] disabled:opacity-50"
                >
                  {saving ? t('Enregistrement...', 'جاري الحفظ...') : t('Enregistrer', 'حفظ')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
