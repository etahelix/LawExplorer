import React from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import {
    BookOpen,
    Compass,
    Database,
    History,
    Home,
    MessageSquareText,
    Search,
} from "lucide-react";

export function openAppHelperSheet() {
    if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("lawexplorer:open-helper"));
    }
}

/**
 * Floating rounded pill dock for mobile viewports (< lg) on public pages.
 * Obsidian frosted glass surface with champagne-gold active indicator.
 */
export default function MobilePublicNav({ active = "home" }) {
    const router = useRouter();
    const pathname = router?.pathname || "/";

    const resolved =
        active ||
        (pathname.startsWith("/india")
            ? "india"
            : pathname.startsWith("/chat")
              ? "chat"
              : "home");

    const items = [
        { id: "home", label: "Home", href: "/", icon: Home },
        { id: "india", label: "India", href: "/india", icon: Compass },
        { id: "search", label: "Laws", href: "/chat", icon: Search },
        {
            id: "guide",
            label: "Guide",
            onClick: openAppHelperSheet,
            icon: MessageSquareText,
        },
    ];

    return (
        <nav
            aria-label="Mobile navigation"
            className="lg:hidden fixed inset-x-0 bottom-0 z-40 px-3 pb-[calc(0.55rem+env(safe-area-inset-bottom))] pointer-events-none print:hidden"
        >
            <div className="pointer-events-auto max-w-md mx-auto grid grid-cols-4 h-[62px] px-1.5 rounded-2xl border border-white/15 bg-[#0e071d]/92 backdrop-blur-2xl shadow-[0_12px_40px_rgba(0,0,0,0.72)]">
                {items.map((item) => {
                    const Icon = item.icon;
                    const isActive =
                        item.id === resolved ||
                        (item.id === "search" && resolved === "chat");

                    const className = `relative flex flex-col items-center justify-center gap-1 min-h-[48px] rounded-xl transition-all cursor-pointer ${
                        isActive
                            ? "text-[#E8C98A]"
                            : "text-white/55 active:text-white active:bg-white/[0.06]"
                    }`;

                    const inner = (
                        <>
                            {isActive && (
                                <span
                                    aria-hidden="true"
                                    className="absolute top-1.5 w-5 h-[2.5px] rounded-full bg-[#E8C98A]"
                                />
                            )}
                            <Icon
                                className="w-[19px] h-[19px] mt-0.5"
                                strokeWidth={isActive ? 2.3 : 1.75}
                            />
                            <span className="text-[10.5px] font-semibold leading-none tracking-[0.01em]">
                                {item.label}
                            </span>
                        </>
                    );

                    if (item.onClick) {
                        return (
                            <button
                                key={item.id}
                                type="button"
                                onClick={item.onClick}
                                className={className}
                            >
                                {inner}
                            </button>
                        );
                    }

                    return (
                        <Link
                            key={item.id}
                            href={item.href}
                            className={className}
                            aria-current={isActive ? "page" : undefined}
                        >
                            {inner}
                        </Link>
                    );
                })}
            </div>
        </nav>
    );
}

/**
 * Floating rounded pill dock for the authenticated mobile workspace (< lg).
 */
export function MobileChatNav({ activeTab, onSelectTab }) {
    const tabs = [
        {
            id: "search",
            label: "Ask",
            icon: Search,
            active: activeTab === "search",
            onClick: () => onSelectTab("search"),
        },
        {
            id: "constitution",
            label: "Articles",
            icon: BookOpen,
            active: activeTab === "constitution",
            onClick: () => onSelectTab("constitution"),
        },
        {
            id: "saved",
            label: "History",
            icon: History,
            active: activeTab === "saved",
            onClick: () => onSelectTab("saved"),
        },
    ];

    return (
        <nav
            aria-label="LawExplorer workspace navigation"
            className="lg:hidden fixed inset-x-0 bottom-0 z-40 px-3 pb-[calc(0.55rem+env(safe-area-inset-bottom))] pointer-events-none print:hidden"
        >
            <div className="pointer-events-auto max-w-sm mx-auto grid grid-cols-3 h-[60px] px-1.5 rounded-2xl border border-white/15 bg-[#0e071d]/92 backdrop-blur-2xl shadow-[0_12px_40px_rgba(0,0,0,0.72)]">
                {tabs.map((tab) => {
                    const Icon = tab.icon;
                    return (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={tab.onClick}
                            aria-current={tab.active ? "page" : undefined}
                            className={`relative flex flex-col items-center justify-center gap-1 min-h-[48px] rounded-xl transition-all cursor-pointer ${
                                tab.active
                                    ? "text-[#E8C98A]"
                                    : "text-white/55 active:text-white active:bg-white/[0.06]"
                            }`}
                        >
                            {tab.active && (
                                <span
                                    aria-hidden="true"
                                    className="absolute top-1.5 w-5 h-[2.5px] rounded-full bg-[#E8C98A]"
                                />
                            )}
                            <Icon
                                className="w-[19px] h-[19px] mt-0.5"
                                strokeWidth={tab.active ? 2.3 : 1.75}
                            />
                            <span className="text-[11px] font-semibold leading-none tracking-[0.01em] whitespace-nowrap">
                                {tab.label}
                            </span>
                        </button>
                    );
                })}
            </div>
        </nav>
    );
}
