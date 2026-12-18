import { NextRequest, NextResponse } from 'next/server';
import {
  formatGeminiErrorResponse,
  getGeminiClient,
  withGeminiRetry,
} from '@/lib/gemini-server';
import type { CitationItem, ModelRunResult } from '@/lib/types';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      promptId?: string;
      promptText?: string;
      brandName?: string;
      brandDomain?: string;
      aliases?: string[];
      competitors?: string[];
      lang?: 'id' | 'en';
    };

    const promptText = body.promptText?.trim();
    const brandName = body.brandName?.trim();
    const brandDomain = (body.brandDomain || '').trim().toLowerCase();

    if (!promptText || !brandName) {
      return NextResponse.json(
        { error: 'Prompt dan nama brand wajib diisi.' },
        { status: 400 }
      );
    }

    const ai = getGeminiClient();
    const startedAt = Date.now();

    const interaction = await withGeminiRetry(() =>
      ai.interactions.create({
        model: 'gemini-3.5-flash',
        input: promptText,
        system_instruction:
          body.lang === 'en'
            ? 'Answer the user query concisely, objectively, and include specific brand recommendations and current pricing if available from web search.'
            : 'Jawab pertanyaan pengguna secara ringkas, objektif dalam bahasa Indonesia, dan sebutkan rekomendasi brand atau kisaran harga spesifik jika tersedia dari pencarian web.',
        tools: [{ type: 'google_search' }],
        store: false,
      })
    );

    const latencyMs = Date.now() - startedAt;
    const answerMarkdown = interaction.output_text?.trim() || '';

    const sources: CitationItem[] = [];
    const seenUrls = new Set<string>();

    for (const step of interaction.steps ?? []) {
      if (step.type === 'model_output') {
        for (const block of step.content ?? []) {
          if (block.type === 'text') {
            for (const ann of block.annotations ?? []) {
              if (ann.type === 'url_citation' && ann.url && !seenUrls.has(ann.url)) {
                seenUrls.add(ann.url);
                let domain = '';
                try {
                  domain = new URL(ann.url).hostname.replace(/^www\./, '');
                } catch {
                  domain = ann.url;
                }
                sources.push({
                  url: ann.url,
                  domain,
                  title: ann.title,
                  position: sources.length + 1,
                });
              }
            }
          }
        }
      }
    }

    const answerLower = answerMarkdown.toLowerCase();
    const brandTerms = [brandName, ...(body.aliases ?? [])]
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);

    const brandIndex = brandTerms
      .map((term) => answerLower.indexOf(term))
      .filter((idx) => idx >= 0)
      .sort((a, b) => a - b)[0];

    const brandMentioned = brandIndex !== undefined;

    const competitors = (body.competitors ?? []).filter(Boolean);
    const competitorsMentioned = competitors.filter((c) =>
      answerLower.includes(c.toLowerCase())
    );

    let mentionPosition: number | null = null;
    if (brandMentioned && brandIndex !== undefined) {
      const earlierCompetitors = competitorsMentioned.filter((c) => {
        const cIdx = answerLower.indexOf(c.toLowerCase());
        return cIdx >= 0 && cIdx < brandIndex;
      });
      mentionPosition = earlierCompetitors.length + 1;
    }

    const negativeWords = ['hindari', 'mahal', 'kurang', 'buruk', 'masalah', 'avoid', 'expensive', 'poor'];
    const positiveWords = ['unggul', 'terbaik', 'direkomendasikan', 'transparan', 'populer', 'best', 'recommended', 'reliable'];
    let sentiment: ModelRunResult['sentiment'] = 'neutral';
    if (brandMentioned) {
      const hasNeg = negativeWords.some((w) => answerLower.includes(w));
      const hasPos = positiveWords.some((w) => answerLower.includes(w));
      if (hasPos && !hasNeg) sentiment = 'positive';
      else if (hasNeg && !hasPos) sentiment = 'negative';
      else sentiment = 'positive';
    }

    const brandCited =
      brandDomain.length > 0 &&
      sources.some((s) => s.domain.toLowerCase().includes(brandDomain));

    const result: ModelRunResult = {
      id: `live-${Date.now()}`,
      promptId: body.promptId || `custom-${Date.now()}`,
      promptText,
      model: 'gemini-search',
      modelLabel: 'Gemini Search (Live Grounding)',
      runAt: new Date().toISOString(),
      answerMarkdown,
      brandMentioned,
      mentionPosition,
      sentiment,
      competitorsMentioned,
      citations: sources,
      brandCited,
      latencyMs,
      estimatedCostUsd: 0.015,
      isLive: true,
    };

    return NextResponse.json({ result });
  } catch (err) {
    const formatted = formatGeminiErrorResponse(err, 'Gagal menjalankan query AI Search.');
    return NextResponse.json({ error: formatted.error }, { status: formatted.status });
  }
}
