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
 * Floating Apple Liquid Glass capsule tab bar for mobile public pages (< lg).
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
            className="lg:hidden fixed inset-x-0 bottom-0 z-40 px-4 pb-[calc(0.65rem+env(safe-area-inset-bottom))] pointer-events-none print:hidden"
        >
            <div className="pointer-events-auto apple-glass max-w-[380px] mx-auto grid grid-cols-4 h-[62px] p-1.5 rounded-full">
                {items.map((item) => {
                    const Icon = item.icon;
                    const isActive =
                        item.id === resolved ||
                        (item.id === "search" && resolved === "chat");

                    const className = `relative flex flex-col items-center justify-center gap-0.5 rounded-full transition-all duration-200 cursor-pointer active:scale-95 ${
                        isActive
                            ? "bg-white/[0.14] text-[#F4DDA8] shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]"
                            : "text-white/60 active:text-white"
                    }`;

                    const inner = (
                        <>
                            <Icon
                                className="w-[19px] h-[19px]"
                                strokeWidth={isActive ? 2.25 : 1.7}
                            />
                            <span className="text-[10px] font-semibold leading-none tracking-[-0.01em]">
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
 * Floating Apple Liquid Glass capsule tab bar for authenticated mobile workspace (< lg).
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
            className="lg:hidden fixed inset-x-0 bottom-0 z-40 px-4 pb-[calc(0.65rem+env(safe-area-inset-bottom))] pointer-events-none print:hidden"
        >
            <div className="pointer-events-auto apple-glass max-w-[330px] mx-auto grid grid-cols-3 h-[60px] p-1.5 rounded-full">
                {tabs.map((tab) => {
                    const Icon = tab.icon;
                    return (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={tab.onClick}
                            aria-current={tab.active ? "page" : undefined}
                            className={`relative flex flex-col items-center justify-center gap-0.5 rounded-full transition-all duration-200 cursor-pointer active:scale-95 ${
                                tab.active
                                    ? "bg-white/[0.14] text-[#F4DDA8] shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]"
                                    : "text-white/60 active:text-white"
                            }`}
                        >
                            <Icon
                                className="w-[19px] h-[19px]"
                                strokeWidth={tab.active ? 2.25 : 1.7}
                            />
                            <span className="text-[10.5px] font-semibold leading-none tracking-[-0.01em] whitespace-nowrap">
                                {tab.label}
                            </span>
                        </button>
                    );
                })}
            </div>
        </nav>
    );
}

