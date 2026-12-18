'use client';

import React, { useState } from 'react';
import { Check, CheckSquare, Copy, Square } from 'lucide-react';
import {
  generateJsonLd,
  generateLlmsTxt,
  generateRobotsTxt,
  type RobotsPresetMode,
} from '@/lib/audit-engine';
import { COPY } from '@/lib/i18n';
import type { ProjectDataset } from '@/lib/seed-data';
import type { Language } from '@/lib/types';

interface ActionCenterViewProps {
  project: ProjectDataset;
  lang: Language;
  onToggleTask: (taskId: string) => void;
}

type GeneratorTab = 'robots' | 'llms' | 'schema' | 'aeo-brief';

export default function ActionCenterView({
  project,
  lang,
  onToggleTask,
}: ActionCenterViewProps) {
  const t = COPY[lang].actions;
  const [genTab, setGenTab] = useState<GeneratorTab>('robots');
  const [copied, setCopied] = useState(false);

  // Robots state
  const [robotsMode, setRobotsMode] = useState<RobotsPresetMode>('allow-search-block-training');
  const [sitemapUrl, setSitemapUrl] = useState(`https://${project.brand.domain}/sitemap.xml`);

  // llms.txt state
  const [summary, setSummary] = useState(
    `${project.brand.name} menyediakan solusi ${project.brand.industry} dengan harga transparan dan layanan B2B.`
  );
  const [pricingUrl, setPricingUrl] = useState(`https://${project.brand.domain}/harga`);
  const [faqUrl, setFaqUrl] = useState(`https://${project.brand.domain}/faq`);
  const [contactUrl, setContactUrl] = useState(`https://${project.brand.domain}/kontak`);

  // Schema state
  const [schemaType, setSchemaType] = useState<'Product' | 'FAQPage' | 'Organization'>('Product');
  const [productName, setProductName] = useState(`Paket Utama ${project.brand.name}`);
  const [priceIdr, setPriceIdr] = useState('1490000');
  const [faqQuestion, setFaqQuestion] = useState(
    `Berapa biaya langganan ${project.brand.name}?`
  );
  const [faqAnswer, setFaqAnswer] = useState(
    `Paket mulai Rp 1.490.000 per bulan sudah termasuk garansi dan pengiriman.`
  );

  // AEO Brief state
  const [targetTopic, setTargetTopic] = useState(
    project.prompts[0]?.text || `Panduan memilih ${project.brand.industry}`
  );

  let generatedOutput = '';
  if (genTab === 'robots') {
    generatedOutput = generateRobotsTxt(robotsMode, sitemapUrl);
  } else if (genTab === 'llms') {
    generatedOutput = generateLlmsTxt({
      brandName: project.brand.name,
      domain: project.brand.domain,
      summary,
      pricingUrl,
      docsOrFaqUrl: faqUrl,
      contactUrl,
    });
  } else if (genTab === 'schema') {
    generatedOutput = generateJsonLd({
      schemaType,
      brandName: project.brand.name,
      domain: project.brand.domain,
      productName,
      priceIdr,
      faqQuestion,
      faqAnswer,
    });
  } else {
    generatedOutput = [
      `# AEO Content Brief: ${targetTopic}`,
      '',
      '1. Jawaban Langsung (40–60 kata pertama):',
      `   Tulis ringkasan lugas yang langsung menjawab pertanyaan utama beserta kisaran harga IDR dan keunggulan ${project.brand.name}.`,
      '',
      '2. Struktur Heading Q&A:',
      '   - H2: Berapa biaya dan apa saja yang termasuk?',
      `   - H2: Perbandingan ${project.brand.name} vs ${project.brand.competitors[0]?.name || 'kompetitor'}`,
      '   - H2: Syarat kontrak, garansi, & SLA layanan',
      '',
      '3. Elemen Wajib untuk Sitasi LLM:',
      '   - Tabel perbandingan harga & fitur dalam HTML murni (tanpa gambar).',
      '   - Statistik terverifikasi dengan sumber & tanggal pembaruan eksplisit.',
      '   - Markup JSON-LD FAQPage + Product/Offer.',
    ].join('\n');
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(generatedOutput);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback ignored cleanly
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-medium text-slate-500">
          {project.brand.domain} · Generator Standar Web Agentic &amp; Prioritas Perbaikan
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
          {t.title}
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-slate-600">{t.subtitle}</p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Generator Panel */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
              {[
                { id: 'robots', label: 'robots.txt' },
                { id: 'llms', label: 'llms.txt' },
                { id: 'schema', label: 'JSON-LD' },
                { id: 'aeo-brief', label: 'Brief AEO' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setGenTab(tab.id as GeneratorTab)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    genTab === tab.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              {copied ? t.copied : t.copyCode}
            </button>
          </div>

          {/* Generator Inputs */}
          {genTab === 'robots' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="robots-preset" className="block text-xs font-medium text-slate-700">
                  Preset Kebijakan AI Crawler
                </label>
                <select
                  id="robots-preset"
                  value={robotsMode}
                  onChange={(e) => setRobotsMode(e.target.value as RobotsPresetMode)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                >
                  <option value="allow-search-block-training">
                    Izinkan Search &amp; Agent, Blokir Training (Rekomendasi)
                  </option>
                  <option value="allow-all">Izinkan Semua Bot AI</option>
                  <option value="block-all-ai">Blokir Semua Bot AI</option>
                </select>
              </div>
              <div>
                <label htmlFor="sitemap-url" className="block text-xs font-medium text-slate-700">
                  URL Sitemap
                </label>
                <input
                  id="sitemap-url"
                  type="text"
                  value={sitemapUrl}
                  onChange={(e) => setSitemapUrl(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900"
                />
              </div>
            </div>
          )}

          {genTab === 'llms' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="llms-summary" className="block text-xs font-medium text-slate-700">
                  Ringkasan Brand (1–2 kalimat)
                </label>
                <input
                  id="llms-summary"
                  type="text"
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="llms-pricing" className="block text-xs font-medium text-slate-700">
                  URL Halaman Harga
                </label>
                <input
                  id="llms-pricing"
                  type="text"
                  value={pricingUrl}
                  onChange={(e) => setPricingUrl(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="llms-faq" className="block text-xs font-medium text-slate-700">
                  URL FAQ / Kebijakan
                </label>
                <input
                  id="llms-faq"
                  type="text"
                  value={faqUrl}
                  onChange={(e) => setFaqUrl(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="llms-contact" className="block text-xs font-medium text-slate-700">
                  URL Kontak / Demo
                </label>
                <input
                  id="llms-contact"
                  type="text"
                  value={contactUrl}
                  onChange={(e) => setContactUrl(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900"
                />
              </div>
            </div>
          )}

          {genTab === 'schema' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="schema-type" className="block text-xs font-medium text-slate-700">
                  Tipe Skema JSON-LD
                </label>
                <select
                  id="schema-type"
                  value={schemaType}
                  onChange={(e) =>
                    setSchemaType(e.target.value as 'Product' | 'FAQPage' | 'Organization')
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                >
                  <option value="Product">Product + Offer</option>
                  <option value="FAQPage">FAQPage</option>
                  <option value="Organization">Organization</option>
                </select>
              </div>
              {schemaType === 'Product' && (
                <>
                  <div>
                    <label htmlFor="schema-price" className="block text-xs font-medium text-slate-700">
                      Harga (IDR)
                    </label>
                    <input
                      id="schema-price"
                      type="text"
                      value={priceIdr}
                      onChange={(e) => setPriceIdr(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="schema-product" className="block text-xs font-medium text-slate-700">
                      Nama Produk / Paket
                    </label>
                    <input
                      id="schema-product"
                      type="text"
                      value={productName}
                      onChange={(e) => setProductName(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
                    />
                  </div>
                </>
              )}
              {schemaType === 'FAQPage' && (
                <div className="sm:col-span-2 space-y-2">
                  <div>
                    <label htmlFor="schema-faq-q" className="block text-xs font-medium text-slate-700">
                      Pertanyaan FAQ
                    </label>
                    <input
                      id="schema-faq-q"
                      type="text"
                      value={faqQuestion}
                      onChange={(e) => setFaqQuestion(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
                    />
                  </div>
                  <div>
                    <label htmlFor="schema-faq-a" className="block text-xs font-medium text-slate-700">
                      Jawaban Singkat
                    </label>
                    <input
                      id="schema-faq-a"
                      type="text"
                      value={faqAnswer}
                      onChange={(e) => setFaqAnswer(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {genTab === 'aeo-brief' && (
            <div>
              <label htmlFor="aeo-topic" className="block text-xs font-medium text-slate-700">
                Topik / Pertanyaan Target
              </label>
              <input
                id="aeo-topic"
                type="text"
                value={targetTopic}
                onChange={(e) => setTargetTopic(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
              />
            </div>
          )}

          {/* Code Output */}
          <pre className="max-h-80 overflow-auto rounded-lg bg-slate-900 p-4 font-mono text-xs text-slate-100 leading-relaxed">
            {generatedOutput}
          </pre>
        </div>

        {/* Prioritized Tasks & Form Checklist */}
        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="text-base font-semibold text-slate-900">
              Prioritas Tugas (Impact × Effort)
            </h2>
            <div className="mt-4 divide-y divide-slate-100">
              {project.actionTasks.map((task) => (
                <div key={task.id} className="flex items-start gap-3 py-3">
                  <button
                    type="button"
                    onClick={() => onToggleTask(task.id)}
                    aria-label={`Ubah status ${task.title}`}
                    className="mt-0.5 text-slate-500 hover:text-blue-600 shrink-0"
                  >
                    {task.done ? (
                      <CheckSquare className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <Square className="h-4 w-4" />
                    )}
                  </button>
                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-xs font-medium ${
                        task.done ? 'line-through text-slate-400' : 'text-slate-900'
                      }`}
                    >
                      {task.title}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      {task.pillar} · Impact {task.impact} · Effort {task.effort}
                    </p>
                    <p className="mt-1 text-xs text-slate-600">{task.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="text-base font-semibold text-slate-900">
              Checklist Form Ramah Browser Agent
            </h2>
            <ul className="mt-3 space-y-2 text-xs text-slate-600">
              <li>1. Setiap &lt;input&gt; wajib terikat &lt;label for=&quot;...&quot;&gt; eksplisit.</li>
              <li>2. Tombol ikon wajib punya aria-label deskriptif (&quot;Tutup modal&quot;, bukan kosong).</li>
              <li>3. Hindari CAPTCHA agresif pada halaman harga &amp; keranjang.</li>
              <li>4. Pertahankan urutan Tab logis dan pesan error validasi di DOM.</li>
              <li>5. Tambahkan atribut WebMCP toolname &amp; tooldescription pada form kunci.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
