import { useCallback, useEffect, useState } from 'react';
import { History, Search, UserCheck, UserX, X } from 'lucide-react';
import toast from 'react-hot-toast';
import {
  getAdminCustomerById,
  getAdminCustomers,
  getApiErrorMessage,
  updateAdminCustomer,
  type AdminCustomer,
  type AdminCustomerDetail,
  type Pagination,
} from '../../services/adminApi';
import { OrderStatusBadge } from '../../components/admin/OrderStatusBadge';
import {
  CASABLANCA_TZ,
  formatDateOnly,
  formatDateTime,
  formatMoneyMad,
} from '../../components/admin/formatters';
import { useLanguage } from '../../context/LanguageContext';
import { translateProduct } from '../../utils/translateCatalog';

export default function Customers() {
  const { lang, t } = useLanguage();
  const [customers, setCustomers] = useState<AdminCustomer[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const [selectedCustomer, setSelectedCustomer] = useState<AdminCustomerDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [notesDraft, setNotesDraft] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);

  const formatCustomerDate = (iso: string | null | undefined) => {
    if (lang !== 'ar') return formatDateOnly(iso);
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '—';
    return new Intl.DateTimeFormat('ar-MA', {
      timeZone: CASABLANCA_TZ,
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(d);
  };

  const formatMoney = (amount: string | number | null | undefined) => {
    if (amount === null || amount === undefined || amount === '' || Number.isNaN(Number(amount))) {
      return t('Non défini', 'غير محدد');
    }
    return formatMoneyMad(amount);
  };

  const loadCustomers = useCallback(
    async (page = 1) => {
      setLoading(true);
      try {
        const res = await getAdminCustomers({
          search: search.trim() || undefined,
          page,
          limit: 20,
        });
        setCustomers(res.items);
        setPagination(res.pagination);
      } catch (err) {
        toast.error(
          getApiErrorMessage(
            err,
            t('Erreur lors du chargement des clients.', 'حدث خطأ أثناء تحميل قائمة العملاء.')
          )
        );
      } finally {
        setLoading(false);
      }
    },
    [search, t]
  );

  useEffect(() => {
    void loadCustomers(1);
  }, [loadCustomers]);

  const openCustomerDrawer = async (customerId: string) => {
    setDetailLoading(true);
    try {
      const detail = await getAdminCustomerById(customerId);
      setSelectedCustomer(detail);
      setNotesDraft(detail.notes ?? '');
    } catch (err) {
      toast.error(
        getApiErrorMessage(
          err,
          t('Impossible de charger la fiche client.', 'تعذر تحميل ملف الزبون.')
        )
      );
    } finally {
      setDetailLoading(false);
    }
  };

  const handleToggleActive = async (customer: AdminCustomer) => {
    try {
      const updated = await updateAdminCustomer(customer.id, {
        isActive: !customer.isActive,
      });
      setCustomers((prev) =>
        prev.map((c) => (c.id === customer.id ? { ...c, isActive: updated.isActive } : c))
      );
      if (selectedCustomer?.id === customer.id) {
        setSelectedCustomer((prev) => (prev ? { ...prev, isActive: updated.isActive } : null));
      }
      toast.success(
        updated.isActive
          ? t('Compte activé.', 'تم تفعيل الحساب.')
          : t('Compte désactivé.', 'تم تعطيل الحساب.')
      );
    } catch (err) {
      toast.error(
        getApiErrorMessage(
          err,
          t('Impossible de modifier ce compte.', 'تعذر تعديل هذا الحساب.')
        )
      );
    }
  };

  const handleSaveNotes = async () => {
    if (!selectedCustomer) return;
    setSavingNotes(true);
    try {
      await updateAdminCustomer(selectedCustomer.id, {
        notes: notesDraft.trim() || null,
      });
      setSelectedCustomer((prev) => (prev ? { ...prev, notes: notesDraft.trim() || null } : null));
      toast.success(t('Notes internes enregistrées.', 'تم حفظ الملاحظات الداخلية.'));
    } catch (err) {
      toast.error(
        getApiErrorMessage(
          err,
          t('Erreur lors de l’enregistrement des notes.', 'حدث خطأ أثناء حفظ الملاحظات.')
        )
      );
    } finally {
      setSavingNotes(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#F5EFE6]">{t('Clients', 'العملاء')}</h1>
        <p className="mt-1 text-sm text-[#F5EFE6]/65">
          {t(
            'Consultez les comptes clients, leur historique de commandes et leurs préférences.',
            'اطّلع على حسابات العملاء وسجل طلباتهم وتفضيلاتهم.'
          )}
        </p>
      </div>

      {/* Search */}
      <div className="rounded-2xl border border-[#D4AF37]/15 bg-[#081322]/90 p-4">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#F5EFE6]/45" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t(
              'Rechercher par nom, email ou username...',
              'البحث بالاسم أو البريد الإلكتروني أو اسم المستخدم...'
            )}
            className="w-full rounded-xl border border-white/10 bg-[#0B192C] py-2 ps-9 pe-3 text-sm text-[#F5EFE6] placeholder:text-[#F5EFE6]/40 focus:border-[#D4AF37] focus:outline-none"
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-[#D4AF37]/15 bg-[#081322]/90 shadow-lg">
        <div className="overflow-x-auto">
          <table className="w-full text-start text-sm">
            <thead className="border-b border-white/10 bg-[#0B192C]/80 text-xs uppercase tracking-wider text-[#D4AF37]">
              <tr>
                <th className="px-4 py-3.5">{t('Client', 'الزبون')}</th>
                <th className="px-4 py-3.5">{t('Username', 'اسم المستخدم')}</th>
                <th className="px-4 py-3.5">{t('Contact', 'التواصل')}</th>
                <th className="px-4 py-3.5">{t('Inscription', 'تاريخ التسجيل')}</th>
                <th className="px-4 py-3.5 text-center">{t('Commandes', 'الطلبات')}</th>
                <th className="px-4 py-3.5">{t('Statut', 'الحالة')}</th>
                <th className="px-4 py-3.5 text-end">{t('Actions', 'الإجراءات')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-[#F5EFE6]/60">
                    {t('Chargement des clients...', 'جاري تحميل العملاء...')}
                  </td>
                </tr>
              ) : customers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-[#F5EFE6]/60">
                    {t('Aucun client trouvé.', 'لم يتم العثور على أي عميل.')}
                  </td>
                </tr>
              ) : (
                customers.map((c) => (
                  <tr key={c.id} className="transition hover:bg-white/[0.03]">
                    <td className="px-4 py-3.5 font-medium text-[#F5EFE6]">
                      {c.firstName} {c.lastName}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-[#D4AF37]">
                      @{c.username}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#F5EFE6]/75">
                      <p>{c.email}</p>
                      {c.phone && <p className="text-[#F5EFE6]/50">{c.phone}</p>}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#F5EFE6]/65">
                      {formatCustomerDate(c.createdAt)}
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      <span className="font-semibold text-[#F5EFE6]">{c.ordersCount}</span>
                      <span className="block text-[11px] text-[#F5EFE6]/50">
                        {t(
                          `${c.completedOrdersCount} terminée(s)`,
                          `${c.completedOrdersCount} مكتملة`
                        )}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                          c.isActive
                            ? 'border-emerald-400/30 bg-emerald-500/15 text-emerald-300'
                            : 'border-rose-400/30 bg-rose-500/15 text-rose-300'
                        }`}
                      >
                        {c.isActive ? t('Actif', 'نشط') : t('Désactivé', 'معطّل')}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => void openCustomerDrawer(c.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#D4AF37]/30 bg-[#D4AF37]/10 px-2.5 py-1.5 text-xs font-medium text-[#D4AF37] hover:bg-[#D4AF37]/20"
                        >
                          <History className="h-3.5 w-3.5" />
                          {t('Historique', 'السجل')}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleToggleActive(c)}
                          title={
                            c.isActive
                              ? t('Désactiver le compte', 'تعطيل الحساب')
                              : t('Activer le compte', 'تفعيل الحساب')
                          }
                          className={`rounded-lg border p-1.5 ${
                            c.isActive
                              ? 'border-rose-500/20 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20'
                              : 'border-emerald-500/20 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                          }`}
                        >
                          {c.isActive ? (
                            <UserX className="h-4 w-4" />
                          ) : (
                            <UserCheck className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-white/10 px-4 py-3 text-xs text-[#F5EFE6]/70">
            <span>
              {t(
                `Page ${pagination.page} sur ${pagination.totalPages} (${pagination.total} clients)`,
                `الصفحة ${pagination.page} من ${pagination.totalPages} (${pagination.total} عميل)`
              )}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={pagination.page <= 1}
                onClick={() => void loadCustomers(pagination.page - 1)}
                className="rounded-lg border border-white/10 px-3 py-1.5 hover:bg-white/5 disabled:opacity-40"
              >
                {t('Précédent', 'السابق')}
              </button>
              <button
                type="button"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => void loadCustomers(pagination.page + 1)}
                className="rounded-lg border border-white/10 px-3 py-1.5 hover:bg-white/5 disabled:opacity-40"
              >
                {t('Suivant', 'التالي')}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Customer History Drawer */}
      {(selectedCustomer || detailLoading) && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-xs">
          <div className="h-full w-full max-w-xl overflow-y-auto border-s border-[#D4AF37]/25 bg-[#081322] p-6 shadow-2xl">
            {detailLoading && !selectedCustomer ? (
              <p className="py-10 text-center text-sm text-[#F5EFE6]/60">
                {t('Chargement...', 'جاري التحميل...')}
              </p>
            ) : selectedCustomer ? (
              <div className="space-y-6">
                <div className="flex items-start justify-between border-b border-white/10 pb-4">
                  <div>
                    <h2 className="text-xl font-bold text-[#F5EFE6]">
                      {selectedCustomer.firstName} {selectedCustomer.lastName}
                    </h2>
                    <p className="font-mono text-xs text-[#D4AF37]">
                      @{selectedCustomer.username}
                    </p>
                    <p className="mt-1 text-xs text-[#F5EFE6]/65">{selectedCustomer.email}</p>
                    {selectedCustomer.phone && (
                      <p className="text-xs text-[#F5EFE6]/65">
                        {t('Tél :', 'الهاتف:')} {selectedCustomer.phone}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedCustomer(null)}
                    aria-label={t('Fermer', 'إغلاق')}
                    className="rounded-lg p-1.5 text-[#F5EFE6]/60 hover:bg-white/10"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                {/* Metrics */}
                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-xl border border-white/10 bg-[#0B192C] p-3">
                    <p className="text-[11px] text-[#F5EFE6]/55">{t('Commandes', 'الطلبات')}</p>
                    <p className="mt-1 text-lg font-bold text-[#F5EFE6]">
                      {selectedCustomer.ordersCount}
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-[#0B192C] p-3">
                    <p className="text-[11px] text-[#F5EFE6]/55">{t('Terminées', 'المكتملة')}</p>
                    <p className="mt-1 text-lg font-bold text-emerald-300">
                      {selectedCustomer.completedOrdersCount}
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-[#0B192C] p-3">
                    <p className="text-[11px] text-[#F5EFE6]/55">
                      {t('Total (interne)', 'الإجمالي (داخلي)')}
                    </p>
                    <p className="mt-1 text-sm font-bold text-[#D4AF37]">
                      {formatMoney(selectedCustomer.totalSpent)}
                    </p>
                  </div>
                </div>

                {/* Top Products */}
                {selectedCustomer.topProducts && selectedCustomer.topProducts.length > 0 && (
                  <div>
                    <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#D4AF37]">
                      {t('Produits favoris', 'المنتجات المفضلة')}
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {selectedCustomer.topProducts.map((p, idx) => (
                        <span
                          key={p.productId ?? `${p.productName}-${idx}`}
                          className="rounded-full border border-[#D4AF37]/25 bg-[#0D2622] px-3 py-1 text-xs text-[#F5EFE6]"
                        >
                          {translateProduct(p.productName, lang)} ({p.quantity})
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Internal Notes */}
                <div>
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#D4AF37]">
                    {t(
                      'Notes internes (non visibles par le client)',
                      'ملاحظات داخلية (غير مرئية للزبون)'
                    )}
                  </h3>
                  <textarea
                    rows={2}
                    value={notesDraft}
                    onChange={(e) => setNotesDraft(e.target.value)}
                    placeholder={t(
                      'Ajouter une note sur ce client...',
                      'أضف ملاحظة حول هذا الزبون...'
                    )}
                    className="w-full rounded-xl border border-white/15 bg-[#0B192C] p-3 text-xs text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={savingNotes}
                    onClick={() => void handleSaveNotes()}
                    className="mt-2 rounded-lg bg-[#D4AF37]/20 px-3 py-1.5 text-xs font-medium text-[#D4AF37] hover:bg-[#D4AF37]/30 disabled:opacity-50"
                  >
                    {savingNotes
                      ? t('Enregistrement...', 'جاري الحفظ...')
                      : t('Enregistrer la note', 'حفظ الملاحظة')}
                  </button>
                </div>

                {/* Order History */}
                <div>
                  <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#D4AF37]">
                    {t('Historique des commandes', 'سجل الطلبات')}
                  </h3>
                  {selectedCustomer.recentOrders.length === 0 ? (
                    <p className="text-xs text-[#F5EFE6]/55">
                      {t('Aucune commande pour ce client.', 'لا توجد طلبات لهذا الزبون.')}
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {selectedCustomer.recentOrders.map((order) => (
                        <div
                          key={order.id}
                          className="rounded-xl border border-white/10 bg-[#0B192C]/80 p-3.5 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono font-semibold text-[#D4AF37]">
                              {order.code}
                            </span>
                            <OrderStatusBadge status={order.status} />
                          </div>
                          <p className="mt-1 text-[#F5EFE6]/65">
                            {t('Arrivée :', 'الوصول:')} {formatDateTime(order.arrivalAt)}
                          </p>
                          <ul className="mt-2 space-y-0.5 text-[#F5EFE6]/85">
                            {order.items.map((item) => (
                              <li key={item.id}>
                                {item.quantity}× {translateProduct(item.productName, lang)}
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
