import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { Compass, Loader2, Send, X } from "lucide-react";
import logo from "../assets/logo_white.svg";
import { useLanguage } from "@/context/LanguageContext";

const STARTER_QUESTIONS = [
    "What can LawExplorer do?",
    "How do I sign in and search laws?",
    "How is my data kept private?",
    "Which languages are supported?",
    "Where is the Beauty of India page?",
];

const INITIAL_GREETING = {
    role: "model",
    text: "Hello! I am the LawExplorer Guide. Ask me anything about what this app can do, how to sign in and search laws, your private data vault, supported languages, or the Beauty of India gallery.",
};

const AppHelperWidget = () => {
    const { lang } = useLanguage();
    const [open, setOpen] = useState(false);
    const [input, setInput] = useState("");
    const [messages, setMessages] = useState([INITIAL_GREETING]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const endRef = useRef(null);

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
        // Exclude the static initial greeting from conversation history
        const priorHistory = messages.slice(1).slice(-8);
        setMessages((prev) => [...prev, { role: "user", text: clean }]);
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
            setMessages((prev) => [
                ...prev,
                { role: "model", text: data.reply },
            ]);
        } catch (err) {
            setError(
                err?.message || "Could not reach the Gemini app helper.",
            );
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        sendQuestion(input);
    };

    return (
        <>
            {/* Logo Trigger positioned cleanly with zero footer overlap */}
            {!open && (
                <button
                    type="button"
                    onClick={() => setOpen(true)}
                    aria-label="Open LawExplorer Helper"
                    title="LawExplorer Guide"
                    className="fixed top-[4.5rem] right-4 sm:top-auto sm:bottom-[5.25rem] sm:right-6 z-40 inline-flex items-center justify-center w-12 h-12 rounded-full bg-slate-950/90 hover:bg-purple-900/95 text-white shadow-2xl border border-amber-200/45 backdrop-blur-md transition-transform duration-200 hover:scale-105 cursor-pointer print:hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 p-2"
                >
                    <Image
                        src={logo}
                        alt="LawExplorer Guide logo"
                        className="w-full h-full object-contain"
                    />
                </button>
            )}

            {/* Helper Drawer / Modal */}
            {open && (
                <div
                    className="fixed inset-x-0 bottom-0 sm:inset-auto sm:bottom-5 sm:right-6 z-50 w-full sm:w-[390px] h-[82dvh] sm:h-[560px] max-h-[85dvh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-slate-950 border border-purple-300/30 shadow-2xl overflow-hidden print:hidden"
                    role="dialog"
                    aria-label="LawExplorer App Helper"
                >
                    {/* Header */}
                    <div className="flex items-center justify-between gap-3 px-4 py-3.5 border-b border-white/10 bg-[#120726] shrink-0">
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
                                    Ask anything about this app
                                </div>
                            </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                            <Link
                                href="/india"
                                onClick={() => setOpen(false)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium text-amber-200 hover:bg-white/10 transition whitespace-nowrap"
                            >
                                <Compass className="w-3.5 h-3.5" />
                                India
                            </Link>
                            <button
                                type="button"
                                onClick={() => setOpen(false)}
                                aria-label="Close App Helper"
                                className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-purple-200 hover:text-white hover:bg-white/10 transition cursor-pointer"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                    </div>

                    {/* Message Thread */}
                    <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 bg-slate-950">
                        {messages.map((msg, idx) => (
                            <div
                                key={idx}
                                className={`flex ${
                                    msg.role === "user"
                                        ? "justify-end"
                                        : "justify-start"
                                }`}
                            >
                                <div
                                    className={`max-w-[86%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-[13px] leading-relaxed whitespace-pre-wrap break-words ${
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
                            <div className="pt-2 flex flex-col gap-1.5">
                                <div className="text-[11px] text-purple-300/70 px-0.5">
                                    Quick questions
                                </div>
                                <div className="flex flex-wrap gap-1.5">
                                    {STARTER_QUESTIONS.map((q) => (
                                        <button
                                            key={q}
                                            type="button"
                                            onClick={() => sendQuestion(q)}
                                            className="text-left text-[11px] text-purple-100 bg-white/5 hover:bg-purple-900/50 border border-purple-300/20 rounded-lg px-2.5 py-1.5 transition cursor-pointer"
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
                        className="p-3 border-t border-white/10 bg-[#120726] flex items-center gap-2 shrink-0"
                    >
                        <input
                            type="text"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder="Ask about features, login, privacy..."
                            className="flex-1 min-w-0 bg-slate-950 border border-purple-300/25 focus:border-amber-300 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder:text-purple-200/45 focus:outline-none"
                            disabled={loading}
                        />
                        <button
                            type="submit"
                            disabled={loading || !input.trim()}
                            aria-label="Send question"
                            className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-purple-700 hover:bg-purple-600 disabled:opacity-45 text-white shrink-0 transition cursor-pointer"
                        >
                            <Send className="w-4 h-4" />
                        </button>
                    </form>
                </div>
            )}
        </>
    );
};

export default AppHelperWidget;
