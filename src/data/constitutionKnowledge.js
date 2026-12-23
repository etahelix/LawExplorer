// Comprehensive structured reference of the Constitution of India (~400 pages:
// Preamble, Parts I–XXII, Articles 1–395, Schedules 1–12, Landmark Amendments 1–106)
// and core Indian statutory frameworks used to ground the AI Advocate server-side.

export const FULL_CONSTITUTION_PARTS = [
    { part: "Part I", articles: "1–4", title: "The Union and its Territory", summary: "India (Bharat) as a Union of States, admission/establishment of new States, altering boundaries and names." },
    { part: "Part II", articles: "5–11", title: "Citizenship", summary: "Citizenship at commencement, migrants, persons of Indian origin, voluntary foreign citizenship, Parliament's law-making power." },
    { part: "Part III", articles: "12–35", title: "Fundamental Rights", summary: "Equality (14–18), Freedoms (19–22 including Life, Liberty, Privacy & Education 21/21A and Arrest Safeguards 22), Against Exploitation (23–24), Religion (25–28), Cultural & Educational (29–30), Writs / Remedies (32)." },
    { part: "Part IV", articles: "36–51", title: "Directive Principles of State Policy", summary: "Welfare state goals, equal justice & free legal aid (39A), panchayats (40), living wage, Uniform Civil Code (44), environment (48A), international peace (51)." },
    { part: "Part IVA", articles: "51A", title: "Fundamental Duties", summary: "11 civic duties of every citizen including respecting the Constitution, harmony, environment, scientific temper, and educating children (6–14 yrs)." },
    { part: "Part V", articles: "52–151", title: "The Union", summary: "President, Vice-President, Prime Minister & Council of Ministers, Attorney General, Parliament (Lok Sabha & Rajya Sabha), Money Bills (110), Ordinances (123), Supreme Court (124–147), CAG (148–151)." },
    { part: "Part VI", articles: "152–237", title: "The States", summary: "Governor, Chief Minister & Council of Ministers, State Legislatures, High Courts (214–231, Writs 226), Subordinate Courts (233–237)." },
    { part: "Part VIII", articles: "239–242", title: "Union Territories", summary: "Administration of Union Territories, special provisions for Delhi (239AA) and Puducherry (239A)." },
    { part: "Part IX", articles: "243–243O", title: "The Panchayats", summary: "Three-tier rural local self-governance, Gram Sabha, reservations, State Finance Commission, elections." },
    { part: "Part IXA", articles: "243P–243ZG", title: "The Municipalities", summary: "Urban local bodies: Nagar Panchayats, Municipal Councils, Municipal Corporations, ward committees." },
    { part: "Part IXB", articles: "243ZH–243ZT", title: "Co-operative Societies", summary: "Democratic formation, management, and audit of co-operative societies." },
    { part: "Part X", articles: "244–244A", title: "Scheduled and Tribal Areas", summary: "Administration of Scheduled Areas and Tribes (5th & 6th Schedules)." },
    { part: "Part XI", articles: "245–263", title: "Relations between Union and States", summary: "Legislative lists (7th Schedule), residuary powers, administrative relations, Inter-State Council." },
    { part: "Part XII", articles: "264–300A", title: "Finance, Property, Contracts & Suits", summary: "Consolidated/Contingency Funds, GST Council (279A), Finance Commission (280), Right to Property as constitutional right (300A)." },
    { part: "Part XIII", articles: "301–307", title: "Trade, Commerce & Intercourse", summary: "Freedom of trade and commerce throughout India subject to reasonable restrictions." },
    { part: "Part XIV", articles: "308–323", title: "Services under Union & States", summary: "Civil service protections (311), All-India Services (312), UPSC & State PSCs (315–323)." },
    { part: "Part XIVA", articles: "323A–323B", title: "Tribunals", summary: "Administrative tribunals (CAT/SAT) and subject-specific tribunals." },
    { part: "Part XV", articles: "324–329", title: "Elections", summary: "Election Commission of India, universal adult suffrage (326), electoral rolls, election petitions." },
    { part: "Part XVI", articles: "330–342A", title: "Special Provisions for Certain Classes", summary: "Reservations for SC/ST/OBC, National Commissions (NCST, NCSC, NCBC), Nari Shakti Vandan reservations." },
    { part: "Part XVII", articles: "343–351", title: "Official Language", summary: "Official language of the Union, regional languages (8th Schedule), Supreme Court/High Court language rules." },
    { part: "Part XVIII", articles: "352–360", title: "Emergency Provisions", summary: "National Emergency (352), President's Rule (356), Financial Emergency (360), rights protection of Arts 20 & 21 (359)." },
    { part: "Part XIX", articles: "361–367", title: "Miscellaneous", summary: "Immunities of President/Governors, recognition of definitions and interpretations." },
    { part: "Part XX", articles: "368", title: "Amendment of the Constitution", summary: "Procedure for amending the Constitution subject to the Basic Structure Doctrine (Kesavananda Bharati)." },
    { part: "Part XXI", articles: "369–392", title: "Temporary, Transitional & Special Provisions", summary: "Special provisions for Nagaland (371A), Assam, Manipur, Andhra Pradesh, Sikkim, Mizoram, Arunachal, Goa, Karnataka (371J), and Art 370 history." },
    { part: "Part XXII", articles: "393–395", title: "Short Title, Commencement & Repeals", summary: "Short title 'Constitution of India', commencement (26 Jan 1950), authoritative Hindi text (394A)." },
];

