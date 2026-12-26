import type { CoverTheme, Trip } from './types';

export function uid(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function getLocalDateStr(offsetDays = 0): string {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 9, 0, 0, 0);
}

export function getTripDurationDays(startDate: string, endDate: string): number {
  const start = parseLocalDate(startDate);
  const end = parseLocalDate(endDate);
  const diff = Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
  return Math.max(1, diff + 1);
}

export function getDayDateLabel(startDate: string, dayIndex: number): { short: string; weekday: string; full: string } {
  const d = parseLocalDate(startDate);
  d.setDate(d.getDate() + dayIndex);
  return {
    short: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    weekday: d.toLocaleDateString('en-US', { weekday: 'short' }),
    full: d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }),
  };
}

export function formatDateRange(startDate: string, endDate: string): string {
  const s = parseLocalDate(startDate);
  const e = parseLocalDate(endDate);
  const sameYear = s.getFullYear() === e.getFullYear();
  const sameMonth = sameYear && s.getMonth() === e.getMonth();
  const startStr = s.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  if (sameMonth) {
    return `${startStr}–${e.getDate()}, ${e.getFullYear()}`;
  }
  if (sameYear) {
    const endStr = e.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    return `${startStr} – ${endStr}, ${e.getFullYear()}`;
  }
  return `${s.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} – ${e.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;
}

export function isTripPast(trip: Trip, now = new Date()): boolean {
  if (trip.status === 'past') return true;
  const end = parseLocalDate(trip.endDate);
  end.setHours(23, 59, 59, 999);
  return end.getTime() < now.getTime();
}

export function getCountdownParts(startDate: string, nowMs: number) {
  const target = parseLocalDate(startDate).getTime();
  const diff = target - nowMs;
  if (diff <= 0) {
    return { isPast: true, days: 0, hours: 0, minutes: 0, seconds: 0, totalMs: diff };
  }
  const totalSec = Math.floor(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return { isPast: false, days, hours, minutes, seconds, totalMs: diff };
}

export function formatCurrency(amount: number, currency = 'USD'): string {
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
    }).format(amount);
  } catch {
    return `$${amount.toFixed(0)}`;
  }
}

export function formatRelativeTime(iso: string, nowMs = Date.now()): string {
  const ts = new Date(iso).getTime();
  const diffSec = Math.max(0, Math.floor((nowMs - ts) / 1000));
  if (diffSec < 60) return 'Just now';
  const min = Math.floor(diffSec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const days = Math.floor(hr / 24);
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function getTripSpent(trip: Trip): number {
  return trip.expenses.reduce((sum, e) => sum + e.amount, 0);
}

export function getTripReadiness(trip: Trip): { done: number; total: number; pct: number } {
  const total = trip.checklist.length;
  if (total === 0) return { done: 0, total: 0, pct: 0 };
  const done = trip.checklist.filter((c) => c.done).length;
  return { done, total, pct: Math.round((done / total) * 100) };
}

export interface Settlement {
  fromId: string;
  toId: string;
  amount: number;
}

export function computeBalances(trip: Trip): { balances: Record<string, number>; settlements: Settlement[] } {
  const balances: Record<string, number> = {};
  for (const p of trip.participants) {
    balances[p.friendId] = 0;
  }

  for (const exp of trip.expenses) {
    if (exp.settled) continue;
    const splitters = exp.splitAmong.length > 0 ? exp.splitAmong : trip.participants.map((p) => p.friendId);
    if (splitters.length === 0) continue;
    const share = exp.amount / splitters.length;
    balances[exp.paidBy] = (balances[exp.paidBy] ?? 0) + exp.amount;
    for (const id of splitters) {
      balances[id] = (balances[id] ?? 0) - share;
    }
  }

  const debtors: Array<{ id: string; amt: number }> = [];
  const creditors: Array<{ id: string; amt: number }> = [];
  for (const [id, val] of Object.entries(balances)) {
    const rounded = Math.round(val * 100) / 100;
    if (rounded < -0.01) debtors.push({ id, amt: -rounded });
    else if (rounded > 0.01) creditors.push({ id, amt: rounded });
  }
  debtors.sort((a, b) => b.amt - a.amt);
  creditors.sort((a, b) => b.amt - a.amt);

  const settlements: Settlement[] = [];
  let i = 0;
  let j = 0;
  while (i < debtors.length && j < creditors.length) {
    const pay = Math.min(debtors[i].amt, creditors[j].amt);
    if (pay > 0.01) {
      settlements.push({
        fromId: debtors[i].id,
        toId: creditors[j].id,
        amount: Math.round(pay * 100) / 100,
      });
    }
    debtors[i].amt -= pay;
    creditors[j].amt -= pay;
    if (debtors[i].amt < 0.01) i++;
    if (creditors[j].amt < 0.01) j++;
  }

  return { balances, settlements };
}

export const COVER_THEMES: Array<{ id: CoverTheme; label: string; accent: string }> = [
  { id: 'kyoto', label: 'Kyoto', accent: '#C8553D' },
  { id: 'amalfi', label: 'Coast', accent: '#0F766E' },
  { id: 'banff', label: 'Alpine', accent: '#2C5E6F' },
  { id: 'lisbon', label: 'Terracotta', accent: '#D97736' },
  { id: 'iceland', label: 'Nordic', accent: '#2E5A68' },
  { id: 'bali', label: 'Tropical', accent: '#1F6F5B' },
  { id: 'patagonia', label: 'Glacier', accent: '#365878' },
  { id: 'desert', label: 'Dunes', accent: '#B86A35' },
];

export const CURRENCIES = ['USD', 'EUR', 'GBP', 'INR', 'JPY', 'CAD', 'AUD'];

export function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('') || '?';
}

export const AVATAR_COLORS = [
  '#0F766E',
  '#C8553D',
  '#3B5F8A',
  '#8A5A44',
  '#4F6D4F',
  '#7A5480',
  '#B06D2A',
  '#2F6F7E',
];
