/* چاپ آتیه — شکل داده‌هایی که سرور می‌دهد (همان docs/API.md) */
import type { Cap } from "./constants";

export interface UserPublic {
  id: number; phone: string; first: string; last: string; gender: string; dob: string; email: string;
  company: string; city: string; address: string; role: string; roleLocked: boolean; profileDone: boolean;
  createdAt: string | null; lastLoginAt: string | null;
}
export interface Me extends UserPublic { caps: Cap[]; logins: string[] }
export interface AdminUser extends UserPublic {
  requests: number;
  /** با هر سفارش تازه پیامک می‌گیرد (فقط برای کارکنانی که سفارش‌ها را می‌بینند) */
  newOrderSms?: boolean;
}

export interface Field {
  id: string; type: string; label: string; required: boolean; half: boolean; help: string; placeholder: string;
  options: string[]; dims?: string[]; unit?: string; rows?: number; past?: boolean;
}
export interface Product {
  id: string; active: boolean; name: string; summary: string; about: string; images: string[]; min: number;
  specs: { k: string; v: string }[]; filters: Record<string, string[]>;
  price: { mode: "none" | "fixed" | "range"; from: number | ""; to: number | ""; note: string };
  notice: { on: boolean; title: string; text: string }; design: { on: boolean }; form: Field[];
}
export interface FilterGroup { id: string; name: string; options: { id: string; label: string; desc: string }[] }
export interface Sample { id: string; title: string; tag: string; img: string; featured: boolean }
export interface Article { id: string; published: boolean; date: string; title: string; tag: string; img: string; mins: number; excerpt: string; body: string }
export interface Faq { id: string; q: string; a: string }
export interface Expert { id: string; name: string; role: string; scope: string; phone: string; whatsapp: string }
export interface Client { id: string; name: string; logo: string; h: number }
export interface Contact {
  phone: string; tel: string; whatsapp: string; email: string; address: string; workshop: string; hours: string;
  instagram: string; telegram: string; bale: string; eitaa: string;
}
export interface Settings {
  contact: Contact; about: { title: string; body: string };
  /** محصولات «پرفروش‌ترین‌ها»ی صفحه اصلی، به همین ترتیب (حداکثر ۹) */
  featuredProducts: string[];
  /** توضیح هفت گام سفارش در صفحه اصلی؛ خالی یعنی متن پیش‌فرض lib/static.ts */
  steps?: string[];
}
export interface Site {
  settings: Settings; filters: FilterGroup[]; products: Product[]; samples: Sample[]; articles: Article[];
  faqs: Faq[]; experts: Expert[]; clients: Client[];
  /** تصویرهای بارگذاری‌شده: مسیر => [پهنا، ارتفاع، پهنای نسخه‌های کوچک‌تر] (سرور هنگام بارگذاری می‌سازد) */
  imgs?: Record<string, [number, number, number[]]>;
}
export interface UploadLimits { maxBytes: number; chunkBytes: number; types: string[]; maxFilesPerField: number; imageMaxBytes: number }

export interface FileRef { id: string; name: string; size: number }
export interface Answer { id: string; label: string; type: string; value: unknown; dims?: string[]; unit?: string }
export interface TimelineEvent {
  at: string; type: string; by: { id: number; role: string; name: string } | null; status?: string; text?: string; files?: FileRef[];
}
export interface Quote { amount: number; days: number | ""; note: string; at: string }
export interface RequestShort {
  id: number; code: string; userId: number; productId: string; productName: string; status: string;
  design: { wanted: boolean; note?: string; files?: FileRef[] }; quote: Quote | null; createdAt: string; updatedAt: string;
  customer?: { id: number; phone: string; first: string; last: string; company: string; role: string };
}
export interface RequestFull extends RequestShort {
  design: { wanted: boolean; note: string; files: FileRef[] }; answers: Answer[]; timeline: TimelineEvent[];
}
export interface Notice { id: number; requestId: number | null; text: string; at: string; read: boolean }

export type ApiResult<T = Record<string, unknown>> =
  | ({ ok: true } & T)
  | { ok: false; error: string; message: string; field?: string; [k: string]: unknown };
