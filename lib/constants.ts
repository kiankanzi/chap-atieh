/* چاپ آتیه — فهرست‌های ثابت که هم سرور و هم صفحه‌ها به آن‌ها نیاز دارند. */

export const STATUSES = [
  { id: "pending", label: "در انتظار بررسی" },
  { id: "reviewing", label: "در حال بررسی" },
  { id: "revision", label: "نیاز به بازطراحی" },
  { id: "approved", label: "تأیید شده" },
  { id: "printing", label: "در حال چاپ" },
  { id: "delivered", label: "تحویل شده" },
  { id: "cancelled", label: "لغو شده" },
] as const;
export type StatusId = (typeof STATUSES)[number]["id"];
export const STATUS_IDS = STATUSES.map((s) => s.id) as string[];
export const CLOSED = ["cancelled", "delivered"];
export const statusLabel = (id: string) => STATUSES.find((s) => s.id === id)?.label ?? id;

export type Cap = "requests" | "requests.design" | "products" | "filters" | "users" | "users.edit" | "articles" | "samples" | "content";
export const ROLES: { id: string; label: string; caps: Cap[] }[] = [
  { id: "admin", label: "مدیر کل", caps: ["requests", "products", "filters", "users", "users.edit", "articles", "samples", "content"] },
  { id: "sales", label: "کارشناس فروش", caps: ["requests", "users"] },
  { id: "designer", label: "طراح", caps: ["requests.design"] },
  { id: "content", label: "مدیر محتوا", caps: ["products", "filters", "articles", "samples", "content"] },
  { id: "customer", label: "مشتری", caps: [] },
];
export const ROLE_IDS = ROLES.map((r) => r.id);
export const roleInfo = (id: string | undefined) => ROLES.find((r) => r.id === id) ?? ROLES[ROLES.length - 1];
export const CAP_LABELS: Record<Cap, string> = {
  requests: "همه درخواست‌ها", "requests.design": "درخواست‌های طراحی و بازطراحی", products: "محصولات و فرم‌ها", filters: "فیلترها",
  users: "دیدن و ثبت کاربران", "users.edit": "تعیین نقش کاربران", articles: "مقاله‌ها", samples: "نمونه کارها", content: "محتوای سایت",
};

export const FIELD_TYPES = [
  { id: "text", label: "متن کوتاه" }, { id: "textarea", label: "متن بلند" }, { id: "number", label: "عدد" },
  { id: "select", label: "فهرست کشویی" }, { id: "radio", label: "تک‌انتخابی" }, { id: "checks", label: "چندانتخابی" },
  { id: "check", label: "تیک تأیید" }, { id: "date", label: "تاریخ" }, { id: "file", label: "بارگذاری فایل" },
  { id: "size2", label: "سایز دو بعدی" }, { id: "size3", label: "سایز سه بعدی" },
] as const;
export const FIELD_TYPE_IDS = FIELD_TYPES.map((t) => t.id) as string[];
export const OPTION_TYPES = ["select", "radio", "checks"];
export const SIZE_DIMS: Record<string, string[]> = { size2: ["طول", "عرض"], size3: ["طول", "عرض", "ارتفاع"] };
export const isSize = (t: string) => t === "size2" || t === "size3";
export const GENDERS = ["زن", "مرد", "ترجیح می‌دهم نگویم"];
export const MAX_FILES_PER_FIELD = 10;
