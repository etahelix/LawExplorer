import React, { useState, useMemo } from "react";
import Head from "next/head";
import Link from "next/link";
import Image from "next/image";
import {
    ArrowLeft,
    ArrowRight,
    FileText,
    MapPin,
    Maximize2,
    Search,
    ShieldCheck,
    X,
} from "lucide-react";
import logo from "../assets/logo_white.svg";
import ladakhImg from "../assets/images/india_himalayas_ladakh_1798050979619.jpg";
import tajMahalImg from "../assets/images/india_taj_mahal_sunrise_1798050981475.jpg";
import keralaImg from "../assets/images/india_kerala_backwaters_1798050980552.jpg";
import hampiImg from "../assets/images/india_hampi_heritage_1798050980998.jpg";
import jaipurImg from "../assets/images/india_jaipur_hawa_mahal_1798050980880.jpg";
import varanasiImg from "../assets/images/india_varanasi_ghats_1798051198083.jpg";
import goldenTempleImg from "../assets/images/india_golden_temple_1798051200314.jpg";
import mysorePalaceImg from "../assets/images/india_mysore_palace_1798051200525.jpg";
import meghalayaImg from "../assets/images/india_meghalaya_bridge_1798051201336.jpg";
import rannKutchImg from "../assets/images/india_rann_kutch_1798051201344.jpg";
import kazirangaImg from "../assets/images/india_kaziranga_wildlife_1798051201979.jpg";
import rashtrapatiImg from "../assets/images/goi_rashtrapati_twilight_1798049857426.jpg";
import parliamentImg from "../assets/images/goi_emblem_parliament_1798049163289.jpg";
import supremeCourtImg from "../assets/images/goi_supreme_court_1798049165748.jpg";
import constitutionImg from "../assets/images/goi_constitution_book_1798049858318.jpg";
import justiceScalesImg from "../assets/images/goi_justice_scales_1798049858480.jpg";
import LanguageMenu from "@/components/LanguageMenu";
import MobilePublicNav from "@/components/MobileNav";
import {
    ConstellationCanvas,
    DecodeText,
    ScrollReveal,
    TiltSpotlightCard,
} from "@/components/ShaastraFX";
import { useLanguage } from "@/context/LanguageContext";
import {
    INDIA_REGIONS,
    INDIA_STATES_AND_UTS,
} from "@/data/indiaStatesData";

const CATEGORIES = [
    { id: "all", label: "All 15 Places" },
    { id: "nature", label: "Nature & Wildlife" },
    { id: "heritage", label: "Heritage & Sacred" },
    { id: "democracy", label: "Democracy & Law" },
];

