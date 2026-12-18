import { NextRequest, NextResponse } from 'next/server';
import {
  formatGeminiErrorResponse,
  getGeminiClient,
  withGeminiRetry,
} from '@/lib/gemini-server';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      brandName?: string;
      industry?: string;
      lang?: 'id' | 'en';
    };

    if (!body.brandName?.trim() || !body.industry?.trim()) {
      return NextResponse.json(
        { error: 'Nama brand dan industri wajib diisi.' },
        { status: 400 }
      );
    }

    const ai = getGeminiClient();
    const langLabel = body.lang === 'en' ? 'English' : 'Bahasa Indonesia';

    const interaction = await withGeminiRetry(() =>
      ai.interactions.create({
        model: 'gemini-3.5-flash',
        input: `Buat 5 prompt pencarian AI berniat tinggi (high-intent) dalam ${langLabel} untuk melacak visibilitas brand "${body.brandName}" di industri "${body.industry}". Sertakan variasi intent: recommendation, pricing, comparison, how-to, dan brand.`,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                text: { type: 'string' },
                intent: { type: 'string' },
                cluster: { type: 'string' },
              },
              required: ['text', 'intent', 'cluster'],
            },
          },
        },
      })
    );

    const jsonText = interaction.output_text?.trim() || '[]';
    const suggestions = JSON.parse(jsonText) as Array<{
      text: string;
      intent: string;
      cluster: string;
    }>;

    return NextResponse.json({ suggestions });
  } catch (err) {
    const formatted = formatGeminiErrorResponse(err, 'Gagal membuat saran prompt.');
    return NextResponse.json({ error: formatted.error }, { status: formatted.status });
  }
}
