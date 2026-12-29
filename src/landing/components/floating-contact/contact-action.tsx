import type { ContactChannel } from "@/landing/config/contact.config";
import styles from "./floating-contact.module.css";

export function ContactAction({ channel }: { channel: ContactChannel }) {
  return (
    <a className={styles.action} data-channel={channel.id} href={channel.href} target="_blank" rel="noopener noreferrer" aria-label={channel.label}>
      <span className={styles.label}>{channel.label}</span>
      <span className={styles.channelIcon}>
        {channel.id === "facebook" ? (
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" width="24" height="24">
            <path d="M14 22v-9h3l.5-4H14V7c0-1 .3-2 2-2h2V2.4A17 17 0 0 0 15 2c-3 0-5 1.8-5 5v2H7v4h3v9z" />
          </svg>
        ) : (
          <svg aria-hidden="true" viewBox="0 0 40 40" width="32" height="32">
            <path fill="white" d="M10 6h20a5 5 0 0 1 5 5v17a5 5 0 0 1-5 5H17l-9 4 2-5a5 5 0 0 1-5-5V11a5 5 0 0 1 5-5Z"/>
            <text x="20" y="24" textAnchor="middle" fontSize="11" fontFamily="Arial,sans-serif" fontWeight="700" fill="#0068ff">Zalo</text>
          </svg>
        )}
      </span>
    </a>
  );
}
