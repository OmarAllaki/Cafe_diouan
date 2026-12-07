import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, Lock, Mail, Phone, User, UserPlus } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { getApiErrorMessage } from '../../services/api';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [marketingOptIn, setMarketingOptIn] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdUsername, setCreatedUsername] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password.length < 8 || !/[a-zA-Z]/.test(password) || !/\d/.test(password)) {
      setError(
        'Le mot de passe doit contenir au moins 8 caractères, dont une lettre et un chiffre.'
      );
      return;
    }

    if (password !== confirmPassword) {
      setError('Les mots de passe ne correspondent pas.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await register({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        password,
        phone: phone.trim() ? phone.trim() : undefined,
        marketingOptIn,
      });
      setCreatedUsername(user.username);
      toast.success('Compte créé avec succès !');
    } catch (err) {
      setError(getApiErrorMessage(err, "Impossible de créer le compte."));
    } finally {
      setSubmitting(false);
    }
  };

  if (createdUsername) {
    return (
      <div className="zellige-pattern flex min-h-[calc(100vh-140px)] items-center justify-center px-4 py-12">
        <div className="gold-border-glow w-full max-w-md rounded-2xl bg-[#0D2622]/90 p-8 text-center backdrop-blur-md">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-300">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h1 className="font-display text-3xl font-bold text-[#F5EFE6]">
            Bienvenue au Café Diouan !
          </h1>
          <p className="mt-2 text-sm text-[#C9C0B1]">
            Votre compte client est prêt. Voici votre nom d'utilisateur unique généré automatiquement :
          </p>

          <div className="my-6 rounded-xl border border-[#D4AF37]/40 bg-[#0B192C] px-4 py-3">
            <span className="block text-xs uppercase tracking-wider text-[#C9C0B1]">
              Nom d'utilisateur
            </span>
            <span className="mt-1 block font-mono text-xl font-bold text-[#D4AF37]">
              {createdUsername}
            </span>
          </div>

          <p className="mb-6 text-xs text-[#C9C0B1]">
            Vous pourrez vous connecter avec cet identifiant ou votre adresse e-mail.
          </p>

          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => navigate('/menu')}
              className="w-full rounded-xl bg-[#D4AF37] py-3 text-sm font-semibold text-[#0B192C] hover:bg-[#E8CA64]"
            >
              Découvrir le menu & Pré-commander
            </button>
            <button
              type="button"
              onClick={() => navigate('/profile')}
              className="w-full rounded-xl border border-[#D4AF37]/30 py-2.5 text-sm font-medium text-[#F5EFE6] hover:border-[#D4AF37]"
            >
              Voir mon compte
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="zellige-pattern flex min-h-[calc(100vh-140px)] items-center justify-center px-4 py-12">
      <div className="gold-border-glow w-full max-w-lg rounded-2xl bg-[#0D2622]/90 p-8 backdrop-blur-md">
        <div className="mb-6 text-center">
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">
            Nouveau Client
          </span>
          <h1 className="font-display mt-1 text-3xl font-bold text-[#F5EFE6]">
            Créer un compte
          </h1>
          <p className="mt-1.5 text-sm text-[#C9C0B1]">
            Inscrivez-vous pour pré-commander et suivre vos commandes en temps réel.
          </p>
        </div>

        {error && (
          <div className="mb-5 rounded-xl border border-rose-400/40 bg-rose-500/15 px-4 py-3 text-sm text-rose-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#C9C0B1]">
                Prénom
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#D4AF37]" />
                <input
                  type="text"
                  required
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="Mohammed"
                  className="w-full rounded-xl border border-white/15 bg-[#0B192C] py-2.5 pr-4 pl-10 text-sm text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#C9C0B1]">
                Nom
              </label>
              <input
                type="text"
                required
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="Allaki"
                className="w-full rounded-xl border border-white/15 bg-[#0B192C] px-4 py-2.5 text-sm text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#C9C0B1]">
              Adresse e-mail
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#D4AF37]" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="mohammed@exemple.com"
                className="w-full rounded-xl border border-white/15 bg-[#0B192C] py-2.5 pr-4 pl-10 text-sm text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#C9C0B1]">
              Téléphone (optionnel)
            </label>
            <div className="relative">
              <Phone className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#D4AF37]" />
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0612345678"
                className="w-full rounded-xl border border-white/15 bg-[#0B192C] py-2.5 pr-4 pl-10 text-sm text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#C9C0B1]">
                Mot de passe
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#D4AF37]" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min. 8 caractères"
                  className="w-full rounded-xl border border-white/15 bg-[#0B192C] py-2.5 pr-4 pl-10 text-sm text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#C9C0B1]">
                Confirmer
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
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 text-xs text-[#C9C0B1]">
            <input
              type="checkbox"
              checked={marketingOptIn}
              onChange={(e) => setMarketingOptIn(e.target.checked)}
              className="h-4 w-4 rounded border-[#D4AF37]/40 bg-[#0B192C] accent-[#D4AF37]"
            />
            Recevoir les annonces des soirées matchs et nouveautés du Café Diouan
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#D4AF37] py-3 text-sm font-semibold text-[#0B192C] transition-colors hover:bg-[#E8CA64] disabled:opacity-60"
          >
            <UserPlus className="h-4 w-4" />
            {submitting ? 'Création du compte...' : 'Créer mon compte'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-[#C9C0B1]">
          Déjà inscrit ?{' '}
          <Link to="/login" className="font-semibold text-[#D4AF37] hover:underline">
            Se connecter
          </Link>
        </p>
      </div>
    </div>
  );
}
