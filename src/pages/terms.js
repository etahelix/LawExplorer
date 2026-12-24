import React from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";

export default function TermsOfUse() {
    return (
        <div className="min-h-[100dvh] bg-[#060211] text-white flex flex-col">
            <Navbar />

            <main className="flex-1 max-w-4xl w-full mx-auto px-5 sm:px-6 py-8 sm:py-12 space-y-6">
                <div className="space-y-2 pb-4 border-b border-white/10">
                    <h1 className="font-editorial text-3xl sm:text-4xl font-bold text-amber-200">
                        Terms of Use
                    </h1>
                    <p className="text-xs sm:text-sm text-purple-200/70">
                        Effective Date: December 23, 2026 · Developed by Eta Helix
                    </p>
                </div>

                <section className="space-y-2 text-[15px] sm:text-base text-gray-200 leading-relaxed">
                    <h2 className="text-lg sm:text-xl font-semibold text-white">1. Acceptance of Terms</h2>
                    <p>
                        By accessing or using NyayaPath, you agree to be bound by these Terms of Use.
                        NyayaPath is developed and maintained by Eta Helix.
                    </p>
                </section>

                <section className="space-y-2 text-[15px] sm:text-base text-gray-200 leading-relaxed">
                    <h2 className="text-lg sm:text-xl font-semibold text-white">2. Informational Purpose Only (No Legal Advice)</h2>
                    <p>
                        All constitutional references, BNS/IPC section summaries, crime details,
                        punishments, and AI Advocate responses provided by NyayaPath are for general
                        informational and educational purposes only. They do not constitute formal legal
                        advice and do not create an advocate-client relationship. Always consult a
                        qualified, licensed advocate for legal representation.
                    </p>
                </section>

                <section className="space-y-2 text-[15px] sm:text-base text-gray-200 leading-relaxed">
                    <h2 className="text-lg sm:text-xl font-semibold text-white">3. Acceptable Use</h2>
                    <p>
                        You agree not to misuse the platform, attempt unauthorized access to backend
                        services, or rely on automated outputs without independent legal verification.
                    </p>
                </section>

                <section className="space-y-2 text-[15px] sm:text-base text-gray-200 leading-relaxed">
                    <h2 className="text-lg sm:text-xl font-semibold text-white">4. Intellectual Property &amp; Copyright</h2>
                    <p>
                        © 2026 Eta Helix. All rights reserved. The NyayaPath name, branding, UI, and
                        application source code are the property of Eta Helix, subject to applicable
                        open-source license terms.
                    </p>
                </section>
            </main>

            <footer className="border-t border-white/10 py-5 px-5 text-center text-xs sm:text-sm text-purple-200/75">
                © 2026 Eta Helix. All rights reserved. ·{" "}
                <Link href="/privacy-policy" className="text-amber-200 hover:underline">
                    Privacy Policy
                </Link>
            </footer>
        </div>
    );
}
