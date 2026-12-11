import { RoleTier } from './models';

export function hours(value: number | null | undefined, digits = 2): string {
  const n = Number(value ?? 0);
  return (Math.round(n * 100) / 100).toFixed(digits);
}

export function signedHours(value: number | null | undefined): string {
  const n = Number(value ?? 0);
  const formatted = hours(Math.abs(n));
  return (n < 0 ? '−' : '+') + formatted;
}

export function roleLabel(role: string | null | undefined): string {
  switch (role) {
    case 'Mgr':
      return '經理 (Mgr)';
    case 'Senior Officer':
      return '高級主任 (Senior Officer)';
    case 'Officer':
      return '主任 (Officer)';
    case 'Clerk':
      return '文員 (Clerk)';
    default:
      return role ?? '';
  }
}

export function roleShort(role: string | null | undefined): string {
  switch (role) {
    case 'Mgr':
      return '經理';
    case 'Senior Officer':
      return '高級主任';
    case 'Officer':
      return '主任';
    case 'Clerk':
      return '文員';
    default:
      return role ?? '';
  }
}

export const MONTHS: Array<{ value: number; label: string }> = [
  { value: 1, label: '一月' },
  { value: 2, label: '二月' },
  { value: 3, label: '三月' },
  { value: 4, label: '四月' },
  { value: 5, label: '五月' },
  { value: 6, label: '六月' },
  { value: 7, label: '七月' },
  { value: 8, label: '八月' },
  { value: 9, label: '九月' },
  { value: 10, label: '十月' },
  { value: 11, label: '十一月' },
  { value: 12, label: '十二月' },
];

export function monthLabel(month: number): string {
  return MONTHS.find((m) => m.value === Number(month))?.label ?? String(month);
}

export function todayIso(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  return new Date(now.getTime() - offset * 60000).toISOString().slice(0, 10);
}

export function dateText(value: string | null | undefined): string {
  if (!value) {
    return '—';
  }
  const date = value.slice(0, 10);
  const parts = date.split('-');
  return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : date;
}

export function dateTimeText(value: string | null | undefined): string {
  if (!value) {
    return '—';
  }
  const normalized = value.replace('T', ' ').slice(0, 16);
  return normalized;
}

export function initials(name: string | null | undefined): string {
  const text = (name ?? '').trim();
  if (!text) {
    return 'OT';
  }
  if (/[\u4e00-\u9fff]/.test(text)) {
    return text.slice(-2);
  }
  return text
    .split(/\s+/)
    .map((part) => part.charAt(0))
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export function balanceTone(value: number): 'pos' | 'neg' | 'zero' {
  if (value > 0.0001) {
    return 'pos';
  }
  if (value < -0.0001) {
    return 'neg';
  }
  return 'zero';
}

export function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) {
    return '早晨';
  }
  if (hour < 18) {
    return '午安';
  }
  return '晚上好';
}

export function roleAtLeast(role: string, minimum: RoleTier): boolean {
  const rank: Record<string, number> = {
    Clerk: 1,
    Officer: 2,
    'Senior Officer': 3,
    Mgr: 4,
  };
  return (rank[role] ?? 0) >= (rank[minimum] ?? 0);
}
