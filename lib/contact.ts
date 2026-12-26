/**
 * Returns the MAD.Co WhatsApp contact URL from NEXT_PUBLIC_CONTACT_WHATSAPP,
 * or null if the setting is not configured.
 */
export function getMadcoWhatsAppUrl(text?: string): string | null {
  const raw = process.env.NEXT_PUBLIC_CONTACT_WHATSAPP || '';
  const digits = raw.replace(/[^0-9]/g, '');
  if (!digits) return null;

  return text
    ? `https://wa.me/${digits}?text=${encodeURIComponent(text)}`
    : `https://wa.me/${digits}`;
}
