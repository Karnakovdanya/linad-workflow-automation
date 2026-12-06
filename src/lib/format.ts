import type { Mailbox } from '../types/email';

export function formatDateTime(iso: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'UTC',
    timeZoneName: 'short',
  }).format(new Date(iso));
}

/** "Name <email>", or just the address when the message has no display name. */
export function formatMailbox(m: Mailbox): string {
  return m.name ? `${m.name} <${m.email}>` : m.email;
}
