import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft } from "lucide-react";
import logo from "../assets/logo_white.svg";
import MobilePublicNav from "@/components/MobileNav";

export default function TermsOfUse() {
    return (
        <div className="min-h-[100dvh] bg-[#060211] text-white flex flex-col">
            <header className="sticky top-0 z-30 border-b border-white/10 bg-[#090316]/92 backdrop-blur-lg">
                <div className="max-w-4xl mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-1.5 min-w-0">
                        <Link
                            href="/"
                            aria-label="Back to Home"
                            className="inline-flex items-center justify-center w-10 h-10 -ml-1 rounded-xl text-purple-100 hover:bg-white/10 active:bg-white/15 shrink-0 transition"
                        >
                            <ArrowLeft className="w-5 h-5" />
                        </Link>
                        <Link href="/" className="flex items-center gap-2 min-w-0">
                            <Image
                                src={logo}
                                alt="lawExplorer logo"
                                className="h-7 w-7 sm:h-8 sm:w-8 shrink-0"
                            />
                            <div className="flex flex-col leading-tight min-w-0">
                                <span className="font-display font-bold text-base sm:text-lg tracking-wide bg-gradient-to-r from-amber-200 via-white to-purple-200 bg-clip-text text-transparent truncate">
                                    lawExplorer
                                </span>
                                <span className="text-[10px] text-purple-200/75 hidden sm:inline">
                                    Eta Helix
                                </span>
                            </div>
                        </Link>
                    </div>
                    <Link
                        href="/chat"
                        className="inline-flex items-center justify-center bg-[#8233A8] hover:bg-[#9b44c4] text-white text-xs sm:text-sm font-semibold px-4 min-h-[38px] rounded-xl sm:rounded-lg whitespace-nowrap shrink-0 transition"
                    >
                        Open App
                    </Link>
                </div>
            </header>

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
                        By accessing or using LawExplorer, you agree to be bound by these Terms of Use.
                        LawExplorer is developed and maintained by Eta Helix.
                    </p>
                </section>

                <section className="space-y-2 text-[15px] sm:text-base text-gray-200 leading-relaxed">
                    <h2 className="text-lg sm:text-xl font-semibold text-white">2. Informational Purpose Only (No Legal Advice)</h2>
                    <p>
                        All constitutional references, BNS/IPC section summaries, crime details,
                        punishments, and AI Advocate responses provided by LawExplorer are for general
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
                        © 2026 Eta Helix. All rights reserved. The LawExplorer name, branding, UI, and
                        application source code are the property of Eta Helix, subject to applicable
                        open-source license terms.
                    </p>
                </section>
            </main>

            <footer className="border-t border-white/10 pt-5 px-5 pb-[calc(5.25rem+env(safe-area-inset-bottom))] lg:pb-6 text-center text-xs sm:text-sm text-purple-200/75">
                © 2026 Eta Helix. All rights reserved. ·{" "}
                <Link href="/privacy-policy" className="text-amber-200 hover:underline">
                    Privacy Policy
                </Link>
            </footer>

            <MobilePublicNav active="none" />
        </div>
    );
}
