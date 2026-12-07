import { useCallback, useEffect, useState } from 'react';
import {
  Check,
  ChefHat,
  CheckCheck,
  Eye,
  PackageCheck,
  RefreshCw,
  Search,
  X,
  XCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  getAdminOrderById,
  getAdminOrders,
  getApiErrorMessage,
  updateAdminOrderStatus,
  type AdminOrder,
  type OrderStatus,
  type Pagination,
} from '../../services/adminApi';
import { OrderStatusBadge } from '../../components/admin/OrderStatusBadge';
import { formatDateTime, formatMoneyMad } from '../../components/admin/formatters';
import { useAdminSocket } from '../../components/admin/AdminSocketContext';
import { useLanguage } from '../../context/LanguageContext';
import {
  translateCategory,
  translateOrderStatus,
  translateProduct,
} from '../../utils/translateCatalog';

const STATUS_TABS: Array<{ value: OrderStatus | ''; labelFr: string }> = [
  { value: '', labelFr: 'Toutes' },
  { value: 'PENDING', labelFr: 'En attente' },
  { value: 'ACCEPTED', labelFr: 'Acceptées' },
  { value: 'PREPARING', labelFr: 'En préparation' },
  { value: 'READY', labelFr: 'Prêtes' },
  { value: 'COMPLETED', labelFr: 'Terminées' },
  { value: 'REFUSED', labelFr: 'Refusées' },
  { value: 'CANCELLED', labelFr: 'Annulées' },
];

