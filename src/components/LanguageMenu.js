import React, { useState, useRef, useEffect } from "react";
import { ChevronDown, Globe } from "lucide-react";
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

    return (
        <div ref={menuRef} className="relative z-30">
            <button
                type="button"
                aria-label={t.languageLabel}
                aria-haspopup="listbox"
                aria-expanded={open}
                onClick={() => setOpen((v) => !v)}
                className={`inline-flex items-center gap-2 rounded-lg border border-purple-300/40 bg-slate-950/90 hover:bg-slate-900 text-white font-medium transition whitespace-nowrap shadow-md cursor-pointer ${
                    compact ? "px-3 py-1.5 text-xs" : "px-3.5 py-2 text-xs sm:text-sm"
                }`}
            >
                <Globe className="w-4 h-4 text-amber-300 shrink-0" />
                <span>{active.nativeLabel}</span>
                <ChevronDown
                    className={`w-3.5 h-3.5 text-purple-200 transition-transform ${
                        open ? "rotate-180" : ""
                    }`}
                />
            </button>

            {open && (
                <ul
                    role="listbox"
                    aria-label={t.languageLabel}
                    className="absolute right-0 mt-2 w-44 rounded-xl border border-purple-300/35 bg-slate-950 shadow-2xl overflow-hidden py-1"
                >
                    {LANGUAGES.map((item) => {
                        const selected = item.code === lang;
                        return (
                            <li key={item.code} role="option" aria-selected={selected}>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setLang(item.code);
                                        setOpen(false);
                                    }}
                                    className={`w-full text-left px-3.5 py-2 text-xs sm:text-sm flex items-center justify-between transition cursor-pointer ${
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
            )}
        </div>
    );
};

export default LanguageMenu;