const GALLERY_ITEMS = [
    {
        id: "taj-mahal",
        category: "heritage",
        title: "Taj Mahal at Sunrise",
        region: "Agra, Uttar Pradesh",
        coords: "27.1751° N, 78.0421° E",
        era: "Completed 1648",
        src: tajMahalImg,
        alt: "Taj Mahal in Agra reflected in calm morning water at sunrise",
        description:
            "Carved from luminous Makrana marble beside the Yamuna, the Taj Mahal blends Mughal, Persian, and Indian craftsmanship — protected as a national monument under Article 49.",
        lawTie: "Article 49 · Protecting monuments of national importance",
    },
    {
        id: "varanasi",
        category: "heritage",
        title: "Varanasi Ghats & Ganga Aarti",
        region: "Varanasi, Uttar Pradesh",
        coords: "25.3068° N, 83.0104° E",
        era: "Living Ancient City",
        src: varanasiImg,
        alt: "Evening Ganga Aarti lamps glowing along the ancient stone ghats of Varanasi",
        description:
            "One of the world's oldest continuously inhabited cities, where evening oil lamps illuminate the stepped stone ghats of the Ganges with music, prayer, and centuries of silk weaving.",
        lawTie: "Article 25 · Freedom of conscience & living heritage",
    },
    {
        id: "golden-temple",
        category: "heritage",
        title: "Sri Harmandir Sahib",
        region: "Amritsar, Punjab",
        coords: "31.6200° N, 74.8765° E",
        era: "Est. 1604",
        src: goldenTempleImg,
        alt: "Golden Temple glowing at sunrise over the calm Sarovar pool in Amritsar",
        description:
            "Open to people of every faith through four doors facing the cardinal directions, the Golden Temple embodies equality, humility, and community service through its daily langar.",
        lawTie: "Article 15 · Equality without discrimination",
    },
    {
        id: "kerala-backwaters",
        category: "nature",
        title: "Kerala Backwaters",
        region: "Alappuzha, Kerala",
        coords: "9.4981° N, 76.3388° E",
        era: "Coastal Ecosystem",
        src: keralaImg,
        alt: "Traditional wooden kettuvallam houseboat gliding through palm-lined Kerala backwaters",
        description:
            "A serene network of emerald canals, lagoons, and rivers framed by coconut palms, where hand-built wooden kettuvallam boats sustain eco-tourism and local communities.",
        lawTie: "Article 48A · Environmental & coastal protection",
    },
    {
        id: "meghalaya",
        category: "nature",
        title: "Living Root Bridges",
        region: "East Khasi Hills, Meghalaya",
        coords: "25.2517° N, 91.7010° E",
        era: "Bio-Engineering",
        src: meghalayaImg,
        alt: "Centuries-old living rubber-tree root bridge arching over an emerald stream in Meghalaya",
        description:
            "Woven patiently by Khasi and Jaintia communities over generations from living rubber-tree roots, these bridges grow stronger with every monsoon inside India's wettest rainforests.",
        lawTie: "Article 51A(g) · Safeguarding forests & rivers",
    },
    {
        id: "kaziranga",
        category: "nature",
        title: "Kaziranga & One-Horned Rhino",
        region: "Assam, Northeast India",
        coords: "26.5775° N, 93.1711° E",
        era: "UNESCO Reserve",
        src: kazirangaImg,
        alt: "Greater one-horned Indian rhinoceros standing in golden grasslands of Kaziranga",
        description:
            "Home to two-thirds of the world's greater one-horned rhinoceroses, Kaziranga's Brahmaputra floodplains stand as one of India's proudest wildlife conservation triumphs.",
        lawTie: "Wildlife Protection Act 1972 & Article 48A",
    },
    {
        id: "rann-kutch",
        category: "nature",
        title: "Great Rann of Kutch",
        region: "Kutch, Gujarat",
        coords: "23.7337° N, 69.8597° E",
        era: "Seasonal Salt Desert",
        src: rannKutchImg,
        alt: "Hexagonal white salt flats of the Great Rann of Kutch at sunset",
        description:
            "One of the largest salt deserts on Earth, transforming each winter into a luminous geometric horizon of white salt flats, Kutchi embroidery, folk music, and desert wildlife.",
        lawTie: "Article 51A(f) · Preserving diverse regional cultures",
    },
    {
        id: "hampi",
        category: "heritage",
        title: "Stone Chariot of Hampi",
        region: "Vijayanagara, Karnataka",
        coords: "15.3350° N, 76.4600° E",
        era: "16th Century CE",
        src: hampiImg,
        alt: "Carved granite Stone Chariot and colonnades at Hampi in warm afternoon sunlight",
        description:
            "Amid dramatic granite boulders along the Tungabhadra River, Hampi preserves the carved stone temples, pillared halls, and aqueducts of the Vijayanagara Empire.",
        lawTie: "Article 51A(f) · Valuing India's composite heritage",
    },
    {
        id: "mysore-palace",
        category: "heritage",
        title: "Mysore Palace",
        region: "Mysuru, Karnataka",
        coords: "12.3052° N, 76.6552° E",
        era: "Indo-Saracenic",
        src: mysorePalaceImg,
        alt: "Mysore Palace illuminated in warm golden light against a deep indigo sky",
        description:
            "Illuminated by nearly 100,000 golden lamps at dusk, Mysuru's royal palace anchors the vibrant annual Dasara celebrations of Karnataka's art, music, and heritage.",
        lawTie: "Article 49 · State preservation of historic palaces",
    },
    {
        id: "jaipur",
        category: "heritage",
        title: "Hawa Mahal",
        region: "Jaipur, Rajasthan",
        coords: "26.9239° N, 75.8267° E",
        era: "Built 1799",
        src: jaipurImg,
        alt: "Terracotta sandstone latticework facade of Hawa Mahal in Jaipur",
        description:
            "A five-storey honeycomb of 953 carved jharokha windows designed to channel cool desert breezes through pink sandstone — an icon of Rajasthani craft and geometry.",
        lawTie: "Article 51A(f) · Traditional science & craft",
    },
    {
        id: "rashtrapati",
        category: "democracy",
        title: "Rashtrapati Bhavan & Kartavya Path",
        region: "New Delhi",
        coords: "28.6143° N, 77.1994° E",
        era: "Est. 1950",
        src: rashtrapatiImg,
        alt: "Rashtrapati Bhavan and Kartavya Path illuminated at twilight in New Delhi",
        description:
            "At the heart of India's capital, the sandstone dome of Rashtrapati Bhavan anchors the world's largest constitutional democracy and the office of the President of India.",
        lawTie: "Article 52 · The President of India",
    },
    {
        id: "parliament",
        category: "democracy",
        title: "Sansad Bhavan & Ashoka Pillar",
        region: "New Delhi",
        coords: "28.6172° N, 77.2082° E",
        era: "Legislature",
        src: parliamentImg,
        alt: "Parliament of India and Ashoka Pillar Lion Capital in New Delhi",
        description:
            "Guided by Satyameva Jayate — Truth Alone Triumphs — Parliament debates and passes laws protecting fundamental rights and public welfare for 1.4 billion citizens.",
        lawTie: "Article 79 · Constitution of Parliament",
    },
    {
        id: "supreme-court",
        category: "democracy",
        title: "Supreme Court of India",
        region: "New Delhi",
        coords: "28.6229° N, 77.2392° E",
        era: "Est. 28 Jan 1950",
        src: supremeCourtImg,
        alt: "Supreme Court of India central dome and colonnade in New Delhi",
        description:
            "Guided by Yato Dharmastato Jayah — Where There Is Justice, There Is Victory — the Supreme Court safeguards fundamental rights and equal justice under law.",
        lawTie: "Article 32 & 124 · Constitutional Remedies",
    },
    {
        id: "constitution",
        category: "democracy",
        title: "Constitution of India",
        region: "Adopted 26 Nov 1949",
        coords: "395 Articles · 22 Parts · 12 Schedules",
        era: "In force 26 Jan 1950",
        src: constitutionImg,
        alt: "Bound volume of the Constitution of India on a wooden table",
        description:
            "The longest written constitution of any sovereign nation, uniting liberty, equality, fraternity, and justice into one living charter for every Indian.",
        lawTie: "Preamble · Sovereign Socialist Secular Democratic Republic",
    },
    {
        id: "justice-scales",
        category: "democracy",
        title: "Equal Justice Under Law",
        region: "Every District & State",
        coords: "25 High Courts · Free Legal Aid",
        era: "Rule of Law",
        src: justiceScalesImg,
        alt: "Brass scales of justice and wooden gavel in soft lighting",
        description:
            "From city High Courts to rural legal aid clinics, Article 39A guarantees free legal support so economic hardship never stands between a citizen and justice.",
        lawTie: "Article 14 & 39A · Equality & Free Legal Aid",
    },
];