export default function Orders() {
  const { lang, t } = useLanguage();
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });
  const [statusFilter, setStatusFilter] = useState<OrderStatus | ''>('');
  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const [selectedOrder, setSelectedOrder] = useState<AdminOrder | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  const [reasonModal, setReasonModal] = useState<{
    orderId: string;
    code: string;
    targetStatus: 'REFUSED' | 'CANCELLED';
  } | null>(null);
  const [reasonText, setReasonText] = useState('');

  const { lastOrderEventAt } = useAdminSocket();

  const formatMoney = (amount: string | number | null | undefined) => {
    if (amount === null || amount === undefined || amount === '' || Number.isNaN(Number(amount))) {
      return t('Non défini', 'غير محدد');
    }
    return formatMoneyMad(amount);
  };

  const formatActorType = (actorType: 'CLIENT' | 'ADMIN' | 'SYSTEM') => {
    switch (actorType) {
      case 'CLIENT':
        return t('Client', 'الزبون');
      case 'ADMIN':
        return t('Admin', 'الإدارة');
      case 'SYSTEM':
        return t('Système', 'النظام');
      default:
        return actorType;
    }
  };

  const fetchOrders = useCallback(
    async (page = 1) => {
      setLoading(true);
      try {
        const res = await getAdminOrders({
          status: statusFilter || undefined,
          search: search.trim() || undefined,
          date: dateFilter || undefined,
          page,
          limit: 20,
        });
        setOrders(res.items);
        setPagination(res.pagination);
      } catch (err) {
        toast.error(
          getApiErrorMessage(
            err,
            t('Erreur lors du chargement des commandes.', 'حدث خطأ أثناء تحميل الطلبات.')
          )
        );
      } finally {
        setLoading(false);
      }
    },
    [statusFilter, search, dateFilter, t]
  );

  useEffect(() => {
    void fetchOrders(1);
  }, [fetchOrders, lastOrderEventAt]);

  const openOrderDetails = async (orderId: string) => {
    setDetailLoading(true);
    try {
      const fullOrder = await getAdminOrderById(orderId);
      setSelectedOrder(fullOrder);
    } catch (err) {
      toast.error(
        getApiErrorMessage(
          err,
          t('Impossible de charger les détails.', 'تعذر تحميل تفاصيل الطلب.')
        )
      );
    } finally {
      setDetailLoading(false);
    }
  };

  const handleStatusChange = async (
    orderId: string,
    nextStatus: OrderStatus,
    reason?: string
  ) => {
    setActionLoadingId(orderId);
    try {
      const updated = await updateAdminOrderStatus(orderId, {
        status: nextStatus,
        reason: reason?.trim() || undefined,
      });
      toast.success(
        t(`Commande ${updated.code} mise à jour.`, `تم تحديث الطلب ${updated.code}.`)
      );
      setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, ...updated } : o)));
      if (selectedOrder?.id === orderId) {
        const full = await getAdminOrderById(orderId);
        setSelectedOrder(full);
      }
      setReasonModal(null);
      setReasonText('');
    } catch (err) {
      toast.error(
        getApiErrorMessage(
          err,
          t('Action impossible sur cette commande.', 'تعذر تنفيذ هذا الإجراء على هذا الطلب.')
        )
      );
    } finally {
      setActionLoadingId(null);
    }
  };

  const renderQuickActions = (order: AdminOrder) => {
    const busy = actionLoadingId === order.id;

    switch (order.status) {
      case 'PENDING':
        return (
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleStatusChange(order.id, 'ACCEPTED')}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/20 px-2.5 py-1 text-xs font-medium text-emerald-300 border border-emerald-400/30 hover:bg-emerald-500/30 disabled:opacity-50"
            >
              <Check className="h-3.5 w-3.5" /> {t('Accepter', 'قبول')}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setReasonText('');
                setReasonModal({
                  orderId: order.id,
                  code: order.code,
                  targetStatus: 'REFUSED',
                });
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-rose-500/20 px-2.5 py-1 text-xs font-medium text-rose-300 border border-rose-400/30 hover:bg-rose-500/30 disabled:opacity-50"
            >
              <XCircle className="h-3.5 w-3.5" /> {t('Refuser', 'رفض')}
            </button>
          </div>
        );
      case 'ACCEPTED':
        return (
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleStatusChange(order.id, 'PREPARING')}
              className="inline-flex items-center gap-1 rounded-lg bg-indigo-500/20 px-2.5 py-1 text-xs font-medium text-indigo-300 border border-indigo-400/30 hover:bg-indigo-500/30 disabled:opacity-50"
            >
              <ChefHat className="h-3.5 w-3.5" /> {t('Préparer', 'تحضير')}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleStatusChange(order.id, 'READY')}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/20 px-2.5 py-1 text-xs font-medium text-emerald-300 border border-emerald-400/30 hover:bg-emerald-500/30 disabled:opacity-50"
            >
              <PackageCheck className="h-3.5 w-3.5" /> {t('Prête', 'جاهز')}
            </button>
          </div>
        );
      case 'PREPARING':
        return (
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleStatusChange(order.id, 'READY')}
            className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/20 px-2.5 py-1 text-xs font-medium text-emerald-300 border border-emerald-400/30 hover:bg-emerald-500/30 disabled:opacity-50"
          >
            <PackageCheck className="h-3.5 w-3.5" /> {t('Prête', 'جاهز')}
          </button>
        );
      case 'READY':
        return (
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleStatusChange(order.id, 'COMPLETED')}
            className="inline-flex items-center gap-1 rounded-lg bg-teal-500/20 px-2.5 py-1 text-xs font-medium text-teal-200 border border-teal-400/30 hover:bg-teal-500/30 disabled:opacity-50"
          >
            <CheckCheck className="h-3.5 w-3.5" /> {t('Terminer', 'إنهاء')}
          </button>
        );
      default:
        return <span className="text-xs text-[#F5EFE6]/40">—</span>;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#F5EFE6]">
            {t('Gestion des commandes', 'إدارة الطلبات')}
          </h1>
          <p className="mt-1 text-sm text-[#F5EFE6]/65">
            {t(
              'Validez, préparez et suivez les pré-commandes des clients.',
              'تحقق من الطلبات المسبقة للزبائن وقم بتحضيرها ومتابعتها.'
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void fetchOrders(pagination.page)}
          className="inline-flex items-center gap-2 self-start rounded-xl border border-[#D4AF37]/30 bg-[#081322] px-3.5 py-2 text-xs font-medium text-[#D4AF37] hover:bg-[#D4AF37]/10"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          {t('Actualiser', 'تحديث')}
        </button>
      </div>

      {/* Filters */}
      <div className="space-y-3 rounded-2xl border border-[#D4AF37]/15 bg-[#081322]/90 p-4">
        <div className="flex flex-wrap gap-1.5">
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.value;
            const tabLabel =
              lang === 'ar'
                ? tab.value
                  ? translateOrderStatus(tab.value, lang)
                  : 'الكل'
                : tab.labelFr;
            return (
              <button
                key={tab.value || 'ALL'}
                type="button"
                onClick={() => setStatusFilter(tab.value)}
                className={`rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                  active
                    ? 'bg-[#D4AF37] text-[#0B192C]'
                    : 'bg-white/5 text-[#F5EFE6]/75 hover:bg-white/10'
                }`}
              >
                {tabLabel}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#F5EFE6]/45" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t(
                'Rechercher par N° commande (DIO-...), nom ou username...',
                'البحث برقم الطلب (DIO-...) أو الاسم أو اسم المستخدم...'
              )}
              className="w-full rounded-xl border border-white/10 bg-[#0B192C] py-2 ps-9 pe-3 text-sm text-[#F5EFE6] placeholder:text-[#F5EFE6]/40 focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            aria-label={t("Filtrer par date d'arrivée", 'تصفية حسب تاريخ الوصول')}
            className="rounded-xl border border-white/10 bg-[#0B192C] px-3 py-2 text-sm text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
          />
          {dateFilter && (
            <button
              type="button"
              onClick={() => setDateFilter('')}
              className="rounded-xl border border-white/10 px-3 py-2 text-xs text-[#F5EFE6]/70 hover:bg-white/5"
            >
              {t('Effacer date', 'مسح التاريخ')}
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-[#D4AF37]/15 bg-[#081322]/90 shadow-lg">
        <div className="overflow-x-auto">
          <table className="w-full text-start text-sm">
            <thead className="border-b border-white/10 bg-[#0B192C]/80 text-xs uppercase tracking-wider text-[#D4AF37]">
              <tr>
                <th className="px-4 py-3.5">{t('Commande', 'الطلب')}</th>
                <th className="px-4 py-3.5">{t('Client', 'الزبون')}</th>
                <th className="px-4 py-3.5">{t('Produits', 'المنتجات')}</th>
                <th className="px-4 py-3.5">{t('Commandée le', 'تاريخ الطلب')}</th>
                <th className="px-4 py-3.5">{t('Arrivée prévue', 'الوصول المتوقع')}</th>
                <th className="px-4 py-3.5">{t('Note', 'ملاحظة')}</th>
                <th className="px-4 py-3.5">{t('Statut', 'الحالة')}</th>
                <th className="px-4 py-3.5 text-end">{t('Actions', 'الإجراءات')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {loading && orders.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-[#F5EFE6]/60">
                    {t('Chargement des commandes...', 'جاري تحميل الطلبات...')}
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-[#F5EFE6]/60">
                    {t(
                      'Aucune commande ne correspond à ces critères.',
                      'لا توجد طلبات تطابق هذه المعايير.'
                    )}
                  </td>
                </tr>
              ) : (
                orders.map((order) => (
                  <tr key={order.id} className="transition hover:bg-white/[0.03]">
                    <td className="px-4 py-3.5 font-mono text-xs font-semibold text-[#D4AF37]">
                      {order.code}
                      {order.totalAmount && (
                        <div className="mt-0.5 font-sans text-[11px] font-normal text-[#F5EFE6]/60">
                          {formatMoney(order.totalAmount)}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-[#F5EFE6]">
                        {order.client.firstName} {order.client.lastName}
                      </p>
                      <p className="text-xs text-[#F5EFE6]/55">@{order.client.username}</p>
                      {order.client.email && (
                        <p className="text-[11px] text-[#F5EFE6]/45">{order.client.email}</p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 max-w-xs">
                      <ul className="space-y-0.5 text-xs text-[#F5EFE6]/85">
                        {order.items.slice(0, 3).map((item) => (
                          <li key={item.id}>
                            <span className="font-semibold text-[#D4AF37]">{item.quantity}×</span>{' '}
                            {translateProduct(item.productName, lang)}
                          </li>
                        ))}
                        {order.items.length > 3 && (
                          <li className="text-[#F5EFE6]/50">
                            {t(
                              `+${order.items.length - 3} autre(s)...`,
                              `+${order.items.length - 3} أخرى...`
                            )}
                          </li>
                        )}
                      </ul>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#F5EFE6]/70">
                      {formatDateTime(order.createdAt)}
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium text-emerald-300">
                      {formatDateTime(order.arrivalAt)}
                      {order.partySize ? (
                        <div className="text-[11px] text-[#F5EFE6]/55">
                          {order.partySize === 1
                            ? t('1 pers.', 'شخص واحد')
                            : t(`${order.partySize} pers.`, `${order.partySize} أشخاص`)}
                        </div>
                      ) : null}
                    </td>
                    <td className="px-4 py-3.5 max-w-[160px] truncate text-xs text-[#F5EFE6]/65">
                      {order.clientNote || '—'}
                    </td>
                    <td className="px-4 py-3.5">
                      <OrderStatusBadge status={order.status} />
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center justify-end gap-2">
                        {renderQuickActions(order)}
                        <button
                          type="button"
                          onClick={() => void openOrderDetails(order.id)}
                          className="rounded-lg border border-white/15 bg-white/5 p-1.5 text-[#F5EFE6]/80 hover:border-[#D4AF37]/40 hover:text-[#D4AF37]"
                          title={t('Voir le détail', 'عرض التفاصيل')}
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-white/10 px-4 py-3 text-xs text-[#F5EFE6]/70">
            <span>
              {t(
                `Page ${pagination.page} sur ${pagination.totalPages} (${pagination.total} commandes)`,
                `الصفحة ${pagination.page} من ${pagination.totalPages} (${pagination.total} طلب)`
              )}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={pagination.page <= 1}
                onClick={() => void fetchOrders(pagination.page - 1)}
                className="rounded-lg border border-white/10 px-3 py-1.5 hover:bg-white/5 disabled:opacity-40"
              >
                {t('Précédent', 'السابق')}
              </button>
              <button
                type="button"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => void fetchOrders(pagination.page + 1)}
                className="rounded-lg border border-white/10 px-3 py-1.5 hover:bg-white/5 disabled:opacity-40"
              >
                {t('Suivant', 'التالي')}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Order Detail Modal */}
      {(selectedOrder || detailLoading) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#D4AF37]/30 bg-[#081322] p-6 shadow-2xl">
            {detailLoading && !selectedOrder ? (
              <p className="py-8 text-center text-sm text-[#F5EFE6]/70">
                {t('Chargement...', 'جاري التحميل...')}
              </p>
            ) : selectedOrder ? (
              <div className="space-y-5">
                <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
                  <div>
                    <div className="flex items-center gap-3">
                      <h2 className="font-mono text-lg font-bold text-[#D4AF37]">
                        {selectedOrder.code}
                      </h2>
                      <OrderStatusBadge status={selectedOrder.status} size="md" />
                    </div>
                    <p className="mt-1 text-xs text-[#F5EFE6]/60">
                      {t('Créée le', 'تم الإنشاء في')} {formatDateTime(selectedOrder.createdAt)} ·{' '}
                      {t('Arrivée prévue le', 'الوصول المتوقع في')}{' '}
                      <span className="font-semibold text-emerald-300">
                        {formatDateTime(selectedOrder.arrivalAt)}
                      </span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedOrder(null)}
                    aria-label={t('Fermer', 'إغلاق')}
                    className="rounded-lg p-1.5 text-[#F5EFE6]/60 hover:bg-white/10"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                {/* Client & Note */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-xl border border-white/10 bg-[#0B192C]/70 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#D4AF37]">
                      {t('Client', 'الزبون')}
                    </p>
                    <p className="mt-1.5 font-semibold text-[#F5EFE6]">
                      {selectedOrder.client.firstName} {selectedOrder.client.lastName}
                    </p>
                    <p className="text-xs text-[#F5EFE6]/65">@{selectedOrder.client.username}</p>
                    {selectedOrder.client.email && (
                      <p className="text-xs text-[#F5EFE6]/65">{selectedOrder.client.email}</p>
                    )}
                    {selectedOrder.client.phone && (
                      <p className="text-xs text-[#F5EFE6]/65">
                        {t('Tél :', 'الهاتف:')} {selectedOrder.client.phone}
                      </p>
                    )}
                  </div>

                  <div className="rounded-xl border border-white/10 bg-[#0B192C]/70 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#D4AF37]">
                      {t("Détails d'accueil", 'تفاصيل الاستقبال')}
                    </p>
                    <p className="mt-1.5 text-sm text-[#F5EFE6]">
                      {t('Personnes :', 'عدد الأشخاص:')}{' '}
                      {selectedOrder.partySize ?? t('Non précisé', 'غير محدد')}
                    </p>
                    <p className="mt-1 text-xs text-[#F5EFE6]/75">
                      {t('Note client :', 'ملاحظة الزبون:')}{' '}
                      {selectedOrder.clientNote || t('Aucune', 'لا توجد')}
                    </p>
                    {selectedOrder.statusReason && (
                      <p className="mt-1 text-xs text-rose-300">
                        {t('Motif :', 'السبب:')} {selectedOrder.statusReason}
                      </p>
                    )}
                  </div>
                </div>

                {/* Items */}
                <div className="overflow-hidden rounded-xl border border-white/10">
                  <table className="w-full text-start text-sm">
                    <thead className="bg-[#0B192C] text-xs uppercase text-[#F5EFE6]/60">
                      <tr>
                        <th className="px-4 py-2.5">{t('Produit', 'المنتج')}</th>
                        <th className="px-4 py-2.5 text-center">{t('Qté', 'الكمية')}</th>
                        <th className="px-4 py-2.5 text-end">
                          {t('Prix unit. (interne)', 'سعر الوحدة (داخلي)')}
                        </th>
                        <th className="px-4 py-2.5 text-end">
                          {t('Sous-total', 'المجموع الفرعي')}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {selectedOrder.items.map((item) => (
                        <tr key={item.id}>
                          <td className="px-4 py-2.5">
                            <p className="font-medium text-[#F5EFE6]">
                              {translateProduct(item.productName, lang)}
                            </p>
                            <p className="text-xs text-[#F5EFE6]/50">
                              {translateCategory(item.categoryName, lang)}
                            </p>
                            {item.note && (
                              <p className="text-xs italic text-amber-300/80">« {item.note} »</p>
                            )}
                          </td>
                          <td className="px-4 py-2.5 text-center font-semibold text-[#D4AF37]">
                            {item.quantity}
                          </td>
                          <td className="px-4 py-2.5 text-end text-xs text-[#F5EFE6]/70">
                            {formatMoney(item.unitPrice)}
                          </td>
                          <td className="px-4 py-2.5 text-end text-xs font-medium text-[#F5EFE6]">
                            {formatMoney(item.lineTotal)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="border-t border-white/10 bg-[#0B192C]/60">
                      <tr>
                        <td colSpan={3} className="px-4 py-2.5 text-end text-xs font-semibold">
                          {t('Total interne :', 'المجموع الداخلي:')}
                        </td>
                        <td className="px-4 py-2.5 text-end font-bold text-[#D4AF37]">
                          {formatMoney(selectedOrder.totalAmount)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>

                {/* Status Actions */}
                {!['COMPLETED', 'REFUSED', 'CANCELLED'].includes(selectedOrder.status) && (
                  <div className="flex flex-wrap items-center gap-2 border-t border-white/10 pt-4">
                    {renderQuickActions(selectedOrder)}
                    <button
                      type="button"
                      onClick={() => {
                        setReasonText('');
                        setReasonModal({
                          orderId: selectedOrder.id,
                          code: selectedOrder.code,
                          targetStatus: 'CANCELLED',
                        });
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-400/30 bg-slate-500/15 px-2.5 py-1 text-xs font-medium text-slate-300 hover:bg-slate-500/25"
                    >
                      {t('Annuler la commande', 'إلغاء الطلب')}
                    </button>
                  </div>
                )}

                {/* History */}
                {selectedOrder.statusHistory && selectedOrder.statusHistory.length > 0 && (
                  <div className="border-t border-white/10 pt-4">
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#D4AF37]">
                      {t('Historique des statuts', 'سجل الحالات')}
                    </p>
                    <ul className="space-y-2 text-xs">
                      {selectedOrder.statusHistory.map((h, i) => (
                        <li
                          key={h.id ?? `${h.createdAt}-${i}`}
                          className="flex items-center justify-between rounded-lg bg-white/5 px-3 py-2"
                        >
                          <span>
                            {h.fromStatus
                              ? `${translateOrderStatus(h.fromStatus, lang)} ${lang === 'ar' ? '←' : '→'} `
                              : ''}
                            <strong className="text-[#D4AF37]">
                              {translateOrderStatus(h.toStatus, lang)}
                            </strong>
                            <span className="ms-2 text-[#F5EFE6]/55">
                              ({formatActorType(h.actorType)})
                            </span>
                            {h.reason ? ` — ${h.reason}` : ''}
                          </span>
                          <span className="text-[#F5EFE6]/55">{formatDateTime(h.createdAt)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ) : null}
          </div>
        </div>
      )}

      {/* Refuse / Cancel Reason Modal */}
      {reasonModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-[#D4AF37]/30 bg-[#081322] p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-[#F5EFE6]">
              {reasonModal.targetStatus === 'REFUSED'
                ? t(`Refuser ${reasonModal.code}`, `رفض ${reasonModal.code}`)
                : t(`Annuler ${reasonModal.code}`, `إلغاء ${reasonModal.code}`)}
            </h3>
            <p className="mt-1 text-xs text-[#F5EFE6]/65">
              {t(
                'Vous pouvez indiquer un motif (optionnel) qui sera visible par le client.',
                'يمكنك إضافة سبب (اختياري) سيظهر للزبون.'
              )}
            </p>
            <textarea
              rows={3}
              value={reasonText}
              onChange={(e) => setReasonText(e.target.value)}
              placeholder={t(
                'Ex : Produit en rupture, table indisponible...',
                'مثال: المنتج غير متوفر، لا توجد طاولة متاحة...'
              )}
              className="mt-4 w-full rounded-xl border border-white/15 bg-[#0B192C] p-3 text-sm text-[#F5EFE6] placeholder:text-[#F5EFE6]/40 focus:border-[#D4AF37] focus:outline-none"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReasonModal(null)}
                className="rounded-xl border border-white/15 px-4 py-2 text-xs font-medium text-[#F5EFE6]/80 hover:bg-white/5"
              >
                {t('Fermer', 'إغلاق')}
              </button>
              <button
                type="button"
                disabled={actionLoadingId === reasonModal.orderId}
                onClick={() =>
                  void handleStatusChange(
                    reasonModal.orderId,
                    reasonModal.targetStatus,
                    reasonText
                  )
                }
                className="rounded-xl bg-rose-500 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-600 disabled:opacity-50"
              >
                {t('Confirmer', 'تأكيد')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
