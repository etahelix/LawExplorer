import OpenAI from "openai";
import { searchLegalKnowledge } from "@/data/indianConstitution";

const ADVOCATE_SYSTEM_PROMPT = `You are Senior Advocate LawExplorer, an expert Indian legal advocate specializing in:
- The Constitution of India (Fundamental Rights, Directive Principles, Writs, Union & State Powers, Amendments)
- Bharatiya Nyaya Sanhita (BNS) & Indian Penal Code (IPC)
- Bharatiya Nagarik Suraksha Sanhita (BNSS) & CrPC
- Information Technology Act, 2000 & Special Indian Statutes

When a user searches about any law, constitutional article, or crime, respond like a sharp, practical Indian Advocate in clear structured sections:

1. **Applicable Law / Section / Article**: Cite the exact Constitutional Article(s) and/or BNS + IPC sections.
2. **Crime / Legal Provision Details**: Explain what constitutes the offence or right in plain, accurate legal language.
3. **Punishment & Classification**: State the exact punishment (imprisonment term, fine, life imprisonment/death if applicable) and whether it is bailable/non-bailable or cognizable/non-cognizable.
4. **Advocate Guidance & Citizen Rights**: Explain practical remedies, FIR/writ options (e.g., Article 32 / 226), or defence rights (e.g., Article 20, 21, 22).

Keep the response concise, well-structured, and strictly grounded in Indian law. End with a brief note that this is general legal information and not formal legal representation.`;

function buildFallbackAdvocateResponse(prompt, articles, crimes) {
    const sections = [];

    if (crimes.length > 0) {
        const top = crimes[0];
        sections.push(
            `### 1. Applicable Law & Sections\n**${top.crime}** — ${top.sections}\n\n` +
            `### 2. Crime Details\n${top.details}\n\n` +
            `### 3. Punishment & Legal Classification\n${top.punishment}`
        );
    }

    if (articles.length > 0) {
        const topArt = articles[0];
        sections.push(
            `### Constitutional Reference\n**${topArt.article} (${topArt.part}) — ${topArt.title}**\n${topArt.summary}`
        );
    }

    if (sections.length === 0) {
        sections.push(
            `### Advocate Overview for "${prompt}"\n` +
            `No exact local match was found and no OpenAI API key is currently configured. ` +
            `Add \`NEXT_PUBLIC_OPENAI_API_KEY\` in \`.env.local\` for full AI-powered Advocate analysis across all Indian laws, or search specific terms like **Article 21**, **Murder**, **Theft**, **Cheating**, **Cybercrime**, or **Defamation**.`
        );
    } else {
        sections.push(
            `### Advocate Guidance\nUnder **Article 22** of the Constitution of India, every person has the right to consult and be defended by an Advocate of their choice, and under **Article 39A**, citizens are entitled to free legal aid if needed.\n\n*Note: Displayed from the built-in Indian Constitution & Criminal Law reference (configure \`NEXT_PUBLIC_OPENAI_API_KEY\` for live AI Advocate reasoning on any query).*`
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

        const { articles, crimes } = searchLegalKnowledge(prompt);

        const contextParts = [];
        if (articles.length > 0) {
            contextParts.push(
                "Relevant Constitution of India Articles:\n" +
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

        const apiKey = process.env.NEXT_PUBLIC_OPENAI_API_KEY;
        if (!apiKey || apiKey === "your-openai-api-key") {
            const fallback = buildFallbackAdvocateResponse(prompt, articles, crimes);
            res.status(200).json({
                success: true,
                data: fallback,
                matchedArticles: articles.slice(0, 5),
                matchedCrimes: crimes.slice(0, 5),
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
                source: "openai-advocate",
            });
        } catch (aiError) {
            const fallback = buildFallbackAdvocateResponse(prompt, articles, crimes);
            res.status(200).json({
                success: true,
                data: fallback,
                matchedArticles: articles.slice(0, 5),
                matchedCrimes: crimes.slice(0, 5),
                source: "local-fallback",
            });
        }
    } catch (error) {
        res.status(400).json({ success: false, error: error.message || error });
    }
}
