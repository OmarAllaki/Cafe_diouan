import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Lock, LogIn, User } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { getApiErrorMessage } from '../../services/api';

export default function Login() {
  const { login } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const requestedFrom = (location.state as { from?: string } | null)?.from;
  const from = requestedFrom || '/menu';

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const user = await login(identifier, password);
      toast.success(t(`Bienvenue, ${user.firstName} !`, `مرحباً، ${user.firstName}!`));
      if (user.role === 'ADMIN' || user.role === 'SUPER_ADMIN') {
        navigate(requestedFrom || '/admin', { replace: true });
      } else {
        navigate(from, { replace: true });
      }
    } catch (err) {
      setError(getApiErrorMessage(err, t('Identifiants invalides.', 'بيانات الدخول غير صحيحة.')));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="zellige-pattern flex min-h-[calc(100vh-140px)] items-center justify-center px-4 py-12">
      <div className="gold-border-glow w-full max-w-md rounded-2xl bg-[#0D2622]/90 p-8 backdrop-blur-md">
        <div className="mb-6 text-center">
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">
            {t('Espace Client', 'فضاء الزبون')}
          </span>
          <h1 className="font-display mt-1 text-3xl font-bold text-[#F5EFE6]">
            {t('Connexion', 'تسجيل الدخول')}
          </h1>
          <p className="mt-1.5 text-sm text-[#C9C0B1]">
            {t(
              "Connectez-vous avec votre e-mail ou votre nom d'utilisateur.",
              'سجّل الدخول ببريدك الإلكتروني أو اسم المستخدم.'
            )}
          </p>
        </div>

        {error && (
          <div className="mb-5 rounded-xl border border-rose-400/40 bg-rose-500/15 px-4 py-3 text-sm text-rose-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#C9C0B1]">
              {t('E-mail', 'البريد الإلكتروني')}
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute top-1/2 start-3.5 h-4 w-4 -translate-y-1/2 text-[#D4AF37]" />
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="email@gmail.com"
                className="w-full rounded-xl border border-white/15 bg-[#0B192C] py-2.5 pe-4 ps-10 text-sm text-[#F5EFE6] placeholder:text-[#C9C0B1]/50 focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-medium uppercase tracking-wider text-[#C9C0B1]">
                {t('Mot de passe', 'كلمة المرور')}
              </label>
              <Link
                to="/forgot-password"
                className="text-xs text-[#D4AF37] hover:underline"
              >
                {t('Mot de passe oublié ?', 'نسيت كلمة المرور؟')}
              </Link>
            </div>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 start-3.5 h-4 w-4 -translate-y-1/2 text-[#D4AF37]" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-white/15 bg-[#0B192C] py-2.5 pe-4 ps-10 text-sm text-[#F5EFE6] placeholder:text-[#C9C0B1]/50 focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#D4AF37] py-3 text-sm font-semibold text-[#0B192C] transition-colors hover:bg-[#E8CA64] disabled:opacity-60"
          >
            <LogIn className="h-4 w-4" />
            {submitting
              ? t('Connexion en cours...', 'جاري تسجيل الدخول...')
              : t('Se connecter', 'دخول')}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-[#C9C0B1]">
          {t('Pas encore de compte ?', 'ليس لديك حساب بعد؟')}{' '}
          <Link to="/register" className="font-semibold text-[#D4AF37] hover:underline">
            {t('Créer un compte', 'إنشاء حساب')}
          </Link>
        </p>
      </div>
    </div>
  );
}
