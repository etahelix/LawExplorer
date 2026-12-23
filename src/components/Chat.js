import React, { useState } from "react";
import Link from "next/link";
import logo from "../assets/logo_white.svg";
import Image from "next/image";
import { promptOpenAI } from "@/utils/rest";
import {
    CONSTITUTION_PREAMBLE,
    CONSTITUTION_ARTICLES,
    searchLegalKnowledge,
} from "@/data/indianConstitution";

const QUICK_QUERIES = [
    "Article 21 Right to Life",
    "Murder punishment BNS IPC",
    "Default Bail & Arrest Loopholes",
    "Anti-Defection 10th Schedule Loophole",
    "Money Bill Article 110",
    "Cybercrime & Electronic Evidence",
];

const Chat = () => {
    const [activeTab, setActiveTab] = useState("search");
    const [response, setResponse] = useState("");
    const [matchedArticles, setMatchedArticles] = useState([]);
    const [matchedCrimes, setMatchedCrimes] = useState([]);
    const [matchedLoopholes, setMatchedLoopholes] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [constitutionFilter, setConstitutionFilter] = useState("");
    const [prompt, setPrompt] = useState({
        data: "",
    });

    async function runSearch(queryText) {
        const cleanQuery = (queryText || "").trim();
        if (!cleanQuery) return;

        setLoading(true);
        setError("");
        try {
            const result = await promptOpenAI(cleanQuery);
            setResponse(result.data || "");
            setMatchedArticles(result.matchedArticles || []);
            setMatchedCrimes(result.matchedCrimes || []);
            setMatchedLoopholes(result.matchedLoopholes || []);
        } catch (err) {
            console.log(err);
            const local = searchLegalKnowledge(cleanQuery);
            setMatchedArticles(local.articles);
            setMatchedCrimes(local.crimes);
            setMatchedLoopholes(local.loopholes || []);
            setError("Unable to reach AI service. Showing local Constitution & Law matches.");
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

    const filteredArticles = CONSTITUTION_ARTICLES.filter((item) => {
        const q = constitutionFilter.toLowerCase().trim();
        if (!q) return true;
        return (
            item.article.toLowerCase().includes(q) ||
            item.part.toLowerCase().includes(q) ||
            item.title.toLowerCase().includes(q) ||
            item.summary.toLowerCase().includes(q)
        );
    });

    return (
        <div className="min-h-screen bg-[#000113] text-white flex flex-col">
            {/* Header */}
            <div className="bg-gradient-to-b from-[#8233A8] to-[#000113] py-6 px-4">
                <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
                    <Link href="/" className="flex flex-row items-center">
                        <Image src={logo} alt="lawExplorer logo" className="pr-2 h-10 w-auto" />
                        <div className="flex flex-col pl-2 text-white">
                            <div className="font-bold text-2xl">lawExplorer</div>
                            <div className="text-xs text-purple-200">
                                AI Advocate & Constitution of India • Eta Helix
                            </div>
                        </div>
                    </Link>

                    <div className="flex gap-2">
                        <button
                            type="button"
                            onClick={() => setActiveTab("search")}
                            className={`px-4 py-2 rounded-md text-sm font-semibold transition ${
                                activeTab === "search"
                                    ? "bg-[#8233A8] text-white"
                                    : "bg-[#200D38] text-purple-200 hover:bg-[#35175c]"
                            }`}
                        >
                            AI Advocate Search
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveTab("constitution")}
                            className={`px-4 py-2 rounded-md text-sm font-semibold transition ${
                                activeTab === "constitution"
                                    ? "bg-[#8233A8] text-white"
                                    : "bg-[#200D38] text-purple-200 hover:bg-[#35175c]"
                            }`}
                        >
                            Constitution of India
                        </button>
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div className="flex-1 max-w-5xl w-full mx-auto px-4 pb-16">
                {activeTab === "search" ? (
                    <div className="flex flex-col gap-6 pt-4">
                        <form onSubmit={handleClick} className="w-full">
                            <div className="flex items-center bg-black p-2 rounded-lg border border-[#3a1a5e]">
                                <textarea
                                    rows={2}
                                    className="appearance-none bg-[#200D38] border-b-2 border-white w-full py-3 px-4 rounded-md text-white leading-tight focus:outline-none focus:border-[#8233A8]"
                                    placeholder="Search any Indian law, Constitution article, or crime (e.g., Theft punishment, Article 21, Cybercrime)..."
                                    onChange={handleChange}
                                    name="data"
                                    value={prompt.data}
                                />
                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="bg-[#8233A8] hover:bg-[#6b288a] active:bg-[#4c1b63] disabled:opacity-50 text-white font-bold px-5 py-3 rounded-md ml-2 cursor-pointer whitespace-nowrap"
                                >
                                    {loading ? "Analyzing..." : "Ask Advocate"}
                                </button>
                            </div>
                        </form>

                        {/* Quick search chips */}
                        <div className="flex flex-wrap gap-2">
                            {QUICK_QUERIES.map((q) => (
                                <button
                                    key={q}
                                    type="button"
                                    onClick={() => {
                                        setPrompt({ data: q });
                                        runSearch(q);
                                    }}
                                    className="text-xs bg-[#200D38] hover:bg-[#8233A8] border border-[#4c1b63] text-purple-100 px-3 py-1.5 rounded-full transition"
                                >
                                    {q}
                                </button>
                            ))}
                        </div>

                        {error && (
                            <div className="bg-red-900/40 border border-red-500/50 text-red-200 px-4 py-3 rounded-md text-sm">
                                {error}
                            </div>
                        )}

                        {/* AI Advocate Response */}
                        {response && (
                            <div className="bg-[#110822] border border-[#4c1b63] rounded-lg p-6">
                                <h2 className="text-lg font-bold text-purple-300 mb-3">
                                    Advocate Legal Analysis
                                </h2>
                                <div className="text-gray-100 whitespace-pre-wrap leading-relaxed text-sm sm:text-base">
                                    {response}
                                </div>
                            </div>
                        )}

                        {/* Matched Crimes & Punishments */}
                        {matchedCrimes.length > 0 && (
                            <div className="flex flex-col gap-3">
                                <h3 className="text-md font-bold text-purple-300">
                                    Crime Details & Punishments (BNS / IPC)
                                </h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {matchedCrimes.map((c) => (
                                        <div
                                            key={c.crime}
                                            className="bg-[#150a29] border border-[#3a1a5e] rounded-lg p-4 flex flex-col gap-2"
                                        >
                                            <div className="font-bold text-white text-base">
                                                {c.crime}
                                            </div>
                                            <div className="text-xs text-purple-300 font-semibold">
                                                {c.sections}
                                            </div>
                                            <p className="text-sm text-gray-300">{c.details}</p>
                                            <div className="text-sm text-amber-300 bg-amber-950/30 border border-amber-700/40 rounded p-2 mt-1">
                                                <span className="font-semibold">Punishment: </span>
                                                {c.punishment}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Matched Loopholes & Advocate Defences */}
                        {matchedLoopholes.length > 0 && (
                            <div className="flex flex-col gap-3">
                                <h3 className="text-md font-bold text-purple-300">
                                    Legal Loopholes, Exceptions & Advocate Defence Strategies
                                </h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {matchedLoopholes.map((loop) => (
                                        <div
                                            key={loop.title}
                                            className="bg-[#150a29] border border-[#3a1a5e] rounded-lg p-4 flex flex-col gap-2"
                                        >
                                            <div className="font-bold text-white text-base">
                                                {loop.title}
                                            </div>
                                            <div className="text-xs text-purple-300 font-semibold">
                                                {loop.law}
                                            </div>
                                            <p className="text-sm text-gray-300">
                                                <span className="font-semibold text-white">Exception / Loophole: </span>
                                                {loop.loopholeOrException}
                                            </p>
                                            <div className="text-sm text-emerald-300 bg-emerald-950/30 border border-emerald-700/40 rounded p-2 mt-1">
                                                <span className="font-semibold">Advocate Strategy: </span>
                                                {loop.advocateStrategy}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Matched Constitution Articles */}
                        {matchedArticles.length > 0 && (
                            <div className="flex flex-col gap-3">
                                <h3 className="text-md font-bold text-purple-300">
                                    Related Articles — Constitution of India
                                </h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {matchedArticles.map((art) => (
                                        <div
                                            key={art.article}
                                            className="bg-[#150a29] border border-[#3a1a5e] rounded-lg p-4 flex flex-col gap-1.5"
                                        >
                                            <div className="text-xs text-purple-300 font-semibold">
                                                {art.part}
                                            </div>
                                            <div className="font-bold text-white">
                                                {art.article}: {art.title}
                                            </div>
                                            <p className="text-sm text-gray-300">{art.summary}</p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                ) : (
                    /* Constitution of India Browser Tab */
                    <div className="flex flex-col gap-6 pt-4">
                        <div className="bg-[#150a29] border border-[#4c1b63] rounded-lg p-6">
                            <h2 className="text-xl font-bold text-purple-300 mb-2">
                                {CONSTITUTION_PREAMBLE.title}
                            </h2>
                            <p className="text-sm sm:text-base text-gray-200 leading-relaxed italic">
                                {CONSTITUTION_PREAMBLE.text}
                            </p>
                        </div>

                        <div>
                            <input
                                type="text"
                                value={constitutionFilter}
                                onChange={(e) => setConstitutionFilter(e.target.value)}
                                placeholder="Filter Constitution articles (e.g., Article 21, Fundamental Rights, Writ, Privacy)..."
                                className="w-full bg-[#200D38] border border-[#4c1b63] rounded-md px-4 py-3 text-white focus:outline-none focus:border-[#8233A8]"
                            />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {filteredArticles.map((art) => (
                                <div
                                    key={art.article}
                                    className="bg-[#110822] border border-[#3a1a5e] rounded-lg p-5 flex flex-col justify-between gap-3"
                                >
                                    <div>
                                        <div className="text-xs text-purple-300 font-semibold mb-1">
                                            {art.part}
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
                                        className="self-start text-xs bg-[#632282] hover:bg-[#8233A8] text-white font-semibold px-3 py-1.5 rounded transition"
                                    >
                                        Ask Advocate about {art.article}
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Chat;
