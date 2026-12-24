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
        <div ref={menuRef} className="relative z-30">
            <button
                type="button"
                aria-label={t.languageLabel}
                aria-haspopup="listbox"
                aria-expanded={open}
                onClick={() => setOpen((v) => !v)}
                className={`inline-flex items-center gap-1.5 sm:gap-2 rounded-xl border border-purple-300/35 bg-slate-950/88 hover:bg-slate-900 text-white font-medium transition whitespace-nowrap shadow-md cursor-pointer ${
                    compact
                        ? "min-h-[40px] px-2.5 sm:px-3 py-1.5 text-xs"
                        : "min-h-[44px] px-3.5 py-2 text-xs sm:text-sm"
                }`}
            >
                <Globe className="w-4 h-4 text-amber-300 shrink-0" />
                <span className="max-w-[74px] sm:max-w-none truncate">
                    {active.nativeLabel}
                </span>
                <ChevronDown
                    className={`w-3.5 h-3.5 text-purple-200 transition-transform shrink-0 ${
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

                    {/* Mobile Native Bottom Sheet */}
                    <div
                        className="sm:hidden fixed inset-0 z-[70] bg-black/65 backdrop-blur-sm flex items-end"
                        role="dialog"
                        aria-modal="true"
                        aria-label={t.languageLabel}
                        onClick={() => setOpen(false)}
                    >
                        <div
                            className="animate-sheet-up w-full rounded-t-[28px] bg-[#0e0620] border-t border-purple-300/25 px-5 pt-3 pb-[calc(1.5rem+env(safe-area-inset-bottom))] shadow-2xl"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div
                                className="w-10 h-1 rounded-full bg-white/25 mx-auto mb-4"
                                aria-hidden="true"
                            />
                            <div className="flex items-center justify-between mb-3">
                                <h2 className="font-editorial text-xl font-bold text-white">
                                    {t.languageLabel}
                                </h2>
                                <button
                                    type="button"
                                    onClick={() => setOpen(false)}
                                    aria-label="Close language picker"
                                    className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-white/5 text-purple-100 cursor-pointer"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </div>

                            <ul className="divide-y divide-white/10" role="listbox">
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
                                                className={`w-full min-h-[50px] px-2 flex items-center justify-between transition cursor-pointer ${
                                                    selected
                                                        ? "text-amber-200 font-semibold"
                                                        : "text-white active:bg-white/5"
                                                }`}
                                            >
                                                <div className="flex items-baseline gap-3">
                                                    <span className="text-base">
                                                        {item.nativeLabel}
                                                    </span>
                                                    <span className="text-xs text-purple-200/70 font-normal">
                                                        {item.label}
                                                    </span>
                                                </div>
                                                {selected && (
                                                    <Check className="w-4 h-4 text-amber-300 shrink-0" />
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
