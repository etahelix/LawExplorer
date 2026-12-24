import React from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import {
    BookOpen,
    Compass,
    FileText,
    History,
    Home,
    MessageSquareText,
    PhoneCall,
    Search,
    ShieldCheck,
} from "lucide-react";

export function openAppHelperSheet() {
    if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("lawexplorer:open-helper"));
    }
}

/**
 * Horizontally scrollable frosted pill navigation bar for mobile viewports (< lg).
 * Zero crowding — swipe smoothly left/right across all public destinations.
 */
export default function MobilePublicNav({ active = "home", onOpenSos }) {
    const router = useRouter();
    const pathname = router?.pathname || "/";

    const resolved =
        active ||
        (pathname.startsWith("/india")
            ? "india"
            : pathname.startsWith("/chat")
              ? "chat"
              : pathname.startsWith("/terms")
                ? "terms"
                : pathname.startsWith("/privacy")
                  ? "privacy"
                  : "home");

    const items = [
        { id: "home", label: "Home", href: "/", icon: Home },
        { id: "search", label: "Ask Law", href: "/chat", icon: Search },
        { id: "constitution", label: "Full PDF", href: "/constitution", icon: BookOpen },
        { id: "india", label: "India", href: "/india", icon: Compass },
        ...(onOpenSos
            ? [{ id: "sos", label: "SOS 112", onClick: onOpenSos, icon: PhoneCall, accent: true }]
            : []),
        {
            id: "guide",
            label: "Guide",
            onClick: openAppHelperSheet,
            icon: MessageSquareText,
        },
        { id: "terms", label: "Terms", href: "/terms", icon: FileText },
        { id: "privacy", label: "Privacy", href: "/privacy-policy", icon: ShieldCheck },
    ];

    return (
        <nav
            aria-label="Mobile scrollable navigation"
            className="lg:hidden relative z-30 w-full print:hidden"
        >
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar touch-scroll snap-x snap-mandatory px-4 py-2.5">
                {items.map((item) => {
                    const Icon = item.icon;
                    const isActive =
                        item.id === resolved ||
                        (item.id === "search" && resolved === "chat");

                    const className = `snap-start shrink-0 inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full text-[13px] font-semibold whitespace-nowrap transition active:scale-95 cursor-pointer ${
                        isActive
                            ? "apple-cta-gold text-[#110b19]"
                            : item.accent
                              ? "apple-glass-pill text-[#F4DDA8]"
                              : "apple-glass-pill text-white/85"
                    }`;

                    if (item.onClick) {
                        return (
                            <button
                                key={item.id}
                                type="button"
                                onClick={item.onClick}
                                className={className}
                            >
                                <Icon className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                                <span>{item.label}</span>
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
                            <Icon className="w-3.5 h-3.5 shrink-0" strokeWidth={isActive ? 2.3 : 1.9} />
                            <span>{item.label}</span>
                        </Link>
                    );
                })}
            </div>
        </nav>
    );
}

/**
 * Horizontally scrollable workspace nav bar for mobile /chat (< lg).
 * Replaces the double-stacked bottom dock so the screen stays open and airy.
 */
export function MobileChatNav({
    activeTab,
    onSelectTab,
    onOpenSos,
    quickTopics = [],
    onQuickTopic,
}) {
    const tabs = [
        {
            id: "search",
            label: "Ask Law",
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
            label: "History & Saved",
            icon: History,
            active: activeTab === "saved",
            onClick: () => onSelectTab("saved"),
        },
    ];

    return (
        <nav
            aria-label="NyayaPath workspace navigation"
            className="lg:hidden sticky top-14 z-20 w-full bg-[#070410]/78 backdrop-blur-2xl border-b border-white/[0.08] print:hidden"
        >
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar touch-scroll snap-x snap-mandatory px-4 py-2.5">
                {tabs.map((tab) => {
                    const Icon = tab.icon;
                    return (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={tab.onClick}
                            aria-current={tab.active ? "page" : undefined}
                            className={`snap-start shrink-0 inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full text-[13px] font-semibold whitespace-nowrap transition active:scale-95 cursor-pointer ${
                                tab.active
                                    ? "apple-cta-gold text-[#110b19]"
                                    : "apple-glass-pill text-white/85"
                            }`}
                        >
                            <Icon className="w-3.5 h-3.5 shrink-0" strokeWidth={tab.active ? 2.3 : 1.9} />
                            <span>{tab.label}</span>
                        </button>
                    );
                })}

                <span aria-hidden="true" className="w-px h-5 bg-white/15 shrink-0 mx-0.5" />

                <Link
                    href="/constitution"
                    className="snap-start shrink-0 inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full text-[13px] font-semibold whitespace-nowrap apple-glass-pill text-[#F4DDA8] active:scale-95 transition"
                >
                    <FileText className="w-3.5 h-3.5 shrink-0" />
                    <span>Full PDF</span>
                </Link>

                <Link
                    href="/india"
                    className="snap-start shrink-0 inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full text-[13px] font-semibold whitespace-nowrap apple-glass-pill text-white/85 active:scale-95 transition"
                >
                    <Compass className="w-3.5 h-3.5 shrink-0 text-[#F4DDA8]" />
                    <span>India</span>
                </Link>

                {onOpenSos && (
                    <button
                        type="button"
                        onClick={onOpenSos}
                        className="snap-start shrink-0 inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full text-[13px] font-semibold whitespace-nowrap apple-glass-pill text-[#F4DDA8] active:scale-95 transition cursor-pointer"
                    >
                        <PhoneCall className="w-3.5 h-3.5 shrink-0" />
                        <span>SOS 112</span>
                    </button>
                )}

                {quickTopics.map((topic) => (
                    <button
                        key={topic.label}
                        type="button"
                        onClick={() => onQuickTopic?.(topic.query)}
                        className="snap-start shrink-0 inline-flex items-center h-9 px-3.5 rounded-full text-[13px] font-medium whitespace-nowrap bg-white/[0.06] border border-white/[0.1] text-white/80 active:bg-white/15 active:scale-95 transition cursor-pointer"
                    >
                        {topic.label}
                    </button>
                ))}
            </div>
        </nav>
    );
}
