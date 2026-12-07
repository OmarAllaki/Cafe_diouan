import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Coffee, Search, ShoppingBag, ArrowRight } from 'lucide-react';
import api from '../../services/api';
import { useCart } from '../../context/CartContext';
import type { PublicCategory, PublicProduct } from '../../types/api';
import ProductCard from '../../components/common/ProductCard';

export default function Menu() {
  const { totalItems } = useCart();
  const [categories, setCategories] = useState<PublicCategory[]>([]);
  const [products, setProducts] = useState<PublicProduct[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [availableOnly, setAvailableOnly] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const [catRes, prodRes] = await Promise.all([
          api.get<{ categories: PublicCategory[] }>('/public/categories'),
          api.get<{ products: PublicProduct[] }>('/public/products'),
        ]);
        if (active) {
          setCategories(catRes.data.categories ?? []);
          setProducts(prodRes.data.products ?? []);
        }
      } catch {
        if (active) {
          setCategories([]);
          setProducts([]);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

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
        const haystack = `${p.name} ${p.description ?? ''} ${p.categoryName}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [products, selectedCategoryId, availableOnly, search]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">
            Pré-commande sur place
          </span>
          <h1 className="font-display mt-1 text-4xl font-bold text-[#F5EFE6] sm:text-5xl">
            La Carte du Café Diouan
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#C9C0B1]">
            Sélectionnez vos produits puis choisissez votre heure d'arrivée. Aucun paiement en ligne : tout est préparé pour votre passage.
          </p>
        </div>

        {totalItems > 0 && (
          <Link
            to="/cart"
            className="inline-flex items-center gap-2 rounded-xl bg-[#D4AF37] px-5 py-3 text-sm font-semibold text-[#0B192C] shadow-lg hover:bg-[#E8CA64]"
          >
            <ShoppingBag className="h-4 w-4" />
            Voir ma sélection ({totalItems})
            <ArrowRight className="h-4 w-4" />
          </Link>
        )}
      </div>

      {/* Filters */}
      <div className="mb-8 flex flex-col gap-4 rounded-2xl border border-[#D4AF37]/20 bg-[#0D2622]/60 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#C9C0B1]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher un café, thé, jus..."
            className="w-full rounded-xl border border-white/10 bg-[#0B192C] py-2.5 pr-4 pl-10 text-sm text-[#F5EFE6] placeholder:text-[#C9C0B1]/60 focus:border-[#D4AF37] focus:outline-none"
          />
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm text-[#F5EFE6]">
          <input
            type="checkbox"
            checked={availableOnly}
            onChange={(e) => setAvailableOnly(e.target.checked)}
            className="h-4 w-4 rounded border-[#D4AF37]/40 bg-[#0B192C] accent-[#D4AF37]"
          />
          Disponibles uniquement
        </label>
      </div>

      {/* Category Pills */}
      <div className="mb-8 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSelectedCategoryId('ALL')}
          className={`rounded-full px-4 py-2 text-sm font-medium transition-all ${
            selectedCategoryId === 'ALL'
              ? 'bg-[#D4AF37] text-[#0B192C] font-semibold'
              : 'border border-[#D4AF37]/25 bg-[#0D2622]/70 text-[#F5EFE6] hover:border-[#D4AF37]'
          }`}
        >
          Toutes les catégories
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setSelectedCategoryId(cat.id)}
            className={`rounded-full px-4 py-2 text-sm font-medium transition-all ${
              selectedCategoryId === cat.id
                ? 'bg-[#D4AF37] text-[#0B192C] font-semibold'
                : 'border border-[#D4AF37]/25 bg-[#0D2622]/70 text-[#F5EFE6] hover:border-[#D4AF37]'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Product Grid */}
      {loading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
            <div
              key={n}
              className="h-72 animate-pulse rounded-2xl border border-white/10 bg-[#0D2622]/50"
            />
          ))}
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="gold-border-glow flex flex-col items-center rounded-2xl bg-[#0D2622]/60 p-12 text-center">
          <Coffee className="mb-3 h-10 w-10 text-[#D4AF37]/70" />
          <p className="font-display text-2xl font-semibold text-[#F5EFE6]">
            Aucun produit trouvé
          </p>
          <p className="mt-1 text-sm text-[#C9C0B1]">
            Essayez de modifier votre recherche ou de changer de catégorie.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
