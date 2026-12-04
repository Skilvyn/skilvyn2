export function formatDate(value: string | null | undefined): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatShortDate(value: string | null | undefined): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  });
}

export function initials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function progressStatus(progress: number): 'excellent' | 'on-track' | 'needs-attention' {
  if (progress >= 80) return 'excellent';
  if (progress >= 55) return 'on-track';
  return 'needs-attention';
}

export function moduleUiStatus(
  status: string,
  progress: number
): 'completed' | 'in-progress' | 'upcoming' {
  if (status === 'completed' || progress >= 100) return 'completed';
  if (status === 'in_progress' || status === 'in-progress' || progress > 0) return 'in-progress';
  return 'upcoming';
}

export function projectUiStatus(
  status: string,
  progress: number
): 'completed' | 'in-progress' | 'pending' {
  if (status === 'completed' || progress >= 100) return 'completed';
  if (status === 'in_progress' || status === 'in-progress' || progress > 0) return 'in-progress';
  return 'pending';
}

export function average(values: number[]): number {
  if (values.length === 0) return 0;
  return Math.round(values.reduce((sum, v) => sum + v, 0) / values.length);
}
