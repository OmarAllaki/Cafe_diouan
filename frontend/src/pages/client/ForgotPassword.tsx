import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Mail, Send } from 'lucide-react';
import api, { getApiErrorMessage } from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';

export default function ForgotPassword() {
  const { lang, t, isRtl } = useLanguage();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await api.post<{ message: string }>('/auth/forgot-password', {
        email: email.trim(),
      });
      setMessage(
        lang === 'ar'
          ? 'إذا كان هناك حساب مرتبط بهذا البريد الإلكتروني، فقد تم إرسال رابط إعادة تعيين كلمة المرور.'
          : res.data.message ||
              'Si un compte correspond à cette adresse, un lien de réinitialisation a été envoyé.'
      );
    } catch (err) {
      setError(
        getApiErrorMessage(err, t('Une erreur est survenue.', 'حدث خطأ غير متوقع.'))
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
            {t('Mot de passe oublié', 'نسيت كلمة المرور')}
          </h1>
          <p className="mt-1.5 text-sm text-[#C9C0B1]">
            {t(
              'Entrez votre adresse e-mail pour recevoir un lien de réinitialisation.',
              'أدخل بريدك الإلكتروني لتلقي رابط إعادة تعيين كلمة المرور.'
            )}
          </p>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-rose-400/40 bg-rose-500/15 px-4 py-3 text-sm text-rose-200">
            {error}
          </div>
        )}

        {message ? (
          <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/15 p-4 text-center text-sm text-emerald-200">
            {message}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#C9C0B1]">
                {t('Adresse e-mail', 'البريد الإلكتروني')}
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-1/2 start-3.5 h-4 w-4 -translate-y-1/2 text-[#D4AF37]" />
                <input
                  type="email"
                  required
                  dir="ltr"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="mohammed@exemple.com"
                  className="w-full rounded-xl border border-white/15 bg-[#0B192C] py-2.5 pe-4 ps-10 text-sm text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#D4AF37] py-3 text-sm font-semibold text-[#0B192C] hover:bg-[#E8CA64] disabled:opacity-60"
            >
              <Send className="h-4 w-4" />
              {submitting
                ? t('Envoi en cours...', 'جارٍ الإرسال...')
                : t('Envoyer le lien', 'إرسال الرابط')}
            </button>
          </form>
        )}

        <div className="mt-6 text-center">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-sm text-[#D4AF37] hover:underline"
          >
            <ArrowLeft className={`h-4 w-4 ${isRtl ? 'rotate-180' : ''}`} />
            {t('Retour à la connexion', 'العودة إلى تسجيل الدخول')}
          </Link>
        </div>
      </div>
    </div>
  );
}
