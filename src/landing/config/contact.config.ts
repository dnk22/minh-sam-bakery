export const CONTACT_CONFIG = {
  enabled: true,
  defaultOpen: true,
  channels: [
    { id: "facebook", label: "Facebook", href: "https://www.facebook.com/minhsambakery.vn" },
    { id: "zalo", label: "Chat Zalo", href: "https://zalo.me/0913561988", phone: "0913561988", accountName: "Thuan Dang Minh" },
  ],
} as const;

export type ContactChannel = typeof CONTACT_CONFIG.channels[number];
