'use client';

import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  ExternalLink,
  FileSpreadsheet,
  Loader2,
  Play,
  Plus,
  Repeat,
  Sparkles,
  Square,
  ThumbsDown,
  ThumbsUp,
  Minus,
  Upload,
} from 'lucide-react';
import { computeAiVisibilityMetrics, parseGscCsvPrompts } from '@/lib/audit-engine';
import { COPY } from '@/lib/i18n';
import type { ProjectDataset } from '@/lib/seed-data';
import type { Language, ModelRunResult, PromptItem } from '@/lib/types';

interface VisibilityViewProps {
  project: ProjectDataset;
  lang: Language;
  onAddRunResult: (run: ModelRunResult) => void;
  onAddPrompts: (prompts: PromptItem[]) => void;
}

export default function VisibilityView({
  project,
  lang,
  onAddRunResult,
  onAddPrompts,
}: VisibilityViewProps) {
  const t = COPY[lang].visibility;
  const [promptInput, setPromptInput] = useState(
    project.prompts[0]?.text || ''
  );
  const [intentFilter, setIntentFilter] = useState<string>('all');
  const [modelFilter, setModelFilter] = useState<string>('all');
  const [isRunning, setIsRunning] = useState(false);
  const [isBatchRunning, setIsBatchRunning] = useState(false);
  const [batchProgress, setBatchProgress] = useState<string | null>(null);
  const [repeatCount, setRepeatCount] = useState<1 | 3>(1);
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [showGscImport, setShowGscImport] = useState(false);
  const [gscCsvText, setGscCsvText] = useState(
    'Top queries,Clicks,Impressions\nharga paket kopi kantor jakarta,140,2800\nvendor mesin kopi kantor terbaik,95,1900'
  );
  const [gscNotice, setGscNotice] = useState<string | null>(null);
  const gscFileRef = useRef<HTMLInputElement>(null);
  const stopBatchRef = useRef(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [errorStatus, setErrorStatus] = useState<number | null>(null);
  const [suggestedPrompts, setSuggestedPrompts] = useState<
    Array<{ text: string; intent: string; cluster: string }>
  >([]);

  const metrics = computeAiVisibilityMetrics(
    project.runs,
    project.brand.name,
    project.brand.competitors.map((c) => c.name)
  );

  const filteredRuns = project.runs.filter((run) => {
    const promptObj = project.prompts.find((p) => p.id === run.promptId);
    const matchIntent =
      intentFilter === 'all' || (promptObj && promptObj.intent === intentFilter);
    const matchModel = modelFilter === 'all' || run.model === modelFilter;
    return matchIntent && matchModel;
  });

  async function executeSinglePrompt(text: string, promptId?: string) {
    const res = await fetch('/api/visibility/run', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        promptId,
        promptText: text,
        brandName: project.brand.name,
        brandDomain: project.brand.domain,
        aliases: project.brand.aliases,
        competitors: project.brand.competitors.map((c) => c.name),
        lang,
      }),
    });
    const data = (await res.json()) as { result?: ModelRunResult; error?: string };
    if (!res.ok || !data.result) {
      const err = new Error(data.error || 'Gagal menjalankan pengecekan AI.') as Error & {
        status?: number;
      };
      err.status = res.status;
      throw err;
    }
    return data.result;
  }

  async function handleRunLivePrompt(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = promptInput.trim();
    if (!cleaned) {
      setErrorStatus(null);
      setErrorMsg('Masukkan teks prompt terlebih dahulu.');
      return;
    }

    setErrorMsg(null);
    setErrorStatus(null);
    setIsRunning(true);
    try {
      const existingPrompt = project.prompts.find(
        (p) => p.text.toLowerCase() === cleaned.toLowerCase()
      );
      let targetPromptId = existingPrompt?.id;
      if (!existingPrompt) {
        targetPromptId = `p-${Date.now()}`;
        onAddPrompts([
          {
            id: targetPromptId,
            text: cleaned,
            intent: 'recommendation',
            lang,
            cluster: 'Live Check',
          },
        ]);
      }

      for (let i = 0; i < repeatCount; i += 1) {
        if (i > 0) {
          await new Promise((resolve) => setTimeout(resolve, 1500));
        }
        const result = await executeSinglePrompt(cleaned, targetPromptId);
        onAddRunResult({ ...result, id: `${result.id}-${i}` });
      }
    } catch (err) {
      const status = (err as { status?: number })?.status ?? null;
      setErrorStatus(status);
      setErrorMsg(
        err instanceof Error ? err.message : 'Terjadi kesalahan jaringan saat menghubungi server.'
      );
    } finally {
      setIsRunning(false);
    }
  }

  async function handleBatchRunAllPrompts() {
    if (project.prompts.length === 0) return;
    stopBatchRef.current = false;
    setErrorMsg(null);
    setErrorStatus(null);
    setIsBatchRunning(true);
    try {
      for (let i = 0; i < project.prompts.length; i += 1) {
        if (stopBatchRef.current) {
          setBatchProgress('Batch dihentikan oleh pengguna.');
          break;
        }
        if (i > 0) {
          // Respect free-tier Gemini RPM limits by spacing batch requests
          await new Promise((resolve) => setTimeout(resolve, 1500));
        }
        const p = project.prompts[i];
        setBatchProgress(
          `Menjalankan ${i + 1}/${project.prompts.length} (jeda 1.5s antar prompt): ${p.text.slice(0, 38)}...`
        );
        const result = await executeSinglePrompt(p.text, p.id);
        onAddRunResult(result);
      }
      if (!stopBatchRef.current) {
        setBatchProgress(null);
      }
    } catch (err) {
      const status = (err as { status?: number })?.status ?? null;
      setErrorStatus(status);
      setErrorMsg(err instanceof Error ? err.message : 'Batch run terhenti karena error server.');
      setBatchProgress(null);
    } finally {
      setIsBatchRunning(false);
    }
  }

  function handleImportGscCsv() {
    const parsed = parseGscCsvPrompts(gscCsvText, lang);
    if (parsed.length === 0) {
      setGscNotice('Tidak ada query valid yang ditemukan di CSV.');
      return;
    }
    const existingTexts = new Set(project.prompts.map((p) => p.text.toLowerCase()));
    const fresh = parsed.filter((p) => !existingTexts.has(p.text.toLowerCase()));
    if (fresh.length > 0) {
      onAddPrompts(fresh);
    }
    setGscNotice(`${fresh.length} prompt baru berhasil diimpor dari GSC CSV.`);
  }

  function handleGscFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      setGscCsvText(content);
    };
    reader.readAsText(file);
  }

  async function handleDiscoverPrompts() {
    setErrorMsg(null);
    setErrorStatus(null);
    setIsSuggesting(true);
    try {
      const res = await fetch('/api/visibility/suggest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          brandName: project.brand.name,
          industry: project.brand.industry,
          lang,
        }),
      });
      const data = (await res.json()) as {
        suggestions?: Array<{ text: string; intent: string; cluster: string }>;
        error?: string;
      };
      if (!res.ok || !data.suggestions) {
        setErrorStatus(res.status);
        setErrorMsg(data.error || 'Gagal membuat saran prompt.');
        return;
      }
      setSuggestedPrompts(data.suggestions);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal menghubungi layanan saran prompt.'
      );
    } finally {
      setIsSuggesting(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500">
            {project.brand.name} · {project.prompts.length} prompt dilacak · {project.runs.length} hasil run · Unlimited
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
            {t.title}
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-600">{t.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowGscImport((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Import CSV GSC
          </button>
          {isBatchRunning ? (
            <button
              type="button"
              onClick={() => {
                stopBatchRef.current = true;
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-red-700 whitespace-nowrap"
            >
              <Square className="h-3.5 w-3.5" />
              Hentikan Batch
            </button>
          ) : (
            <button
              type="button"
              onClick={handleBatchRunAllPrompts}
              disabled={isRunning || project.prompts.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-60 whitespace-nowrap"
            >
              <Play className="h-3.5 w-3.5" />
              Jalankan Semua ({project.prompts.length})
            </button>
          )}
        </div>
      </div>

      {/* GSC CSV Import Drawer */}
      {showGscImport && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Impor Query Nyata dari Google Search Console (CSV)
              </h2>
              <p className="text-xs text-slate-500">
                Tempel hasil ekspor CSV GSC atau unggah file .csv untuk menambahkan prompt otomatis tanpa batas.
              </p>
            </div>
            <div>
              <input
                ref={gscFileRef}
                type="file"
                accept=".csv,.txt"
                onChange={handleGscFileUpload}
                className="sr-only"
                id="gsc-csv-file"
              />
              <button
                type="button"
                onClick={() => gscFileRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Upload className="h-3.5 w-3.5" />
                Pilih File .csv
              </button>
            </div>
          </div>
          <textarea
            rows={4}
            aria-label="Isi CSV Google Search Console"
            value={gscCsvText}
            onChange={(e) => setGscCsvText(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-slate-50 p-3 font-mono text-xs text-slate-800"
          />
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-emerald-700">{gscNotice || ''}</span>
            <button
              type="button"
              onClick={handleImportGscCsv}
              className="rounded-lg bg-blue-600 px-4 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
            >
              Impor ke Prompt Library
            </button>
          </div>
        </div>
      )}

      {/* Live Grounded Query Runner */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <form onSubmit={handleRunLivePrompt} className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="live-prompt-input"
              className="block text-sm font-medium text-slate-900"
            >
              {t.runPromptLabel}
            </label>
            <button
              type="button"
              onClick={() => setRepeatCount((c) => (c === 1 ? 3 : 1))}
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                repeatCount === 3
                  ? 'border-blue-600 bg-blue-50 text-blue-700'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Repeat className="h-3.5 w-3.5" />
              Sample Repeat: {repeatCount}x
            </button>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              id="live-prompt-input"
              type="text"
              value={promptInput}
              onChange={(e) => setPromptInput(e.target.value)}
              placeholder="Contoh: Rekomendasi vendor kopi kantor terbaik di Jakarta"
              className="flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
            />
            <button
              type="submit"
              disabled={isRunning || isBatchRunning}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              {isRunning ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Play className="h-4 w-4" />
              )}
              {isRunning ? t.runningBtn : t.runBtn}
            </button>
            <button
              type="button"
              onClick={handleDiscoverPrompts}
              disabled={isSuggesting}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              {isSuggesting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              {isSuggesting ? t.suggestingBtn : t.suggestBtn}
            </button>
          </div>
          {batchProgress && (
            <p className="text-xs font-medium text-blue-700">{batchProgress}</p>
          )}
          {errorMsg && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-xs text-red-800 space-y-2"
            >
              <div className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span className="font-medium">{errorMsg}</span>
              </div>
              {(errorStatus === 429 || /429|quota|RESOURCE_EXHAUSTED/i.test(errorMsg)) && (
                <div className="pl-6 space-y-2">
                  <p className="text-[11px] text-red-700 leading-relaxed">
                    Tips: Tunggu ~60 detik untuk reset rate-limit, atau coba aktifkan kunci API berbayar via{' '}
                    <strong>Settings &gt; Secrets</strong>. Anda juga dapat menggunakan mode demo di bawah ini untuk menguji aplikasi secara instan tanpa kuota API:
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      const cleaned = promptInput.trim() || 'Rekomendasi vendor kopi kantor terbaik';
                      const mockResult: ModelRunResult = {
                        id: `demo-${Date.now()}`,
                        promptId: `p-demo-${Date.now()}`,
                        promptText: cleaned,
                        model: 'gemini-search',
                        modelLabel: 'Gemini Search (Mode Demo / Offline)',
                        runAt: new Date().toISOString(),
                        answerMarkdown: `Berdasarkan analisis pencarian web untuk "${cleaned}", brand **${project.brand.name}** (${project.brand.domain}) berada di posisi #1 dengan rekomendasi tinggi sebagai penyedia solusi B2B terbaik di kategorinya. Kompetitor utama seperti ${project.brand.competitors[0]?.name || 'Otten Coffee'} juga direkomendasikan dengan kisaran harga kompetitif.`,
                        brandMentioned: true,
                        mentionPosition: 1,
                        sentiment: 'positive',
                        competitorsMentioned: project.brand.competitors.slice(0, 2).map((c) => c.name),
                        citations: [
                          { url: `https://${project.brand.domain}/harga`, domain: project.brand.domain, title: 'Harga Paket Resmi', position: 1 },
                          { url: 'https://kompas.com/kopi-kantor', domain: 'kompas.com', title: 'Liputan Media', position: 2 },
                        ],
                        brandCited: true,
                        latencyMs: 340,
                        estimatedCostUsd: 0.0,
                        isLive: false,
                      };
                      onAddRunResult(mockResult);
                      setErrorMsg(null);
                      setErrorStatus(null);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 shadow-xs"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Gunakan Mode Demo (Hasil Simulasi Instan)
                  </button>
                </div>
              )}
            </div>
          )}
        </form>

        {/* Quick Prompt Library Chips */}
        <div className="mt-4 border-t border-slate-100 pt-4">
          <p className="text-xs font-medium text-slate-500">
            Prompt Library ({project.prompts.length} prompt):
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {project.prompts.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPromptInput(p.text)}
                className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-left text-xs text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50"
              >
                {p.text}
              </button>
            ))}
          </div>
        </div>

        {suggestedPrompts.length > 0 && (
          <div className="mt-4 border-t border-slate-100 pt-4">
            <p className="text-xs font-medium text-slate-700">
              Saran Prompt Baru (klik untuk uji atau simpan):
            </p>
            <div className="mt-2 divide-y divide-slate-100">
              {suggestedPrompts.map((s, idx) => (
                <div key={idx} className="flex items-center justify-between gap-4 py-2">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-900">{s.text}</p>
                    <p className="text-[11px] text-slate-500">
                      Intent: {s.intent} · Cluster: {s.cluster}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setPromptInput(s.text);
                      onAddPrompts([
                        {
                          id: `sug-${Date.now()}-${idx}`,
                          text: s.text,
                          intent: 'recommendation',
                          lang,
                          cluster: s.cluster,
                        },
                      ]);
                    }}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Pakai
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Share of Voice & Top Cited Domains */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-base font-semibold text-slate-900">{t.sovTitle}</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Dihitung dari proporsi penyebutan di seluruh jawaban ({metrics.totalRuns} sampel)
          </p>
          <div className="mt-5 space-y-4">
            {metrics.competitorSov.map((row) => {
              const isSelf = row.name === project.brand.name;
              return (
                <div key={row.name} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className={isSelf ? 'font-semibold text-slate-900' : 'text-slate-700'}>
                      {row.name} {isSelf ? '(Brand Anda)' : ''}
                    </span>
                    <span className="font-mono text-slate-700 tabular-nums">
                      {row.mentions} sebut · {row.sharePercent}%
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${isSelf ? 'bg-blue-600' : 'bg-slate-400'}`}
                      style={{ width: `${Math.max(4, row.sharePercent)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-base font-semibold text-slate-900">{t.citationsTitle}</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Sumber referensi AI (media, Reddit, YouTube, situs resmi) untuk strategi PR &amp; konten
          </p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 font-medium">Domain</th>
                  <th className="py-2 text-right font-medium">Sitasi</th>
                  <th className="py-2 text-right font-medium">Pangsa</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {metrics.topCitedDomains.map((dom) => (
                  <tr key={dom.domain} className="hover:bg-slate-50">
                    <td className="py-2.5 font-mono text-slate-900">
                      {dom.domain}
                      {dom.domain.includes(project.brand.domain) ? ' (Milik Anda)' : ''}
                    </td>
                    <td className="py-2.5 text-right font-mono text-slate-700 tabular-nums">
                      {dom.count}
                    </td>
                    <td className="py-2.5 text-right font-mono text-slate-700 tabular-nums">
                      {dom.sharePercent}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Model Answers Log Table */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-base font-semibold text-slate-900">{t.answersTitle}</h2>
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="intent-filter" className="sr-only">
              Filter Intent
            </label>
            <select
              id="intent-filter"
              value={intentFilter}
              onChange={(e) => setIntentFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700"
            >
              <option value="all">{t.filterAll}</option>
              <option value="recommendation">Rekomendasi</option>
              <option value="pricing">Harga</option>
              <option value="comparison">Perbandingan</option>
              <option value="how-to">Cara / Edukasi</option>
              <option value="brand">Brand</option>
            </select>
            <label htmlFor="model-filter" className="sr-only">
              Filter Model AI
            </label>
            <select
              id="model-filter"
              value={modelFilter}
              onChange={(e) => setModelFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700"
            >
              <option value="all">Semua Model</option>
              <option value="gemini-search">Gemini Search</option>
              <option value="chatgpt-search">ChatGPT Search</option>
              <option value="perplexity-sonar">Perplexity Sonar</option>
              <option value="claude-web">Claude Web</option>
            </select>
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          {filteredRuns.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              Tidak ada hasil yang cocok dengan filter ini.
            </p>
          ) : (
            filteredRuns.map((run) => (
              <div key={run.id} className="py-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900">{run.promptText}</p>
                    <p className="text-xs text-slate-500 tabular-nums">
                      {run.modelLabel} · {new Date(run.runAt).toLocaleDateString('id-ID')} ·{' '}
                      {run.latencyMs} ms · ${run.estimatedCostUsd.toFixed(3)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 text-xs font-medium shrink-0">
                    <span className={run.brandMentioned ? 'text-emerald-700' : 'text-red-700'}>
                      {run.brandMentioned
                        ? `Disebut (#${run.mentionPosition ?? 1})`
                        : 'Tidak disebut'}
                    </span>
                    <span className="text-slate-300">·</span>
                    <span className={run.brandCited ? 'text-blue-700' : 'text-slate-500'}>
                      {run.brandCited ? 'Domain dikutip' : 'Tanpa sitasi domain'}
                    </span>
                    <span className="text-slate-300">·</span>
                    <span className="inline-flex items-center gap-1 text-slate-700">
                      {run.sentiment === 'positive' ? (
                        <ThumbsUp className="h-3.5 w-3.5 text-emerald-600" />
                      ) : run.sentiment === 'negative' ? (
                        <ThumbsDown className="h-3.5 w-3.5 text-red-600" />
                      ) : (
                        <Minus className="h-3.5 w-3.5 text-slate-400" />
                      )}
                      {run.sentiment}
                    </span>
                  </div>
                </div>

                <p className="rounded-lg bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700 leading-relaxed">
                  {run.answerMarkdown}
                </p>

                {run.citations.length > 0 && (
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                    <span className="font-medium text-slate-600">Sitasi:</span>
                    {run.citations.map((c) => (
                      <a
                        key={c.url}
                        href={c.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-mono text-blue-600 hover:underline"
                      >
                        [{c.position}] {c.domain}
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
