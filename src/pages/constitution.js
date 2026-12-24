import React, { useEffect, useState } from "react";
import Head from "next/head";
import { useRouter } from "next/router";
import { BookOpen, Download } from "lucide-react";
import Navbar from "@/components/Navbar";
import { useLanguage } from "@/context/LanguageContext";

const CONSTITUTION_PDF_URL =
    "/assets/aistudio/c9fe9c9b6840524844316f74bb1c556c_4c8e9368.pdf";

const QUICK_PARTS = [
    { label: "Preamble (p. 1)", page: 1 },
    { label: "Union & Territory (p. 33)", page: 33 },
    { label: "Citizenship (p. 35)", page: 35 },
    { label: "Fundamental Rights — Art. 12–35 (p. 37)", page: 37 },
    { label: "Directive Principles — Art. 36–51 (p. 56)", page: 56 },
    { label: "Fundamental Duties — Art. 51A (p. 62)", page: 62 },
    { label: "Union & Parliament (p. 63)", page: 63 },
    { label: "Supreme Court — Art. 124 (p. 98)", page: 98 },
    { label: "High Courts — Art. 214–231 (p. 139)", page: 139 },
    { label: "Emergency Provisions (p. 222)", page: 222 },
    { label: "Amendments — Art. 368 (p. 237)", page: 237 },
];

export default function ConstitutionPdfPage() {
    const router = useRouter();
    const { t } = useLanguage();
    const [activePage, setActivePage] = useState(1);

    useEffect(() => {
        if (!router.isReady) return;
        const parsed = Number(router.query.page);
        if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 402) {
            setActivePage(Math.floor(parsed));
        }
    }, [router.isReady, router.query.page]);

    const pdfFrameSrc = `${CONSTITUTION_PDF_URL}#page=${activePage}&view=FitH`;

    return (
        <div className="min-h-[100dvh] flex flex-col bg-[#05020C] text-white overflow-x-hidden">
            <Head>
                <title>Constitution of India (Complete PDF) · {t.brand}</title>
                <meta
                    name="description"
                    content="Read and download the complete 402-page Constitution of India PDF (As on 1st May, 2026 — Official Government of India Diglot Edition)."
                />
            </Head>

            <Navbar active="constitution" />

            <main className="flex-1 flex flex-col max-w-7xl w-full mx-auto fluid-px py-4 sm:py-5 gap-3.5">
                {/* Clean PDF Toolbar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0">
                        <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#F4DDA8]">
                            <BookOpen className="w-3.5 h-3.5 shrink-0" />
                            <span>Official 402-Page Edition · May 2026 · Page {activePage}</span>
                        </div>
                        <h1 className="font-editorial text-[clamp(1.25rem,3.4vw,1.85rem)] font-bold text-white leading-tight mt-0.5">
                            The Constitution of India
                        </h1>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                        <label htmlFor="chapter-jump" className="sr-only">
                            Jump to chapter
                        </label>
                        <select
                            id="chapter-jump"
                            value={activePage}
                            onChange={(e) => setActivePage(Number(e.target.value) || 1)}
                            className="h-10 px-3.5 rounded-full bg-[#120b24] border border-white/15 text-xs sm:text-sm text-white focus:outline-none focus:border-[#E8C98A] cursor-pointer"
                        >
                            {!QUICK_PARTS.some((p) => p.page === activePage) && (
                                <option value={activePage}>
                                    Current — Page {activePage}
                                </option>
                            )}
                            {QUICK_PARTS.map((part) => (
                                <option key={part.page} value={part.page}>
                                    {part.label}
                                </option>
                            ))}
                        </select>

                        <a
                            href={CONSTITUTION_PDF_URL}
                            download="Constitution_of_India_2026.pdf"
                            className="apple-cta-gold inline-flex items-center gap-1.5 h-10 px-5 rounded-full text-xs sm:text-sm font-bold text-[#110b19] active:scale-95 transition whitespace-nowrap"
                        >
                            <Download className="w-4 h-4 shrink-0" />
                            <span>Download PDF</span>
                        </a>
                    </div>
                </div>

                {/* Embedded Full PDF Reader */}
                <section className="flex-1 flex flex-col rounded-2xl overflow-hidden border border-white/15 bg-[#0e0a16] shadow-2xl min-h-[70dvh]">
                    <iframe
                        key={pdfFrameSrc}
                        src={pdfFrameSrc}
                        title="The Constitution of India Complete PDF"
                        className="w-full flex-1 min-h-[70dvh] h-[calc(100dvh-11.5rem)] bg-white"
                    />
                </section>
            </main>
        </div>
    );
}
