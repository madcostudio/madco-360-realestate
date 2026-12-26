import { getMadcoWhatsAppUrl } from '@/lib/contact';

export default function RefundPolicyPage() {
  const whatsappUrl = getMadcoWhatsAppUrl();
  const whatsappDisplay = process.env.NEXT_PUBLIC_CONTACT_WHATSAPP;
  return (
    <main className="min-h-screen bg-[#FBFBF9] text-slate-900 py-20 px-6 max-w-4xl mx-auto space-y-8">
      <div className="border-b border-slate-200 pb-6">
        <span className="text-xs font-mono uppercase tracking-widest text-amber-700 font-bold block">Legal & Compliance</span>
        <h1 className="text-3xl sm:text-4xl font-serif font-bold text-slate-900 mt-1">Refund &amp; Capture Visit Policy</h1>
        <p className="text-slate-500 text-xs mt-2">Effective Date: August 3, 2026 • Consumer Protection Act 2019 Compliant</p>
      </div>

      <div className="space-y-6 text-sm text-slate-600 leading-relaxed bg-white border border-slate-200 rounded-3xl p-8 shadow-luxury-sm">
        <section className="space-y-2">
          <h2 className="font-serif font-bold text-lg text-slate-900">1. Free Capture Visit Guarantee</h2>
          <p>
            Mad.co Studio provides initial 360° capture visit bookings for property owners with zero upfront fee. Property owners are under no financial obligation when booking a capture visit.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-serif font-bold text-lg text-slate-900">2. Paid Premium Services &amp; Cancellation</h2>
          <p>
            If a property owner subscribes to paid premium listing features or expedited 360° tour production, cancellation requests made at least 24 hours prior to the scheduled shoot will receive a 100% refund.
          </p>
          <p>
            Refunds will be processed via the original payment method within 5–7 business days in compliance with the Consumer Protection (E-Commerce) Rules, 2020.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-serif font-bold text-lg text-slate-900">3. Contact Studio Support</h2>
          <p>
            For shoot rescheduling or billing queries, contact our support team at <code>support@madco.in</code>
            {whatsappUrl && whatsappDisplay ? (
              <>
                {' '}or WhatsApp us at{' '}
                <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="text-amber-700 hover:underline font-semibold">
                  {whatsappDisplay}
                </a>
              </>
            ) : null}
            .
          </p>
        </section>
      </div>
    </main>
  );
}
