import React from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";

export default function PrivacyPolicy() {
    return (
        <div className="min-h-[100dvh] bg-[#060211] text-white flex flex-col">
            <Navbar />

            <main className="flex-1 max-w-4xl w-full mx-auto px-5 sm:px-6 py-8 sm:py-12 space-y-6">
                <div className="space-y-2 pb-4 border-b border-white/10">
                    <h1 className="font-editorial text-3xl sm:text-4xl font-bold text-amber-200">
                        Privacy Policy
                    </h1>
                    <p className="text-xs sm:text-sm text-purple-200/70">
                        Effective Date: December 23, 2026 · Developed by Eta Helix
                    </p>
                </div>

                <section className="space-y-2 text-[15px] sm:text-base text-gray-200 leading-relaxed">
                    <h2 className="text-lg sm:text-xl font-semibold text-white">1. Information We Collect</h2>
                    <p>
                        NyayaPath may collect basic account information you provide during registration
                        (such as your name and phone number for OTP verification) as well as legal search
                        queries submitted to the AI Advocate assistant.
                    </p>
                </section>

                <section className="space-y-2 text-[15px] sm:text-base text-gray-200 leading-relaxed">
                    <h2 className="text-lg sm:text-xl font-semibold text-white">2. How We Use Information</h2>
                    <p>
                        Your information is used solely to authenticate your account via Supabase, deliver
                        OTP verification messages, and generate AI-assisted legal and constitutional
                        information. We do not sell your personal data to third parties.
                    </p>
                </section>

                <section className="space-y-2 text-[15px] sm:text-base text-gray-200 leading-relaxed">
                    <h2 className="text-lg sm:text-xl font-semibold text-white">3. Data Storage &amp; Security</h2>
                    <p>
                        Account records are stored in Supabase. While Eta Helix applies standard security
                        practices to protect your information, please avoid submitting sensitive personal
                        case documents or confidential identifiers into public AI prompts.
                    </p>
                </section>

                <section className="space-y-2 text-[15px] sm:text-base text-gray-200 leading-relaxed">
                    <h2 className="text-lg sm:text-xl font-semibold text-white">4. Contact</h2>
                    <p>
                        For privacy inquiries regarding NyayaPath, please contact{" "}
                        <span className="text-amber-200 font-semibold">Eta Helix</span>.
                    </p>
                </section>
            </main>

            <footer className="border-t border-white/10 py-5 px-5 text-center text-xs sm:text-sm text-purple-200/75">
                © 2026 Eta Helix. All rights reserved. ·{" "}
                <Link href="/terms" className="text-amber-200 hover:underline">
                    Terms of Use
                </Link>
            </footer>
        </div>
    );
}
