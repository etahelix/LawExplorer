import React from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/router";
import { LogOut } from "lucide-react";
import logo from "../assets/logo_white.svg";
import { useLanguage } from "@/context/LanguageContext";
import LanguageMenu from "@/components/LanguageMenu";

const NAV_ITEMS = [
    { id: "home", label: "Home", href: "/" },
    { id: "chat", label: "Ask Law", href: "/chat" },
    { id: "constitution", label: "Constitution PDF", href: "/constitution" },
    { id: "india", label: "India", href: "/india" },
];

/**
 * Single unified, clean, horizontally-scrollable Top Navbar across all screens.
 * Removes duplicate bottom bars and unwanted action clutter.
 */
export default function Navbar({
    active,
    onSignOut,
    overlay = false,
}) {
    const router = useRouter();
    const { t } = useLanguage();
    const pathname = router?.pathname || "/";

    const resolvedActive =
        active ||
        (pathname === "/"
            ? "home"
            : pathname.startsWith("/chat")
              ? "chat"
              : pathname.startsWith("/constitution")
                ? "constitution"
                : pathname.startsWith("/india")
                  ? "india"
                  : "");

    return (
        <header
            className={`sticky top-0 z-30 w-full border-b border-white/[0.08] print:hidden ${
                overlay
                    ? "bg-[#05020C]/68 backdrop-blur-2xl"
                    : "bg-[#070410]/88 backdrop-blur-2xl"
            }`}
        >
            <div className="max-w-7xl mx-auto fluid-px h-14 sm:h-16 flex items-center justify-between gap-3">
                {/* Brand */}
                <Link
                    href="/"
                    className="flex items-center gap-2 min-w-0 shrink-0 group"
                >
                    <Image
                        src={logo}
                        alt="NyayaPath logo"
                        className="h-7 w-7 sm:h-8 sm:w-8 shrink-0 transition-transform duration-300 group-hover:scale-105"
                    />
                    <span className="brand-title-fancy text-[clamp(0.95rem,3.6vw,1.35rem)] whitespace-nowrap">
                        {t.brand}
                    </span>
                </Link>

                {/* Desktop Primary Navigation */}
                <nav
                    aria-label="Primary navigation"
                    className="hidden md:flex items-center gap-1"
                >
                    {NAV_ITEMS.map((item) => {
                        const isActive = resolvedActive === item.id;
                        return (
                            <Link
                                key={item.id}
                                href={item.href}
                                aria-current={isActive ? "page" : undefined}
                                className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition ${
                                    isActive
                                        ? "text-[#110b19] apple-cta-gold font-bold"
                                        : "text-white/80 hover:text-[#F4DDA8] hover:bg-white/[0.06]"
                                }`}
                            >
                                {item.label}
                            </Link>
                        );
                    })}
                </nav>

                {/* Right Controls: Language + optional Sign Out */}
                <div className="flex items-center gap-2 shrink-0">
                    <LanguageMenu compact />
                    {onSignOut && (
                        <button
                            type="button"
                            onClick={onSignOut}
                            aria-label="Sign out"
                            className="apple-glass-pill inline-flex items-center gap-1.5 h-9 px-3 rounded-full text-xs font-medium text-white/85 hover:text-white active:scale-95 transition whitespace-nowrap cursor-pointer shrink-0"
                        >
                            <LogOut className="w-3.5 h-3.5 shrink-0" />
                            <span className="hidden sm:inline">Sign Out</span>
                        </button>
                    )}
                </div>
            </div>

            {/* Mobile Horizontally Scrollable Single Navigation Row */}
            <nav
                aria-label="Mobile navigation"
                className="md:hidden border-t border-white/[0.06] overflow-x-auto no-scrollbar touch-scroll"
            >
                <div className="flex items-center gap-1.5 fluid-px py-2 w-max min-w-full">
                    {NAV_ITEMS.map((item) => {
                        const isActive = resolvedActive === item.id;
                        return (
                            <Link
                                key={item.id}
                                href={item.href}
                                aria-current={isActive ? "page" : undefined}
                                className={`shrink-0 px-3.5 h-8 inline-flex items-center rounded-full text-[13px] font-semibold whitespace-nowrap transition active:scale-95 ${
                                    isActive
                                        ? "apple-cta-gold text-[#110b19]"
                                        : "text-white/82 bg-white/[0.06] border border-white/[0.1]"
                                }`}
                            >
                                {item.label}
                            </Link>
                        );
                    })}
                </div>
            </nav>
        </header>
    );
}
