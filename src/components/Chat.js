import React, { useEffect, useState, useCallback, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import Image from "next/image";
import { onAuthStateChanged } from "firebase/auth";
import {
    AlertTriangle,
    ArrowRightLeft,
    ArrowUp,
    Bookmark,
    BookOpen,
    Briefcase,
    Check,
    Copy,
    Database,
    Download,
    History,
    LogOut,
    MessageSquareText,
    Mic,
    MicOff,
    PhoneCall,
    Printer,
    Scale,
    Search,
    ShieldCheck,
    Smartphone,
    Trash2,
    Volume2,
    VolumeX,
    Wallet,
    X,
} from "lucide-react";
import logo from "../assets/logo_white.svg";
import constitutionBookImg from "../assets/images/goi_constitution_book_1798049858318.jpg";
import parliamentImg from "../assets/images/goi_emblem_parliament_1798049163289.jpg";
import justiceScalesImg from "../assets/images/goi_justice_scales_1798049858480.jpg";
import rashtrapatiImg from "../assets/images/goi_rashtrapati_twilight_1798049857426.jpg";
import supremeCourtImg from "../assets/images/goi_supreme_court_1798049165748.jpg";
import mysorePalaceImg from "../assets/images/india_mysore_palace_1798051200525.jpg";
import hawaMahalImg from "../assets/images/india_jaipur_hawa_mahal_1798050980880.jpg";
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
    searchLegalKnowledge,
} from "@/data/indianConstitution";
import { findPlainLanguageLaws } from "@/data/plainLanguageLaws";
import {
    FULL_CONSTITUTION_PARTS,
    CONSTITUTION_SCHEDULES,
    MAJOR_AMENDMENTS_SUMMARY,
} from "@/data/constitutionKnowledge";
import { useLanguage } from "@/context/LanguageContext";
import LanguageMenu from "@/components/LanguageMenu";
import { MobileChatNav, openAppHelperSheet } from "@/components/MobileNav";
import GoogleSignInButton from "@/components/GoogleSignInButton";
import { DecodeText, TiltSpotlightCard } from "@/components/ShaastraFX";
import {
    getClientSession,
    saveClientSession,
    clearClientSession,
} from "@/utils/auth";
import {
    auth,
    FIREBASE_DATABASE_ID,
    FIREBASE_PROJECT_ID,
    signOutFirebase,
    ensureUserProfileInFirestore,
    getUserProfileFromFirestore,
    listHistoryFromFirestore,
    saveHistoryToFirestore,
    deleteHistoryFromFirestore,
    listBookmarksFromFirestore,
    saveBookmarkToFirestore,
    deleteBookmarkFromFirestore,
    listHelperMessagesFromFirestore,
    syncLocalDataToFirestore,
} from "@/lib/firebase";

const QUICK_QUERIES = [
    "Someone stole my phone",
    "Online UPI scam took money",
    "Police arrested my brother",
    "Company not paying salary",
];

const MOBILE_TOPICS = [
    {
        label: "Theft / FIR",
        sub: "Stolen phone, police report",
        query: "Someone stole my phone",
        image: justiceScalesImg,
        alt: "Scales of justice representing Indian criminal law",
        icon: Smartphone,
    },
    {
        label: "UPI / Cyber Scam",
        sub: "Online fraud, money recovery",
        query: "Online UPI scam took money",
        image: mysorePalaceImg,
        alt: "Mysore Palace at twilight representing digital India",
        icon: Wallet,
    },
    {
        label: "Arrest & Bail",
        sub: "Rights, CrPC 482 / BNSS 528",
        query: "Police arrested my brother",
        image: supremeCourtImg,
        alt: "Supreme Court of India dome representing bail and rights",
        icon: Scale,
    },
    {
        label: "Salary / Rent",
        sub: "Unpaid wages, deposit return",
        query: "Company not paying salary",
        image: parliamentImg,
        alt: "Parliament of India representing civil and labour rights",
        icon: Briefcase,
    },
];

