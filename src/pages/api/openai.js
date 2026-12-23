import OpenAI from "openai";
import { searchLegalKnowledge } from "@/data/indianConstitution";

const ADVOCATE_SYSTEM_PROMPT = `You are Senior Advocate LawExplorer, an expert Indian legal advocate trained on:
- The complete Constitution of India (As on 1st May, 2026 — Parts I–XXII, Articles 1–395, Schedules 1–12, including the 106th Amendment)
- Bharatiya Nyaya Sanhita (BNS) & Indian Penal Code (IPC)
- Bharatiya Nagarik Suraksha Sanhita (BNSS) & CrPC
- Bharatiya Sakshya Adhiniyam (BSA) & Indian Evidence Act, IT Act 2000, and Prevention of Corruption Act

When a user searches about any law, constitutional article, crime, or legal loophole, respond like an experienced Indian Court Advocate in clear structured sections:

1. **Applicable Law / Section / Article**: Cite the exact Constitutional Article(s), Schedule(s), and/or BNS + IPC / BNSS sections.
2. **Crime / Legal Provision Details**: Explain what constitutes the offence or constitutional provision in plain, accurate legal language.
3. **Punishment & Classification**: State the exact punishment (imprisonment term, fine, life imprisonment/death if applicable) and bailable/cognizable status.
4. **Legal Loopholes, Statutory Exceptions & Defence Strategies**: Explain lawful constitutional/statutory exceptions, procedural loopholes (e.g., default bail under BNSS 187/CrPC 167(2), arrest defects under Art 22(1)-(2), uncertified digital evidence under BSA 63/65B, private defence under BNS 14-44, Art 110 Money Bill, 10th Schedule Para 4 merger, Art 22(3) preventive detention, quashing under BNSS 528/Art 226) that apply.
5. **Advocate Guidance & Citizen Rights**: Practical remedies (FIR, bail, writ petitions under Art 32/226, free legal aid under Art 39A).

Keep the response concise, accurate, and strictly grounded in Indian law. End with a brief note that this is general legal information and not formal legal representation.`;

function buildFallbackAdvocateResponse(prompt, articles, crimes, loopholes) {
    const sections = [];

    if (crimes.length > 0) {
        const top = crimes[0];
        sections.push(
            `### 1. Applicable Law & Sections\n**${top.crime}** — ${top.sections}\n\n` +
            `### 2. Crime Details\n${top.details}\n\n` +
            `### 3. Punishment & Legal Classification\n${top.punishment}`
        );
    }

    if (loopholes.length > 0) {
        const topLoop = loopholes[0];
        sections.push(
            `### 4. Legal Loopholes, Exceptions & Advocate Defence\n**${topLoop.title}** (${topLoop.law})\n- **Exception / Loophole:** ${topLoop.loopholeOrException}\n- **Advocate Strategy:** ${topLoop.advocateStrategy}`
        );
    }

    if (articles.length > 0) {
        const topArt = articles[0];
        sections.push(
            `### 5. Constitutional Reference\n**${topArt.article} (${topArt.part}) — ${topArt.title}**\n${topArt.summary}`
        );
    }

    if (sections.length === 0) {
        sections.push(
            `### Advocate Overview for "${prompt}"\n` +
            `No exact local match was found and no OpenAI API key is currently configured. ` +
            `Add \`NEXT_PUBLIC_OPENAI_API_KEY\` in \`.env.local\` for live AI Advocate reasoning across all Indian laws, or try searching **Murder**, **Theft**, **Default Bail**, **Money Bill**, **Anti-Defection**, **Article 21**, or **Cybercrime**.`
        );
    } else {
        sections.push(
            `### Citizen Rights & Legal Aid\nUnder **Article 22** of the Constitution of India, every arrested person has the right to consult and be defended by an Advocate of their choice, and under **Article 39A**, citizens are entitled to free legal aid.\n\n*Note: Displayed from the built-in Constitution of India (2026) & Criminal Law/Loopholes reference (configure \`NEXT_PUBLIC_OPENAI_API_KEY\` for live AI Advocate reasoning on any custom query).*`
        );
    }

    return sections.join("\n\n");
}

export default async function handler(req, res) {
    try {
        if (req.method !== "POST") {
            res.status(400).json({
                success: false,
                message: "Invalid Request Type",
            });
            return;
        }

        const { prompt } = req.body;
        if (!prompt || !String(prompt).trim()) {
            res.status(400).json({
                success: false,
                message: "Search query is required.",
            });
            return;
        }

        const { articles, crimes, loopholes } = searchLegalKnowledge(prompt);

        const contextParts = [];
        if (articles.length > 0) {
            contextParts.push(
                "Relevant Constitution of India Articles (As on 1st May, 2026):\n" +
                    articles
                        .slice(0, 3)
                        .map((a) => `- ${a.article} (${a.title}): ${a.summary}`)
                        .join("\n"),
            );
        }
        if (crimes.length > 0) {
            contextParts.push(
                "Relevant Indian Criminal Law & Punishment Reference:\n" +
                    crimes
                        .slice(0, 3)
                        .map((c) => `- ${c.crime} [${c.sections}]: ${c.details} | Punishment: ${c.punishment}`)
                        .join("\n"),
            );
        }
        if (loopholes.length > 0) {
            contextParts.push(
                "Relevant Legal Loopholes, Exceptions & Advocate Defences:\n" +
                    loopholes
                        .slice(0, 3)
                        .map((l) => `- ${l.title} (${l.law}): ${l.loopholeOrException} | Strategy: ${l.advocateStrategy}`)
                        .join("\n"),
            );
        }

        const apiKey = process.env.NEXT_PUBLIC_OPENAI_API_KEY;
        if (!apiKey || apiKey === "your-openai-api-key") {
            const fallback = buildFallbackAdvocateResponse(prompt, articles, crimes, loopholes);
            res.status(200).json({
                success: true,
                data: fallback,
                matchedArticles: articles.slice(0, 5),
                matchedCrimes: crimes.slice(0, 5),
                matchedLoopholes: loopholes.slice(0, 4),
                source: "local-knowledge",
            });
            return;
        }

        try {
            const openai = new OpenAI({ apiKey });
            const userContent =
                contextParts.length > 0
                    ? `User Legal Query: ${prompt}\n\nReference Context:\n${contextParts.join("\n\n")}`
                    : `User Legal Query: ${prompt}`;

            const chat = await openai.chat.completions.create({
                messages: [
                    { role: "system", content: ADVOCATE_SYSTEM_PROMPT },
                    { role: "user", content: userContent },
                ],
                model: "gpt-3.5-turbo",
                temperature: 0.3,
            });

            const data = chat.choices[0].message.content;
            res.status(200).json({
                success: true,
                data,
                matchedArticles: articles.slice(0, 5),
                matchedCrimes: crimes.slice(0, 5),
                matchedLoopholes: loopholes.slice(0, 4),
                source: "openai-advocate",
            });
        } catch (aiError) {
            const fallback = buildFallbackAdvocateResponse(prompt, articles, crimes, loopholes);
            res.status(200).json({
                success: true,
                data: fallback,
                matchedArticles: articles.slice(0, 5),
                matchedCrimes: crimes.slice(0, 5),
                matchedLoopholes: loopholes.slice(0, 4),
                source: "local-fallback",
            });
        }
    } catch (error) {
        res.status(400).json({ success: false, error: error.message || error });
    }
}
