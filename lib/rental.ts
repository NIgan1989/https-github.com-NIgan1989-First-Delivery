import { useEffect, useState } from 'react';
import { Equipment, RentRequest, RequestStatus } from '../types';

// ---------- Favorites (stored on the device) ----------
const FAV_KEY = 'fd_favorites';
const FAV_EVENT = 'fd-favorites-change';

const readFavs = (): string[] => {
  try { return JSON.parse(localStorage.getItem(FAV_KEY) || '[]'); } catch { return []; }
};

export const useFavorites = () => {
  const [ids, setIds] = useState<string[]>(readFavs);
  useEffect(() => {
    const sync = () => setIds(readFavs());
    window.addEventListener(FAV_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => { window.removeEventListener(FAV_EVENT, sync); window.removeEventListener('storage', sync); };
  }, []);
  const toggle = (id: string) => {
    const next = readFavs().includes(id) ? readFavs().filter(x => x !== id) : [...readFavs(), id];
    try { localStorage.setItem(FAV_KEY, JSON.stringify(next)); } catch {}
    window.dispatchEvent(new Event(FAV_EVENT));
  };
  return { ids, isFav: (id: string) => ids.includes(id), toggle };
};

// ---------- Request lifecycle ----------
export type Phase = 'SENT' | 'APPROVED' | 'ACTIVE' | 'DONE' | 'REJECTED';

export const getPhase = (r: RentRequest, now = new Date()): Phase => {
  if (r.status === RequestStatus.REJECTED) return 'REJECTED';
  if (r.status === RequestStatus.PENDING) return 'SENT';
  if (now >= new Date(r.endDate)) return 'DONE';
  if (now >= new Date(r.startDate)) return 'ACTIVE';
  return 'APPROVED';
};

export const overlaps = (a: { startDate: string; endDate: string }, b: { startDate: string; endDate: string }) =>
  new Date(a.startDate) < new Date(b.endDate) && new Date(a.endDate) > new Date(b.startDate);

/** Approved requests for the same machine that collide with this one */
export const findConflicts = (req: RentRequest, all: RentRequest[]) =>
  all.filter(o => o.id !== req.id && o.equipmentId === req.equipmentId && o.status === RequestStatus.APPROVED && overlaps(o, req));

// ---------- Busy days ----------
const dayStart = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

export const busyDays = (equipmentId: string, requests: RentRequest[], days = 14, from = new Date()) => {
  const start = dayStart(from);
  const relevant = requests.filter(r => r.equipmentId === equipmentId && r.status === RequestStatus.APPROVED);
  return Array.from({ length: days }, (_, i) => {
    const d = new Date(start); d.setDate(start.getDate() + i);
    const end = new Date(d); end.setDate(d.getDate() + 1);
    const busy = relevant.some(r => new Date(r.startDate) < end && new Date(r.endDate) > d);
    return { date: d, busy };
  });
};

// ---------- Maintenance ----------
export const MAINT_INTERVAL_DAYS = 90;
export const maintenanceDue = (eq: Equipment, now = new Date()) => {
  if (!eq.lastMaintenanceDate) return { overdue: true, days: null as number | null };
  const days = Math.floor((now.getTime() - new Date(eq.lastMaintenanceDate).getTime()) / 86400000);
  return { overdue: days > MAINT_INTERVAL_DAYS, days };
};

// ---------- Export ----------
/** CSV that opens correctly in Excel (UTF-8 BOM, semicolons) */
export const downloadCsv = (filename: string, rows: (string | number)[][]) => {
  const esc = (v: string | number) => {
    const s = String(v ?? '');
    return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = '﻿' + rows.map(r => r.map(esc).join(';')).join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export const hoursOf = (r: RentRequest) => Math.max(0, (new Date(r.endDate).getTime() - new Date(r.startDate).getTime()) / 3600000);
