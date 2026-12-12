/* چاپ آتیه — پیش‌نویس فرم درخواست: اگر بازدیدکننده پیش از ورود فرم را پر کند، پس از ورود
   همان‌جا برمی‌گردد. فقط همین در مرورگر ذخیره می‌شود (نه کاربر و نه درخواست‌ها). */
"use client";
const KEY = "atieh.draft.v1";
export interface Draft { pid: string; values: Record<string, unknown>; design: { wanted: boolean; note: string; files: unknown[] } }
export function getDraft(): Draft | null {
  try { const d = JSON.parse(localStorage.getItem(KEY) || "null"); return d && d.pid ? d : null; } catch { return null; }
}
export function saveDraft(d: Draft) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* حافظه مرورگر در دسترس نیست */ } }
export function clearDraft() { try { localStorage.removeItem(KEY); ["atieh.v1", "atieh.v2", "atieh.live.v2", "atieh.live.v3"].forEach((k) => localStorage.removeItem(k)); } catch { /* — */ } }
