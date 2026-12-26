/**
 * Email Notification Utility
 * Integrates with Resend if RESEND_API_KEY is configured in .env.local,
 * with structured console audit fallback.
 * 
 * TODO: wire Resend — Pending owner API key from resend.com
 */

export interface EmailNotificationPayload {
  to: string;
  subject: string;
  template: 'enquiry_received' | 'property_approved' | 'capture_scheduled';
  data: Record<string, any>;
}

function escapeHtml(value: unknown): string {
  const str = typeof value === 'string' ? value : JSON.stringify(value, null, 2) ?? '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export async function sendEmailNotification(
  payload: EmailNotificationPayload
): Promise<{ success: boolean; id?: string; error?: string }> {
  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey) {
    console.warn(`[EMAIL NOTIFICATION SKIPPED] Missing RESEND_API_KEY | To: ${payload.to} | Subject: "${payload.subject}"`);
    return { success: false, error: 'Email service is not configured (missing RESEND_API_KEY).' };
  }

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: process.env.RESEND_FROM_EMAIL || 'Madco Estates <notifications@madco.in>',
        to: payload.to,
        subject: payload.subject,
        html: `
          <div style="font-family: sans-serif; padding: 24px; color: #1e293b; background: #f8fafc; border-radius: 12px;">
            <h2 style="color: #6366f1; margin-top: 0;">Madco Estates 360° Notification</h2>
            <p><strong>Subject:</strong> ${escapeHtml(payload.subject)}</p>
            <pre style="background: #ffffff; padding: 16px; border: 1px solid #e2e8f0; border-radius: 8px;">${escapeHtml(payload.data)}</pre>
            <p style="font-size: 12px; color: #64748b; margin-top: 24px;">© ${new Date().getFullYear()} Madco Estates India. 360° Real Estate.</p>
          </div>
        `,
      }),
    });

    if (res.ok) {
      const data = await res.json();
      return { success: true, id: data.id };
    }

    const errorText = await res.text();
    console.error(`Resend API error (${res.status}):`, errorText);
    return { success: false, error: `Email delivery failed (${res.status}).` };
  } catch (err: any) {
    console.error('Resend notification error:', err);
    return { success: false, error: err?.message || 'Email delivery failed.' };
  }
}
