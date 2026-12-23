import React from "react";
import Link from "next/link";
import Image from "next/image";
import logo from "../assets/logo_white.svg";

export default function TermsOfUse() {
    return (
        <div className="min-h-screen bg-[#000113] text-white flex flex-col">
            <div className="bg-gradient-to-b from-[#8233A8] to-[#000113] py-6 px-4">
                <div className="max-w-4xl mx-auto flex items-center justify-between">
                    <Link href="/" className="flex items-center">
                        <Image src={logo} alt="lawExplorer logo" className="pr-2 h-10 w-auto" />
                        <div className="flex flex-col pl-2">
                            <span className="font-bold text-2xl">lawExplorer</span>
                            <span className="text-xs text-purple-200">Eta Helix</span>
                        </div>
                    </Link>
                    <Link
                        href="/chat"
                        className="bg-[#632282] hover:bg-[#8233A8] text-white text-sm font-semibold px-4 py-2 rounded"
                    >
                        Open App
                    </Link>
                </div>
            </div>

            <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-10 space-y-6">
                <h1 className="text-3xl font-bold text-purple-300">Terms of Use</h1>
                <p className="text-sm text-gray-400">
                    Effective Date: December 23, 2026 • Developed by Eta Helix
                </p>

                <section className="space-y-2 text-gray-200 leading-relaxed">
                    <h2 className="text-xl font-semibold text-white">1. Acceptance of Terms</h2>
                    <p>
                        By accessing or using LawExplorer, you agree to be bound by these Terms of Use.
                        LawExplorer is developed and maintained by Eta Helix.
                    </p>
                </section>

                <section className="space-y-2 text-gray-200 leading-relaxed">
                    <h2 className="text-xl font-semibold text-white">2. Informational Purpose Only (No Legal Advice)</h2>
                    <p>
                        All constitutional references, BNS/IPC section summaries, crime details,
                        punishments, and AI Advocate responses provided by LawExplorer are for general
                        informational and educational purposes only. They do not constitute formal legal
                        advice and do not create an advocate-client relationship. Always consult a
                        qualified, licensed advocate for legal representation.
                    </p>
                </section>

                <section className="space-y-2 text-gray-200 leading-relaxed">
                    <h2 className="text-xl font-semibold text-white">3. Acceptable Use</h2>
                    <p>
                        You agree not to misuse the platform, attempt unauthorized access to backend
                        services, or rely on automated outputs without independent legal verification.
                    </p>
                </section>

                <section className="space-y-2 text-gray-200 leading-relaxed">
                    <h2 className="text-xl font-semibold text-white">4. Intellectual Property & Copyright</h2>
                    <p>
                        © 2026 Eta Helix. All rights reserved. The LawExplorer name, branding, UI, and
                        application source code are the property of Eta Helix, subject to applicable
                        open-source license terms.
                    </p>
                </section>
            </main>

            <footer className="border-t border-[#2a1245] py-6 text-center text-sm text-gray-400">
                © 2026 Eta Helix. All rights reserved. •{" "}
                <Link href="/privacy-policy" className="text-purple-300 hover:underline">
                    Privacy Policy
                </Link>
            </footer>
        </div>
    );
}
