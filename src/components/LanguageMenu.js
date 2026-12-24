import React, { useState, useRef, useEffect } from "react";
import { Check, ChevronDown, Globe, X } from "lucide-react";
import { LANGUAGES, useLanguage } from "@/context/LanguageContext";

const LanguageMenu = ({ compact = false }) => {
    const { lang, setLang, t } = useLanguage();
    const [open, setOpen] = useState(false);
    const menuRef = useRef(null);

    const active = LANGUAGES.find((item) => item.code === lang) || LANGUAGES[0];

    useEffect(() => {
        const handleOutside = (e) => {
            if (menuRef.current && !menuRef.current.contains(e.target)) {
                setOpen(false);
            }
        };
        document.addEventListener("mousedown", handleOutside);
        return () => document.removeEventListener("mousedown", handleOutside);
    }, []);

    const handleSelect = (code) => {
        setLang(code);
        setOpen(false);
    };

    return (
        <div ref={menuRef} className="relative z-30 shrink-0">
            <button
                type="button"
                aria-label={t.languageLabel}
                aria-haspopup="listbox"
                aria-expanded={open}
                onClick={() => setOpen((v) => !v)}
                className={`inline-flex items-center justify-center gap-1 sm:gap-2 rounded-full apple-glass-pill sm:bg-slate-950/88 sm:hover:bg-slate-900 sm:border-purple-300/35 text-white font-semibold transition whitespace-nowrap cursor-pointer active:scale-95 ${
                    compact
                        ? "h-9 px-2.5 sm:h-auto sm:min-h-[40px] sm:px-3 sm:py-1.5 sm:rounded-xl text-[11px] sm:text-xs"
                        : "min-h-[42px] px-3.5 py-2 text-xs sm:text-sm sm:rounded-xl"
                }`}
            >
                <Globe className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#E8C98A] shrink-0" />
                <span className="sm:hidden uppercase tracking-wide">
                    {active.code}
                </span>
                <span className="hidden sm:inline whitespace-nowrap">
                    {active.nativeLabel}
                </span>
                <ChevronDown
                    className={`hidden sm:block w-3.5 h-3.5 text-purple-200 transition-transform shrink-0 ${
                        open ? "rotate-180" : ""
                    }`}
                />
            </button>

            {open && (
                <>
                    {/* Desktop anchored dropdown */}
                    <ul
                        role="listbox"
                        aria-label={t.languageLabel}
                        className="hidden sm:block absolute right-0 mt-2 w-48 rounded-2xl border border-purple-300/30 bg-[#0d0520] shadow-2xl overflow-hidden py-1.5"
                    >
                        {LANGUAGES.map((item) => {
                            const selected = item.code === lang;
                            return (
                                <li
                                    key={item.code}
                                    role="option"
                                    aria-selected={selected}
                                >
                                    <button
                                        type="button"
                                        onClick={() => handleSelect(item.code)}
                                        className={`w-full text-left px-4 py-2.5 text-sm flex items-center justify-between transition cursor-pointer ${
                                            selected
                                                ? "bg-purple-900/70 text-amber-200 font-semibold"
                                                : "text-white hover:bg-purple-950/80 hover:text-amber-100"
                                        }`}
                                    >
                                        <span>{item.nativeLabel}</span>
                                        <span className="text-[11px] text-purple-300/80">
                                            {item.label}
                                        </span>
                                    </button>
                                </li>
                            );
                        })}
                    </ul>

                    {/* Mobile Apple iOS Bottom Sheet */}
                    <div
                        className="sm:hidden fixed inset-0 z-[70] bg-black/55 backdrop-blur-md flex items-end"
                        role="dialog"
                        aria-modal="true"
                        aria-label={t.languageLabel}
                        onClick={() => setOpen(false)}
                    >
                        <div
                            className="animate-sheet-up apple-glass-sheet w-full rounded-t-[32px] px-5 pt-2.5 pb-[calc(1.75rem+env(safe-area-inset-bottom))]"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div
                                className="w-9 h-[5px] rounded-full bg-white/30 mx-auto mb-4"
                                aria-hidden="true"
                            />
                            <div className="flex items-center justify-between mb-3 px-1">
                                <h2 className="text-[19px] font-bold tracking-[-0.02em] text-white">
                                    {t.languageLabel}
                                </h2>
                                <button
                                    type="button"
                                    onClick={() => setOpen(false)}
                                    aria-label="Close language picker"
                                    className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-white/[0.12] text-white/85 active:scale-95 transition cursor-pointer"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </div>

                            <ul
                                className="rounded-[22px] bg-white/[0.06] divide-y divide-white/[0.08] overflow-hidden"
                                role="listbox"
                            >
                                {LANGUAGES.map((item) => {
                                    const selected = item.code === lang;
                                    return (
                                        <li
                                            key={item.code}
                                            role="option"
                                            aria-selected={selected}
                                        >
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    handleSelect(item.code)
                                                }
                                                className={`w-full min-h-[52px] px-4 flex items-center justify-between transition cursor-pointer active:bg-white/[0.08] ${
                                                    selected
                                                        ? "text-[#E8C98A] font-semibold bg-white/[0.05]"
                                                        : "text-white"
                                                }`}
                                            >
                                                <div className="flex items-baseline gap-2.5">
                                                    <span className="text-[16px]">
                                                        {item.nativeLabel}
                                                    </span>
                                                    <span className="text-[12px] text-white/50 font-normal">
                                                        {item.label}
                                                    </span>
                                                </div>
                                                {selected && (
                                                    <Check className="w-4 h-4 text-[#E8C98A] shrink-0" />
                                                )}
                                            </button>
                                        </li>
                                    );
                                })}
                            </ul>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
};

export default LanguageMenu;