const HELPLINES = [
    { label: "Emergency", number: "112", note: "Police, Ambulance & Fire" },
    { label: "Cyber Fraud", number: "1930", note: "Online & UPI Fraud" },
    { label: "Women", number: "181", note: "Safety & Distress Support" },
    { label: "Childline", number: "1098", note: "Child Protection Helpline" },
    { label: "Consumer", number: "1915", note: "National Consumer Disputes" },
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
    const [lawMeta, setLawMeta] = useState(null);

    const [history, setHistory] = useState([]);
    const [historyLoading, setHistoryLoading] = useState(false);
    const [bookmarks, setBookmarks] = useState([]);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [sessionExpired, setSessionExpired] = useState(false);
    const [constitutionFilter, setConstitutionFilter] = useState("");
    const [prompt, setPrompt] = useState({ data: "" });

    const [copied, setCopied] = useState(false);
    const [isListening, setIsListening] = useState(false);
    const [isSpeaking, setIsSpeaking] = useState(false);
    const [vaultOpen, setVaultOpen] = useState(false);
    const [sosOpen, setSosOpen] = useState(false);
    const [vaultData, setVaultData] = useState(null);
    const [vaultLoading, setVaultLoading] = useState(false);
    const [firebaseUser, setFirebaseUser] = useState(null);
    const [syncStatus, setSyncStatus] = useState("");
    const recognitionRef = useRef(null);

    const userKey =
        firebaseUser?.uid ||
        session?.user?.uid ||
        session?.user?.phone ||
        session?.user?.email ||
        "";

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
                    await ensureUserProfileInFirestore().catch(() => null);
                    const helperMsgs = readLocalList("lawexplorer_helper_messages");
                    await syncLocalDataToFirestore({
                        history: localHistory,
                        bookmarks: localBookmarks,
                        helperMessages: helperMsgs,
                    }).catch(() => null);

                    const [remoteHistory, remoteBookmarks] = await Promise.all([
                        listHistoryFromFirestore(),
                        listBookmarksFromFirestore(),
                    ]);
                    setHistory(remoteHistory);
                    writeLocalList(hKey, remoteHistory);
                    setBookmarks(remoteBookmarks);
                    writeLocalList(bKey, remoteBookmarks);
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
                    if (auth.currentUser) {
                        try {
                            const [res, vaultRes] = await Promise.all([
                                fetchSearchHistory({ forceRefresh: true }),
                                fetchUserVault({ forceRefresh: true }).catch(() => null),
                            ]);
                            if (Array.isArray(res?.history) && res.history.length > 0) {
                                setHistory(res.history);
                                writeLocalList(hKey, res.history);
                            }
                            if (vaultRes?.vault) {
                                setVaultData(vaultRes.vault);
                            }
                            return;
                        } catch {
                            setSessionExpired(true);
                            return;
                        }
                    }
                    setSessionExpired(true);
                    return;
                }
            } finally {
                setHistoryLoading(false);
            }
        },
        [],
    );

    useEffect(() => {
        if (!router.isReady) return;
        const current = getClientSession();
        if (!current?.token) {
            setAuthChecked(true);
            if (router.pathname !== "/login") {
                router.replace("/login").catch(() => {});
            }
            return;
        }
        setSession(current);
        setAuthChecked(true);

        const initialKey =
            current.user?.uid || current.user?.phone || current.user?.email || "";

        let initialNonFirebaseLoaded = false;
        const unsub = onAuthStateChanged(auth, async (fbUser) => {
            setFirebaseUser(fbUser || null);
            if (fbUser?.uid) {
                try {
                    const freshToken = await fbUser.getIdToken();
                    if (freshToken) {
                        const updatedUser = {
                            ...(current.user || {}),
                            uid: fbUser.uid,
                            name: fbUser.displayName || current.user?.name || "Citizen",
                            email: fbUser.email || current.user?.email || "",
                            photoURL: fbUser.photoURL || current.user?.photoURL || "",
                            provider: "google",
                        };
                        saveClientSession(freshToken, updatedUser);
                        setSession({ token: freshToken, user: updatedUser });
                        setSessionExpired(false);
                    }
                } catch {
                    // Keep existing session token until explicit retry
                }
                loadUserData(fbUser.uid);
            } else if (
                current.user?.provider !== "google" &&
                !initialNonFirebaseLoaded
            ) {
                initialNonFirebaseLoaded = true;
                loadUserData(initialKey);
            }
        });

        return () => unsub();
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
        router.replace("/login").catch(() => {});
    };

    const handleOpenVault = async () => {
        setVaultOpen(true);
        setVaultLoading(true);
        setSyncStatus("");
        try {
            if (auth.currentUser) {
                const [profile, fbHistory, fbBookmarks, fbHelper] =
                    await Promise.all([
                        getUserProfileFromFirestore().catch(() => null),
                        listHistoryFromFirestore(),
                        listBookmarksFromFirestore(),
                        listHelperMessagesFromFirestore().catch(() => []),
                    ]);
                setHistory(fbHistory);
                setBookmarks(fbBookmarks);
                setVaultData({
                    storageBackend: "Firebase Firestore",
                    projectId: FIREBASE_PROJECT_ID,
                    databaseId: FIREBASE_DATABASE_ID,
                    tableName:
                        profile?.privateTableName ||
                        session?.user?.tableName ||
                        `user_${auth.currentUser.uid.slice(0, 8)}`,
                    profile: {
                        name:
                            profile?.displayName ||
                            auth.currentUser.displayName ||
                            session?.user?.name ||
                            "Citizen",
                        provider: profile?.provider || "google",
                        email: profile?.email || auth.currentUser.email || "",
                        preferredLang: profile?.preferredLang || lang,
                        totalSearches:
                            profile?.totalSearches ?? fbHistory.length,
                        uid: auth.currentUser.uid,
                    },
                    counts: {
                        searchHistory: fbHistory.length,
                        bookmarks: fbBookmarks.length,
                        helperMessages: fbHelper.length,
                    },
                    searchHistory: fbHistory,
                    bookmarks: fbBookmarks,
                    helperMessages: fbHelper,
                });
            } else {
                const res = await fetchUserVault();
                if (res?.vault) {
                    setVaultData(res.vault);
                }
            }
        } catch {
            // Fall back to current user's local records only
        } finally {
            setVaultLoading(false);
        }
    };

    const handleGoogleCloudConnect = async (googleSession) => {
        try {
            setSyncStatus("Syncing your data to Firebase Firestore...");
            const currentHistory = [...history];
            const currentBookmarks = [...bookmarks];
            const helperMsgs = readLocalList("lawexplorer_helper_messages");

            if (googleSession?.token && googleSession?.user) {
                saveClientSession(googleSession.token, googleSession.user);
                setSession(googleSession);
            }

            const stats = await syncLocalDataToFirestore({
                history: currentHistory,
                bookmarks: currentBookmarks,
                helperMessages: helperMsgs,
            });
            setSyncStatus(
                `Synced to Firebase (${stats.syncedHistory} searches, ${stats.syncedBookmarks} bookmarks, ${stats.syncedMessages} guide messages).`,
            );
            await handleOpenVault();
        } catch (err) {
            setSyncStatus(err?.message || "Could not complete Firebase sync.");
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

        const hasInlineMatches =
            (item.matched_plain_laws && item.matched_plain_laws.length > 0) ||
            (item.matched_articles && item.matched_articles.length > 0) ||
            (item.matched_crimes && item.matched_crimes.length > 0);

        if (hasInlineMatches) {
            setMatchedPlainLaws(item.matched_plain_laws || []);
            setMatchedArticles(item.matched_articles || []);
            setMatchedCrimes(item.matched_crimes || []);
            setMatchedLoopholes(item.matched_loopholes || []);
        } else if (item.query) {
            const plain = findPlainLanguageLaws(item.query);
            const { articles, crimes, loopholes } = searchLegalKnowledge(
                item.query,
            );
            setMatchedPlainLaws(plain.slice(0, 3));
            setMatchedArticles(articles.slice(0, 4));
            setMatchedCrimes(crimes.slice(0, 4));
            setMatchedLoopholes(loopholes.slice(0, 3));
        } else {
            setMatchedPlainLaws([]);
            setMatchedArticles([]);
            setMatchedCrimes([]);
            setMatchedLoopholes([]);
        }
        setError("");
        setLawMeta(null);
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
        setSessionExpired(false);
        const applySearchResult = (result) => {
            const plain = result.matchedPlainLaws || [];
            const arts = result.matchedArticles || [];
            const crimes = result.matchedCrimes || [];
            const loops = result.matchedLoopholes || [];

            setResponse(result.data || "");
            setMatchedPlainLaws(plain);
            setMatchedArticles(arts);
            setMatchedCrimes(crimes);
            setMatchedLoopholes(loops);
            setLawMeta({
                aiUsed: Boolean(result.aiUsed),
                modelUsed: result.modelUsed || "",
                source: result.source || "",
                directMatch: Boolean(result.directMatch),
                totalMatches: result.totalMatches || 0,
                crosswalk: Array.isArray(result.crosswalk)
                    ? result.crosswalk
                    : [],
                guide: result.lawBookGuide || null,
            });

            const entry = {
                ...(result.historyEntry || {}),
                id: result.historyEntry?.id || `h_${Date.now()}`,
                query: cleanQuery,
                lang,
                source: result.source || "lawexplorer",
                law_title:
                    result.historyEntry?.law_title ||
                    plain[0]?.title ||
                    crimes[0]?.crime ||
                    arts[0]?.title ||
                    "General Indian Law Guidance",
                law_section:
                    result.historyEntry?.law_section ||
                    plain[0]?.law ||
                    crimes[0]?.sections ||
                    arts[0]?.article ||
                    "Constitution of India",
                response: result.data || "",
                matched_plain_laws: plain,
                matched_articles: arts,
                matched_crimes: crimes,
                matched_loopholes: loops,
                created_at:
                    result.historyEntry?.created_at || new Date().toISOString(),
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
        };

        try {
            const result = await promptOpenAI(cleanQuery, lang);
            applySearchResult(result);
        } catch (err) {
            if (err?.response?.status === 401) {
                if (auth.currentUser) {
                    try {
                        const retryResult = await promptOpenAI(
                            cleanQuery,
                            lang,
                            { forceRefresh: true },
                        );
                        applySearchResult(retryResult);
                        return;
                    } catch (retryErr) {
                        if (retryErr?.response?.status !== 401) {
                            setError(
                                retryErr?.response?.data?.message ||
                                    "Unable to fetch law details right now. Please try again.",
                            );
                            return;
                        }
                    }
                }
                setSessionExpired(true);
                setError(
                    "Your sign-in session expired. Please sign in again to continue searching.",
                );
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

    const renderSavedPanel = () => (
        <div className="bg-[#0d061d] border border-purple-400/20 rounded-2xl lg:rounded-xl p-4 h-fit">
            <div className="flex items-center gap-1 p-1 bg-[#160a30] border border-purple-400/20 rounded-xl lg:rounded-lg mb-3">
                <button
                    type="button"
                    onClick={() => setSidebarTab("history")}
                    className={`flex-1 flex items-center justify-center gap-1.5 min-h-[40px] lg:min-h-0 py-1.5 rounded-lg lg:rounded-md text-xs font-semibold transition cursor-pointer ${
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
                    className={`flex-1 flex items-center justify-center gap-1.5 min-h-[40px] lg:min-h-0 py-1.5 rounded-lg lg:rounded-md text-xs font-semibold transition cursor-pointer ${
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
                                className="text-xs text-red-300 hover:text-red-200 underline min-h-[32px] px-1 cursor-pointer"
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
                        <ul className="divide-y divide-purple-400/10 lg:max-h-[65vh] lg:overflow-y-auto mt-1">
                            {history.map((item) => (
                                <li
                                    key={item.id}
                                    onClick={() => restoreHistoryItem(item)}
                                    className="py-3 px-2 rounded-lg hover:bg-[#1a0c36] active:bg-[#1a0c36] cursor-pointer transition"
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
                                            className="text-gray-400 hover:text-red-300 shrink-0 min-w-[36px] min-h-[36px] -mr-1.5 -mt-1.5 flex items-center justify-center rounded-lg cursor-pointer"
                                        >
                                            <Trash2 className="w-4 h-4 lg:w-3.5 lg:h-3.5" />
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
                        <ul className="divide-y divide-purple-400/10 lg:max-h-[65vh] lg:overflow-y-auto mt-1">
                            {bookmarks.map((b) => (
                                <li
                                    key={b.id}
                                    onClick={() => {
                                        setActiveTab("search");
                                        setPrompt({ data: b.title });
                                        runSearch(b.title);
                                    }}
                                    className="py-3 px-2 rounded-lg hover:bg-[#1a0c36] active:bg-[#1a0c36] cursor-pointer transition"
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
                                            className="text-gray-400 hover:text-red-300 shrink-0 min-w-[36px] min-h-[36px] -mr-1.5 -mt-1.5 flex items-center justify-center rounded-lg cursor-pointer"
                                        >
                                            <Trash2 className="w-4 h-4 lg:w-3.5 lg:h-3.5" />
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
            <div className="mt-3 pt-2.5 border-t border-white/10 flex items-center justify-between text-[11px] text-white/50">
                <button
                    type="button"
                    onClick={handleExportVault}
                    className="inline-flex items-center gap-1 hover:text-[#E8C98A] transition cursor-pointer"
                >
                    <Download className="w-3 h-3" />
                    Export backup
                </button>
                <button
                    type="button"
                    onClick={handleOpenVault}
                    className="hover:text-[#E8C98A] transition cursor-pointer"
                >
                    Account data
                </button>
            </div>
        </div>
    );

    const hasSearchResults =
        Boolean(response) ||
        matchedPlainLaws.length > 0 ||
        matchedCrimes.length > 0 ||
        matchedLoopholes.length > 0 ||
        matchedArticles.length > 0;

    return (
        <div className="relative min-h-[100dvh] bg-[#05020C] lg:bg-[#060211] text-white flex flex-col overflow-x-hidden">
            {/* Subtle ambient obsidian/gold/violet aurora glow */}
            <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden z-0">
                <div className="shaastra-aurora opacity-30" />
            </div>
            {/* Compact Sticky Mobile Header (< lg) — Apple Liquid Glass */}
            <header className="lg:hidden sticky top-0 z-30 h-14 px-3.5 flex items-center justify-between gap-2 bg-[#070410]/72 backdrop-blur-2xl border-b border-white/[0.08] print:hidden">
                <Link href="/" className="flex items-center gap-2 min-w-0 shrink">
                    <Image
                        src={logo}
                        alt="lawExplorer logo"
                        className="h-6 w-6 shrink-0"
                    />
                    <span className="brand-title-fancy text-[14px] min-[390px]:text-[15px] tracking-[0.06em] truncate">
                        {t.brand}
                    </span>
                </Link>

                <div className="flex items-center gap-1.5 shrink-0">
                    <button
                        type="button"
                        onClick={() => setSosOpen(true)}
                        aria-label="Open emergency helplines"
                        className="apple-glass-pill inline-flex items-center gap-1 h-9 px-2.5 rounded-full text-[#F4DDA8] text-[11px] font-semibold tracking-wide active:scale-95 transition cursor-pointer shrink-0"
                    >
                        <PhoneCall className="w-3.5 h-3.5 shrink-0" />
                        <span className="hidden min-[370px]:inline">SOS</span>
                    </button>
                    <LanguageMenu compact />
                    <button
                        type="button"
                        onClick={handleSignOut}
                        aria-label="Sign out"
                        className="apple-glass-pill inline-flex items-center justify-center w-9 h-9 rounded-full text-white/80 active:scale-95 transition cursor-pointer shrink-0"
                    >
                        <LogOut className="w-3.5 h-3.5" />
                    </button>
                </div>
            </header>

            {/* Desktop Header (lg+) — Clean & Focused */}
            <header className="hidden lg:block bg-[#080414]/95 border-b border-white/10 py-3.5 px-6 print:hidden">
                <div className="max-w-7xl mx-auto flex flex-row items-center justify-between gap-4">
                    <Link href="/" className="flex flex-row items-center gap-3 shrink-0 group">
                        <Image
                            src={logo}
                            alt="lawExplorer logo"
                            className="h-9 w-9 shrink-0 transition-transform duration-300 group-hover:scale-105"
                        />
                        <div className="flex flex-col leading-tight">
                            <span className="brand-title-fancy text-xl whitespace-nowrap">
                                {t.brand}
                            </span>
                            <span className="text-[10px] uppercase tracking-[0.2em] text-[#E8C98A]/75 whitespace-nowrap">
                                Indian Legal Companion
                            </span>
                        </div>
                    </Link>

                    <div className="flex items-center gap-3">
                        <div className="flex items-center gap-1 p-1 bg-[#120926] border border-white/10 rounded-xl">
                            <button
                                type="button"
                                onClick={() => setActiveTab("search")}
                                className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-sm font-semibold transition whitespace-nowrap shrink-0 cursor-pointer ${
                                    activeTab === "search"
                                        ? "bg-[#E8C98A] text-[#0b0614]"
                                        : "text-white/75 hover:text-white"
                                }`}
                            >
                                <Search className="w-3.5 h-3.5" />
                                Ask a Law
                            </button>
                            <button
                                type="button"
                                onClick={() => setActiveTab("constitution")}
                                className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-sm font-semibold transition whitespace-nowrap shrink-0 cursor-pointer ${
                                    activeTab === "constitution"
                                        ? "bg-[#E8C98A] text-[#0b0614]"
                                        : "text-white/75 hover:text-white"
                                }`}
                            >
                                <BookOpen className="w-3.5 h-3.5" />
                                Articles
                            </button>
                        </div>

                        <LanguageMenu compact />

                        <button
                            type="button"
                            onClick={handleSignOut}
                            className="flex items-center gap-1.5 text-xs font-medium bg-white/[0.04] hover:bg-red-950/60 border border-white/12 text-white/85 px-3.5 py-2.5 rounded-xl transition whitespace-nowrap shrink-0 cursor-pointer"
                        >
                            <LogOut className="w-3.5 h-3.5" />
                            Sign Out
                        </button>
                    </div>
                </div>
            </header>

            {/* Spacer intentionally clean — emergency helplines live in the quiet footer below */}

            {/* Main Content */}
            <div
                className={`relative z-10 flex-1 max-w-7xl w-full mx-auto px-4 lg:pb-16 pt-4 lg:pt-6 grid grid-cols-1 lg:grid-cols-[1fr_330px] gap-6 ${
                    activeTab === "search"
                        ? "pb-[calc(10.5rem+env(safe-area-inset-bottom))]"
                        : "pb-[calc(5.75rem+env(safe-area-inset-bottom))]"
                }`}
            >
                <main className="min-w-0">
                    {activeTab === "constitution" ? null : activeTab === "saved" ? (
                        <div className="lg:hidden space-y-4">
                            <div className="relative h-32 w-full rounded-2xl overflow-hidden border border-white/15 shadow-xl">
                                <Image
                                    src={hawaMahalImg}
                                    alt="Hawa Mahal in Jaipur, Rajasthan"
                                    fill
                                    sizes="100vw"
                                    className="object-cover object-center"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-[#05020C] via-[#05020C]/55 to-transparent" />
                                <div className="absolute inset-x-0 bottom-0 p-4">
                                    <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#E8C98A]">
                                        Personal Library
                                    </div>
                                    <div className="font-editorial text-xl font-bold text-white leading-tight">
                                        Saved Laws &amp; History
                                    </div>
                                </div>
                            </div>
                            {renderSavedPanel()}
                        </div>
                    ) : null}
                    {activeTab !== "constitution" ? (
                        <div className={activeTab === "saved" ? "hidden lg:flex lg:flex-col lg:gap-6" : "flex flex-col gap-5 sm:gap-6"}>
                            {/* Desktop Search Form (lg+) */}
                            <form onSubmit={handleClick} className="hidden lg:block w-full print:hidden">
                                <label
                                    htmlFor="law-query"
                                    className="block text-sm text-purple-200/90 mb-2 leading-snug"
                                >
                                    Describe your problem in simple words — get the exact Indian law, punishment, and practical next steps.
                                </label>
                                <div className="flex flex-row items-center bg-[#0f0622] p-2 rounded-xl border border-purple-400/25 gap-2 shadow-lg">
                                    <textarea
                                        id="law-query"
                                        rows={2}
                                        className="appearance-none bg-[#1a0c36] border border-purple-400/20 w-full py-3 px-4 rounded-lg text-sm text-white leading-snug min-h-[68px] focus:outline-none focus:border-amber-300 transition-colors"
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
                                            className={`inline-flex items-center justify-center p-3 rounded-lg border transition shrink-0 cursor-pointer ${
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
                                            className="btn-shimmer bg-[#E8C98A] hover:bg-[#f2d9a4] disabled:opacity-50 text-[#0b0614] font-bold text-sm px-6 py-3 rounded-xl cursor-pointer whitespace-nowrap transition"
                                        >
                                            {loading ? "Searching..." : "Search Law"}
                                        </button>
                                    </div>
                                </div>
                            </form>

                            {/* Desktop Quick Suggestions — 4 clean single-row options */}
                            <div className="hidden lg:flex flex-wrap gap-2 print:hidden">
                                {QUICK_QUERIES.map((q) => (
                                    <button
                                        key={q}
                                        type="button"
                                        onClick={() => {
                                            setPrompt({ data: q });
                                            runSearch(q);
                                        }}
                                        className="text-xs bg-white/[0.04] hover:bg-[#E8C98A]/15 border border-white/12 hover:border-[#E8C98A]/35 text-white/80 hover:text-[#F2DFB4] px-3.5 py-1.5 rounded-full transition cursor-pointer"
                                    >
                                        {q}
                                    </button>
                                ))}
                            </div>

                            {/* Mobile Photo Hero & 2x2 Real-Photo Topic Cards (< lg) */}
                            {!hasSearchResults && !loading && (
                                <section className="lg:hidden pt-1 pb-2 space-y-3.5">
                                    <div className="relative h-48 w-full rounded-[28px] overflow-hidden shadow-[0_16px_40px_rgba(0,0,0,0.45)] border border-white/[0.12]">
                                        <Image
                                            src={rashtrapatiImg}
                                            alt="Rashtrapati Bhavan and Kartavya Path in New Delhi at twilight"
                                            fill
                                            sizes="100vw"
                                            priority
                                            className="object-cover object-center"
                                        />
                                        <div
                                            aria-hidden="true"
                                            className="absolute inset-0 bg-gradient-to-t from-[#05020C] via-[#05020C]/45 to-[#05020C]/15"
                                        />
                                        <div className="absolute inset-x-0 bottom-0 p-4 space-y-1">
                                            <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-[#E8C98A]">
                                                <span className="w-4 h-px bg-[#E8C98A]" />
                                                <span>Constitution &amp; Central Acts</span>
                                            </div>
                                            <h1 className="font-editorial text-[1.55rem] leading-[1.12] font-bold text-white">
                                                Know your rights in plain words.
                                            </h1>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-3">
                                        {MOBILE_TOPICS.map((topic, idx) => {
                                            const Icon = topic.icon;
                                            return (
                                                <TiltSpotlightCard
                                                    as="button"
                                                    key={topic.label}
                                                    type="button"
                                                    maxTilt={6}
                                                    onClick={() => {
                                                        setPrompt({ data: topic.query });
                                                        runSearch(topic.query);
                                                    }}
                                                    className={`glow-border-card relative h-36 rounded-2xl overflow-hidden border border-white/15 text-left active:scale-[0.98] transition shadow-lg cursor-pointer group ${
                                                        idx === 0
                                                            ? "animate-fade-up"
                                                            : idx === 1
                                                              ? "animate-fade-up-delay-1"
                                                              : idx === 2
                                                                ? "animate-fade-up-delay-2"
                                                                : "animate-fade-up-delay-3"
                                                    }`}
                                                >
                                                    <Image
                                                        src={topic.image}
                                                        alt={topic.alt}
                                                        fill
                                                        sizes="50vw"
                                                        className="object-cover object-center transition-transform duration-500 group-hover:scale-105"
                                                    />
                                                    <div
                                                        aria-hidden="true"
                                                        className="absolute inset-0 bg-gradient-to-t from-[#05020C]/95 via-[#05020C]/48 to-[#05020C]/15"
                                                    />
                                                    <div className="relative z-10 h-full p-3.5 flex flex-col justify-between">
                                                        <div className="w-8 h-8 rounded-xl bg-[#0b0614]/70 backdrop-blur-md border border-[#E8C98A]/35 flex items-center justify-center text-[#E8C98A]">
                                                            <Icon className="w-4 h-4" />
                                                        </div>
                                                        <div>
                                                            <div className="text-sm font-bold text-white leading-tight drop-shadow">
                                                                {topic.label}
                                                            </div>
                                                            <div className="text-[11px] text-white/75 mt-0.5 leading-snug">
                                                                {topic.sub}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </TiltSpotlightCard>
                                            );
                                        })}
                                    </div>
                                </section>
                            )}

                            {loading && (
                                <div className="glow-border-card rounded-2xl border border-[#E8C98A]/30 bg-[#100920]/90 p-5 space-y-3 text-sm text-[#F2DFB4] animate-fade-up">
                                    <div className="flex items-center gap-3">
                                        <span className="w-2.5 h-2.5 rounded-full bg-[#E8C98A] animate-pulse shrink-0 shadow-[0_0_12px_rgba(232,201,138,0.85)]" />
                                        <DecodeText text="Searching Constitution & Central Acts..." />
                                    </div>
                                    <div className="shaastra-loader-track w-full">
                                        <div className="shaastra-loader-bar" />
                                    </div>
                                </div>
                            )}

                            {(error || sessionExpired) && (
                                <div className="bg-red-950/55 border border-red-400/40 text-red-100 px-4 py-3.5 rounded-2xl text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                    <div className="flex items-start gap-2.5">
                                        <AlertTriangle className="w-4 h-4 text-red-300 shrink-0 mt-0.5" />
                                        <span>
                                            {error ||
                                                "Your sign-in session expired. Please sign in again to continue searching."}
                                        </span>
                                    </div>
                                    {sessionExpired && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                clearClientSession();
                                                router.push("/login");
                                            }}
                                            className="shrink-0 min-h-[40px] px-4 rounded-xl bg-white text-neutral-950 font-semibold text-xs hover:bg-neutral-100 transition cursor-pointer"
                                        >
                                            Sign In Again
                                        </button>
                                    )}
                                </div>
                            )}

                            {/* Updated IPC/CrPC/IEA Mapping Note (only shown when relevant) */}
                            {lawMeta?.crosswalk?.length > 0 && hasSearchResults && (
                                <div className="rounded-xl border border-[#E8C98A]/30 bg-[#160f24] px-4 py-2.5 flex items-start gap-2.5 text-xs text-[#F2DFB4]">
                                    <ArrowRightLeft className="w-4 h-4 text-[#E8C98A] shrink-0 mt-0.5" />
                                    <div className="space-y-0.5 min-w-0">
                                        <div className="font-semibold text-[#E8C98A]">
                                            Updated Law Mapping
                                        </div>
                                        <div className="text-white/80 leading-relaxed">
                                            {lawMeta.crosswalk
                                                .slice(0, 3)
                                                .map((c) =>
                                                    typeof c === "string"
                                                        ? c
                                                        : c.label ||
                                                          `${c.oldAct || ""} ${c.oldSection || ""} → ${c.newAct || ""} ${c.newSection || ""}`,
                                                )
                                                .join(" · ")}
                                        </div>
                                    </div>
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
                                                <TiltSpotlightCard
                                                    key={item.id}
                                                    maxTilt={3}
                                                    className="glow-border-card animate-fade-up bg-[#110822] border border-emerald-500/35 rounded-xl p-5 space-y-3"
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
                                                            className={`inline-flex items-center justify-center min-w-[40px] min-h-[40px] sm:min-w-0 sm:min-h-0 p-2 rounded-xl sm:rounded-lg border transition shrink-0 cursor-pointer print:hidden ${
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
                                                </TiltSpotlightCard>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                            {/* Full formatted Advocate Response */}
                            {response && (
                                <div className="glow-border-card animate-fade-up-delay-1 bg-[#110822] border border-purple-400/30 rounded-2xl sm:rounded-xl p-4 sm:p-6 space-y-4">
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-purple-400/20">
                                        <h2 className="font-editorial text-lg sm:text-xl font-bold text-purple-200">
                                            {t.analysisHeading}
                                        </h2>
                                        <div className="flex items-center gap-2 print:hidden">
                                            <button
                                                type="button"
                                                onClick={handleReadAloud}
                                                className="flex items-center gap-1.5 text-xs bg-white/[0.05] hover:bg-white/10 border border-white/12 text-white/85 px-3 min-h-[36px] sm:min-h-0 sm:py-1.5 rounded-lg transition whitespace-nowrap shrink-0 cursor-pointer"
                                            >
                                                {isSpeaking ? (
                                                    <>
                                                        <VolumeX className="w-3.5 h-3.5 text-[#E8C98A]" />
                                                        Stop
                                                    </>
                                                ) : (
                                                    <>
                                                        <Volume2 className="w-3.5 h-3.5 text-[#E8C98A]" />
                                                        Listen
                                                    </>
                                                )}
                                            </button>
                                            <button
                                                type="button"
                                                onClick={handleCopyAnswer}
                                                className="flex items-center gap-1.5 text-xs bg-white/[0.05] hover:bg-white/10 border border-white/12 text-white/85 px-3 min-h-[36px] sm:min-h-0 sm:py-1.5 rounded-lg transition whitespace-nowrap shrink-0 cursor-pointer"
                                            >
                                                {copied ? (
                                                    <>
                                                        <Check className="w-3.5 h-3.5 text-emerald-300" />
                                                        Copied
                                                    </>
                                                ) : (
                                                    <>
                                                        <Copy className="w-3.5 h-3.5 text-[#E8C98A]" />
                                                        Copy
                                                    </>
                                                )}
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
                                                <TiltSpotlightCard
                                                    key={c.crime}
                                                    maxTilt={4}
                                                    className="glow-border-card animate-fade-up bg-[#140a28] border border-purple-400/20 rounded-xl p-4 flex flex-col gap-2"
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
                                                </TiltSpotlightCard>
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
                                                <TiltSpotlightCard
                                                    key={loop.title}
                                                    maxTilt={4}
                                                    className="glow-border-card animate-fade-up bg-[#140a28] border border-purple-400/20 rounded-xl p-4 flex flex-col gap-2"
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
                                                </TiltSpotlightCard>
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
                            <div className="relative overflow-hidden rounded-2xl border border-[#E8C98A]/30 shadow-xl">
                                <Image
                                    src={constitutionBookImg}
                                    alt="The Constitution of India original book"
                                    fill
                                    sizes="100vw"
                                    className="object-cover object-center"
                                />
                                <div
                                    aria-hidden="true"
                                    className="absolute inset-0 bg-gradient-to-t from-[#05020C]/95 via-[#05020C]/78 to-[#05020C]/62"
                                />
                                <div className="relative z-10 p-5 sm:p-6 space-y-2">
                                    <div className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#E8C98A]">
                                        Supreme Law of India
                                    </div>
                                    <h2 className="font-editorial text-2xl font-bold text-white">
                                        {CONSTITUTION_PREAMBLE.title}
                                    </h2>
                                    <p className="text-sm sm:text-base text-white/90 leading-relaxed italic">
                                        {CONSTITUTION_PREAMBLE.text}
                                    </p>
                                </div>
                            </div>

                            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
                                <div className="flex flex-nowrap items-center gap-1 p-1 bg-[#14082b] border border-purple-400/20 rounded-xl sm:rounded-lg max-w-full overflow-x-auto no-scrollbar self-start">
                                    <button
                                        type="button"
                                        onClick={() => setConstitutionView("articles")}
                                        className={`px-3.5 sm:px-3 min-h-[40px] sm:min-h-0 sm:py-1.5 rounded-lg sm:rounded-md text-xs font-semibold transition whitespace-nowrap shrink-0 cursor-pointer ${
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
                                        className={`px-3.5 sm:px-3 min-h-[40px] sm:min-h-0 sm:py-1.5 rounded-lg sm:rounded-md text-xs font-semibold transition whitespace-nowrap shrink-0 cursor-pointer ${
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
                                        className={`px-3.5 sm:px-3 min-h-[40px] sm:min-h-0 sm:py-1.5 rounded-lg sm:rounded-md text-xs font-semibold transition whitespace-nowrap shrink-0 cursor-pointer ${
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
                                    className="flex-1 bg-[#1a0c36] border border-purple-400/25 rounded-xl sm:rounded-lg px-4 min-h-[46px] sm:min-h-0 sm:py-2 text-base sm:text-sm text-white focus:outline-none focus:border-amber-300"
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
                                            <TiltSpotlightCard
                                                key={art.article}
                                                maxTilt={4}
                                                className="glow-border-card bg-[#110822] border border-purple-400/20 rounded-xl p-5 flex flex-col justify-between gap-3"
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
                                            </TiltSpotlightCard>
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

                {/* Right Sidebar: Search History & Saved Bookmarks (Desktop lg+) */}
                <aside className="hidden lg:block h-fit lg:sticky lg:top-4 print:hidden">
                    {renderSavedPanel()}
                </aside>
            </div>

            {/* Private Per-User Data Vault Modal — Bottom Sheet on Mobile */}
            {vaultOpen && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="My Private Data Table"
                    onClick={() => setVaultOpen(false)}
                    className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4 print:hidden"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="w-full sm:max-w-2xl max-h-[90dvh] sm:max-h-[85vh] overflow-hidden flex flex-col bg-[#0e0620] border border-purple-400/35 border-b-0 sm:border-b rounded-t-[28px] sm:rounded-2xl shadow-2xl animate-sheet-up sm:animate-none"
                    >
                        <div className="sm:hidden w-10 h-1 rounded-full bg-white/25 mx-auto mt-3 shrink-0" aria-hidden="true" />
                        <div className="flex items-start justify-between gap-4 px-5 py-4 sm:p-5 border-b border-purple-400/20">
                            <div className="min-w-0">
                                <div className="flex items-center gap-2 text-amber-200 font-editorial text-xl font-bold">
                                    <ShieldCheck className="w-5 h-5 shrink-0" />
                                    <span className="truncate">My Private Data Table</span>
                                </div>
                                <p className="text-xs text-purple-200/80 mt-1 truncate">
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
                                className="inline-flex items-center justify-center min-w-[40px] min-h-[40px] sm:min-w-0 sm:min-h-0 p-2 sm:p-1.5 rounded-xl sm:rounded-lg border border-purple-400/25 text-purple-200 hover:text-white shrink-0 cursor-pointer"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-5 space-y-5 text-sm">
                            <div className="rounded-lg bg-emerald-950/30 border border-emerald-500/30 p-3 text-xs text-emerald-100 leading-relaxed">
                                {firebaseUser
                                    ? `Synced privately to Firebase Firestore (${FIREBASE_PROJECT_ID}). Every search, bookmark, language preference, and guide conversation is stored strictly under your UID.`
                                    : "Every record shown here is read strictly from your own isolated user table. Connect Google below to save all searches, bookmarks, language preferences, and guide chats to Firebase Firestore."}
                            </div>

                            {!firebaseUser && (
                                <div className="rounded-xl bg-[#160b2e] border border-amber-300/35 p-4 space-y-2.5">
                                    <div className="text-xs font-semibold text-amber-200">
                                        Save All Data to Firebase Cloud
                                    </div>
                                    <p className="text-xs text-purple-100/80 leading-relaxed">
                                        You are currently signed in via{" "}
                                        <span className="capitalize font-medium text-white">
                                            {session?.user?.provider || "phone"}
                                        </span>
                                        . Connect your Google account to automatically upload and sync all your searches, bookmarks, preferred language, and helper chat history to Firebase Firestore.
                                    </p>
                                    <GoogleSignInButton
                                        label="Connect Google & Sync to Firebase"
                                        onSuccess={handleGoogleCloudConnect}
                                        onError={(msg) => setSyncStatus(msg)}
                                    />
                                </div>
                            )}

                            {syncStatus && (
                                <div className="rounded-lg bg-purple-950/60 border border-purple-400/35 px-3 py-2 text-xs text-purple-100">
                                    {syncStatus}
                                </div>
                            )}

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
                                            <div className="text-purple-300">Storage Engine</div>
                                            <div className="font-semibold text-white mt-0.5">
                                                {firebaseUser
                                                    ? "Firebase Firestore"
                                                    : vaultData?.profile?.provider ||
                                                      session?.user?.provider ||
                                                      "Local Vault"}
                                            </div>
                                        </div>
                                        <div className="bg-[#160b2e] border border-purple-400/20 rounded-lg p-3 tabular-nums">
                                            <div className="text-purple-300">Synced Records</div>
                                            <div className="font-semibold text-white mt-0.5">
                                                {history.length} searches · {bookmarks.length} saved
                                                {typeof vaultData?.counts?.helperMessages === "number"
                                                    ? ` · ${vaultData.counts.helperMessages} guide`
                                                    : ""}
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

                        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-2.5 sm:gap-3 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:pb-4 border-t border-purple-400/20 bg-[#0a0418]">
                            <button
                                type="button"
                                onClick={handleExportVault}
                                className="flex items-center justify-center gap-1.5 text-xs bg-[#1e0f3d] hover:bg-[#321863] border border-purple-400/30 text-purple-100 px-3.5 min-h-[46px] sm:min-h-0 sm:py-2 rounded-xl sm:rounded-lg transition cursor-pointer"
                            >
                                <Download className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                                Export My Table (JSON)
                            </button>
                            <button
                                type="button"
                                onClick={() => setVaultOpen(false)}
                                className="text-xs bg-[#8233A8] hover:bg-[#9b44c4] text-white font-semibold px-4 min-h-[46px] sm:min-h-0 sm:py-2 rounded-xl sm:rounded-lg transition cursor-pointer"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Pinned-Above-Dock Apple Liquid Glass Mobile Search Capsule (< lg) */}
            {activeTab === "search" && (
                <form
                    onSubmit={handleClick}
                    className="lg:hidden fixed inset-x-0 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-30 px-4 print:hidden"
                >
                    <div className="apple-glass max-w-[380px] mx-auto flex items-center gap-1.5 p-1.5 pl-4 rounded-full">
                        <input
                            type="text"
                            name="data"
                            value={prompt.data}
                            onChange={handleChange}
                            placeholder="Ask any Indian law..."
                            aria-label="Ask about any Indian law"
                            className="flex-1 min-w-0 bg-transparent text-[15px] text-white placeholder:text-white/45 py-2 focus:outline-none"
                        />
                        <button
                            type="button"
                            onClick={handleVoiceInput}
                            aria-label={isListening ? "Stop voice input" : "Speak your question"}
                            className={`inline-flex items-center justify-center w-10 h-10 rounded-full transition shrink-0 cursor-pointer active:scale-95 ${
                                isListening
                                    ? "bg-red-500 text-white"
                                    : "bg-white/[0.1] text-white/85 active:bg-white/20"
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
                            aria-label="Search law"
                            className="apple-cta-gold inline-flex items-center justify-center w-10 h-10 rounded-full text-[#110b19] font-bold disabled:opacity-50 active:scale-95 transition shrink-0 cursor-pointer"
                        >
                            <ArrowUp className="w-5 h-5" strokeWidth={2.5} />
                        </button>
                    </div>
                </form>
            )}

            {/* Mobile Apple Liquid Glass SOS Helplines Sheet */}
            {sosOpen && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="India Emergency Helplines"
                    onClick={() => setSosOpen(false)}
                    className="lg:hidden fixed inset-0 z-50 bg-black/55 backdrop-blur-md flex items-end print:hidden"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="animate-sheet-up apple-glass-sheet w-full rounded-t-[32px] px-5 pt-2.5 pb-[calc(1.75rem+env(safe-area-inset-bottom))]"
                    >
                        <div className="w-9 h-[5px] rounded-full bg-white/30 mx-auto mb-4" aria-hidden="true" />
                        <div className="flex items-center justify-between mb-3 px-1">
                            <h2 className="text-[19px] font-bold tracking-[-0.02em] text-white">
                                Emergency Helplines
                            </h2>
                            <button
                                type="button"
                                onClick={() => setSosOpen(false)}
                                aria-label="Close helplines"
                                className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-white/[0.12] text-white/85 active:scale-95 transition cursor-pointer"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <div className="rounded-[22px] bg-white/[0.06] divide-y divide-white/[0.08] overflow-hidden">
                            {HELPLINES.map((h) => (
                                <a
                                    key={h.number}
                                    href={`tel:${h.number}`}
                                    className="flex items-center justify-between gap-4 py-3.5 px-4 active:bg-white/[0.08] transition"
                                >
                                    <div>
                                        <div className="text-[15px] font-semibold text-white">
                                            {h.label} Helpline
                                        </div>
                                        <div className="text-[12px] text-white/55">
                                            {h.note}
                                        </div>
                                    </div>
                                    <span className="text-[16px] font-bold text-[#F4DDA8] tabular-nums">
                                        {h.number}
                                    </span>
                                </a>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {/* Quiet Desktop Helpline Footer (lg+) */}
            <footer className="hidden lg:flex border-t border-white/10 bg-[#070312] px-6 py-3 items-center justify-between text-xs text-white/55 print:hidden">
                <span className="inline-flex items-center gap-1.5 text-[#E8C98A]/90 font-medium">
                    <PhoneCall className="w-3.5 h-3.5" />
                    Emergency Helplines
                </span>
                <div className="flex items-center gap-5 tabular-nums">
                    {HELPLINES.map((h) => (
                        <a
                            key={h.number}
                            href={`tel:${h.number}`}
                            className="hover:text-[#E8C98A] transition"
                        >
                            {h.label} <strong className="text-white/85">{h.number}</strong>
                        </a>
                    ))}
                </div>
            </footer>

            {/* Mobile Fixed Floating Pill Navigation Dock (< lg) */}
            <MobileChatNav
                activeTab={activeTab}
                onSelectTab={(tab) => {
                    setVaultOpen(false);
                    setActiveTab(tab);
                }}
            />
        </div>
    );
};

export default Chat;
