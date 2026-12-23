import React, { useEffect, useState, useCallback, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import Image from "next/image";
import { onAuthStateChanged } from "firebase/auth";
import {
    Bookmark,
    BookOpen,
    Check,
    Copy,
    Database,
    Download,
    History,
    LogOut,
    Mic,
    MicOff,
    PhoneCall,
    Printer,
    Search,
    ShieldCheck,
    Trash2,
    Volume2,
    VolumeX,
    X,
} from "lucide-react";
import logo from "../assets/logo_white.svg";
import {
    promptOpenAI,
    fetchSearchHistory,
    deleteSearchHistoryItem,
    clearSearchHistory,
    fetchUserVault,
    saveVaultBookmark,
    deleteVaultBookmark,
    logoutMeriPehchaan,
} from "@/utils/rest";
import {
    CONSTITUTION_PREAMBLE,
    CONSTITUTION_ARTICLES,
} from "@/data/indianConstitution";
import {
    FULL_CONSTITUTION_PARTS,
    CONSTITUTION_SCHEDULES,
    MAJOR_AMENDMENTS_SUMMARY,
} from "@/data/constitutionKnowledge";
import { LANGUAGES, useLanguage } from "@/context/LanguageContext";
import { getClientSession, clearClientSession } from "@/utils/auth";
import {
    auth,
    signOutFirebase,
    listHistoryFromFirestore,
    saveHistoryToFirestore,
    deleteHistoryFromFirestore,
    listBookmarksFromFirestore,
    saveBookmarkToFirestore,
    deleteBookmarkFromFirestore,
} from "@/lib/firebase";

const QUICK_QUERIES = [
    "Someone stole my phone",
    "Online UPI scam took money",
    "Police arrested my brother",
    "Landlord not returning deposit",
    "Company not paying salary",
    "Cheque bounced",
    "Domestic violence help",
    "Officer asking for bribe",
];

const HELPLINES = [
    { label: "Emergency", number: "112" },
    { label: "Cyber Fraud", number: "1930" },
    { label: "Women", number: "181" },
    { label: "Childline", number: "1098" },
    { label: "Consumer", number: "1915" },
];

const SPEECH_LANG_MAP = {
    en: "en-IN",
    hi: "hi-IN",
    ta: "ta-IN",
    te: "te-IN",
    kn: "kn-IN",
    ml: "ml-IN",
    bn: "bn-IN",
};

function getLocalHistoryKey(userKey) {
    return `lawexplorer_history_${userKey || "default"}`;
}

function getLocalBookmarksKey(userKey) {
    return `lawexplorer_bookmarks_${userKey || "default"}`;
}

function readLocalList(key) {
    if (typeof window === "undefined" || !key) return [];
    try {
        const raw = window.localStorage.getItem(key);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

function writeLocalList(key, items) {
    if (typeof window === "undefined" || !key) return;
    try {
        window.localStorage.setItem(key, JSON.stringify(items.slice(0, 50)));
    } catch {
        // Ignore storage errors
    }
}

function makeBookmarkId(title, section) {
    return `${title || "law"}_${section || ""}`
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_+|_+$/g, "")
        .slice(0, 100);
}

function renderFormattedText(text) {
    if (!text) return null;
    const blocks = text.split(/\n{2,}/);
    return blocks.map((block, idx) => {
        const lines = block.split("\n").filter((l) => l.trim().length > 0);
        if (lines.length === 0) return null;
        const firstLine = lines[0].replace(/^#+\s*/, "").replace(/\*\*/g, "");
        const isHeading =
            lines.length > 1 &&
            (/^\d+\.\s+/.test(firstLine) || lines[0].trim().startsWith("#"));

        if (isHeading) {
            return (
                <div key={idx} className="space-y-1.5">
                    <h4 className="font-semibold text-amber-200 text-base">
                        {firstLine}
                    </h4>
                    {lines.slice(1).map((line, i) => (
                        <p
                            key={i}
                            className="text-gray-100 text-sm sm:text-base leading-relaxed"
                        >
                            {line.replace(/\*\*/g, "")}
                        </p>
                    ))}
                </div>
            );
        }

        return (
            <div key={idx} className="space-y-1">
                {lines.map((line, i) => (
                    <p
                        key={i}
                        className="text-gray-100 text-sm sm:text-base leading-relaxed"
                    >
                        {line.replace(/^#+\s*/, "").replace(/\*\*/g, "")}
                    </p>
                ))}
            </div>
        );
    });
}

function formatDateTime(iso) {
    try {
        const d = new Date(iso);
        return d.toLocaleString(undefined, {
            day: "numeric",
            month: "short",
            hour: "2-digit",
            minute: "2-digit",
        });
    } catch {
        return "";
    }
}

const Chat = () => {
    const router = useRouter();
    const { lang, setLang, t } = useLanguage();
    const [session, setSession] = useState(null);
    const [authChecked, setAuthChecked] = useState(false);

    const [activeTab, setActiveTab] = useState("search");
    const [constitutionView, setConstitutionView] = useState("articles");
    const [sidebarTab, setSidebarTab] = useState("history");

    const [response, setResponse] = useState("");
    const [matchedPlainLaws, setMatchedPlainLaws] = useState([]);
    const [matchedArticles, setMatchedArticles] = useState([]);
    const [matchedCrimes, setMatchedCrimes] = useState([]);
    const [matchedLoopholes, setMatchedLoopholes] = useState([]);

    const [history, setHistory] = useState([]);
    const [historyLoading, setHistoryLoading] = useState(false);
    const [bookmarks, setBookmarks] = useState([]);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [constitutionFilter, setConstitutionFilter] = useState("");
    const [prompt, setPrompt] = useState({ data: "" });

    const [copied, setCopied] = useState(false);
    const [isListening, setIsListening] = useState(false);
    const [isSpeaking, setIsSpeaking] = useState(false);
    const [vaultOpen, setVaultOpen] = useState(false);
    const [vaultData, setVaultData] = useState(null);
    const [vaultLoading, setVaultLoading] = useState(false);
    const recognitionRef = useRef(null);

    const userKey =
        session?.user?.uid || session?.user?.phone || session?.user?.email || "";

    const loadUserData = useCallback(
        async (key) => {
            if (!key) return;
            setHistoryLoading(true);
            const hKey = getLocalHistoryKey(key);
            const bKey = getLocalBookmarksKey(key);
            const localHistory = readLocalList(hKey);
            const localBookmarks = readLocalList(bKey);
            if (localHistory.length > 0) setHistory(localHistory);
            if (localBookmarks.length > 0) setBookmarks(localBookmarks);

            try {
                if (auth.currentUser) {
                    const [remoteHistory, remoteBookmarks] = await Promise.all([
                        listHistoryFromFirestore(),
                        listBookmarksFromFirestore(),
                    ]);
                    if (Array.isArray(remoteHistory) && remoteHistory.length > 0) {
                        setHistory(remoteHistory);
                        writeLocalList(hKey, remoteHistory);
                    }
                    if (Array.isArray(remoteBookmarks) && remoteBookmarks.length > 0) {
                        setBookmarks(remoteBookmarks);
                        writeLocalList(bKey, remoteBookmarks);
                    }
                } else {
                    const [res, vaultRes] = await Promise.all([
                        fetchSearchHistory(),
                        fetchUserVault().catch(() => null),
                    ]);
                    if (Array.isArray(res?.history) && res.history.length > 0) {
                        setHistory(res.history);
                        writeLocalList(hKey, res.history);
                    }
                    if (vaultRes?.vault) {
                        setVaultData(vaultRes.vault);
                        if (
                            Array.isArray(vaultRes.vault.bookmarks) &&
                            vaultRes.vault.bookmarks.length > 0
                        ) {
                            setBookmarks(vaultRes.vault.bookmarks);
                            writeLocalList(bKey, vaultRes.vault.bookmarks);
                        }
                    }
                }
            } catch (err) {
                if (err?.response?.status === 401) {
                    clearClientSession();
                    router.replace("/login");
                    return;
                }
            } finally {
                setHistoryLoading(false);
            }
        },
        [router],
    );

    useEffect(() => {
        const current = getClientSession();
        if (!current?.token) {
            setAuthChecked(true);
            router.replace("/login");
            return;
        }
        setSession(current);
        setAuthChecked(true);

        const initialKey =
            current.user?.uid || current.user?.phone || current.user?.email || "";

        if (current.user?.provider === "google") {
            let loaded = false;
            const unsub = onAuthStateChanged(auth, (fbUser) => {
                if (!loaded) {
                    loaded = true;
                    loadUserData(fbUser?.uid || initialKey);
                }
            });
            return () => unsub();
        } else {
            loadUserData(initialKey);
        }
    }, [router, loadUserData]);

    useEffect(() => {
        return () => {
            if (typeof window !== "undefined" && window.speechSynthesis) {
                window.speechSynthesis.cancel();
            }
            if (recognitionRef.current) {
                try {
                    recognitionRef.current.stop();
                } catch {
                    // Ignore stop error
                }
            }
        };
    }, []);

    const handleSignOut = async () => {
        if (typeof window !== "undefined" && window.speechSynthesis) {
            window.speechSynthesis.cancel();
        }
        if (session?.user?.provider === "aadhaar") {
            await logoutMeriPehchaan().catch(() => null);
        }
        await signOutFirebase();
        clearClientSession();
        setSession(null);
        router.replace("/login");
    };

    const handleOpenVault = async () => {
        setVaultOpen(true);
        setVaultLoading(true);
        try {
            const res = await fetchUserVault();
            if (res?.vault) {
                setVaultData(res.vault);
            }
        } catch {
            // Fall back to current user's local records only
        } finally {
            setVaultLoading(false);
        }
    };

    const handleExportVault = () => {
        if (typeof window === "undefined") return;
        const payload = vaultData || {
            tableName: session?.user?.tableName || "private_user_table",
            profile: session?.user || {},
            searchHistory: history,
            bookmarks,
        };
        const blob = new Blob([JSON.stringify(payload, null, 2)], {
            type: "application/json",
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${payload.tableName || "lawexplorer_vault"}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
    };

    const restoreHistoryItem = (item) => {
        setActiveTab("search");
        setPrompt({ data: item.query || "" });
        setResponse(item.response || "");
        setMatchedPlainLaws(item.matched_plain_laws || []);
        setMatchedArticles(item.matched_articles || []);
        setMatchedCrimes(item.matched_crimes || []);
        setMatchedLoopholes(item.matched_loopholes || []);
        setError("");
    };

    const handleDeleteHistory = async (e, id) => {
        e.stopPropagation();
        const next = history.filter((item) => item.id !== id);
        setHistory(next);
        writeLocalList(getLocalHistoryKey(userKey), next);
        try {
            if (auth.currentUser) {
                await deleteHistoryFromFirestore(id);
            } else {
                await deleteSearchHistoryItem(id);
            }
        } catch {
            // Keep UI updated even if remote entry was already removed
        }
    };

    const handleClearHistory = async () => {
        const currentIds = history.map((item) => item.id);
        setHistory([]);
        writeLocalList(getLocalHistoryKey(userKey), []);
        try {
            if (auth.currentUser) {
                await Promise.all(
                    currentIds.slice(0, 50).map((id) =>
                        deleteHistoryFromFirestore(id).catch(() => null),
                    ),
                );
            } else {
                await clearSearchHistory();
            }
        } catch {
            // Ignore cleanup failure
        }
    };

    const isBookmarked = (title, section) => {
        const id = makeBookmarkId(title, section);
        return bookmarks.some((b) => b.id === id);
    };

    const toggleBookmark = async ({ title, section, summary }) => {
        const id = makeBookmarkId(title, section);
        const exists = bookmarks.some((b) => b.id === id);
        const bKey = getLocalBookmarksKey(userKey);

        if (exists) {
            const next = bookmarks.filter((b) => b.id !== id);
            setBookmarks(next);
            writeLocalList(bKey, next);
            if (auth.currentUser) {
                try {
                    await deleteBookmarkFromFirestore(id);
                } catch {
                    // Keep local state updated
                }
            } else {
                deleteVaultBookmark(id).catch(() => null);
            }
            return;
        }

        const item = {
            id,
            title: title || "Saved Law",
            section: section || "Constitution of India",
            summary: summary || "",
            created_at: new Date().toISOString(),
        };
        const next = [item, ...bookmarks].slice(0, 50);
        setBookmarks(next);
        writeLocalList(bKey, next);
        if (auth.currentUser) {
            try {
                await saveBookmarkToFirestore(item);
            } catch {
                // Keep local backup
            }
        } else {
            saveVaultBookmark(item).catch(() => null);
        }
    };

    const handleDeleteBookmark = async (e, id) => {
        e.stopPropagation();
        const next = bookmarks.filter((b) => b.id !== id);
        setBookmarks(next);
        writeLocalList(getLocalBookmarksKey(userKey), next);
        if (auth.currentUser) {
            try {
                await deleteBookmarkFromFirestore(id);
            } catch {
                // Ignore
            }
        } else {
            deleteVaultBookmark(id).catch(() => null);
        }
    };

    const handleCopyAnswer = async () => {
        if (!response) return;
        try {
            await navigator.clipboard.writeText(response.replace(/^#+\s*/gm, "").replace(/\*\*/g, ""));
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            // Clipboard unavailable
        }
    };

    const handlePrint = () => {
        if (typeof window !== "undefined") {
            window.print();
        }
    };

    const handleReadAloud = () => {
        if (typeof window === "undefined" || !window.speechSynthesis || !response) {
            return;
        }
        if (isSpeaking) {
            window.speechSynthesis.cancel();
            setIsSpeaking(false);
            return;
        }
        window.speechSynthesis.cancel();
        const cleanText = response.replace(/^#+\s*/gm, "").replace(/\*\*/g, "");
        const utterance = new SpeechSynthesisUtterance(cleanText);
        utterance.lang = SPEECH_LANG_MAP[lang] || "en-IN";
        utterance.rate = 0.96;
        utterance.onend = () => setIsSpeaking(false);
        utterance.onerror = () => setIsSpeaking(false);
        setIsSpeaking(true);
        window.speechSynthesis.speak(utterance);
    };

    const handleVoiceInput = () => {
        if (typeof window === "undefined") return;
        const SpeechRecognition =
            window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) {
            setError("Voice input is not supported in this browser. Please type your question.");
            return;
        }
        if (isListening && recognitionRef.current) {
            recognitionRef.current.stop();
            setIsListening(false);
            return;
        }
        try {
            const recognition = new SpeechRecognition();
            recognition.lang = SPEECH_LANG_MAP[lang] || "en-IN";
            recognition.interimResults = false;
            recognition.maxAlternatives = 1;
            recognition.onresult = (event) => {
                const transcript = event.results?.[0]?.[0]?.transcript || "";
                if (transcript) {
                    setPrompt({ data: transcript });
                    runSearch(transcript);
                }
            };
            recognition.onerror = () => setIsListening(false);
            recognition.onend = () => setIsListening(false);
            recognitionRef.current = recognition;
            setIsListening(true);
            recognition.start();
        } catch {
            setIsListening(false);
        }
    };

    async function runSearch(queryText) {
        const cleanQuery = (queryText || "").trim();
        if (!cleanQuery) return;

        if (typeof window !== "undefined" && window.speechSynthesis) {
            window.speechSynthesis.cancel();
            setIsSpeaking(false);
        }

        setLoading(true);
        setError("");
        try {
            const result = await promptOpenAI(cleanQuery, lang);
            const plain = result.matchedPlainLaws || [];
            const arts = result.matchedArticles || [];
            const crimes = result.matchedCrimes || [];
            const loops = result.matchedLoopholes || [];

            setResponse(result.data || "");
            setMatchedPlainLaws(plain);
            setMatchedArticles(arts);
            setMatchedCrimes(crimes);
            setMatchedLoopholes(loops);

            const entry = result.historyEntry || {
                id: `h_${Date.now()}`,
                query: cleanQuery,
                law_title:
                    plain[0]?.title ||
                    crimes[0]?.crime ||
                    arts[0]?.title ||
                    "General Indian Law Guidance",
                law_section:
                    plain[0]?.law ||
                    crimes[0]?.sections ||
                    arts[0]?.article ||
                    "Constitution of India",
                response: result.data || "",
                matched_plain_laws: plain,
                matched_articles: arts,
                matched_crimes: crimes,
                matched_loopholes: loops,
                created_at: new Date().toISOString(),
            };

            setHistory((prev) => {
                const updated = [
                    entry,
                    ...prev.filter((item) => item.id !== entry.id),
                ].slice(0, 50);
                writeLocalList(getLocalHistoryKey(userKey), updated);
                return updated;
            });

            if (auth.currentUser) {
                saveHistoryToFirestore(entry).catch(() => null);
            }
        } catch (err) {
            if (err?.response?.status === 401) {
                clearClientSession();
                router.replace("/login");
                return;
            }
            setError(
                err?.response?.data?.message ||
                    "Unable to fetch law details right now. Please try again.",
            );
        } finally {
            setLoading(false);
        }
    }

    async function handleClick(event) {
        event.preventDefault();
        await runSearch(prompt.data);
    }

    const handleChange = (e) => {
        const { name, value } = e.target;
        setPrompt((prevState) => ({
            ...prevState,
            [name]: value,
        }));
    };

    const qFilter = constitutionFilter.toLowerCase().trim();
    const filteredArticles = CONSTITUTION_ARTICLES.filter((item) => {
        if (!qFilter) return true;
        return (
            item.article.toLowerCase().includes(qFilter) ||
            item.part.toLowerCase().includes(qFilter) ||
            item.title.toLowerCase().includes(qFilter) ||
            item.summary.toLowerCase().includes(qFilter)
        );
    });

    const filteredParts = FULL_CONSTITUTION_PARTS.filter((item) => {
        if (!qFilter) return true;
        return (
            item.part.toLowerCase().includes(qFilter) ||
            item.articles.toLowerCase().includes(qFilter) ||
            item.title.toLowerCase().includes(qFilter) ||
            item.summary.toLowerCase().includes(qFilter)
        );
    });

    const filteredSchedules = CONSTITUTION_SCHEDULES.filter((text) =>
        qFilter ? text.toLowerCase().includes(qFilter) : true,
    );

    if (!authChecked || !session) {
        return (
            <div className="min-h-screen animate-gradient-bg text-white flex flex-col items-center justify-center gap-4 px-4">
                <p className="text-purple-200 text-sm">
                    Redirecting to sign in...
                </p>
                <Link
                    href="/login"
                    className="btn-shimmer bg-[#8233A8] hover:bg-[#9b44c4] text-white font-semibold px-5 py-2.5 rounded-lg text-sm"
                >
                    {t.signIn}
                </Link>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#060211] text-white flex flex-col">
            {/* Header */}
            <header className="animate-gradient-bg border-b border-purple-400/20 py-4 px-4 sm:px-6 print:hidden">
                <div className="max-w-7xl mx-auto flex flex-col lg:flex-row items-center justify-between gap-4">
                    <Link href="/" className="flex flex-row items-center shrink-0">
                        <Image
                            src={logo}
                            alt="lawExplorer logo"
                            className="h-10 w-10 animate-float-slow shrink-0"
                        />
                        <div className="flex flex-col pl-3 text-white">
                            <div className="font-display font-bold text-xl tracking-wide bg-gradient-to-r from-amber-200 via-white to-purple-200 bg-clip-text text-transparent whitespace-nowrap">
                                {t.brand}
                            </div>
                            <div className="text-[11px] text-purple-200/85 whitespace-nowrap">
                                {t.chatSubtitle}
                            </div>
                        </div>
                    </Link>

                    <div className="flex flex-wrap items-center justify-center gap-2">
                        <div className="flex items-center gap-1 p-1 bg-[#14082b]/80 border border-purple-400/20 rounded-lg">
                            <button
                                type="button"
                                onClick={() => setActiveTab("search")}
                                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs sm:text-sm font-semibold transition whitespace-nowrap shrink-0 ${
                                    activeTab === "search"
                                        ? "bg-[#8233A8] text-white"
                                        : "text-purple-200 hover:text-white hover:bg-[#2a124d]"
                                }`}
                            >
                                <Search className="w-3.5 h-3.5" />
                                {t.tabSearch}
                            </button>
                            <button
                                type="button"
                                onClick={() => setActiveTab("constitution")}
                                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs sm:text-sm font-semibold transition whitespace-nowrap shrink-0 ${
                                    activeTab === "constitution"
                                        ? "bg-[#8233A8] text-white"
                                        : "text-purple-200 hover:text-white hover:bg-[#2a124d]"
                                }`}
                            >
                                <BookOpen className="w-3.5 h-3.5" />
                                {t.tabConstitution}
                            </button>
                        </div>

                        <select
                            value={lang}
                            onChange={(e) => setLang(e.target.value)}
                            aria-label={t.languageLabel}
                            className="bg-[#180a33] text-purple-100 text-xs sm:text-sm font-medium px-2.5 py-2 rounded-lg border border-purple-400/25 focus:outline-none focus:border-amber-300 cursor-pointer"
                        >
                            {LANGUAGES.map((item) => (
                                <option
                                    key={item.code}
                                    value={item.code}
                                    className="bg-[#150a29] text-white"
                                >
                                    {item.nativeLabel}
                                </option>
                            ))}
                        </select>

                        <div className="flex items-center gap-2 pl-2 border-l border-purple-400/25">
                            <button
                                type="button"
                                onClick={handleOpenVault}
                                className="flex items-center gap-1.5 text-xs bg-[#180a33] hover:bg-[#2b1256] border border-amber-300/35 text-amber-200 px-3 py-2 rounded-lg transition whitespace-nowrap shrink-0"
                            >
                                <Database className="w-3.5 h-3.5" />
                                My Data
                            </button>
                            <span className="text-xs text-purple-100 hidden sm:inline max-w-[130px] truncate">
                                {session.user?.name || session.user?.phone || session.user?.email}
                            </span>
                            <button
                                type="button"
                                onClick={handleSignOut}
                                className="flex items-center gap-1.5 text-xs bg-transparent hover:bg-red-900/40 border border-purple-400/35 text-purple-100 px-3 py-2 rounded-lg transition whitespace-nowrap shrink-0"
                            >
                                <LogOut className="w-3.5 h-3.5" />
                                Sign Out
                            </button>
                        </div>
                    </div>
                </div>
            </header>

            {/* Emergency Helplines Bar */}
            <div className="border-b border-purple-400/15 bg-[#0c051c] px-4 py-2 print:hidden">
                <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-center sm:justify-between gap-x-5 gap-y-1 text-xs text-purple-200/85">
                    <span className="flex items-center gap-1.5 text-amber-200 font-medium">
                        <PhoneCall className="w-3.5 h-3.5" />
                        India Citizen Helplines
                    </span>
                    <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 tabular-nums">
                        {HELPLINES.map((h) => (
                            <span key={h.number} className="whitespace-nowrap">
                                <span className="text-purple-200/75">{h.label}:</span>{" "}
                                <a
                                    href={`tel:${h.number}`}
                                    className="font-semibold text-white hover:text-amber-200 transition-colors"
                                >
                                    {h.number}
                                </a>
                            </span>
                        ))}
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div className="flex-1 max-w-7xl w-full mx-auto px-4 pb-16 pt-6 grid grid-cols-1 lg:grid-cols-[1fr_330px] gap-6">
                <main className="min-w-0">
                    {activeTab === "search" ? (
                        <div className="flex flex-col gap-6">
                            <form onSubmit={handleClick} className="w-full print:hidden">
                                <label
                                    htmlFor="law-query"
                                    className="block text-sm text-purple-200/90 mb-2"
                                >
                                    Describe your problem in simple words — get the exact Indian law, punishment, and practical next steps.
                                </label>
                                <div className="flex flex-col sm:flex-row items-stretch sm:items-center bg-[#0f0622] p-2 rounded-xl border border-purple-400/25 gap-2 shadow-lg">
                                    <textarea
                                        id="law-query"
                                        rows={2}
                                        className="appearance-none bg-[#1a0c36] border border-purple-400/20 w-full py-3 px-4 rounded-lg text-white leading-snug focus:outline-none focus:border-amber-300 transition-colors"
                                        placeholder="e.g., someone stole my phone, online scam took my money, police arrested my brother..."
                                        onChange={handleChange}
                                        name="data"
                                        value={prompt.data}
                                    />
                                    <div className="flex items-center gap-2 shrink-0">
                                        <button
                                            type="button"
                                            onClick={handleVoiceInput}
                                            title={isListening ? "Stop voice input" : "Speak your question"}
                                            aria-label={isListening ? "Stop voice input" : "Speak your question"}
                                            className={`p-3 rounded-lg border transition shrink-0 ${
                                                isListening
                                                    ? "bg-red-600/80 border-red-400 text-white"
                                                    : "bg-[#1e0f3d] border-purple-400/30 text-purple-200 hover:text-white hover:bg-[#321863]"
                                            }`}
                                        >
                                            {isListening ? (
                                                <MicOff className="w-4 h-4" />
                                            ) : (
                                                <Mic className="w-4 h-4" />
                                            )}
                                        </button>
                                        <button
                                            type="submit"
                                            disabled={loading}
                                            className="btn-shimmer bg-[#8233A8] hover:bg-[#9b44c4] disabled:opacity-50 text-white font-bold px-5 py-3 rounded-lg cursor-pointer whitespace-nowrap flex-1 sm:flex-initial transition"
                                        >
                                            {loading ? t.analyzing : t.askAdvocate}
                                        </button>
                                    </div>
                                </div>
                            </form>

                            {/* Quick everyday search buttons */}
                            <div className="flex flex-wrap gap-2 print:hidden">
                                {QUICK_QUERIES.map((q) => (
                                    <button
                                        key={q}
                                        type="button"
                                        onClick={() => {
                                            setPrompt({ data: q });
                                            runSearch(q);
                                        }}
                                        className="text-xs bg-[#14082b] hover:bg-[#6d298f] border border-purple-400/25 text-purple-100 px-3 py-1.5 rounded-md transition"
                                    >
                                        {q}
                                    </button>
                                ))}
                            </div>

                            {error && (
                                <div className="bg-red-950/50 border border-red-500/40 text-red-200 px-4 py-3 rounded-lg text-sm">
                                    {error}
                                </div>
                            )}

                            {/* Clear Law in Plain Words Cards */}
                            {matchedPlainLaws.length > 0 && (
                                <div className="flex flex-col gap-3">
                                    <h2 className="font-editorial text-xl font-bold text-amber-200">
                                        Clear Law Summary (Plain Language)
                                    </h2>
                                    <div className="flex flex-col gap-4">
                                        {matchedPlainLaws.map((item) => {
                                            const saved = isBookmarked(item.title, item.law);
                                            return (
                                                <div
                                                    key={item.id}
                                                    className="bg-[#110822] border border-emerald-500/35 rounded-xl p-5 space-y-3"
                                                >
                                                    <div className="flex items-start justify-between gap-3">
                                                        <div>
                                                            <h3 className="font-bold text-white text-lg">
                                                                {item.title}
                                                            </h3>
                                                            <div className="text-xs sm:text-sm text-purple-300 font-medium mt-0.5">
                                                                {item.law}
                                                            </div>
                                                        </div>
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                toggleBookmark({
                                                                    title: item.title,
                                                                    section: item.law,
                                                                    summary: item.plainSummary,
                                                                })
                                                            }
                                                            aria-label={saved ? "Remove bookmark" : "Save law bookmark"}
                                                            className={`p-2 rounded-lg border transition shrink-0 print:hidden ${
                                                                saved
                                                                    ? "bg-amber-400/15 border-amber-300/60 text-amber-200"
                                                                    : "bg-transparent border-purple-400/25 text-purple-200 hover:text-white hover:border-purple-300/50"
                                                            }`}
                                                        >
                                                            <Bookmark
                                                                className="w-4 h-4"
                                                                fill={saved ? "currentColor" : "none"}
                                                            />
                                                        </button>
                                                    </div>
                                                    <p className="text-sm sm:text-base text-gray-100 leading-relaxed">
                                                        {item.plainSummary}
                                                    </p>
                                                    <div className="text-sm text-amber-200 bg-amber-950/25 border border-amber-500/30 rounded-lg p-3">
                                                        <span className="font-semibold">
                                                            {t.punishmentLabel}
                                                        </span>
                                                        {item.punishment}
                                                    </div>
                                                    {item.whatToDo?.length > 0 && (
                                                        <div className="bg-emerald-950/25 border border-emerald-600/35 rounded-lg p-3 space-y-1.5">
                                                            <div className="text-sm font-semibold text-emerald-300">
                                                                What To Do Right Now:
                                                            </div>
                                                            <ol className="list-decimal list-inside text-sm text-gray-100 space-y-1">
                                                                {item.whatToDo.map((step, idx) => (
                                                                    <li key={idx}>{step}</li>
                                                                ))}
                                                            </ol>
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                            {/* Full formatted Advocate Response */}
                            {response && (
                                <div className="bg-[#110822] border border-purple-400/30 rounded-xl p-6 space-y-4">
                                    <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-purple-400/20">
                                        <h2 className="font-editorial text-xl font-bold text-purple-200">
                                            {t.analysisHeading}
                                        </h2>
                                        <div className="flex items-center gap-2 print:hidden">
                                            <button
                                                type="button"
                                                onClick={handleReadAloud}
                                                className="flex items-center gap-1.5 text-xs bg-[#1e0f3d] hover:bg-[#321863] border border-purple-400/30 text-purple-100 px-3 py-1.5 rounded-md transition whitespace-nowrap"
                                            >
                                                {isSpeaking ? (
                                                    <>
                                                        <VolumeX className="w-3.5 h-3.5" />
                                                        Stop Audio
                                                    </>
                                                ) : (
                                                    <>
                                                        <Volume2 className="w-3.5 h-3.5" />
                                                        Read Aloud
                                                    </>
                                                )}
                                            </button>
                                            <button
                                                type="button"
                                                onClick={handleCopyAnswer}
                                                className="flex items-center gap-1.5 text-xs bg-[#1e0f3d] hover:bg-[#321863] border border-purple-400/30 text-purple-100 px-3 py-1.5 rounded-md transition whitespace-nowrap"
                                            >
                                                {copied ? (
                                                    <>
                                                        <Check className="w-3.5 h-3.5 text-emerald-300" />
                                                        Copied
                                                    </>
                                                ) : (
                                                    <>
                                                        <Copy className="w-3.5 h-3.5" />
                                                        Copy
                                                    </>
                                                )}
                                            </button>
                                            <button
                                                type="button"
                                                onClick={handlePrint}
                                                className="flex items-center gap-1.5 text-xs bg-[#1e0f3d] hover:bg-[#321863] border border-purple-400/30 text-purple-100 px-3 py-1.5 rounded-md transition whitespace-nowrap"
                                            >
                                                <Printer className="w-3.5 h-3.5" />
                                                Print / PDF
                                            </button>
                                        </div>
                                    </div>
                                    <div className="space-y-4">
                                        {renderFormattedText(response)}
                                    </div>
                                </div>
                            )}

                            {/* Matched Crimes & Punishments */}
                            {matchedCrimes.length > 0 && (
                                <div className="flex flex-col gap-3">
                                    <h3 className="font-editorial text-lg font-bold text-purple-200">
                                        {t.crimesHeading}
                                    </h3>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {matchedCrimes.map((c) => {
                                            const saved = isBookmarked(c.crime, c.sections);
                                            return (
                                                <div
                                                    key={c.crime}
                                                    className="bg-[#140a28] border border-purple-400/20 rounded-xl p-4 flex flex-col gap-2"
                                                >
                                                    <div className="flex items-start justify-between gap-2">
                                                        <div className="font-bold text-white text-base">
                                                            {c.crime}
                                                        </div>
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                toggleBookmark({
                                                                    title: c.crime,
                                                                    section: c.sections,
                                                                    summary: `${c.details} ${c.punishment}`,
                                                                })
                                                            }
                                                            aria-label={saved ? "Remove bookmark" : "Bookmark crime law"}
                                                            className={`p-1.5 rounded-md border transition shrink-0 print:hidden ${
                                                                saved
                                                                    ? "bg-amber-400/15 border-amber-300/60 text-amber-200"
                                                                    : "border-purple-400/20 text-purple-300 hover:text-white"
                                                            }`}
                                                        >
                                                            <Bookmark
                                                                className="w-3.5 h-3.5"
                                                                fill={saved ? "currentColor" : "none"}
                                                            />
                                                        </button>
                                                    </div>
                                                    <div className="text-xs text-purple-300 font-medium">
                                                        {c.sections}
                                                    </div>
                                                    <p className="text-sm text-gray-300">
                                                        {c.details}
                                                    </p>
                                                    <div className="text-sm text-amber-200 bg-amber-950/25 border border-amber-600/35 rounded-lg p-2.5 mt-1">
                                                        <span className="font-semibold">
                                                            {t.punishmentLabel}
                                                        </span>
                                                        {c.punishment}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                            {/* Matched Loopholes & Advocate Defences */}
                            {matchedLoopholes.length > 0 && (
                                <div className="flex flex-col gap-3">
                                    <h3 className="font-editorial text-lg font-bold text-purple-200">
                                        {t.loopholesHeading}
                                    </h3>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {matchedLoopholes.map((loop) => {
                                            const saved = isBookmarked(loop.title, loop.law);
                                            return (
                                                <div
                                                    key={loop.title}
                                                    className="bg-[#140a28] border border-purple-400/20 rounded-xl p-4 flex flex-col gap-2"
                                                >
                                                    <div className="flex items-start justify-between gap-2">
                                                        <div className="font-bold text-white text-base">
                                                            {loop.title}
                                                        </div>
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                toggleBookmark({
                                                                    title: loop.title,
                                                                    section: loop.law,
                                                                    summary: loop.loopholeOrException,
                                                                })
                                                            }
                                                            aria-label={saved ? "Remove bookmark" : "Bookmark exception"}
                                                            className={`p-1.5 rounded-md border transition shrink-0 print:hidden ${
                                                                saved
                                                                    ? "bg-amber-400/15 border-amber-300/60 text-amber-200"
                                                                    : "border-purple-400/20 text-purple-300 hover:text-white"
                                                            }`}
                                                        >
                                                            <Bookmark
                                                                className="w-3.5 h-3.5"
                                                                fill={saved ? "currentColor" : "none"}
                                                            />
                                                        </button>
                                                    </div>
                                                    <div className="text-xs text-purple-300 font-medium">
                                                        {loop.law}
                                                    </div>
                                                    <p className="text-sm text-gray-300">
                                                        <span className="font-semibold text-white">
                                                            {t.exceptionLabel}
                                                        </span>
                                                        {loop.loopholeOrException}
                                                    </p>
                                                    <div className="text-sm text-emerald-300 bg-emerald-950/25 border border-emerald-600/35 rounded-lg p-2.5 mt-1">
                                                        <span className="font-semibold">
                                                            {t.strategyLabel}
                                                        </span>
                                                        {loop.advocateStrategy}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                            {/* Matched Constitution Articles */}
                            {matchedArticles.length > 0 && (
                                <div className="flex flex-col gap-3">
                                    <h3 className="font-editorial text-lg font-bold text-purple-200">
                                        {t.articlesHeading}
                                    </h3>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {matchedArticles.map((art) => {
                                            const saved = isBookmarked(art.title, art.article);
                                            return (
                                                <div
                                                    key={art.article}
                                                    className="bg-[#140a28] border border-purple-400/20 rounded-xl p-4 flex flex-col gap-1.5"
                                                >
                                                    <div className="flex items-start justify-between gap-2">
                                                        <div className="text-xs text-purple-300 font-medium">
                                                            {art.part}
                                                        </div>
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                toggleBookmark({
                                                                    title: `${art.article}: ${art.title}`,
                                                                    section: art.part,
                                                                    summary: art.summary,
                                                                })
                                                            }
                                                            aria-label={saved ? "Remove bookmark" : "Bookmark article"}
                                                            className={`p-1 rounded-md border transition shrink-0 print:hidden ${
                                                                saved
                                                                    ? "bg-amber-400/15 border-amber-300/60 text-amber-200"
                                                                    : "border-purple-400/20 text-purple-300 hover:text-white"
                                                            }`}
                                                        >
                                                            <Bookmark
                                                                className="w-3.5 h-3.5"
                                                                fill={saved ? "currentColor" : "none"}
                                                            />
                                                        </button>
                                                    </div>
                                                    <div className="font-bold text-white">
                                                        {art.article}: {art.title}
                                                    </div>
                                                    <p className="text-sm text-gray-300">
                                                        {art.summary}
                                                    </p>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                        </div>
                    ) : (
                        /* Constitution of India Browser Tab */
                        <div className="flex flex-col gap-6">
                            <div className="bg-[#140a28] border border-purple-400/30 rounded-xl p-6 space-y-2">
                                <h2 className="font-editorial text-2xl font-bold text-amber-200">
                                    {CONSTITUTION_PREAMBLE.title}
                                </h2>
                                <p className="text-sm sm:text-base text-gray-200 leading-relaxed italic">
                                    {CONSTITUTION_PREAMBLE.text}
                                </p>
                            </div>

                            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
                                <div className="flex items-center gap-1 p-1 bg-[#14082b] border border-purple-400/20 rounded-lg self-start">
                                    <button
                                        type="button"
                                        onClick={() => setConstitutionView("articles")}
                                        className={`px-3 py-1.5 rounded-md text-xs font-semibold transition whitespace-nowrap ${
                                            constitutionView === "articles"
                                                ? "bg-[#8233A8] text-white"
                                                : "text-purple-200 hover:text-white"
                                        }`}
                                    >
                                        Key Articles
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setConstitutionView("parts")}
                                        className={`px-3 py-1.5 rounded-md text-xs font-semibold transition whitespace-nowrap ${
                                            constitutionView === "parts"
                                                ? "bg-[#8233A8] text-white"
                                                : "text-purple-200 hover:text-white"
                                        }`}
                                    >
                                        Parts I–XXII
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setConstitutionView("schedules")}
                                        className={`px-3 py-1.5 rounded-md text-xs font-semibold transition whitespace-nowrap ${
                                            constitutionView === "schedules"
                                                ? "bg-[#8233A8] text-white"
                                                : "text-purple-200 hover:text-white"
                                        }`}
                                    >
                                        Schedules 1–12
                                    </button>
                                </div>

                                <input
                                    type="text"
                                    value={constitutionFilter}
                                    onChange={(e) => setConstitutionFilter(e.target.value)}
                                    placeholder={t.filterPlaceholder}
                                    className="flex-1 bg-[#1a0c36] border border-purple-400/25 rounded-lg px-4 py-2 text-sm text-white focus:outline-none focus:border-amber-300"
                                />
                            </div>

                            {constitutionView === "articles" && (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {filteredArticles.map((art) => {
                                        const saved = isBookmarked(
                                            `${art.article}: ${art.title}`,
                                            art.part,
                                        );
                                        return (
                                            <div
                                                key={art.article}
                                                className="bg-[#110822] border border-purple-400/20 rounded-xl p-5 flex flex-col justify-between gap-3"
                                            >
                                                <div>
                                                    <div className="flex items-start justify-between gap-2 mb-1">
                                                        <div className="text-xs text-purple-300 font-medium">
                                                            {art.part}
                                                        </div>
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                toggleBookmark({
                                                                    title: `${art.article}: ${art.title}`,
                                                                    section: art.part,
                                                                    summary: art.summary,
                                                                })
                                                            }
                                                            aria-label={saved ? "Remove bookmark" : "Bookmark article"}
                                                            className={`p-1 rounded-md border transition shrink-0 ${
                                                                saved
                                                                    ? "bg-amber-400/15 border-amber-300/60 text-amber-200"
                                                                    : "border-purple-400/20 text-purple-300 hover:text-white"
                                                            }`}
                                                        >
                                                            <Bookmark
                                                                className="w-3.5 h-3.5"
                                                                fill={saved ? "currentColor" : "none"}
                                                            />
                                                        </button>
                                                    </div>
                                                    <h3 className="text-lg font-bold text-white mb-2">
                                                        {art.article} — {art.title}
                                                    </h3>
                                                    <p className="text-sm text-gray-300 leading-relaxed">
                                                        {art.summary}
                                                    </p>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        const q = `${art.article} ${art.title}`;
                                                        setActiveTab("search");
                                                        setPrompt({ data: q });
                                                        runSearch(q);
                                                    }}
                                                    className="self-start text-xs bg-[#632282] hover:bg-[#8233A8] text-white font-semibold px-3 py-1.5 rounded-md transition"
                                                >
                                                    {t.askAboutPrefix} {art.article}
                                                </button>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}

                            {constitutionView === "parts" && (
                                <div className="space-y-4">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {filteredParts.map((part) => (
                                            <div
                                                key={part.part}
                                                className="bg-[#110822] border border-purple-400/20 rounded-xl p-5 flex flex-col justify-between gap-3"
                                            >
                                                <div>
                                                    <div className="text-xs text-amber-200/90 font-medium mb-1">
                                                        {part.part} · Articles {part.articles}
                                                    </div>
                                                    <h3 className="text-lg font-bold text-white mb-1.5">
                                                        {part.title}
                                                    </h3>
                                                    <p className="text-sm text-gray-300 leading-relaxed">
                                                        {part.summary}
                                                    </p>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        const q = `${part.part} ${part.title} (Articles ${part.articles})`;
                                                        setActiveTab("search");
                                                        setPrompt({ data: q });
                                                        runSearch(q);
                                                    }}
                                                    className="self-start text-xs bg-[#632282] hover:bg-[#8233A8] text-white font-semibold px-3 py-1.5 rounded-md transition"
                                                >
                                                    Explain {part.part}
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                    <div className="bg-[#140a28] border border-purple-400/20 rounded-xl p-4 text-xs sm:text-sm text-purple-100/90 leading-relaxed">
                                        {MAJOR_AMENDMENTS_SUMMARY}
                                    </div>
                                </div>
                            )}

                            {constitutionView === "schedules" && (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                    {filteredSchedules.map((sched) => {
                                        const [title, ...rest] = sched.split(":");
                                        const desc = rest.join(":").trim();
                                        return (
                                            <div
                                                key={sched}
                                                className="bg-[#110822] border border-purple-400/20 rounded-xl p-4 flex flex-col justify-between gap-3"
                                            >
                                                <div>
                                                    <h3 className="font-bold text-amber-200 text-sm mb-1">
                                                        {title}
                                                    </h3>
                                                    <p className="text-sm text-gray-200 leading-relaxed">
                                                        {desc}
                                                    </p>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setActiveTab("search");
                                                        setPrompt({ data: sched });
                                                        runSearch(sched);
                                                    }}
                                                    className="self-start text-xs bg-[#632282] hover:bg-[#8233A8] text-white font-semibold px-3 py-1.5 rounded-md transition"
                                                >
                                                    Explore {title}
                                                </button>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    )}
                </main>

                {/* Right Sidebar: Search History & Saved Bookmarks */}
                <aside className="bg-[#0d061d] border border-purple-400/20 rounded-xl p-4 h-fit lg:sticky lg:top-4 print:hidden">
                    <div className="flex items-center gap-1 p-1 bg-[#160a30] border border-purple-400/20 rounded-lg mb-3">
                        <button
                            type="button"
                            onClick={() => setSidebarTab("history")}
                            className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-semibold transition ${
                                sidebarTab === "history"
                                    ? "bg-[#8233A8] text-white"
                                    : "text-purple-200 hover:text-white"
                            }`}
                        >
                            <History className="w-3.5 h-3.5" />
                            History ({history.length})
                        </button>
                        <button
                            type="button"
                            onClick={() => setSidebarTab("bookmarks")}
                            className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-semibold transition ${
                                sidebarTab === "bookmarks"
                                    ? "bg-[#8233A8] text-white"
                                    : "text-purple-200 hover:text-white"
                            }`}
                        >
                            <Bookmark className="w-3.5 h-3.5" />
                            Saved ({bookmarks.length})
                        </button>
                    </div>

                    {sidebarTab === "history" ? (
                        <>
                            <div className="flex items-center justify-between gap-2 pb-2 border-b border-purple-400/15">
                                <h2 className="font-semibold text-purple-200 text-xs">
                                    Saved Search History
                                </h2>
                                {history.length > 0 && (
                                    <button
                                        type="button"
                                        onClick={handleClearHistory}
                                        className="text-xs text-red-300 hover:text-red-200 underline"
                                    >
                                        Clear All
                                    </button>
                                )}
                            </div>

                            {historyLoading && history.length === 0 ? (
                                <p className="text-xs text-gray-400 py-4">
                                    Loading history...
                                </p>
                            ) : history.length === 0 ? (
                                <p className="text-xs text-gray-400 py-4 leading-relaxed">
                                    Your searches are saved here automatically so you can review the law anytime.
                                </p>
                            ) : (
                                <ul className="divide-y divide-purple-400/10 max-h-[65vh] overflow-y-auto mt-1">
                                    {history.map((item) => (
                                        <li
                                            key={item.id}
                                            onClick={() => restoreHistoryItem(item)}
                                            className="py-3 px-2 rounded-lg hover:bg-[#1a0c36] cursor-pointer transition"
                                        >
                                            <div className="flex items-start justify-between gap-2">
                                                <p className="text-sm font-semibold text-white line-clamp-2">
                                                    {item.query}
                                                </p>
                                                <button
                                                    type="button"
                                                    aria-label="Delete search"
                                                    onClick={(e) =>
                                                        handleDeleteHistory(e, item.id)
                                                    }
                                                    className="text-gray-500 hover:text-red-300 shrink-0 p-0.5"
                                                >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                            {item.law_section && (
                                                <div className="text-xs text-purple-300 mt-1 line-clamp-1">
                                                    {item.law_section}
                                                </div>
                                            )}
                                            <div className="text-[11px] text-gray-400 mt-1 tabular-nums">
                                                {formatDateTime(item.created_at)}
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </>
                    ) : (
                        <>
                            <div className="flex items-center justify-between gap-2 pb-2 border-b border-purple-400/15">
                                <h2 className="font-semibold text-purple-200 text-xs">
                                    Bookmarked Laws
                                </h2>
                            </div>
                            {bookmarks.length === 0 ? (
                                <p className="text-xs text-gray-400 py-4 leading-relaxed">
                                    Tap the bookmark icon on any law summary or Constitution article to save it here.
                                </p>
                            ) : (
                                <ul className="divide-y divide-purple-400/10 max-h-[65vh] overflow-y-auto mt-1">
                                    {bookmarks.map((b) => (
                                        <li
                                            key={b.id}
                                            onClick={() => {
                                                setActiveTab("search");
                                                setPrompt({ data: b.title });
                                                runSearch(b.title);
                                            }}
                                            className="py-3 px-2 rounded-lg hover:bg-[#1a0c36] cursor-pointer transition"
                                        >
                                            <div className="flex items-start justify-between gap-2">
                                                <p className="text-sm font-semibold text-amber-200 line-clamp-2">
                                                    {b.title}
                                                </p>
                                                <button
                                                    type="button"
                                                    aria-label="Remove bookmark"
                                                    onClick={(e) =>
                                                        handleDeleteBookmark(e, b.id)
                                                    }
                                                    className="text-gray-500 hover:text-red-300 shrink-0 p-0.5"
                                                >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                            {b.section && (
                                                <div className="text-xs text-purple-300 mt-1 line-clamp-1">
                                                    {b.section}
                                                </div>
                                            )}
                                            {b.summary && (
                                                <p className="text-xs text-gray-300 mt-1 line-clamp-2">
                                                    {b.summary}
                                                </p>
                                            )}
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </>
                    )}
                </aside>
            </div>

            {/* Private Per-User Data Vault Modal */}
            {vaultOpen && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="My Private Data Table"
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 print:hidden"
                >
                    <div className="w-full max-w-2xl max-h-[85vh] overflow-hidden flex flex-col bg-[#0e0620] border border-purple-400/35 rounded-2xl shadow-2xl">
                        <div className="flex items-start justify-between gap-4 p-5 border-b border-purple-400/20">
                            <div>
                                <div className="flex items-center gap-2 text-amber-200 font-editorial text-xl font-bold">
                                    <ShieldCheck className="w-5 h-5" />
                                    My Private Data Table
                                </div>
                                <p className="text-xs text-purple-200/80 mt-1">
                                    Table:{" "}
                                    <span className="font-mono text-amber-100">
                                        {vaultData?.tableName ||
                                            session?.user?.tableName ||
                                            "user_private_table"}
                                    </span>
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setVaultOpen(false)}
                                aria-label="Close private data vault"
                                className="p-1.5 rounded-lg border border-purple-400/25 text-purple-200 hover:text-white"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-5 space-y-5 text-sm">
                            <div className="rounded-lg bg-emerald-950/30 border border-emerald-500/30 p-3 text-xs text-emerald-100 leading-relaxed">
                                Every record shown here is read strictly from your own isolated user table. No other user can query, list, or view your records. Raw Aadhaar numbers are never stored.
                            </div>

                            {vaultLoading ? (
                                <p className="text-purple-200/80 text-xs">
                                    Reading your isolated table...
                                </p>
                            ) : (
                                <>
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                                        <div className="bg-[#160b2e] border border-purple-400/20 rounded-lg p-3">
                                            <div className="text-purple-300">Owner</div>
                                            <div className="font-semibold text-white mt-0.5 truncate">
                                                {vaultData?.profile?.name ||
                                                    session?.user?.name ||
                                                    session?.user?.phone}
                                            </div>
                                        </div>
                                        <div className="bg-[#160b2e] border border-purple-400/20 rounded-lg p-3">
                                            <div className="text-purple-300">Sign-In Method</div>
                                            <div className="font-semibold text-white mt-0.5 capitalize">
                                                {vaultData?.profile?.provider ||
                                                    session?.user?.provider ||
                                                    "phone"}
                                            </div>
                                        </div>
                                        <div className="bg-[#160b2e] border border-purple-400/20 rounded-lg p-3 tabular-nums">
                                            <div className="text-purple-300">Records in Table</div>
                                            <div className="font-semibold text-white mt-0.5">
                                                {history.length} searches · {bookmarks.length} saved
                                            </div>
                                        </div>
                                    </div>

                                    <div>
                                        <h3 className="text-xs font-semibold text-amber-200 mb-2">
                                            Search History Records ({history.length})
                                        </h3>
                                        {history.length === 0 ? (
                                            <p className="text-xs text-gray-400">
                                                No searches stored in your table yet.
                                            </p>
                                        ) : (
                                            <ul className="divide-y divide-purple-400/15 border border-purple-400/15 rounded-lg overflow-hidden">
                                                {history.slice(0, 15).map((item) => (
                                                    <li
                                                        key={item.id}
                                                        className="px-3 py-2.5 bg-[#120826] flex items-center justify-between gap-3"
                                                    >
                                                        <div className="min-w-0">
                                                            <div className="text-xs font-medium text-white truncate">
                                                                {item.query}
                                                            </div>
                                                            <div className="text-[11px] text-purple-300 truncate">
                                                                {item.law_section}
                                                            </div>
                                                        </div>
                                                        <span className="text-[11px] text-gray-400 whitespace-nowrap tabular-nums">
                                                            {formatDateTime(item.created_at)}
                                                        </span>
                                                    </li>
                                                ))}
                                            </ul>
                                        )}
                                    </div>

                                    <div>
                                        <h3 className="text-xs font-semibold text-amber-200 mb-2">
                                            Saved Bookmarks ({bookmarks.length})
                                        </h3>
                                        {bookmarks.length === 0 ? (
                                            <p className="text-xs text-gray-400">
                                                No bookmarked laws stored in your table yet.
                                            </p>
                                        ) : (
                                            <ul className="divide-y divide-purple-400/15 border border-purple-400/15 rounded-lg overflow-hidden">
                                                {bookmarks.slice(0, 15).map((b) => (
                                                    <li
                                                        key={b.id}
                                                        className="px-3 py-2.5 bg-[#120826]"
                                                    >
                                                        <div className="text-xs font-medium text-white">
                                                            {b.title}
                                                        </div>
                                                        <div className="text-[11px] text-purple-300">
                                                            {b.section}
                                                        </div>
                                                    </li>
                                                ))}
                                            </ul>
                                        )}
                                    </div>
                                </>
                            )}
                        </div>

                        <div className="flex items-center justify-between gap-3 p-4 border-t border-purple-400/20 bg-[#0a0418]">
                            <button
                                type="button"
                                onClick={handleExportVault}
                                className="flex items-center gap-1.5 text-xs bg-[#1e0f3d] hover:bg-[#321863] border border-purple-400/30 text-purple-100 px-3.5 py-2 rounded-lg transition"
                            >
                                <Download className="w-3.5 h-3.5" />
                                Export My Table (JSON)
                            </button>
                            <button
                                type="button"
                                onClick={() => setVaultOpen(false)}
                                className="text-xs bg-[#8233A8] hover:bg-[#9b44c4] text-white font-semibold px-4 py-2 rounded-lg transition"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Chat;
