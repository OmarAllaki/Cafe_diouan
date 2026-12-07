import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Coffee,
  Minus,
  Plus,
  ShoppingBag,
  Sparkles,
  Trash2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import type { ProductRecommendation, RecommendationsResponse } from '../../types/api';

export default function Cart() {
  const { items, totalItems, addItem, removeItem, updateQuantity, updateNote, clearCart } =
    useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [recommendations, setRecommendations] = useState<ProductRecommendation[]>([]);

  useEffect(() => {
    if (!user || user.role !== 'CLIENT') {
      setRecommendations([]);
      return;
    }

    let active = true;
    api
      .get<RecommendationsResponse>('/recommendations/me')
      .then((res) => {
        if (active && res.data.status === 'ok' && Array.isArray(res.data.items)) {
          setRecommendations(res.data.items);
        }
      })
      .catch(() => {
        if (active) setRecommendations([]);
      });

    return () => {
      active = false;
    };
  }, [user]);

  const handleCheckout = () => {
    if (!user) {
      toast('Connectez-vous pour finaliser votre pré-commande.');
      navigate('/login', { state: { from: '/checkout' } });
      return;
    }
    navigate('/checkout');
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">
            Pré-commande
          </span>
          <h1 className="font-display mt-1 text-4xl font-bold text-[#F5EFE6]">
            Votre Panier ({totalItems})
          </h1>
        </div>

        {items.length > 0 && (
          <button
            type="button"
            onClick={clearCart}
            className="text-xs font-medium text-rose-300 hover:text-rose-200 hover:underline"
          >
            Vider le panier
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="gold-border-glow flex flex-col items-center rounded-2xl bg-[#0D2622]/70 p-12 text-center">
          <ShoppingBag className="mb-4 h-12 w-12 text-[#D4AF37]/70" />
          <h2 className="font-display text-2xl font-bold text-[#F5EFE6]">
            Votre panier est vide
          </h2>
          <p className="mt-2 max-w-md text-sm text-[#C9C0B1]">
            Parcourez notre carte pour sélectionner vos boissons et pâtisseries avant votre passage au café.
          </p>
          <Link
            to="/menu"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#D4AF37] px-6 py-3 text-sm font-semibold text-[#0B192C] hover:bg-[#E8CA64]"
          >
            Voir le menu
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="grid gap-8 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            {items.map((item) => (
              <div
                key={item.productId}
                className="gold-border-glow rounded-2xl bg-[#0D2622]/75 p-5"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-[#D4AF37]/25 bg-[#0B192C]">
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center">
                          <Coffee className="h-6 w-6 text-[#D4AF37]" />
                        </div>
                      )}
                    </div>
                    <div>
                      <span className="text-[11px] font-medium uppercase tracking-wider text-[#D4AF37]">
                        {item.categoryName}
                      </span>
                      <h3 className="font-display text-xl font-semibold text-[#F5EFE6]">
                        {item.name}
                      </h3>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeItem(item.productId)}
                    className="rounded-lg p-1.5 text-[#C9C0B1] hover:bg-rose-500/15 hover:text-rose-300"
                    aria-label={`Retirer ${item.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-[#0B192C] text-[#F5EFE6] hover:border-[#D4AF37]"
                      aria-label="Diminuer la quantité"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-8 text-center text-sm font-semibold text-[#F5EFE6]">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-[#0B192C] text-[#F5EFE6] hover:border-[#D4AF37]"
                      aria-label="Augmenter la quantité"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <input
                    type="text"
                    value={item.note}
                    onChange={(e) => updateNote(item.productId, e.target.value)}
                    placeholder="Note (ex: peu sucré, sans glaçons...)"
                    maxLength={120}
                    className="flex-1 rounded-xl border border-white/10 bg-[#0B192C] px-3 py-2 text-xs text-[#F5EFE6] placeholder:text-[#C9C0B1]/50 focus:border-[#D4AF37] focus:outline-none sm:max-w-xs"
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-6">
            <div className="gold-border-glow rounded-2xl bg-[#0D2622]/85 p-6">
              <h2 className="font-display text-2xl font-bold text-[#F5EFE6]">
                Récapitulatif
              </h2>
              <p className="mt-2 text-sm text-[#C9C0B1]">
                {totalItems} article{totalItems > 1 ? 's' : ''} sélectionné{totalItems > 1 ? 's' : ''}.
              </p>
              <p className="mt-1 text-xs text-[#C9C0B1]/80">
                Retrait sur place au Café Diouan — aucun paiement en ligne requis.
              </p>

              <button
                type="button"
                onClick={handleCheckout}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#D4AF37] py-3 text-sm font-semibold text-[#0B192C] hover:bg-[#E8CA64]"
              >
                Choisir mon heure d'arrivée
                <ArrowRight className="h-4 w-4" />
              </button>

              <Link
                to="/menu"
                className="mt-3 block text-center text-xs font-medium text-[#D4AF37] hover:underline"
              >
                + Ajouter d'autres produits
              </Link>
            </div>

            {recommendations.length > 0 && (
              <div className="gold-border-glow rounded-2xl bg-[#0D2622]/75 p-5">
                <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-[#D4AF37]">
                  <Sparkles className="h-4 w-4" />
                  Suggestions pour vous
                </div>
                <div className="space-y-3">
                  {recommendations.slice(0, 3).map((rec) => (
                    <div
                      key={rec.productId}
                      className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#0B192C]/80 p-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#F5EFE6]">
                          {rec.name}
                        </p>
                        <p className="truncate text-[11px] text-[#C9C0B1]">
                          {rec.reason}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          addItem(
                            {
                              id: rec.productId,
                              name: rec.name,
                              categoryName: rec.categoryName,
                              imageUrl: rec.imageUrl,
                            },
                            1
                          );
                          toast.success(`${rec.name} ajouté`);
                        }}
                        className="shrink-0 rounded-lg bg-[#D4AF37]/20 px-2.5 py-1.5 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#0B192C]"
                      >
                        + Ajouter
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
