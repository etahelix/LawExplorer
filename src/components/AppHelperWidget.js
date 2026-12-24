import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/router";
import { onAuthStateChanged } from "firebase/auth";
import { Compass, Loader2, Send, Trash2, X } from "lucide-react";
import logo from "../assets/logo_white.svg";
import { useLanguage } from "@/context/LanguageContext";
import {
    auth,
    listHelperMessagesFromFirestore,
    saveHelperMessageToFirestore,
    clearHelperMessagesFromFirestore,
} from "@/lib/firebase";

const STARTER_QUESTIONS = [
    "What can LawExplorer do?",
    "How do I sign in and search laws?",
    "How is my data kept private?",
    "Which languages are supported?",
    "Where is the Beauty of India page?",
];

const INITIAL_GREETING = {
    id: "greeting",
    role: "model",
    text: "Hello! I am the LawExplorer Guide. Ask me anything about what this app can do, how to sign in and search laws, your private data vault, supported languages, or the Beauty of India gallery.",
};

const HELPER_STORAGE_KEY = "lawexplorer_helper_messages";

function readLocalHelperMessages() {
    if (typeof window === "undefined") return [];
    try {
        const raw = window.localStorage.getItem(HELPER_STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

function writeLocalHelperMessages(items) {
    if (typeof window === "undefined") return;
    try {
        const userTurns = (items || []).filter((m) => m.id !== "greeting").slice(-40);
        window.localStorage.setItem(HELPER_STORAGE_KEY, JSON.stringify(userTurns));
    } catch {
        // Ignore storage quota errors
    }
}

const AppHelperWidget = () => {
    const router = useRouter();
    const { lang } = useLanguage();
    const isChatPage = router?.pathname === "/chat";
    const [open, setOpen] = useState(false);
    const [input, setInput] = useState("");
    const [messages, setMessages] = useState([INITIAL_GREETING]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [firebaseUid, setFirebaseUid] = useState(null);
    const endRef = useRef(null);

    useEffect(() => {
        const localSaved = readLocalHelperMessages();
        if (localSaved.length > 0) {
            setMessages([INITIAL_GREETING, ...localSaved]);
        }

        const unsub = onAuthStateChanged(auth, async (fbUser) => {
            if (!fbUser?.uid) {
                setFirebaseUid(null);
                return;
            }
            setFirebaseUid(fbUser.uid);
            try {
                const remote = await listHelperMessagesFromFirestore();
                if (Array.isArray(remote) && remote.length > 0) {
                    setMessages([INITIAL_GREETING, ...remote]);
                    writeLocalHelperMessages(remote);
                }
            } catch {
                // Keep local helper messages if Firestore list fails
            }
        });

        const handleOpenEvent = () => setOpen(true);
        window.addEventListener("lawexplorer:open-helper", handleOpenEvent);

        return () => {
            unsub();
            window.removeEventListener("lawexplorer:open-helper", handleOpenEvent);
        };
    }, []);

    useEffect(() => {
        if (open) {
            endRef.current?.scrollIntoView({ behavior: "smooth" });
        }
    }, [messages, open, loading]);

    const sendQuestion = async (rawText) => {
        const clean = String(rawText || input).trim();
        if (!clean || loading) return;

        setError("");
        setInput("");
        const priorHistory = messages.slice(1).slice(-8);
        const userMsg = {
            id: `hm_u_${Date.now()}`,
            role: "user",
            text: clean,
            lang,
        };

        setMessages((prev) => {
            const next = [...prev, userMsg];
            writeLocalHelperMessages(next);
            return next;
        });

        if (auth.currentUser) {
            saveHelperMessageToFirestore(userMsg).catch(() => null);
        }

        setLoading(true);

        try {
            const res = await fetch("/api/app-helper", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    message: clean,
                    lang,
                    history: priorHistory,
                }),
            });

            const rawTextBody = await res.text();
            let data = null;
            try {
                data = rawTextBody ? JSON.parse(rawTextBody) : null;
            } catch {
                throw new Error(
                    res.status >= 500
                        ? "The server is restarting or unavailable right now. Please try again in a few seconds."
                        : "Received an unexpected response from the helper endpoint.",
                );
            }

            if (!res.ok || !data?.success) {
                throw new Error(
                    data?.message || "Could not get a response from the helper.",
                );
            }

            const modelMsg = {
                id: `hm_m_${Date.now()}`,
                role: "model",
                text: data.reply,
                lang,
            };

            setMessages((prev) => {
                const next = [...prev, modelMsg];
                writeLocalHelperMessages(next);
                return next;
            });

            if (auth.currentUser) {
                saveHelperMessageToFirestore(modelMsg).catch(() => null);
            }
        } catch (err) {
            setError(
                err?.message || "Could not reach the Gemini app helper.",
            );
        } finally {
            setLoading(false);
        }
    };

    const handleClearChat = async () => {
        const idsToDelete = messages
            .filter((m) => m.id && m.id !== "greeting")
            .map((m) => m.id);
        setMessages([INITIAL_GREETING]);
        writeLocalHelperMessages([]);
        if (auth.currentUser && idsToDelete.length > 0) {
            clearHelperMessagesFromFirestore(idsToDelete).catch(() => null);
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        sendQuestion(input);
    };

    return (
        <>
            {/* Desktop Floating Trigger (mobile uses bottom nav Guide tab so screen stays clean!) */}
            {!open && (
                !isChatPage && (
                <button
                    type="button"
                    onClick={() => setOpen(true)}
                    aria-label="Open LawExplorer Helper"
                    title="LawExplorer Guide"
                    className="hidden lg:inline-flex fixed bottom-[5.25rem] right-6 z-40 items-center justify-center w-12 h-12 rounded-full bg-slate-950/92 hover:bg-purple-900/95 text-white shadow-2xl border border-amber-200/45 backdrop-blur-md transition-transform duration-200 hover:scale-105 cursor-pointer print:hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 p-2"
                >
                    <Image
                        src={logo}
                        alt="LawExplorer Guide logo"
                        className="w-full h-full object-contain"
                    />
                </button>
                )
            )}

            {/* Helper Bottom Sheet (Mobile) / Drawer (Desktop) */}
            {open && (
                <div
                    className="fixed inset-0 z-[65] lg:inset-auto lg:bottom-5 lg:right-6 lg:w-[390px] lg:h-[560px] flex items-end lg:items-stretch bg-black/60 lg:bg-transparent backdrop-blur-sm lg:backdrop-blur-none print:hidden"
                    onClick={() => setOpen(false)}
                >
                    <div
                        className="animate-sheet-up w-full h-[88dvh] lg:h-full max-h-[90dvh] flex flex-col rounded-t-[28px] lg:rounded-2xl bg-[#0a0418] border-t lg:border border-purple-300/30 shadow-2xl overflow-hidden"
                        role="dialog"
                        aria-modal="true"
                        aria-label="LawExplorer App Helper"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Drag Handle (mobile only) */}
                        <div className="lg:hidden bg-[#120726] pt-2.5 flex justify-center shrink-0">
                            <span
                                className="w-10 h-1 rounded-full bg-white/25"
                                aria-hidden="true"
                            />
                        </div>

                        {/* Header */}
                        <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-white/10 bg-[#120726] shrink-0">
                            <div className="flex items-center gap-2.5 min-w-0">
                                <Image
                                    src={logo}
                                    alt="LawExplorer logo"
                                    className="w-7 h-7 shrink-0"
                                />
                                <div className="min-w-0">
                                    <div className="text-sm font-semibold text-white truncate">
                                        LawExplorer Guide
                                    </div>
                                    <div className="text-[11px] text-purple-200/80 truncate">
                                        {firebaseUid
                                            ? "Synced to Firebase"
                                            : "Ask anything about this app"}
                                    </div>
                                </div>
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                                <Link
                                    href="/india"
                                    onClick={() => setOpen(false)}
                                    className="inline-flex items-center gap-1 px-2.5 min-h-[38px] rounded-xl text-[11px] font-medium text-amber-200 hover:bg-white/10 transition whitespace-nowrap"
                                >
                                    <Compass className="w-3.5 h-3.5" />
                                    India
                                </Link>
                                {messages.length > 1 && (
                                    <button
                                        type="button"
                                        onClick={handleClearChat}
                                        aria-label="Clear helper chat"
                                        title="Clear saved chat"
                                        className="inline-flex items-center justify-center w-10 h-10 rounded-xl text-purple-200 hover:text-red-300 hover:bg-white/10 transition cursor-pointer"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                )}
                                <button
                                    type="button"
                                    onClick={() => setOpen(false)}
                                    aria-label="Close App Helper"
                                    className="inline-flex items-center justify-center w-10 h-10 rounded-xl text-purple-200 hover:text-white hover:bg-white/10 transition cursor-pointer"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </div>
                        </div>

                        {/* Message Thread */}
                        <div className="flex-1 overflow-y-auto touch-scroll px-4 py-4 space-y-3 bg-[#0a0418]">
                            {messages.map((msg, idx) => (
                                <div
                                    key={msg.id || idx}
                                    className={`flex ${
                                        msg.role === "user"
                                            ? "justify-end"
                                            : "justify-start"
                                    }`}
                                >
                                    <div
                                        className={`max-w-[86%] rounded-2xl px-3.5 py-2.5 text-[14px] lg:text-[13px] leading-relaxed whitespace-pre-wrap break-words ${
                                            msg.role === "user"
                                                ? "bg-purple-700 text-white rounded-br-sm"
                                                : "bg-[#160a2e] text-purple-50 border border-purple-300/15 rounded-bl-sm"
                                        }`}
                                    >
                                        {msg.text}
                                    </div>
                                </div>
                            ))}

                            {loading && (
                                <div className="flex justify-start">
                                    <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-sm px-3.5 py-2.5 text-xs text-purple-200 bg-[#160a2e] border border-purple-300/15">
                                        <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-300" />
                                        Thinking...
                                    </div>
                                </div>
                            )}

                            {error && (
                                <div className="rounded-xl bg-red-950/70 border border-red-400/40 px-3 py-2 text-xs text-red-100">
                                    {error}
                                </div>
                            )}

                            {messages.length <= 2 && !loading && (
                                <div className="pt-2 flex flex-col gap-2">
                                    <div className="text-[11px] text-purple-300/70 px-0.5">
                                        Quick questions
                                    </div>
                                    <div className="flex flex-col gap-1.5 lg:flex-row lg:flex-wrap">
                                        {STARTER_QUESTIONS.map((q) => (
                                            <button
                                                key={q}
                                                type="button"
                                                onClick={() => sendQuestion(q)}
                                                className="text-left text-xs text-purple-100 bg-white/5 active:bg-purple-900/60 hover:bg-purple-900/50 border border-purple-300/20 rounded-xl px-3.5 py-2.5 lg:px-2.5 lg:py-1.5 transition cursor-pointer"
                                            >
                                                {q}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}

                            <div ref={endRef} />
                        </div>

                        {/* Input Row */}
                        <form
                            onSubmit={handleSubmit}
                            className="p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] lg:pb-3 border-t border-white/10 bg-[#120726] flex items-center gap-2 shrink-0"
                        >
                            <input
                                type="text"
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                placeholder="Ask about features, login, privacy..."
                                className="flex-1 min-w-0 min-h-[46px] bg-slate-950 border border-purple-300/25 focus:border-amber-300 rounded-xl px-3.5 py-2.5 text-base lg:text-sm text-white placeholder:text-purple-200/45 focus:outline-none"
                                disabled={loading}
                            />
                            <button
                                type="submit"
                                disabled={loading || !input.trim()}
                                aria-label="Send question"
                                className="inline-flex items-center justify-center w-12 h-12 lg:w-10 lg:h-10 rounded-xl bg-purple-700 hover:bg-purple-600 disabled:opacity-45 text-white shrink-0 transition cursor-pointer"
                            >
                                <Send className="w-4 h-4" />
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </>
    );
};

export default AppHelperWidget;
