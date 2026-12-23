import React from "react";
import Link from "next/link";
import Image from "next/image";
import logo from "../assets/logo_white.svg";

export default function PrivacyPolicy() {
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
                <h1 className="text-3xl font-bold text-purple-300">Privacy Policy</h1>
                <p className="text-sm text-gray-400">
                    Effective Date: December 23, 2026 • Developed by Eta Helix
                </p>

                <section className="space-y-2 text-gray-200 leading-relaxed">
                    <h2 className="text-xl font-semibold text-white">1. Information We Collect</h2>
                    <p>
                        LawExplorer may collect basic account information you provide during registration
                        (such as your name and phone number for OTP verification) as well as legal search
                        queries submitted to the AI Advocate assistant.
                    </p>
                </section>

                <section className="space-y-2 text-gray-200 leading-relaxed">
                    <h2 className="text-xl font-semibold text-white">2. How We Use Information</h2>
                    <p>
                        Your information is used solely to authenticate your account via Supabase, deliver
                        OTP verification messages, and generate AI-assisted legal and constitutional
                        information. We do not sell your personal data to third parties.
                    </p>
                </section>

                <section className="space-y-2 text-gray-200 leading-relaxed">
                    <h2 className="text-xl font-semibold text-white">3. Data Storage & Security</h2>
                    <p>
                        Account records are stored in Supabase. While Eta Helix applies standard security
                        practices to protect your information, please avoid submitting sensitive personal
                        case documents or confidential identifiers into public AI prompts.
                    </p>
                </section>

                <section className="space-y-2 text-gray-200 leading-relaxed">
                    <h2 className="text-xl font-semibold text-white">4. Contact</h2>
                    <p>
                        For privacy inquiries regarding LawExplorer, please contact{" "}
                        <span className="text-purple-300 font-semibold">Eta Helix</span>.
                    </p>
                </section>
            </main>

            <footer className="border-t border-[#2a1245] py-6 text-center text-sm text-gray-400">
                © 2026 Eta Helix. All rights reserved. •{" "}
                <Link href="/terms" className="text-purple-300 hover:underline">
                    Terms of Use
                </Link>
            </footer>
        </div>
    );
}
