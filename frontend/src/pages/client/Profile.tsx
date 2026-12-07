import { useState, type FormEvent } from 'react';
import { KeyRound, Save, User as UserIcon } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getApiErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import type { User } from '../../types/api';

export default function Profile() {
  const { user, setUser } = useAuth();
  const { t } = useLanguage();

  const [firstName, setFirstName] = useState(user?.firstName ?? '');
  const [lastName, setLastName] = useState(user?.lastName ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [marketingOptIn, setMarketingOptIn] = useState(
    Boolean(user?.marketingOptIn)
  );
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  if (!user) return null;

  const handleProfileSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await api.patch<{ user: User }>('/profile', {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone: phone.trim() ? phone.trim() : null,
        marketingOptIn,
      });
      setUser(res.data.user);
      toast.success(t('Profil mis à jour.', 'تم تحديث الملف الشخصي بنجاح.'));
    } catch (err) {
      toast.error(
        getApiErrorMessage(
          err,
          t('Erreur lors de la mise à jour.', 'حدث خطأ أثناء التحديث.')
        )
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (
      newPassword.length < 8 ||
      !/[a-zA-Z]/.test(newPassword) ||
      !/\d/.test(newPassword)
    ) {
      toast.error(
        t(
          'Le nouveau mot de passe doit contenir au moins 8 caractères, dont une lettre et un chiffre.',
          'يجب أن تحتوي كلمة المرور الجديدة على 8 أحرف على الأقل، تشمل حرفاً ورقماً.'
        )
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error(
        t(
          'Les mots de passe ne correspondent pas.',
          'كلمتا المرور غير متطابقتين.'
        )
      );
      return;
    }

    setSavingPassword(true);
    try {
      await api.post('/profile/change-password', {
        currentPassword,
        newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      toast.success(t('Mot de passe modifié.', 'تم تغيير كلمة المرور بنجاح.'));
    } catch (err) {
      toast.error(
        getApiErrorMessage(
          err,
          t('Mot de passe actuel incorrect.', 'كلمة المرور الحالية غير صحيحة.')
        )
      );
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8">
        <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">
          {t('Espace Personnel', 'المساحة الشخصية')}
        </span>
        <h1 className="font-display mt-1 text-4xl font-bold text-[#F5EFE6]">
          {t('Mon Compte', 'حسابي')}
        </h1>
      </div>

      <div className="grid gap-8 md:grid-cols-2">
        {/* Profile Info */}
        <form
          onSubmit={handleProfileSubmit}
          className="gold-border-glow space-y-4 rounded-2xl bg-[#0D2622]/80 p-6"
        >
          <h2 className="font-display flex items-center gap-2 text-2xl font-bold text-[#F5EFE6]">
            <UserIcon className="h-5 w-5 text-[#D4AF37]" />
            {t('Informations personnelles', 'المعلومات الشخصية')}
          </h2>

          <div className="rounded-xl border border-white/10 bg-[#0B192C]/80 px-4 py-3 text-xs">
            <div className="flex justify-between gap-2 py-1">
              <span className="text-[#C9C0B1]">
                {t("Nom d'utilisateur", 'اسم المستخدم')}
              </span>
              <span dir="ltr" className="font-mono font-bold text-[#D4AF37]">
                {user.username}
              </span>
            </div>
            <div className="flex justify-between gap-2 py-1">
              <span className="text-[#C9C0B1]">{t('E-mail', 'البريد الإلكتروني')}</span>
              <span dir="ltr" className="font-medium text-[#F5EFE6]">
                {user.email}
              </span>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#C9C0B1]">
                {t('Prénom', 'الاسم الشخصي')}
              </label>
              <input
                type="text"
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#0B192C] px-3.5 py-2.5 text-sm text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#C9C0B1]">
                {t('Nom', 'الاسم العائلي')}
              </label>
              <input
                type="text"
                required
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#0B192C] px-3.5 py-2.5 text-sm text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#C9C0B1]">
              {t('Téléphone', 'رقم الهاتف')}
            </label>
            <input
              type="tel"
              dir="ltr"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="0612345678"
              className="w-full rounded-xl border border-white/15 bg-[#0B192C] px-3.5 py-2.5 text-sm text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 text-xs text-[#C9C0B1]">
            <input
              type="checkbox"
              checked={marketingOptIn}
              onChange={(e) => setMarketingOptIn(e.target.checked)}
              className="h-4 w-4 rounded border-[#D4AF37]/40 bg-[#0B192C] accent-[#D4AF37]"
            />
            {t(
              'Recevoir les annonces des matchs et nouveautés',
              'تلقي إعلانات المباريات والمستجدات'
            )}
          </label>

          <button
            type="submit"
            disabled={savingProfile}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#D4AF37] py-2.5 text-sm font-semibold text-[#0B192C] hover:bg-[#E8CA64] disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {savingProfile
              ? t('Enregistrement...', 'جارٍ الحفظ...')
              : t('Enregistrer', 'حفظ التغييرات')}
          </button>
        </form>

        {/* Change Password */}
        <form
          onSubmit={handlePasswordSubmit}
          className="gold-border-glow space-y-4 rounded-2xl bg-[#0D2622]/80 p-6"
        >
          <h2 className="font-display flex items-center gap-2 text-2xl font-bold text-[#F5EFE6]">
            <KeyRound className="h-5 w-5 text-[#D4AF37]" />
            {t('Sécurité', 'الأمان')}
          </h2>

          <div>
            <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#C9C0B1]">
              {t('Mot de passe actuel', 'كلمة المرور الحالية')}
            </label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-[#0B192C] px-3.5 py-2.5 text-sm text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#C9C0B1]">
              {t('Nouveau mot de passe', 'كلمة المرور الجديدة')}
            </label>
            <input
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder={t('Min. 8 caractères', '8 أحرف على الأقل')}
              className="w-full rounded-xl border border-white/15 bg-[#0B192C] px-3.5 py-2.5 text-sm text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#C9C0B1]">
              {t('Confirmer le nouveau mot de passe', 'تأكيد كلمة المرور الجديدة')}
            </label>
            <input
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-[#0B192C] px-3.5 py-2.5 text-sm text-[#F5EFE6] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={savingPassword}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#D4AF37]/40 bg-[#0B192C] py-2.5 text-sm font-semibold text-[#F5EFE6] hover:border-[#D4AF37] disabled:opacity-60"
          >
            <KeyRound className="h-4 w-4 text-[#D4AF37]" />
            {savingPassword
              ? t('Modification...', 'جارٍ التعديل...')
              : t('Modifier le mot de passe', 'تغيير كلمة المرور')}
          </button>
        </form>
      </div>
    </div>
  );
}
