import { GoogleGenAI } from '@google/genai';
import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';

interface GroundingChunkWeb {
  web?: {
    uri?: string;
    title?: string;
  };
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as {
      query?: unknown;
      contextType?: unknown;
    };
    const query = typeof body.query === 'string' ? body.query.trim().slice(0, 240) : '';
    const contextType =
      body.contextType === 'weapon' || body.contextType === 'map' || body.contextType === 'tactics'
        ? body.contextType
        : 'tactics';

    if (!query) {
      return NextResponse.json({ error: 'Please enter a tactical intel query.' }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'Live Search Intel is unavailable because GEMINI_API_KEY is not configured in Settings > Secrets.' },
        { status: 503 },
      );
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const systemInstruction =
      contextType === 'weapon'
        ? 'You are a concise real-world military ballistics and small-arms analyst for the tactical action game Iron Regime. Give factual, concise 3-bullet insights (under 110 words) grounded in live web search.'
        : contextType === 'map'
          ? 'You are a concise urban geography and environmental recon briefer for the tactical action game Iron Regime. Give factual 3-bullet geographic/architectural context (under 110 words) grounded in live web search.'
          : 'You are a concise squad combat tactics and ballistics briefer for Iron Regime. Respond in 3 crisp, actionable bullets (under 110 words) grounded in live web search.';

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: query,
      config: {
        systemInstruction,
        tools: [{ googleSearch: {} }],
      },
    });

    const summary = response.text?.trim() || 'No briefing text returned.';
    const rawChunks = (response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? []) as GroundingChunkWeb[];

    const seen = new Set<string>();
    const sources: Array<{ title: string; uri: string }> = [];
    for (const chunk of rawChunks) {
      const uri = chunk.web?.uri;
      const title = chunk.web?.title || uri;
      if (uri && title && !seen.has(uri) && /^https?:\/\//i.test(uri)) {
        seen.add(uri);
        sources.push({ title, uri });
      }
    }

    return NextResponse.json({ summary, sources });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to fetch live search intel.';
    const status = /API_KEY_INVALID|PERMISSION_DENIED/i.test(message)
      ? 403
      : /RESOURCE_EXHAUSTED|429/i.test(message)
        ? 429
        : 502;
    return NextResponse.json({ error: message }, { status });
  }
}
