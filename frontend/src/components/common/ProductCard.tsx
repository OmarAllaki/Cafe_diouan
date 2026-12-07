import { Coffee, Plus, Check } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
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
  const [justAdded, setJustAdded] = useState(false);

  const isAdmin = user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN';

  const handleAdd = () => {
    if (!product.isAvailable) return;
    if (isAdmin) {
      toast.error('Les comptes administrateurs ne peuvent pas passer de commande client.');
      return;
    }
    addItem(product, 1);
    setJustAdded(true);
    toast.success(`${product.name} ajouté à votre sélection`);
    setTimeout(() => setJustAdded(false), 1200);
  };

  return (
    <article className="gold-border-glow group flex flex-col overflow-hidden rounded-2xl bg-[#0D2622]/75 transition-all duration-300 hover:-translate-y-1">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#0B192C]">
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.name}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            loading="lazy"
          />
        ) : (
          <div className="zellige-pattern flex h-full w-full items-center justify-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full border border-[#D4AF37]/30 bg-[#0D2622]/90">
              <Coffee className="h-8 w-8 text-[#D4AF37]" />
            </div>
          </div>
        )}

        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          <span className="rounded-full border border-[#D4AF37]/30 bg-[#0B192C]/85 px-2.5 py-0.5 text-[11px] font-medium text-[#F5EFE6] backdrop-blur-sm">
            {product.categoryName}
          </span>
          {badgeText && (
            <span className="rounded-full bg-[#D4AF37] px-2.5 py-0.5 text-[11px] font-semibold text-[#0B192C]">
              {badgeText}
            </span>
          )}
        </div>

        <span
          className={`absolute top-3 right-3 rounded-full px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur-sm ${
            product.isAvailable
              ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/30'
              : 'bg-rose-500/20 text-rose-200 border border-rose-400/30'
          }`}
        >
          {product.isAvailable ? 'Disponible' : 'Indisponible'}
        </span>
      </div>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <h3 className="font-display text-xl font-semibold text-[#F5EFE6]">
            {product.name}
          </h3>
          {product.description && (
            <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-[#C9C0B1]">
              {product.description}
            </p>
          )}
        </div>

        <div className="mt-5">
          <button
            type="button"
            disabled={!product.isAvailable}
            onClick={handleAdd}
            className={`flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all ${
              !product.isAvailable
                ? 'cursor-not-allowed bg-white/5 text-[#C9C0B1]/50'
                : justAdded
                ? 'bg-emerald-500 text-[#0B192C]'
                : 'bg-[#D4AF37] text-[#0B192C] hover:bg-[#E8CA64]'
            }`}
          >
            {justAdded ? (
              <>
                <Check className="h-4 w-4" />
                Ajouté
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" />
                {product.isAvailable ? 'Commander' : 'Indisponible'}
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
