/* چاپ آتیه — پیام‌های کوتاه و پنجره‌ها (به‌جای alert و confirm مرورگر) */
"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Icon } from "./Icon";
import { closeAllModals, closeModal, openModal, useDialogs, useToasts, type Dialog } from "@/lib/stores";

export function Toasts() {
  const list = useToasts();
  if (!list.length) return null;
  return (
    <div id="toasts" aria-live="polite">
      {list.map((t) => <div key={t.id} className={`toast toast--${t.kind}${t.out ? " out" : ""}`}><Icon n={t.kind === "err" ? "alert" : "check"} /><span>{t.msg}</span></div>)}
    </div>
  );
}

function Modal({ d }: { d: Dialog }) {
  const [open, setOpen] = useState(false), box = useRef<HTMLDivElement>(null);
  const close = (v?: unknown) => { setOpen(false); setTimeout(() => closeModal(d.id, v), 240); };
  useEffect(() => {
    requestAnimationFrame(() => setOpen(true));
    const back = document.activeElement as HTMLElement | null;
    const f = box.current?.querySelector<HTMLElement>(".modal-body input,.modal-body select,.modal-body textarea,.modal-body button:not([data-close])");
    f?.focus();
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("keydown", key); back?.focus?.(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className={"modal" + (open ? " open" : "")}>
      <div className="modal-bg" onClick={() => close()} />
      <div className={"modal-box" + (d.wide ? " wide" : "")} role="dialog" aria-modal="true" aria-label={d.title} ref={box}>
        <header><h2>{d.title}</h2><button className="iconbtn" type="button" aria-label="بستن" onClick={() => close()}><Icon n="x" /></button></header>
        <div className="modal-body" onClick={(e) => { if ((e.target as HTMLElement).closest("[data-close]")) close(); }}>{d.body(close)}</div>
      </div>
    </div>
  );
}

export function Dialogs() {
  const list = useDialogs(), path = usePathname();
  useEffect(() => { closeAllModals(); }, [path]);
  return <>{list.map((d) => <Modal key={d.id} d={d} />)}</>;
}

/** جایگزین confirm مرورگر */
export function ask(text: string, ok = "تأیید", danger = false): Promise<boolean> {
  return new Promise((res) => {
    openModal({
      title: "تأیید", onClose: (v) => res(!!v),
      body: (close) => (
        <>
          <p className="ask">{text}</p>
          <div className="row-end">
            <button className="btn btn--line" type="button" onClick={() => close()}>انصراف</button>
            <button className={"btn " + (danger ? "btn--danger" : "btn--teal")} type="button" onClick={() => close(true)}>{ok}</button>
          </div>
        </>
      ),
    });
  });
}

/** پنجره ساده با محتوای دلخواه */
export const modal = (title: string, body: (close: (v?: unknown) => void) => ReactNode, wide = false, onClose?: (v: unknown) => void) =>
  openModal({ title, body, wide, onClose });
