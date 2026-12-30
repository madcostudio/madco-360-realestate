import Link from 'next/link';

export default function TermsPage() {
  return (
    <main className="min-h-screen bg-[#FBFBF9] text-slate-900 py-20 px-6 max-w-4xl mx-auto space-y-8">
      <div className="border-b border-slate-200 pb-6">
        <span className="text-xs font-mono uppercase tracking-widest text-amber-700 font-bold block">Legal & Compliance</span>
        <h1 className="text-3xl sm:text-4xl font-serif font-bold text-slate-900 mt-1">Terms of Service &amp; RERA Disclaimer</h1>
        <p className="text-slate-500 text-xs mt-2">Effective Date: August 3, 2026 • Governed under the Laws of India</p>
      </div>

      <div className="space-y-6 text-sm text-slate-600 leading-relaxed bg-white border border-slate-200 rounded-3xl p-8 shadow-luxury-sm">
        <section className="space-y-2">
          <h2 className="font-serif font-bold text-lg text-slate-900">1. Platform Nature &amp; RERA Disclaimer</h2>
          <p>
            Mad.co Estates is a service of Mad.co Studio. We make 3D walk-throughs, pictures and 360° tours for builders, architects and owners. We do not list, sell or rent property and are <strong>not a real estate broker, agent, or developer</strong> under the Real Estate (Regulation and Development) Act, 2016 (RERA).
          </p>
          <p>
            Walk-throughs and renders are artist&apos;s impressions made from drawings supplied by the client. Sizes, finishes and views in the completed building may differ. Check the approved plans and the RERA registration before you buy.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-serif font-bold text-lg text-slate-900">2. Intellectual Property &amp; 360° Panorama Rights</h2>
          <p>
            All 360° equirectangular panoramas, virtual tour builds, high-definition photography, and interactive media created by Mad.co Studio remain the exclusive intellectual property of Mad.co Studio under the Indian Copyright Act, 1957.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-serif font-bold text-lg text-slate-900">3. Governing Law &amp; Jurisdiction</h2>
          <p>
            These Terms shall be governed by and construed in accordance with the laws of India. Any disputes arising out of or in connection with this platform shall be subject to the exclusive jurisdiction of the competent courts in Karnataka, India.
          </p>
        </section>
      </div>
    </main>
  );
}
