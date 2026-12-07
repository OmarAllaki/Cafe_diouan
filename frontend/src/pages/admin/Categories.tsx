import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Edit2, FolderTree, Plus, Trash2, Upload, X } from 'lucide-react';
import toast from 'react-hot-toast';
import {
  createAdminCategory,
  deleteAdminCategory,
  getAdminCategories,
  getApiErrorMessage,
  updateAdminCategory,
  uploadAdminImage,
  type AdminCategory,
} from '../../services/adminApi';

interface CategoryFormState {
  name: string;
  description: string;
  imageUrl: string;
  sortOrder: number;
  isActive: boolean;
}

const EMPTY_FORM: CategoryFormState = {
  name: '',
  description: '',
  imageUrl: '',
  sortOrder: 0,
  isActive: true,
};

export default function Categories() {
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminCategory | null>(null);
  const [form, setForm] = useState<CategoryFormState>(EMPTY_FORM);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadCategories = useCallback(async () => {
    setLoading(true);
    try {
      const list = await getAdminCategories();
      setCategories(list);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Erreur lors du chargement des catégories.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...EMPTY_FORM, sortOrder: categories.length + 1 });
    setModalOpen(true);
  };

  const openEdit = (cat: AdminCategory) => {
    setEditing(cat);
    setForm({
      name: cat.name,
      description: cat.description ?? '',
      imageUrl: cat.imageUrl ?? '',
      sortOrder: cat.sortOrder ?? 0,
      isActive: cat.isActive,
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
      toast.error(getApiErrorMessage(err, 'Échec du téléversement.'));
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSaving(true);
    const payload = {
      name: form.name.trim(),
      description: form.description.trim() || null,
      imageUrl: form.imageUrl.trim() || null,
      sortOrder: Number(form.sortOrder) || 0,
      isActive: form.isActive,
    };

    try {
      if (editing) {
        await updateAdminCategory(editing.id, payload);
        toast.success('Catégorie mise à jour.');
      } else {
        await createAdminCategory(payload);
        toast.success('Catégorie créée.');
      }
      setModalOpen(false);
      await loadCategories();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Erreur lors de l’enregistrement.'));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (cat: AdminCategory) => {
    try {
      const updated = await updateAdminCategory(cat.id, { isActive: !cat.isActive });
      setCategories((prev) => prev.map((c) => (c.id === cat.id ? updated : c)));
      toast.success(updated.isActive ? 'Catégorie activée.' : 'Catégorie désactivée.');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Action impossible.'));
    }
  };

  const handleDelete = async (cat: AdminCategory) => {
    if (!window.confirm(`Supprimer la catégorie « ${cat.name} » ?`)) return;
    try {
      await deleteAdminCategory(cat.id);
      toast.success('Catégorie supprimée.');
      await loadCategories();
    } catch (err) {
      toast.error(
        getApiErrorMessage(
          err,
          'Impossible de supprimer une catégorie contenant des produits. Désactivez-la plutôt.'
        )
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#F5EFE6]">Catégories</h1>
          <p className="mt-1 text-sm text-[#F5EFE6]/65">
            Organisez le menu du Café Diouan et l&apos;ordre d&apos;affichage.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 self-start rounded-xl bg-[#D4AF37] px-4 py-2.5 text-sm font-semibold text-[#0B192C] transition hover:bg-[#e2be49]"
        >
          <Plus className="h-4 w-4" />
          Nouvelle catégorie
        </button>
      </div>

      {loading ? (
        <div className="rounded-2xl border border-[#D4AF37]/15 bg-[#081322]/90 p-10 text-center text-sm text-[#F5EFE6]/60">
          Chargement des catégories...
        </div>
      ) : categories.length === 0 ? (
        <div className="rounded-2xl border border-[#D4AF37]/15 bg-[#081322]/90 p-10 text-center text-sm text-[#F5EFE6]/60">
          Aucune catégorie enregistrée.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="flex flex-col justify-between rounded-2xl border border-[#D4AF37]/15 bg-[#081322]/90 p-5 shadow-lg transition hover:border-[#D4AF37]/35"
            >
              <div className="flex items-start gap-4">
                {cat.imageUrl ? (
                  <img
                    src={cat.imageUrl}
                    alt={cat.name}
                    className="h-14 w-14 shrink-0 rounded-xl border border-white/10 object-cover"
                  />
                ) : (
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-[#D4AF37]/25 bg-[#0D2622] text-[#D4AF37]">
                    <FolderTree className="h-6 w-6" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="truncate text-base font-semibold text-[#F5EFE6]">
                      {cat.name}
                    </h3>
                    <span className="rounded-lg bg-white/5 px-2 py-0.5 text-[11px] text-[#D4AF37]">
                      Ordre #{cat.sortOrder}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs text-[#F5EFE6]/60">
                    {cat.description || 'Aucune description'}
                  </p>
                  {typeof cat.productCount === 'number' && (
                    <p className="mt-2 text-xs text-emerald-300/80">
                      {cat.productCount} produit(s)
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
                <button
                  type="button"
                  onClick={() => void handleToggleActive(cat)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium ${
                    cat.isActive
                      ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-300'
                      : 'border-slate-400/30 bg-slate-500/15 text-slate-300'
                  }`}
                >
                  {cat.isActive ? 'Active' : 'Inactive'}
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEdit(cat)}
                    className="rounded-lg border border-white/15 bg-white/5 p-1.5 text-[#F5EFE6]/80 hover:border-[#D4AF37]/40 hover:text-[#D4AF37]"
                    title="Modifier"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(cat)}
                    className="rounded-lg border border-rose-500/20 bg-rose-500/10 p-1.5 text-rose-300 hover:bg-rose-500/20"
                    title="Supprimer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-[#D4AF37]/30 bg-[#081322] p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
              <h2 className="text-lg font-bold text-[#F5EFE6]">
                {editing ? 'Modifier la catégorie' : 'Nouvelle catégorie'}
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
                <label className="mb-1 block text-xs font-medium text-[#F5EFE6]/80">Nom *</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Ex : Boissons chaudes"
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

              <div>
                <label className="mb-1 block text-xs font-medium text-[#F5EFE6]/80">
                  Icône / Image
                </label>
                <div className="flex items-center gap-3">
                  {form.imageUrl && (
                    <img
                      src={form.imageUrl}
                      alt="Aperçu"
                      className="h-12 w-12 rounded-xl border border-white/15 object-cover"
                    />
                  )}
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#D4AF37]/30 bg-white/5 px-3 py-2 text-xs font-medium text-[#D4AF37] hover:bg-[#D4AF37]/10">
                    <Upload className="h-4 w-4" />
                    {uploading ? 'Téléversement...' : 'Téléverser'}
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
                      checked={form.isActive}
                      onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                      className="h-4 w-4 rounded accent-[#D4AF37]"
                    />
                    Active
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
