"use client";

import { Headset, X } from "lucide-react";
import { useId, useRef, useState } from "react";
import { CONTACT_CONFIG } from "@/landing/config/contact.config";
import { ContactAction } from "./contact-action";
import styles from "./floating-contact.module.css";

export function FloatingContact() {
  const [open, setOpen] = useState<boolean>(CONTACT_CONFIG.defaultOpen);
  const menuId = useId();
  const trigger = useRef<HTMLButtonElement>(null);

  if (!CONTACT_CONFIG.enabled) return null;

  return (
    <aside
      aria-label="Liên hệ Minh Sâm Bakery"
      className={styles.root}
      data-floating-contact=""
      data-open={open}
      onKeyDown={event => {
        if (event.key === "Escape" && open) {
          event.stopPropagation();
          setOpen(false);
          trigger.current?.focus();
        }
      }}
    >
      <div className={styles.menu} id={menuId} inert={!open} aria-hidden={!open}>
        {CONTACT_CONFIG.channels.map(channel => <ContactAction key={channel.id} channel={channel} />)}
      </div>
      <button
        ref={trigger}
        type="button"
        className={styles.trigger}
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={open ? "Thu gọn liên hệ" : "Mở kênh liên hệ"}
        onClick={() => setOpen(value => !value)}
      >
        {open ? <X aria-hidden="true" size={25} /> : <Headset aria-hidden="true" size={27} />}
      </button>
    </aside>
  );
}
