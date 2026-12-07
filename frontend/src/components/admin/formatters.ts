export const CASABLANCA_TZ = 'Africa/Casablanca';

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('fr-FR', {
    timeZone: CASABLANCA_TZ,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

export function formatDateOnly(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('fr-FR', {
    timeZone: CASABLANCA_TZ,
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

export function formatTimeOnly(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('fr-FR', {
    timeZone: CASABLANCA_TZ,
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

export function formatMoneyMad(amount: string | number | null | undefined): string {
  if (amount === null || amount === undefined || amount === '') return 'Non défini';
  const num = typeof amount === 'number' ? amount : Number.parseFloat(amount);
  if (Number.isNaN(num)) return 'Non défini';
  return `${num.toFixed(2)} MAD`;
}
