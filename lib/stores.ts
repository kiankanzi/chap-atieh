/* چاپ آتیه — پیام‌های کوتاه (toast) و پنجره‌ها؛ از هر جای برنامه صدا زده می‌شوند */
"use client";
import { useSyncExternalStore, type ReactNode } from "react";

function store<T>(initial: T) {
  let value = initial;
  const subs = new Set<() => void>();
  return {
    get: () => value,
    set(v: T) { value = v; subs.forEach((f) => f()); },
    sub(f: () => void) { subs.add(f); return () => { subs.delete(f); }; },
  };
}
const useStore = <T,>(s: ReturnType<typeof store<T>>) => useSyncExternalStore(s.sub, s.get, s.get);

/* ── پیام کوتاه ── */
export type Toast = { id: number; msg: string; kind: "ok" | "err"; out?: boolean };
const toasts = store<Toast[]>([]);
let tid = 0;
/** پیام خالی یعنی خطا قبلاً گفته شده است */
export function toast(msg: string | undefined | null, kind: "ok" | "err" = "ok") {
  if (!msg) return;
  const id = ++tid;
  toasts.set([...toasts.get(), { id, msg, kind }]);
  setTimeout(() => {
    toasts.set(toasts.get().map((t) => (t.id === id ? { ...t, out: true } : t)));
    setTimeout(() => toasts.set(toasts.get().filter((t) => t.id !== id)), 400);
  }, 3600);
}
export const useToasts = () => useStore(toasts);

/* ── پنجره ── */
export type Dialog = { id: number; title: string; wide?: boolean; body: (close: (v?: unknown) => void) => ReactNode; onClose?: (v: unknown) => void };
const dialogs = store<Dialog[]>([]);
let did = 0;
export function openModal(o: Omit<Dialog, "id">) {
  const d = { ...o, id: ++did };
  dialogs.set([...dialogs.get(), d]);
  return d.id;
}
export function closeModal(id: number, v?: unknown) {
  const d = dialogs.get().find((x) => x.id === id);
  if (!d) return;
  dialogs.set(dialogs.get().filter((x) => x.id !== id));
  d.onClose?.(v);
}
export const closeAllModals = () => dialogs.get().forEach((d) => closeModal(d.id));
export const useDialogs = () => useStore(dialogs);