const INDIA_FACTS = [
    { value: "28 + 8", label: "States & Union Territories" },
    { value: "22", label: "Scheduled Languages" },
    { value: "43+", label: "UNESCO Heritage Sites" },
    { value: "1.4B+", label: "Citizens United by One Law" },
];

export default function BeautyOfIndiaPage() {
    const { t } = useLanguage();
    const [activeCategory, setActiveCategory] = useState("all");
    const [activeRegion, setActiveRegion] = useState("all");
    const [stateQuery, setStateQuery] = useState("");
    const [selectedPhoto, setSelectedPhoto] = useState(null);

    const visibleItems =
        activeCategory === "all"
            ? GALLERY_ITEMS
            : GALLERY_ITEMS.filter((item) => item.category === activeCategory);

    const filteredStates = useMemo(() => {
        const q = stateQuery.trim().toLowerCase();
        return INDIA_STATES_AND_UTS.filter((entry) => {
            if (activeRegion !== "all" && entry.region !== activeRegion) {
                return false;
            }
            if (!q) return true;
            return (
                entry.name.toLowerCase().includes(q) ||
                entry.capital.toLowerCase().includes(q) ||
                entry.languages.toLowerCase().includes(q) ||
                entry.landmark.toLowerCase().includes(q) ||
                entry.heritage.toLowerCase().includes(q) ||
                entry.cuisine.toLowerCase().includes(q)
            );
        });
    }, [activeRegion, stateQuery]);

    return (
        <div className="min-h-[100dvh] flex flex-col bg-slate-950 text-white overflow-x-hidden">
            <Head>
                <title>Beauty of India · LawExplorer</title>
                <meta
                    name="description"
                    content="Explore India's landscapes, heritage monuments, wildlife, all 28 states and 8 union territories, and constitutional institutions."
                />
            </Head>

            {/* Clean Top Bar */}
            <header className="sticky top-0 z-30 w-full border-b border-white/[0.08] bg-[#070410]/74 backdrop-blur-2xl">
                <div className="max-w-7xl mx-auto px-3.5 sm:px-8 h-14 sm:h-16 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                        <Link
                            href="/"
                            aria-label="Back to Home"
                            className="lg:hidden apple-glass-pill inline-flex items-center justify-center w-9 h-9 rounded-full text-white active:scale-95 transition shrink-0"
                        >
                            <ArrowLeft className="w-4 h-4 text-[#F4DDA8]" />
                        </Link>
                        <Link
                            href="/"
                            className="flex items-center gap-2 sm:gap-2.5 min-w-0 shrink whitespace-nowrap"
                        >
                            <Image
                                src={logo}
                                alt="LawExplorer logo"
                                className="h-6 w-6 sm:h-9 sm:w-9 shrink-0"
                            />
                            <span className="brand-title-fancy text-[14px] min-[390px]:text-[16px] sm:text-xl tracking-[0.06em] sm:tracking-[0.1em] truncate">
                                {t.brand}
                            </span>
                        </Link>
                    </div>

                    <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-purple-100/85">
                        <Link
                            href="/"
                            className="hover:text-amber-200 transition-colors whitespace-nowrap"
                        >
                            Home
                        </Link>
                        <Link
                            href="/india"
                            className="text-amber-200 whitespace-nowrap"
                        >
                            India
                        </Link>
                        <Link
                            href="/chat"
                            className="hover:text-amber-200 transition-colors whitespace-nowrap"
                        >
                            Law Search
                        </Link>
                    </nav>

                    <LanguageMenu compact />
                </div>
            </header>

            {/* Cinematic Full-Bleed Ladakh Hero */}
            <section className="relative w-full h-[64dvh] min-h-[380px] max-h-[640px] overflow-hidden flex items-end">
                <Image
                    src={ladakhImg}
                    alt="Pangong Tso lake and snow-capped Himalayan mountains in Ladakh, India at sunrise"
                    fill
                    sizes="100vw"
                    priority
                    referrerPolicy="no-referrer"
                    className="object-cover object-center"
                />
                <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/30 to-slate-950/35"
                />
                <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
                    <div className="shaastra-aurora opacity-45" />
                    <ConstellationCanvas
                        density="light"
                        className="absolute inset-0 w-full h-full opacity-75"
                    />
                </div>

                <div className="relative z-10 w-full max-w-7xl mx-auto px-5 sm:px-8 pb-10 sm:pb-14 animate-fade-up">
                    <Link
                        href="/"
                        className="inline-flex items-center gap-1.5 text-xs text-amber-200/90 hover:text-amber-100 mb-3 transition"
                    >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <DecodeText text="Back to Home" />
                    </Link>

                    <h1 className="font-editorial text-4xl sm:text-5xl lg:text-6xl font-bold text-white leading-[1.08] max-w-3xl text-balance">
                        The Beauty &amp; Spirit of India
                    </h1>
                    <p className="mt-3 max-w-2xl text-sm sm:text-base text-purple-100/90 leading-relaxed">
                        From Himalayan lakes and rainforest root bridges to
                        timeless monuments, wildlife sanctuaries, all 28 states
                        &amp; 8 union territories, and the Constitution uniting
                        them all.
                    </p>
                </div>
            </section>

            {/* Quiet Fact Strip */}
            <section className="border-y border-white/10 bg-[#0d061c]">
                <div className="max-w-7xl mx-auto px-5 sm:px-8 py-6 grid grid-cols-2 lg:grid-cols-4 gap-6">
                    {INDIA_FACTS.map((fact) => (
                        <div key={fact.label} className="text-left">
                            <div className="font-editorial text-2xl sm:text-3xl font-bold text-amber-200 tabular-nums">
                                {fact.value}
                            </div>
                            <div className="text-xs sm:text-sm text-purple-100/80 mt-0.5">
                                {fact.label}
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            <main className="flex-1 w-full max-w-7xl mx-auto px-5 sm:px-8 py-12 sm:py-16">
                {/* 1. Photo Gallery Section */}
                <section>
                    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-white/10">
                        <div>
                            <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-white">
                                Iconic Places &amp; Institutions
                            </h2>
                            <p className="text-xs sm:text-sm text-purple-200/80 mt-1">
                                Tap any photo to inspect it fullscreen with
                                coordinates and constitutional links.
                            </p>
                        </div>

                        <div
                            className="flex flex-nowrap sm:inline-flex sm:flex-wrap items-center gap-1.5 sm:gap-1 p-1 rounded-xl bg-white/5 border border-white/10 max-w-full overflow-x-auto no-scrollbar touch-scroll self-stretch sm:self-auto"
                            role="tablist"
                            aria-label="Filter photo gallery"
                        >
                            {CATEGORIES.map((cat) => {
                                const active = activeCategory === cat.id;
                                return (
                                    <button
                                        key={cat.id}
                                        type="button"
                                        role="tab"
                                        aria-selected={active}
                                        onClick={() => setActiveCategory(cat.id)}
                                        className={`px-3.5 sm:px-3 min-h-[40px] sm:min-h-0 sm:py-1.5 rounded-lg text-xs font-medium transition whitespace-nowrap shrink-0 cursor-pointer ${
                                            active
                                                ? "bg-purple-700 text-white shadow-sm"
                                                : "text-purple-100/75 hover:text-white hover:bg-white/5"
                                        }`}
                                    >
                                        {cat.label}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-7 gap-y-10">
                        {visibleItems.map((item, idx) => (
                            <ScrollReveal
                                as="article"
                                key={item.id}
                                delayMs={(idx % 3) * 70}
                                className="flex flex-col group"
                            >
                                <TiltSpotlightCard
                                    as="button"
                                    type="button"
                                    maxTilt={4}
                                    onClick={() => setSelectedPhoto(item)}
                                    className="glow-border-card relative w-full aspect-[4/3] rounded-2xl overflow-hidden bg-[#120726] border border-white/10 text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
                                >
                                    <Image
                                        src={item.src}
                                        alt={item.alt}
                                        fill
                                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                                        referrerPolicy="no-referrer"
                                        className="object-cover object-center transition-transform duration-700 ease-out group-hover:scale-105"
                                    />
                                    <div
                                        aria-hidden="true"
                                        className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent opacity-80 group-hover:opacity-100 transition-opacity"
                                    />
                                    <span
                                        aria-hidden="true"
                                        className="absolute top-3 right-3 inline-flex items-center justify-center w-8 h-8 rounded-lg bg-slate-950/75 text-white/90 border border-white/15 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
                                    >
                                        <Maximize2 className="w-3.5 h-3.5" />
                                    </span>
                                </TiltSpotlightCard>

                                <div className="mt-4 flex flex-col gap-1.5 flex-1">
                                    <div className="flex items-center gap-2 text-xs text-amber-200/90 tabular-nums">
                                        <MapPin className="w-3.5 h-3.5 shrink-0" />
                                        <span>{item.region}</span>
                                        <span aria-hidden="true">·</span>
                                        <span className="text-purple-200/75">
                                            {item.era}
                                        </span>
                                    </div>
                                    <h3 className="font-editorial text-xl font-bold text-white leading-snug">
                                        {item.title}
                                    </h3>
                                    <p className="text-xs sm:text-sm text-purple-100/80 leading-relaxed">
                                        {item.description}
                                    </p>
                                    <div className="mt-auto pt-2 text-[11px] text-purple-200/70 border-t border-white/10">
                                        {item.lawTie}
                                    </div>
                                </div>
                            </ScrollReveal>
                        ))}
                    </div>
                </section>

                {/* 2. Complete Atlas of All 28 States & 8 Union Territories */}
                <section className="mt-20 pt-14 border-t border-white/10">
                    <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
                        <div>
                            <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-white">
                                All 28 States &amp; 8 Union Territories
                            </h2>
                            <p className="text-xs sm:text-sm text-purple-200/80 mt-1">
                                Search every corner of India — landmarks,
                                languages, crafts, festivals, and regional food.
                            </p>
                        </div>

                        <div className="relative w-full lg:w-72 shrink-0">
                            <Search className="w-4 h-4 text-purple-300/70 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                                type="text"
                                value={stateQuery}
                                onChange={(e) => setStateQuery(e.target.value)}
                                placeholder="Search state, food, place..."
                                className="w-full pl-10 pr-4 min-h-[46px] sm:min-h-0 sm:py-2.5 rounded-xl bg-[#120726] border border-white/15 focus:border-amber-300 text-base sm:text-sm text-white placeholder:text-purple-200/45 focus:outline-none"
                            />
                        </div>
                    </div>

                    <div
                        className="mt-6 flex flex-nowrap sm:flex-wrap items-center gap-1.5 overflow-x-auto no-scrollbar touch-scroll -mx-5 px-5 sm:mx-0 sm:px-0 pb-0.5"
                        role="tablist"
                        aria-label="Filter Indian regions"
                    >
                        {INDIA_REGIONS.map((reg) => {
                            const active = activeRegion === reg.id;
                            return (
                                <button
                                    key={reg.id}
                                    type="button"
                                    role="tab"
                                    aria-selected={active}
                                    onClick={() => setActiveRegion(reg.id)}
                                    className={`px-3.5 sm:px-3 min-h-[40px] sm:min-h-0 sm:py-1.5 rounded-xl sm:rounded-lg text-xs font-medium transition whitespace-nowrap shrink-0 cursor-pointer border ${
                                        active
                                            ? "bg-purple-700 border-purple-400/50 text-white"
                                            : "bg-white/5 border-white/10 text-purple-100/80 hover:text-white hover:bg-white/10"
                                    }`}
                                >
                                    {reg.label}
                                </button>
                            );
                        })}
                    </div>

                    <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                        {filteredStates.map((entry) => (
                            <TiltSpotlightCard
                                as="article"
                                key={entry.name}
                                maxTilt={3.5}
                                className="glow-border-card rounded-2xl border border-white/10 bg-[#100622] p-5 flex flex-col gap-2.5 hover:border-amber-200/30 transition-colors"
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <div>
                                        <div className="text-[11px] text-amber-200/85">
                                            {entry.type} · {entry.region === "Islands" ? "Union Territory" : `${entry.region} India`}
                                        </div>
                                        <h3 className="font-editorial text-xl font-bold text-white leading-snug mt-0.5">
                                            {entry.name}
                                        </h3>
                                    </div>
                                </div>

                                <div className="space-y-1.5 text-xs text-purple-100/85 leading-relaxed">
                                    <p>
                                        <span className="text-purple-300/75 font-medium">
                                            Capital:{" "}
                                        </span>
                                        {entry.capital}
                                    </p>
                                    <p>
                                        <span className="text-purple-300/75 font-medium">
                                            Languages:{" "}
                                        </span>
                                        {entry.languages}
                                    </p>
                                    <p>
                                        <span className="text-purple-300/75 font-medium">
                                            Places:{" "}
                                        </span>
                                        {entry.landmark}
                                    </p>
                                    <p>
                                        <span className="text-purple-300/75 font-medium">
                                            Heritage:{" "}
                                        </span>
                                        {entry.heritage}
                                    </p>
                                    <p>
                                        <span className="text-purple-300/75 font-medium">
                                            Cuisine:{" "}
                                        </span>
                                        {entry.cuisine}
                                    </p>
                                </div>
                            </TiltSpotlightCard>
                        ))}
                    </div>

                    {filteredStates.length === 0 && (
                        <div className="mt-8 rounded-2xl border border-white/10 bg-[#100622] p-8 text-center text-sm text-purple-200/80">
                            No state or territory matched &ldquo;{stateQuery}&rdquo;. Try another name, dish, or landmark.
                        </div>
                    )}
                </section>

                {/* Closing Call to Action */}
                <div className="mt-16 rounded-2xl border border-purple-300/20 bg-gradient-to-r from-[#170933] via-[#120726] to-[#0d061c] p-7 sm:p-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
                    <div className="max-w-xl">
                        <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-white">
                            One Nation. One Living Constitution.
                        </h2>
                        <p className="mt-2 text-xs sm:text-sm text-purple-100/85 leading-relaxed">
                            Explore the fundamental rights, environmental duties,
                            and citizen protections uniting all 28 states and 8
                            union territories in seven languages.
                        </p>
                    </div>
                    <Link href="/chat" className="shrink-0 w-full sm:w-auto">
                        <button
                            type="button"
                            className="btn-shimmer w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-gradient-to-r from-purple-700 to-fuchsia-600 hover:from-purple-600 hover:to-fuchsia-500 text-sm text-white font-bold px-7 min-h-[48px] sm:min-h-0 sm:py-3.5 rounded-xl transition cursor-pointer whitespace-nowrap"
                        >
                            <span>{t.searchLawsCta}</span>
                            <ArrowRight className="w-4 h-4 shrink-0" />
                        </button>
                    </Link>
                </div>
            </main>

            {/* Fullscreen Lightbox Modal — Bottom Sheet on Mobile */}
            {selectedPhoto && (
                <div
                    className="fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-8"
                    role="dialog"
                    aria-modal="true"
                    aria-label={selectedPhoto.title}
                    onClick={() => setSelectedPhoto(null)}
                >
                    <div
                        className="relative w-full sm:max-w-5xl max-h-[92dvh] overflow-y-auto rounded-t-[28px] sm:rounded-2xl bg-[#100622] border border-white/15 border-b-0 sm:border-b shadow-2xl flex flex-col animate-sheet-up sm:animate-none"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="sm:hidden w-10 h-1 rounded-full bg-white/30 mx-auto my-2.5 shrink-0" aria-hidden="true" />
                        <button
                            type="button"
                            onClick={() => setSelectedPhoto(null)}
                            aria-label="Close photo view"
                            className="sticky top-3 self-end mr-3 -mb-10 sm:mb-0 sm:mr-0 sm:absolute sm:top-3 sm:right-3 z-20 inline-flex items-center justify-center w-10 h-10 rounded-full bg-slate-950/85 hover:bg-slate-900 border border-white/25 text-white cursor-pointer shrink-0"
                        >
                            <X className="w-5 h-5 sm:w-4 sm:h-4" />
                        </button>

                        <div className="relative w-full aspect-[4/3] sm:aspect-[16/10] bg-slate-950 shrink-0">
                            <Image
                                src={selectedPhoto.src}
                                alt={selectedPhoto.alt}
                                fill
                                sizes="100vw"
                                referrerPolicy="no-referrer"
                                className="object-contain"
                            />
                        </div>

                        <div className="p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:p-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-t border-white/10">
                            <div className="max-w-2xl">
                                <div className="text-xs text-amber-200 tabular-nums">
                                    {selectedPhoto.region} · {selectedPhoto.coords}
                                </div>
                                <h3 className="font-editorial text-2xl font-bold text-white mt-1">
                                    {selectedPhoto.title}
                                </h3>
                                <p className="text-xs sm:text-sm text-purple-100/85 mt-1.5 leading-relaxed">
                                    {selectedPhoto.description}
                                </p>
                            </div>
                            <div className="text-xs text-purple-200/80 shrink-0">
                                {selectedPhoto.lawTie}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Quiet Footer with Terms & Privacy Icons */}
            <footer className="w-full px-5 sm:px-8 pt-4 pb-[calc(5.25rem+env(safe-area-inset-bottom))] lg:pb-4 border-t border-white/10 bg-slate-950 flex items-center justify-between gap-4 text-xs text-purple-200/80 shrink-0">
                <span>{t.copyright}</span>
                <div className="flex items-center gap-2.5">
                    <Link
                        href="/terms"
                        aria-label={t.termsOfUse}
                        title={t.termsOfUse}
                        className="inline-flex items-center justify-center w-10 h-10 sm:w-8 sm:h-8 rounded-xl sm:rounded-lg border border-white/15 bg-white/5 hover:bg-purple-900/60 text-purple-100 hover:text-amber-200 transition"
                    >
                        <FileText className="w-4 h-4" />
                    </Link>
                    <Link
                        href="/privacy-policy"
                        aria-label={t.privacyPolicy}
                        title={t.privacyPolicy}
                        className="inline-flex items-center justify-center w-10 h-10 sm:w-8 sm:h-8 rounded-xl sm:rounded-lg border border-white/15 bg-white/5 hover:bg-purple-900/60 text-purple-100 hover:text-amber-200 transition"
                    >
                        <ShieldCheck className="w-4 h-4" />
                    </Link>
                </div>
            </footer>

            {/* Mobile Fixed Bottom Navigation Bar (< lg) */}
            <MobilePublicNav active="india" />
        </div>
    );
}
