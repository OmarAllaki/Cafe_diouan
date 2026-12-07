import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { KeyRound, Lock } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getApiErrorMessage } from '../../services/api';

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token') || '';

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!token) {
      setError('Lien de réinitialisation invalide ou manquant.');
      return;
    }

    if (newPassword.length < 8 || !/[a-zA-Z]/.test(newPassword) || !/\d/.test(newPassword)) {
      setError(
        'Le mot de passe doit contenir au moins 8 caractères, dont une lettre et un chiffre.'
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Les mots de passe ne correspondent pas.');
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/auth/reset-password', { token, newPassword });
      toast.success('Mot de passe réinitialisé avec succès.');
      navigate('/login', { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Le lien est invalide ou expiré.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="zellige-pattern flex min-h-[calc(100vh-140px)] items-center justify-center px-4 py-12">
      <div className="gold-border-glow w-full max-w-md rounded-2xl bg-[#0D2622]/90 p-8 backdrop-blur-md">
        <div className="mb-6 text-center">
          <h1 className="font-display text-3xl font-bold text-[#F5EFE6]">
            Nouveau mot de passe
          </h1>
          <p className="mt-1.5 text-sm text-[#C9C0B1]">
            Choisissez un nouveau mot de passe sécurisé.
          </p>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-rose-400/40 bg-rose-500/15 px-4 py-3 text-sm text-rose-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#C9C0B1]">
              Nouveau mot de passe
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#D4AF37]" />
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Min. 8 caractères"
                className="w-full rounded-xl border border-white/15 bg-[#0B192C] py-2.5 pr-4 pl-10 text-sm text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#C9C0B1]">
              Confirmer le mot de passe
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#D4AF37]" />
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-white/15 bg-[#0B192C] py-2.5 pr-4 pl-10 text-sm text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#D4AF37] py-3 text-sm font-semibold text-[#0B192C] hover:bg-[#E8CA64] disabled:opacity-60"
          >
            <KeyRound className="h-4 w-4" />
            {submitting ? 'Mise à jour...' : 'Réinitialiser le mot de passe'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <Link to="/login" className="text-sm text-[#D4AF37] hover:underline">
            Retour à la connexion
          </Link>
        </div>
      </div>
    </div>
  );
}
