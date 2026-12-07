import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Coffee,
  RefreshCw,
  Search,
  ShoppingBag,
  X,
} from 'lucide-react';
import api from '../../services/api';
import { useCart } from '../../context/CartContext';
import { useLanguage } from '../../context/LanguageContext';
import { translateCategory, translateProduct } from '../../utils/translateCatalog';
import type { PublicCategory, PublicProduct } from '../../types/api';
import ProductCard from '../../components/common/ProductCard';

export default function Menu() {
  const { totalItems } = useCart();
  const { lang, t, isRtl } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const urlQuery = searchParams.get('q') ?? '';

  const [categories, setCategories] = useState<PublicCategory[]>([]);
  const [products, setProducts] = useState<PublicProduct[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('ALL');
  const [availableOnly, setAvailableOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const search = urlQuery;

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get<{ categories: PublicCategory[] }>('/public/categories'),
      api.get<{ products: PublicProduct[] }>('/public/products'),
    ])
      .then(([catRes, prodRes]) => {
        if (active) {
          setCategories(catRes.data.categories ?? []);
          setProducts(prodRes.data.products ?? []);
          setError(null);
        }
      })
      .catch(() => {
        if (active) {
          setCategories([]);
          setProducts([]);
          setError(
            'Impossible de charger la carte pour le moment. Vérifiez votre connexion ou réessayez dans quelques instants.'
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  const handleRetry = () => {
    setLoading(true);
    setError(null);
    setReloadKey((k) => k + 1);
  };

  const handleSearchChange = (value: string) => {
    if (value) {
      setSearchParams({ q: value }, { replace: true });
    } else if (searchParams.has('q')) {
      setSearchParams({}, { replace: true });
    }
  };

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (selectedCategoryId !== 'ALL' && p.categoryId !== selectedCategoryId) {
        return false;
      }
      if (availableOnly && !p.isAvailable) {
        return false;
      }
      if (q) {
        const haystack = `${p.name} ${translateProduct(p.name, 'ar')} ${p.description ?? ''} ${p.categoryName} ${translateCategory(p.categoryName, 'ar')}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [products, selectedCategoryId, availableOnly, search]);

  return (
    <div>
      {/* Dark Editorial Header */}
      <section className="zellige-pattern border-b border-[#BE9C79]/25 bg-[#0A1118] py-14 text-center">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <span className="animate-fade-up stagger-1 inline-block text-xs font-semibold uppercase tracking-[0.26em] text-[#BE9C79]">
            {t('Pré-commande sur place • Nahda 1, Rabat', 'الطلب المسبق • النهضة 1، الرباط')}
          </span>
          <h1 className="font-editorial animate-fade-up stagger-2 mt-3 text-3xl text-[#F5EFE6] sm:text-5xl">
            {t('La Carte du', 'قائمة')}{' '}
            <span className="animate-shimmer-gold">{t('Café Diouan', 'مقهى ديوان')}</span>
          </h1>
          <div className="divider-3bean animate-fade-up stagger-3 mt-3">
            <span className="h-1.5 w-1.5 rotate-45 bg-[#BE9C79]" />
          </div>
          <p className="animate-fade-up stagger-4 mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-[#C9C0B1]">
            {t(
              "Sélectionnez vos boissons et douceurs, puis indiquez votre heure d'arrivée. Aucun paiement en ligne : tout est préparé fraîchement pour votre passage.",
              'اختر مشروباتك وحدد وقت وصولك. بدون دفع إلكتروني: كل شيء يُحضّر طازجاً لاستلامك.'
            )}
          </p>

          {totalItems > 0 && (
            <div className="animate-fade-up stagger-5 mt-7">
              <Link
                to="/cart"
                className="btn-caramel animate-pulse-glow inline-flex items-center gap-2.5 px-6 py-3 text-xs"
              >
                <ShoppingBag className="h-4 w-4" />
                {t(`Voir ma sélection (${totalItems})`, `عرض اختياراتي (${totalItems})`)}
                <ArrowRight className={`h-4 w-4 ${isRtl ? 'rotate-180' : ''}`} />
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* Warm Parchment Menu Grid */}
      <section className="band-parchment py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Search & Availability Filter Bar */}
          <div className="animate-fade-up stagger-1 mb-8 flex flex-col gap-4 border border-[#E0D6C6] bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 sm:max-w-md">
              <Search className="pointer-events-none absolute top-1/2 start-3.5 h-4 w-4 -translate-y-1/2 text-[#7A7063]" />
              <input
                type="text"
                value={search}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder={t('Rechercher un café, thé, jus...', 'ابحث عن قهوة، شاي، عصير...')}
                className="w-full border border-[#E0D6C6] bg-[#FAF8F5] py-2.5 pe-9 ps-10 text-sm text-[#0A1118] transition-colors placeholder:text-[#7A7063] focus:border-[#BE9C79] focus:outline-none"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => handleSearchChange('')}
                  aria-label={t('Effacer la recherche', 'مسح البحث')}
                  className="absolute top-1/2 end-3 -translate-y-1/2 text-[#7A7063] hover:text-[#0A1118]"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium text-[#0A1118]">
              <input
                type="checkbox"
                checked={availableOnly}
                onChange={(e) => setAvailableOnly(e.target.checked)}
                className="h-4 w-4 border-[#BE9C79] accent-[#BE9C79]"
              />
              {t('Disponibles uniquement', 'المتوفر فقط')}
            </label>
          </div>

          {/* Category Pills */}
          {!error && (
            <div className="animate-fade-up stagger-2 mb-10 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSelectedCategoryId('ALL')}
                className={`font-editorial pill-transition px-4 py-2 text-xs ${
                  selectedCategoryId === 'ALL'
                    ? 'border border-[#BE9C79] bg-[#0A1118] text-[#F5EFE6] shadow-[0_6px_16px_-6px_rgba(190,156,121,0.65)]'
                    : 'border border-[#D8CEC0] bg-white text-[#5C5449] hover:border-[#BE9C79] hover:text-[#0A1118]'
                }`}
              >
                {t('Toutes les catégories', 'جميع الفئات')}
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategoryId(cat.id)}
                  className={`font-editorial pill-transition px-4 py-2 text-xs ${
                    selectedCategoryId === cat.id
                      ? 'border border-[#BE9C79] bg-[#0A1118] text-[#F5EFE6] shadow-[0_6px_16px_-6px_rgba(190,156,121,0.65)]'
                      : 'border border-[#D8CEC0] bg-white text-[#5C5449] hover:border-[#BE9C79] hover:text-[#0A1118]'
                  }`}
                >
                  {translateCategory(cat.name, lang)}
                </button>
              ))}
            </div>
          )}

          {/* 3-Column Editorial Product Grid */}
          {loading ? (
            <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div
                  key={n}
                  className="h-88 animate-pulse border border-[#E0D6C6] bg-white/70"
                />
              ))}
            </div>
          ) : error ? (
            <div
              role="alert"
              className="animate-fade-up flex flex-col items-center border border-[#BE9C79]/50 bg-white p-12 text-center shadow-sm"
            >
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-rose-200 bg-rose-50 text-rose-600">
                <AlertCircle className="h-7 w-7" />
              </div>
              <p className="font-editorial text-xl text-[#0A1118]">
                {t('Service momentanément indisponible', 'الخدمة غير متوفرة مؤقتاً')}
              </p>
              <p className="mt-2 max-w-md text-sm text-[#5C5449]">
                {t(
                  'Impossible de charger la carte pour le moment. Vérifiez votre connexion ou réessayez dans quelques instants.',
                  'تعذر تحميل القائمة حالياً. تحقق من اتصالك بالإنترنت أو حاول مجدداً بعد قليل.'
                )}
              </p>
              <button
                type="button"
                onClick={handleRetry}
                className="btn-caramel mt-6 inline-flex items-center gap-2 px-6 py-3 text-xs"
              >
                <RefreshCw className="h-4 w-4" />
                {t('Réessayer', 'إعادة المحاولة')}
              </button>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="animate-fade-up flex flex-col items-center border border-[#E0D6C6] bg-white p-14 text-center">
              <Coffee className="mb-3 h-10 w-10 text-[#BE9C79]" />
              <p className="font-editorial text-xl text-[#0A1118]">
                {t('Aucun produit trouvé', 'لم يتم العثور على أي منتج')}
              </p>
              <p className="mt-2 text-sm text-[#5C5449]">
                {t(
                  'Essayez de modifier votre recherche ou de changer de catégorie.',
                  'جرّب تعديل البحث أو اختيار فئة أخرى.'
                )}
              </p>
            </div>
          ) : (
            <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
              {filteredProducts.map((product, idx) => (
                <div
                  key={product.id}
                  className={`animate-fade-up stagger-${(idx % 6) + 1} card-hover-lift border border-transparent`}
                >
                  <ProductCard product={product} />
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
