// Pure helpers for turning a Gmail API message into a database row.
// No Deno- or Node-specific APIs here, so the same code is unit-tested under Node.

export interface Mailbox {
  name: string;
  email: string;
}

interface GmailHeader {
  name: string;
  value: string;
}

export interface GmailPart {
  mimeType?: string;
  filename?: string;
  headers?: GmailHeader[];
  body?: { data?: string; size?: number };
  parts?: GmailPart[];
}

export interface GmailMessage {
  id: string;
  internalDate?: string;
  payload?: GmailPart;
}

export interface EmailRow {
  user_id: string;
  provider: 'gmail';
  provider_message_id: string;
  from_name: string;
  from_email: string;
  to_recipients: Mailbox[];
  subject: string;
  received_at: string;
  body: string;
}

export function header(part: GmailPart | undefined, name: string): string {
  const wanted = name.toLowerCase();
  return part?.headers?.find((h) => h.name.toLowerCase() === wanted)?.value ?? '';
}

function bytesFromBase64Url(data: string): Uint8Array {
  const b64 = data.replace(/-/g, '+').replace(/_/g, '/');
  const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
  const bin = atob(padded);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

function decodeBytes(bytes: Uint8Array, charset: string): string {
  try {
    return new TextDecoder(charset || 'utf-8').decode(bytes);
  } catch {
    return new TextDecoder('utf-8').decode(bytes); // unknown charset label
  }
}

/** Decodes RFC 2047 "encoded words" such as =?UTF-8?B?...?= in header values. */
export function decodeHeaderText(value: string): string {
  return value
    .replace(/(\?=)\s+(=\?)/g, '$1$2') // whitespace between adjacent encoded words is ignored
    .replace(/=\?([^?]+)\?([bBqQ])\?([^?]*)\?=/g, (_m, charset: string, enc: string, text: string) => {
      try {
        if (enc.toLowerCase() === 'b') return decodeBytes(bytesFromBase64Url(text), charset);
        const qp = text.replace(/_/g, ' ').replace(/=([0-9A-Fa-f]{2})/g, (_x, h: string) =>
          String.fromCharCode(parseInt(h, 16)),
        );
        const bytes = new Uint8Array(qp.length);
        for (let i = 0; i < qp.length; i++) bytes[i] = qp.charCodeAt(i) & 0xff;
        return decodeBytes(bytes, charset);
      } catch {
        return text;
      }
    });
}

/** Splits "A <a@x>, \"B, C\" <b@x>" on top-level commas only. */
function splitAddressList(value: string): string[] {
  const out: string[] = [];
  let current = '';
  let inQuotes = false;
  let inAngle = false;
  for (const ch of value) {
    if (ch === '"') inQuotes = !inQuotes;
    else if (ch === '<' && !inQuotes) inAngle = true;
    else if (ch === '>' && !inQuotes) inAngle = false;
    if (ch === ',' && !inQuotes && !inAngle) {
      out.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  if (current.trim()) out.push(current);
  return out;
}

export function parseMailbox(raw: string): Mailbox {
  const text = decodeHeaderText(raw).trim();
  const angled = text.match(/^(.*?)<([^>]+)>\s*$/);
  if (angled) {
    const name = angled[1].trim().replace(/^"(.*)"$/, '$1').replace(/\\"/g, '"').trim();
    return { name, email: angled[2].trim() };
  }
  return { name: '', email: text.replace(/^<|>$/g, '').trim() };
}

export function parseMailboxList(value: string): Mailbox[] {
  return splitAddressList(value)
    .map(parseMailbox)
    .filter((m) => m.email.length > 0);
}

function decodePart(part: GmailPart): string {
  const data = part.body?.data;
  if (!data) return '';
  const charset = header(part, 'Content-Type').match(/charset="?([^";\s]+)"?/i)?.[1] ?? 'utf-8';
  return decodeBytes(bytesFromBase64Url(data), charset);
}

const ENTITIES: Record<string, string> = {
  '&nbsp;': ' ',
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&apos;': "'",
};

export function htmlToText(html: string): string {
  return html
    .replace(/<(style|script)[\s\S]*?<\/\1>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|tr|li|h[1-6])>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&(nbsp|amp|lt|gt|quot|apos|#39);/g, (m) => ENTITIES[m] ?? m)
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** Finds the first matching non-attachment part, depth first. */
function findPart(part: GmailPart | undefined, mime: string): GmailPart | undefined {
  if (!part) return undefined;
  if (!part.filename && part.mimeType?.toLowerCase() === mime && part.body?.data) return part;
  for (const child of part.parts ?? []) {
    const found = findPart(child, mime);
    if (found) return found;
  }
  return undefined;
}

/** Plain text if the message has it, otherwise the HTML converted to text. */
export function extractBody(payload: GmailPart | undefined): string {
  const plain = findPart(payload, 'text/plain');
  if (plain) return decodePart(plain);
  const html = findPart(payload, 'text/html');
  if (html) return htmlToText(decodePart(html));
  return '';
}

function receivedAt(message: GmailMessage): string {
  const ms = Number(message.internalDate);
  if (Number.isFinite(ms) && ms > 0) return new Date(ms).toISOString();
  const parsed = Date.parse(header(message.payload, 'Date'));
  return Number.isNaN(parsed) ? new Date().toISOString() : new Date(parsed).toISOString();
}

/** Postgres text cannot contain NUL characters. Nothing else is altered. */
const clean = (s: string) => s.replace(/\u0000/g, '');

export function toEmailRow(message: GmailMessage, userId: string): EmailRow {
  const from = parseMailbox(header(message.payload, 'From'));
  return {
    user_id: userId,
    provider: 'gmail',
    provider_message_id: message.id,
    from_name: clean(from.name),
    from_email: clean(from.email) || 'unknown',
    to_recipients: parseMailboxList(header(message.payload, 'To')).map((m) => ({
      name: clean(m.name),
      email: clean(m.email),
    })),
    subject: clean(decodeHeaderText(header(message.payload, 'Subject'))),
    received_at: receivedAt(message),
    body: clean(extractBody(message.payload)),
  };
}
