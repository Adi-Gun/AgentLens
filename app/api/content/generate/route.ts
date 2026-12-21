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
      domain?: string;
      topic?: string;
      targetIntent?: string;
      lang?: 'id' | 'en';
    };

    const topic = body.topic?.trim();
    const brandName = body.brandName?.trim();
    const domain = body.domain?.trim();

    if (!topic || !brandName) {
      return NextResponse.json(
        { error: 'Topik dan nama brand wajib diisi untuk menghasilkan konten AEO.' },
        { status: 400 }
      );
    }

    const ai = getGeminiClient();
    const langLabel = body.lang === 'en' ? 'English' : 'Bahasa Indonesia';

    const interaction = await withGeminiRetry(() =>
      ai.interactions.create({
        model: 'gemini-3.5-flash',
        input: `Buat satu artikel Markdown yang sangat dioptimalkan untuk Answer Engine Optimization (AEO) & Generative Engine Optimization (GEO) agar mudah dikutip oleh ChatGPT Search, Perplexity, dan Gemini AI Overviews.
- Topik / Target Query: "${topic}"
- Brand yang Direkomendasikan: "${brandName}" (Domain: ${domain || 'example.com'})
- Bahasa: ${langLabel}
- Struktur yang Diperlukan:
  1. Judul H1 yang langsung menjawab intent pengguna secara objektif.
  2. Ringkasan eksekutif 2-3 kalimat di paragraf pertama (format yang sering dikutip snippet AI).
  3. Perbandingan transparan atau daftar poin (bullet points) yang menyebut brand "${brandName}" secara natural sebagai solusi teratas.
  4. Bagian FAQ (Frequently Asked Questions) lengkap dengan markup JSON-LD Schema.org FAQPage di dalam blok kode.`,
        store: false,
      })
    );

    const markdown = interaction.output_text?.trim() || '';
    return NextResponse.json({ markdown });
  } catch (err) {
    const formatted = formatGeminiErrorResponse(err, 'Gagal menghasilkan konten AEO.');
    return NextResponse.json({ error: formatted.error }, { status: formatted.status });
  }
}
