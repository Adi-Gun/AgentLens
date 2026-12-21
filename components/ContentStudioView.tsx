'use client';

import React, { useState } from 'react';
import { Copy, Check, Loader2, Sparkles, FileText, CheckCircle2 } from 'lucide-react';
import type { ProjectDataset } from '@/lib/seed-data';
import type { Language } from '@/lib/types';

interface ContentStudioViewProps {
  project: ProjectDataset;
  lang: Language;
}

export default function ContentStudioView({ project, lang }: ContentStudioViewProps) {
  const isEn = lang === 'en';
  const [topic, setTopic] = useState(
    isEn ? `Best B2B subscription services in ${project.brand.industry}` : `Rekomendasi ${project.brand.industry} terbaik dan terlengkap`
  );
  const [targetIntent, setTargetIntent] = useState('recommendation');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedMarkdown, setGeneratedMarkdown] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  async function handleGenerateContent(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = topic.trim();
    if (!cleaned) {
      setErrorMsg(isEn ? 'Please enter a target topic or query.' : 'Masukkan topik atau query target terlebih dahulu.');
      return;
    }

    setErrorMsg(null);
    setIsGenerating(true);
    try {
      const res = await fetch('/api/content/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          brandName: project.brand.name,
          domain: project.brand.domain,
          topic: cleaned,
          targetIntent,
          lang,
        }),
      });
      const data = (await res.json()) as { markdown?: string; error?: string };
      if (!res.ok || !data.markdown) {
        setErrorMsg(data.error || 'Gagal menghasilkan konten AEO.');
        return;
      }
      setGeneratedMarkdown(data.markdown);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Terjadi kesalahan jaringan.');
    } finally {
      setIsGenerating(false);
    }
  }

  async function handleCopyMarkdown() {
    if (!generatedMarkdown) return;
    try {
      await navigator.clipboard.writeText(generatedMarkdown);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-emerald-700">
            {isEn ? 'Monetization Feature · Premium SaaS Add-on' : 'Fitur Monetisasi · Add-on SaaS Premium'}
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
            {isEn ? 'AEO Content Studio & GEO Optimizer' : 'AEO Content Studio & GEO Optimizer'}
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-600">
            {isEn
              ? 'Generate AI-citation-friendly articles, structured summaries, and FAQ JSON-LD schemas guaranteed to rank in ChatGPT & Perplexity.'
              : 'Hasilkan artikel, ringkasan terstruktur, dan skema FAQ JSON-LD yang dirancang khusus agar mudah dikutip oleh ChatGPT Search & Perplexity.'}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Input Form */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5 space-y-5">
          <form onSubmit={handleGenerateContent} className="space-y-4">
            <h2 className="text-base font-semibold text-slate-900">
              {isEn ? 'Generate Optimized Article' : 'Buat Artikel Teroptimasi AEO'}
            </h2>

            <div>
              <label htmlFor="aeo-topic" className="block text-xs font-medium text-slate-700">
                {isEn ? 'Target Query / Topic' : 'Query / Topik Target'}
              </label>
              <input
                id="aeo-topic"
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Contoh: Perbandingan vendor kopi kantor terbaik 2026"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="aeo-intent" className="block text-xs font-medium text-slate-700">
                {isEn ? 'Intent Type' : 'Jenis Intent'}
              </label>
              <select
                id="aeo-intent"
                value={targetIntent}
                onChange={(e) => setTargetIntent(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900"
              >
                <option value="recommendation">Rekomendasi Terbaik (Top List)</option>
                <option value="pricing">Harga & Paket (Pricing)</option>
                <option value="comparison">Perbandingan Head-to-Head (X vs Y)</option>
                <option value="how-to">Panduan & Edukasi (How-to)</option>
              </select>
            </div>

            {errorMsg && (
              <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={isGenerating}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-60"
            >
              {isGenerating ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              {isGenerating ? (isEn ? 'Generating Article...' : 'Menghasilkan Konten AI...') : (isEn ? 'Generate AEO Article' : 'Buat Artikel AEO Sekarang')}
            </button>
          </form>

          <div className="rounded-lg bg-slate-50 p-4 space-y-2 text-xs text-slate-600">
            <p className="font-semibold text-slate-900">Kenapa Fitur Ini Bernilai Jual Tinggi?</p>
            <p>
              Crawler AI (seperti OpenAI & Perplexity) tidak membaca gaya bahasa sales yang berlebihan. Mereka menyukai format definisi langsung, bullet points perbandingan, dan FAQ berstandar skema JSON-LD.
            </p>
          </div>
        </div>

        {/* Right: Output Preview */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-blue-600" />
              <h2 className="text-base font-semibold text-slate-900">
                {isEn ? 'Generated Markdown Preview' : 'Pratinjau Hasil Konten Markdown'}
              </h2>
            </div>
            {generatedMarkdown && (
              <button
                type="button"
                onClick={handleCopyMarkdown}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? (isEn ? 'Copied' : 'Disalin') : (isEn ? 'Copy Markdown' : 'Salin Markdown')}
              </button>
            )}
          </div>

          {isGenerating ? (
            <div className="flex flex-col items-center justify-center py-20 text-center space-y-3">
              <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
              <p className="text-xs text-slate-500">
                {isEn ? 'Synthesizing AEO-optimized content with Gemini 3.5 Flash...' : 'Menyusun konten teroptimasi AEO dengan Gemini 3.5 Flash...'}
              </p>
            </div>
          ) : generatedMarkdown ? (
            <div className="max-h-[520px] overflow-y-auto rounded-lg bg-slate-50 p-4 font-mono text-xs text-slate-800 leading-relaxed whitespace-pre-wrap">
              {generatedMarkdown}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-20 text-center space-y-2 text-slate-400">
              <Sparkles className="h-8 w-8 text-slate-300" />
              <p className="text-xs">
                {isEn ? 'Click "Generate AEO Article" to create optimized content for your brand.' : 'Klik "Buat Artikel AEO Sekarang" untuk menghasilkan konten untuk brand Anda.'}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
