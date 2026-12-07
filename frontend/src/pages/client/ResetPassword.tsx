import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { KeyRound, Lock } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getApiErrorMessage } from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const token = searchParams.get('token') || '';

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!token) {
      setError(
        t(
          'Lien de réinitialisation invalide ou manquant.',
          'رابط إعادة التعيين غير صالح أو مفقود.'
        )
      );
      return;
    }

    if (
      newPassword.length < 8 ||
      !/[a-zA-Z]/.test(newPassword) ||
      !/\d/.test(newPassword)
    ) {
      setError(
        t(
          'Le mot de passe doit contenir au moins 8 caractères, dont une lettre et un chiffre.',
          'يجب أن تحتوي كلمة المرور على 8 أحرف على الأقل، تشمل حرفاً ورقماً.'
        )
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setError(
        t(
          'Les mots de passe ne correspondent pas.',
          'كلمتا المرور غير متطابقتين.'
        )
      );
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/auth/reset-password', { token, newPassword });
      toast.success(
        t(
          'Mot de passe réinitialisé avec succès.',
          'تمت إعادة تعيين كلمة المرور بنجاح.'
        )
      );
      navigate('/login', { replace: true });
    } catch (err) {
      setError(
        getApiErrorMessage(
          err,
          t('Le lien est invalide ou expiré.', 'الرابط غير صالح أو منتهي الصلاحية.')
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="zellige-pattern flex min-h-[calc(100vh-140px)] items-center justify-center px-4 py-12">
      <div className="gold-border-glow w-full max-w-md rounded-2xl bg-[#0D2622]/90 p-8 backdrop-blur-md">
        <div className="mb-6 text-center">
          <h1 className="font-display text-3xl font-bold text-[#F5EFE6]">
            {t('Nouveau mot de passe', 'كلمة مرور جديدة')}
          </h1>
          <p className="mt-1.5 text-sm text-[#C9C0B1]">
            {t(
              'Choisissez un nouveau mot de passe sécurisé.',
              'اختر كلمة مرور جديدة وآمنة.'
            )}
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
              {t('Nouveau mot de passe', 'كلمة المرور الجديدة')}
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 start-3.5 h-4 w-4 -translate-y-1/2 text-[#D4AF37]" />
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder={t('Min. 8 caractères', '8 أحرف على الأقل')}
                className="w-full rounded-xl border border-white/15 bg-[#0B192C] py-2.5 pe-4 ps-10 text-sm text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#C9C0B1]">
              {t('Confirmer le mot de passe', 'تأكيد كلمة المرور')}
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 start-3.5 h-4 w-4 -translate-y-1/2 text-[#D4AF37]" />
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-white/15 bg-[#0B192C] py-2.5 pe-4 ps-10 text-sm text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#D4AF37] py-3 text-sm font-semibold text-[#0B192C] hover:bg-[#E8CA64] disabled:opacity-60"
          >
            <KeyRound className="h-4 w-4" />
            {submitting
              ? t('Mise à jour...', 'جارٍ التحديث...')
              : t('Réinitialiser le mot de passe', 'إعادة تعيين كلمة المرور')}
          </button>
        </form>

        <div className="mt-6 text-center">
          <Link to="/login" className="text-sm text-[#D4AF37] hover:underline">
            {t('Retour à la connexion', 'العودة إلى تسجيل الدخول')}
          </Link>
        </div>
      </div>
    </div>
  );
}