export const CONSTITUTION_SCHEDULES = [
    "1st Schedule: States & Union Territories and their territorial boundaries",
    "2nd Schedule: Emoluments, allowances & privileges of President, Governors, Judges, CAG, Speakers",
    "3rd Schedule: Forms of Oaths and Affirmations",
    "4th Schedule: Allocation of Rajya Sabha seats among States & UTs",
    "5th Schedule: Administration & control of Scheduled Areas and Scheduled Tribes",
    "6th Schedule: Autonomous District Councils in Assam, Meghalaya, Tripura & Mizoram",
    "7th Schedule: Union List, State List & Concurrent List (division of powers)",
    "8th Schedule: 22 recognized Indian languages",
    "9th Schedule: Laws protected from certain challenges (subject to post-1973 Basic Structure review)",
    "10th Schedule: Anti-Defection Law (disqualification of MPs/MLAs on defection)",
    "11th Schedule: 29 subjects under Panchayati Raj Institutions",
    "12th Schedule: 18 subjects under Municipalities",
];

export const MAJOR_AMENDMENTS_SUMMARY =
    "Key Constitutional Amendments: 1st (1951, 9th Schedule/reasonable restrictions), 42nd (1976, Socialist/Secular/Integrity & Fundamental Duties), 44th (1978, Property moved to 300A, Armed Rebellion in 352, Arts 20–21 non-suspendable), 52nd (1985, Anti-Defection 10th Schedule), 61st (1988, Voting age lowered to 18), 73rd & 74th (1992, Panchayats & Municipalities), 86th (2002, Right to Education Art 21A), 101st (2016, GST Council Art 279A), 103rd (2019, EWS reservation), 105th (2021, States' SEBC list power), 106th (2023, Nari Shakti Vandan — 33% women's reservation in Lok Sabha & State Assemblies).";

export function buildFullConstitutionPromptContext() {
    const partsBlock = FULL_CONSTITUTION_PARTS.map(
        (p) => `${p.part} (Arts ${p.articles}) — ${p.title}: ${p.summary}`,
    ).join("\n");
    const schedulesBlock = CONSTITUTION_SCHEDULES.join("\n");
    return `COMPLETE CONSTITUTION OF INDIA INDEX (Parts I–XXII, Articles 1–395, Schedules 1–12):\n${partsBlock}\n\nSCHEDULES 1–12:\n${schedulesBlock}\n\n${MAJOR_AMENDMENTS_SUMMARY}\n\nCORE STATUTES: Bharatiya Nyaya Sanhita (BNS 2023 / IPC), Bharatiya Nagarik Suraksha Sanhita (BNSS 2023 / CrPC), Bharatiya Sakshya Adhiniyam (BSA 2023 / Indian Evidence Act), IT Act 2000, Consumer Protection Act 2019, RTI Act 2005, RTE Act 2009, Code on Wages / Labour Laws, Negotiable Instruments Act Sec 138, Domestic Violence Act 2005, POCSO Act 2012, Motor Vehicles Act 1988, Prevention of Corruption Act 1988, Transfer of Property Act / Model Tenancy Act.`;
}
