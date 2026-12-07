import { useState } from 'react';
import { Check, Coffee, Minus, Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { translateCategory, translateProduct } from '../../utils/translateCatalog';
import type { PublicProduct } from '../../types/api';

export default function ProductCard({
  product,
  badgeText,
}: {
  product: PublicProduct;
  badgeText?: string;
}) {
  const { addItem } = useCart();
  const { user } = useAuth();
  const { lang, t } = useLanguage();
  const [qty, setQty] = useState(1);
  const [justAdded, setJustAdded] = useState(false);

  const displayName = translateProduct(product.name, lang);
  const displayCategory = translateCategory(product.categoryName, lang);

  const isAdmin = user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN';
  const isFullPackshot = [
    'oulmes',
    'oulmes-tropical',
    'soda',
    'the-chamali',
    'eau-minerale',
    'jus-pomme',
  ].includes(product.slug);

  const decrement = () => setQty((prev) => Math.max(1, prev - 1));
  const increment = () => setQty((prev) => Math.min(20, prev + 1));

  const handleAdd = () => {
    if (!product.isAvailable) return;
    if (isAdmin) {
      toast.error(
        t(
          'Les comptes administrateurs ne peuvent pas passer de commande client.',
          'لا يمكن لحسابات الإدارة إجراء طلبات الزبناء.'
        )
      );
      return;
    }
    addItem(product, qty);
    setJustAdded(true);
    toast.success(
      t(
        `${qty} × ${displayName} ajouté à votre sélection`,
        `تمت إضافة ${qty} × ${displayName} إلى اختياراتك`
      )
    );
    setQty(1);
    setTimeout(() => setJustAdded(false), 1200);
  };

  return (
    <article className="group flex flex-col overflow-hidden border border-[#E5DDD0] bg-white shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-[#BE9C79]/70 hover:shadow-lg">
      {/* Clean unobstructed product photo */}
      <div
        className={`relative aspect-[4/3] w-full overflow-hidden ${
          isFullPackshot ? 'bg-white p-3' : 'bg-[#F7F3EC]'
        }`}
      >
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={displayName}
            className={`h-full w-full transition-transform duration-500 group-hover:scale-105 ${
              isFullPackshot ? 'object-contain' : 'object-cover'
            }`}
            loading="lazy"
          />
        ) : (
          <div className="zellige-pattern flex h-full w-full items-center justify-center bg-[#0A1118]">
            <div className="flex h-16 w-16 items-center justify-center rounded-full border border-[#BE9C79]/40 bg-[#0D2622]/90">
              <Coffee className="h-8 w-8 text-[#BE9C79]" />
            </div>
          </div>
        )}
      </div>

      {/* Editorial Body */}
      <div className="flex flex-1 flex-col justify-between border-t border-[#F0EAE0] p-5 text-[#1A1A1A]">
        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-[#8C7B6B]">
              {displayCategory}
            </span>
            <div className="flex items-center gap-1.5">
              {badgeText && (
                <span className="bg-[#BE9C79]/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-[#8C6A47]">
                  {badgeText}
                </span>
              )}
              <span
                className={`inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.1em] ${
                  product.isAvailable ? 'text-emerald-700' : 'text-rose-600'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    product.isAvailable ? 'bg-emerald-500' : 'bg-rose-500'
                  }`}
                />
                {product.isAvailable
                  ? t('Disponible', 'متوفر')
                  : t('Indisponible', 'غير متوفر')}
              </span>
            </div>
          </div>
          <h3 className="font-editorial text-lg leading-snug text-[#0A1118]">
            {displayName}
          </h3>
          {product.description && (
            <p className="mt-1.5 line-clamp-2 text-xs italic leading-relaxed text-[#5C5449]">
              {product.description}
            </p>
          )}
        </div>

        {/* Inline Quantity Stepper [- 1 +] flush against flat #BE9C79 COMMANDER button */}
        <div className="mt-5 flex items-stretch">
          <div
            className={`flex items-center border border-e-0 border-[#D8CEC0] bg-[#FAF8F5] ${
              !product.isAvailable ? 'opacity-50' : ''
            }`}
          >
            <button
              type="button"
              disabled={!product.isAvailable || qty <= 1}
              onClick={decrement}
              aria-label={t('Diminuer la quantité', 'تقليل الكمية')}
              className="flex h-10 w-8 items-center justify-center text-[#0A1118] transition-colors hover:bg-[#EFE9DF] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="w-7 text-center text-xs font-semibold text-[#0A1118]">
              {qty}
            </span>
            <button
              type="button"
              disabled={!product.isAvailable || qty >= 20}
              onClick={increment}
              aria-label={t('Augmenter la quantité', 'زيادة الكمية')}
              className="flex h-10 w-8 items-center justify-center text-[#0A1118] transition-colors hover:bg-[#EFE9DF] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            disabled={!product.isAvailable}
            onClick={handleAdd}
            className={`font-editorial flex flex-1 items-center justify-center gap-1.5 px-4 text-xs font-medium tracking-[0.14em] transition-colors ${
              !product.isAvailable
                ? 'cursor-not-allowed bg-[#E5DDD0] text-[#7A7063]'
                : justAdded
                ? 'bg-[#0D2622] text-white'
                : 'bg-[#BE9C79] text-white hover:bg-[#A68460]'
            }`}
          >
            {justAdded ? (
              <>
                <Check className="h-3.5 w-3.5" />
                {t('Ajouté', 'تمت الإضافة')}
              </>
            ) : product.isAvailable ? (
              t('Commander', 'طلب')
            ) : (
              t('Indisponible', 'غير متوفر')
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
