'use client';

import React, { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Bot,
  CheckCircle2,
  ChevronRight,
  Globe,
  Loader2,
  Play,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { COPY } from '@/lib/i18n';
import type { ProjectDataset } from '@/lib/seed-data';
import type { AgentTaskRun, BotCategory, Language, StaticSiteAudit } from '@/lib/types';

interface AgentAuditViewProps {
  project: ProjectDataset;
  lang: Language;
  onUpdateStaticAudit: (audit: StaticSiteAudit) => void;
  onAddAgentRun: (run: AgentTaskRun) => void;
}

export default function AgentAuditView({
  project,
  lang,
  onUpdateStaticAudit,
  onAddAgentRun,
}: AgentAuditViewProps) {
  const t = COPY[lang].audit;
  const [subTab, setSubTab] = useState<'static' | 'simulator'>('static');
  const [targetUrl, setTargetUrl] = useState(project.staticAudit.url);
  const [isAuditing, setIsAuditing] = useState(false);
  const [auditError, setAuditError] = useState<string | null>(null);
  const [botCategoryFilter, setBotCategoryFilter] = useState<'all' | BotCategory>('all');

  // Simulator state
  const [selectedRunId, setSelectedRunId] = useState<string>(
    project.agentRuns[0]?.id || ''
  );
  const [activeStepIdx, setActiveStepIdx] = useState<number>(0);
  const [selectedProfile, setSelectedProfile] = useState<AgentTaskRun['profile']>('desktop-chromium');
  const [isSimulating, setIsSimulating] = useState(false);
  const [liveAgentUrl, setLiveAgentUrl] = useState(project.staticAudit.url);
  const [liveScenarioCode, setLiveScenarioCode] = useState<AgentTaskRun['scenarioCode']>('T1');
  const [liveCustomGoal, setLiveCustomGoal] = useState('');
  const [isRunningLiveAgent, setIsRunningLiveAgent] = useState(false);
  const [liveAgentError, setLiveAgentError] = useState<string | null>(null);
  const [liveAgentErrorStatus, setLiveAgentErrorStatus] = useState<number | null>(null);

  const audit = project.staticAudit;
  const activeRun =
    project.agentRuns.find((r) => r.id === selectedRunId) ?? project.agentRuns[0];
  const currentStep = activeRun?.steps[activeStepIdx] ?? activeRun?.steps[0];

  const filteredBots = audit.botMatrix.filter(
    (b) => botCategoryFilter === 'all' || b.category === botCategoryFilter
  );

  async function handleRunStaticAudit(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = targetUrl.trim();
    if (!cleaned) {
      setAuditError('Masukkan URL domain yang ingin diaudit.');
      return;
    }

    setAuditError(null);
    setIsAuditing(true);
    try {
      const res = await fetch('/api/audit/static', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: cleaned }),
      });
      const data = (await res.json()) as { audit?: StaticSiteAudit; error?: string };
      if (!res.ok || !data.audit) {
        setAuditError(data.error || 'Gagal mengambil data situs target.');
        return;
      }
      onUpdateStaticAudit(data.audit);
      setLiveAgentUrl(data.audit.url);
    } catch (err) {
      setAuditError(
        err instanceof Error ? err.message : 'Gagal terhubung ke server audit.'
      );
    } finally {
      setIsAuditing(false);
    }
  }

  async function handleRunLiveAgent(e: React.FormEvent) {
    e.preventDefault();
    const cleanedUrl = liveAgentUrl.trim();
    if (!cleanedUrl) {
      setLiveAgentError('Masukkan URL target untuk menjalankan browser agent.');
      return;
    }
    if (liveScenarioCode === 'CUSTOM' && !liveCustomGoal.trim()) {
      setLiveAgentError('Tuliskan tujuan tugas kustom untuk dijalankan agent.');
      return;
    }

    setLiveAgentError(null);
    setLiveAgentErrorStatus(null);
    setIsRunningLiveAgent(true);
    try {
      const res = await fetch('/api/audit/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: cleanedUrl,
          scenarioCode: liveScenarioCode,
          customGoal: liveCustomGoal.trim(),
          profile: selectedProfile,
          brandName: project.brand.name,
          competitors: project.brand.competitors.map((c) => c.name),
        }),
      });
      const data = (await res.json()) as { run?: AgentTaskRun; error?: string };
      if (!res.ok || !data.run) {
        setLiveAgentErrorStatus(res.status);
        setLiveAgentError(data.error || 'Gagal menjalankan agent live pada URL target.');
        return;
      }
      onAddAgentRun(data.run);
      setSelectedRunId(data.run.id);
      setActiveStepIdx(0);
    } catch (err) {
      setLiveAgentError(
        err instanceof Error ? err.message : 'Terjadi kesalahan saat menghubungi agent runner.'
      );
    } finally {
      setIsRunningLiveAgent(false);
    }
  }

  function handleReplaySimulation() {
    if (!activeRun) return;
    setIsSimulating(true);
    setActiveStepIdx(0);
    let step = 0;
    const timer = setInterval(() => {
      step += 1;
      if (step >= activeRun.steps.length) {
        clearInterval(timer);
        setIsSimulating(false);
      } else {
        setActiveStepIdx(step);
      }
    }, 550);
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500">
            ARS {audit.arsBreakdown.total}/100 · {audit.url} · HTTP {audit.httpStatus}
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
            {t.title}
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-600">{t.subtitle}</p>
        </div>

        {/* Segmented Sub-Tab */}
        <div className="inline-flex items-center gap-1 rounded-lg bg-slate-200/70 p-1 shrink-0">
          <button
            type="button"
            onClick={() => setSubTab('static')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              subTab === 'static'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t.tabStatic}
          </button>
          <button
            type="button"
            onClick={() => setSubTab('simulator')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              subTab === 'simulator'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t.tabSimulator}
          </button>
        </div>
      </div>

      {subTab === 'static' ? (
        <div className="space-y-6">
          {/* Live URL Audit Bar */}
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <form onSubmit={handleRunStaticAudit} className="space-y-3">
              <label htmlFor="static-audit-url" className="block text-sm font-medium text-slate-900">
                {t.urlLabel}
              </label>
              <div className="flex flex-col gap-3 sm:flex-row">
                <input
                  id="static-audit-url"
                  type="text"
                  value={targetUrl}
                  onChange={(e) => setTargetUrl(e.target.value)}
                  placeholder="https://example.com"
                  className="flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={isAuditing}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  {isAuditing ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Globe className="h-4 w-4" />
                  )}
                  {isAuditing ? t.auditingBtn : t.auditBtn}
                </button>
              </div>
              <p className="text-[11px] text-slate-500">
                Pemeriksaan langsung 5 halaman HTTP, robots.txt, llms.txt, dan JSON-LD ini berjalan 100% lokal tanpa memakai kuota Gemini API.
              </p>
              {auditError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{auditError}</span>
                </div>
              )}
            </form>
          </div>

          {/* 5-Page No-JS Key Pages Check (if available from live audit) */}
          {audit.pagesChecked && audit.pagesChecked.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <h2 className="text-base font-semibold text-slate-900">
                Pemeriksaan 5 Halaman Kunci Tanpa JavaScript
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Memastikan halaman beranda, harga, produk, kontak, dan FAQ terbaca oleh crawler non-JS.
              </p>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 font-medium">Halaman</th>
                      <th className="py-2 font-medium">URL</th>
                      <th className="py-2 text-right font-medium">HTTP</th>
                      <th className="py-2 text-right font-medium">Kata No-JS</th>
                      <th className="py-2 text-right font-medium">Harga</th>
                      <th className="py-2 text-right font-medium">Form</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {audit.pagesChecked.map((pg) => (
                      <tr key={pg.url} className="hover:bg-slate-50">
                        <td className="py-2 font-medium text-slate-900">{pg.label}</td>
                        <td className="py-2 font-mono text-slate-600">{pg.url}</td>
                        <td
                          className={`py-2 text-right font-mono tabular-nums ${
                            pg.httpStatus >= 400 ? 'text-red-700' : 'text-emerald-700'
                          }`}
                        >
                          {pg.httpStatus}
                        </td>
                        <td className="py-2 text-right font-mono tabular-nums text-slate-800">
                          {pg.wordCount}
                        </td>
                        <td className="py-2 text-right">
                          {pg.hasPriceText ? 'Ada' : '-'}
                        </td>
                        <td className="py-2 text-right">
                          {pg.hasForm ? 'Ada' : '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Robots 16+ AI Bots Matrix */}
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900">{t.botMatrixTitle}</h2>
                <p className="text-xs text-slate-500">
                  {audit.robotsFound ? 'robots.txt ditemukan' : 'robots.txt tidak ditemukan (default allow)'} ·{' '}
                  llms.txt: {audit.llmsTxtFound ? 'Tersedia' : 'Belum ada'}
                </p>
              </div>
              <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1 shrink-0">
                {(['all', 'search', 'user-triggered', 'training'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setBotCategoryFilter(cat)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      botCategoryFilter === cat
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {cat === 'all'
                      ? 'Semua (16)'
                      : cat === 'search'
                      ? 'Search'
                      : cat === 'user-triggered'
                      ? 'User-Agent'
                      : 'Training'}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 font-medium">Token Bot</th>
                    <th className="py-2 font-medium">Vendor · Tipe</th>
                    <th className="py-2 font-medium">Status Akses</th>
                    <th className="py-2 font-medium">Aturan Cocok</th>
                    <th className="py-2 font-medium">Rekomendasi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredBots.map((bot) => (
                    <tr key={bot.id} className="hover:bg-slate-50">
                      <td className="py-2.5 font-mono font-medium text-slate-900 whitespace-nowrap">
                        {bot.name}
                      </td>
                      <td className="py-2.5 text-slate-600 whitespace-nowrap">
                        {bot.vendor} · {bot.category}
                      </td>
                      <td className="py-2.5 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 font-medium ${
                            bot.status === 'allowed'
                              ? 'text-emerald-700'
                              : bot.status === 'blocked'
                              ? 'text-red-700'
                              : 'text-amber-700'
                          }`}
                        >
                          {bot.status === 'allowed' ? (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          ) : bot.status === 'blocked' ? (
                            <XCircle className="h-3.5 w-3.5" />
                          ) : (
                            <AlertTriangle className="h-3.5 w-3.5" />
                          )}
                          {bot.status === 'allowed'
                            ? 'Diizinkan'
                            : bot.status === 'blocked'
                            ? 'Diblokir'
                            : 'Parsial'}
                        </span>
                      </td>
                      <td className="py-2.5 font-mono text-slate-500">{bot.matchedRule}</td>
                      <td className="py-2.5 text-slate-600">{bot.recommendation}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* 3-Column Technical Readiness Grid */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* No-JS & Structured Data */}
            <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
              <h2 className="text-base font-semibold text-slate-900">{t.noJsTitle}</h2>
              <dl className="space-y-2.5 text-xs">
                <div className="flex justify-between gap-2 border-b border-slate-100 pb-2">
                  <dt className="text-slate-500">Kata terbaca tanpa JS</dt>
                  <dd className="font-mono font-medium text-slate-900 tabular-nums">
                    {audit.noJsCheck.wordCount} kata
                  </dd>
                </div>
                <div className="flex justify-between gap-2 border-b border-slate-100 pb-2">
                  <dt className="text-slate-500">Teks Harga / Paket</dt>
                  <dd
                    className={`font-medium ${
                      audit.noJsCheck.hasPriceText ? 'text-emerald-700' : 'text-red-700'
                    }`}
                  >
                    {audit.noJsCheck.hasPriceText ? 'Terbaca di HTML' : 'Hilang tanpa JS'}
                  </dd>
                </div>
                <div className="flex justify-between gap-2 border-b border-slate-100 pb-2">
                  <dt className="text-slate-500">Shell SPA Kosong</dt>
                  <dd
                    className={`font-medium ${
                      audit.noJsCheck.looksLikeJsShell ? 'text-red-700' : 'text-emerald-700'
                    }`}
                  >
                    {audit.noJsCheck.looksLikeJsShell ? 'Ya (Risiko Tinggi)' : 'Tidak (SSR/HTML)'}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Skema JSON-LD</dt>
                  <dd className="font-mono text-slate-900 text-right">
                    {audit.structuredData.foundTypes.length > 0
                      ? audit.structuredData.foundTypes.join(', ')
                      : 'Tidak ada'}
                  </dd>
                </div>
              </dl>
            </div>

            {/* Lighthouse Agentic Browsing & WebMCP */}
            <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">{t.lighthouseTitle}</h2>
                <p className="text-[11px] text-slate-500">
                  Input eksperimental Chrome 150+ (bukan skor resmi Google)
                </p>
              </div>
              <div className="space-y-3">
                {audit.agentUsability.lighthouseAgenticChecklist.map((item) => (
                  <div key={item.label} className="flex items-start gap-2.5 text-xs">
                    {item.passed ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 text-emerald-600 shrink-0" />
                    ) : (
                      <ShieldAlert className="mt-0.5 h-4 w-4 text-amber-600 shrink-0" />
                    )}
                    <div>
                      <p className="font-medium text-slate-900">{item.label}</p>
                      <p className="text-slate-600">{item.note}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* ACP Readiness */}
            <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-slate-900">{t.acpTitle}</h2>
                <span className="font-mono text-lg font-semibold text-slate-900 tabular-nums">
                  {audit.acpReadiness.scorePercent}%
                </span>
              </div>
              <dl className="space-y-2.5 text-xs">
                {[
                  {
                    label: 'Sinyal Feed / Katalog Produk',
                    ok: audit.acpReadiness.hasCatalogFeedSignal,
                  },
                  {
                    label: 'Halaman Kebijakan Retur',
                    ok: audit.acpReadiness.hasReturnPolicySignal,
                  },
                  {
                    label: 'Informasi Ongkir / Pengiriman',
                    ok: audit.acpReadiness.hasShippingPolicySignal,
                  },
                  {
                    label: 'Checkout Tanpa Login Wajib',
                    ok: audit.acpReadiness.guestCheckoutLikely,
                  },
                ].map((row) => (
                  <div key={row.label} className="flex justify-between gap-2 border-b border-slate-100 pb-2 last:border-b-0">
                    <dt className="text-slate-600">{row.label}</dt>
                    <dd className={`font-medium ${row.ok ? 'text-emerald-700' : 'text-amber-700'}`}>
                      {row.ok ? 'Siap' : 'Perlu dilengkapi'}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>
      ) : (
        /* Browser Agent Simulator & Live Runner */
        <div className="space-y-6">
          {/* Live Agent Runner Form */}
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <form onSubmit={handleRunLiveAgent} className="space-y-4">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Jalankan Agent Live pada Website Target (T1–T6 atau Kustom)
                </h2>
                <p className="text-xs text-slate-500">
                  Mengambil DOM &amp; tautan nyata dari situs target lalu menguji apakah alur tugas berhasil tanpa hambatan.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                <div className="sm:col-span-5">
                  <label htmlFor="live-agent-url" className="block text-xs font-medium text-slate-700">
                    URL Situs Target
                  </label>
                  <input
                    id="live-agent-url"
                    type="text"
                    value={liveAgentUrl}
                    onChange={(e) => setLiveAgentUrl(e.target.value)}
                    placeholder="https://example.com"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900"
                  />
                </div>
                <div className="sm:col-span-4">
                  <label htmlFor="live-agent-scenario" className="block text-xs font-medium text-slate-700">
                    Skenario Tugas
                  </label>
                  <select
                    id="live-agent-scenario"
                    value={liveScenarioCode}
                    onChange={(e) =>
                      setLiveScenarioCode(e.target.value as AgentTaskRun['scenarioCode'])
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                  >
                    <option value="T1">T1 · Cari harga paket &amp; syarat</option>
                    <option value="T2">T2 · Isi form kontak / konsultasi</option>
                    <option value="T3">T3 · Add-to-cart hingga checkout</option>
                    <option value="T4">T4 · Booking jadwal / demo</option>
                    <option value="T5">T5 · Cek ongkir / pengiriman</option>
                    <option value="T6">T6 · Cari kebijakan retur</option>
                    <option value="CUSTOM">Kustom · Tugas sendiri</option>
                  </select>
                </div>
                <div className="sm:col-span-3 flex items-end">
                  <button
                    type="submit"
                    disabled={isRunningLiveAgent}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-60 whitespace-nowrap"
                  >
                    {isRunningLiveAgent ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Bot className="h-3.5 w-3.5" />
                    )}
                    {isRunningLiveAgent ? 'Menguji Situs...' : 'Jalankan Agent Live'}
                  </button>
                </div>
              </div>
              {liveScenarioCode === 'CUSTOM' && (
                <div>
                  <label htmlFor="live-custom-goal" className="block text-xs font-medium text-slate-700">
                    Deskripsi Tugas Kustom
                  </label>
                  <input
                    id="live-custom-goal"
                    type="text"
                    value={liveCustomGoal}
                    onChange={(e) => setLiveCustomGoal(e.target.value)}
                    placeholder="Contoh: Temukan halaman karir dan cek form lamaran"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
                  />
                </div>
              )}
              {liveAgentError && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-xs text-red-800 space-y-2"
                >
                  <div className="flex items-start gap-2">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span className="font-medium">{liveAgentError}</span>
                  </div>
                  {(liveAgentErrorStatus === 429 ||
                    /429|quota|RESOURCE_EXHAUSTED/i.test(liveAgentError)) && (
                    <div className="pl-6 space-y-2">
                      <p className="text-[11px] text-red-700 leading-relaxed">
                        Agent Live memakai kuota Gemini API. Tunggu ~60 detik atau atur kunci berbayar via{' '}
                        <strong>Settings &gt; Secrets</strong>. Anda dapat menjalankan demo agen offline instan di bawah ini:
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          const mockRun: AgentTaskRun = {
                            id: `demo-agent-${Date.now()}`,
                            scenarioCode: liveScenarioCode,
                            title: 'Simulasi Tugas Browser Agent (Mode Demo)',
                            goal: 'Evaluasi alur tugas browser agent pada situs target dengan data simulasi offline.',
                            targetUrl: liveAgentUrl || project.staticAudit.url,
                            isLive: false,
                            profile: selectedProfile,
                            success: true,
                            stepsTaken: 4,
                            totalDurationMs: 1420,
                            estimatedCostUsd: 0.0,
                            steps: [
                              { stepNumber: 1, action: 'navigate', target: 'Buka URL Target', selector: 'document', status: 'ok', durationMs: 310, httpStatus: 200, domNote: 'Halaman berhasil dimuat dalam mode simulasi offline.', mockViewportLabel: 'Desktop Chromium' },
                              { stepNumber: 2, action: 'locate', target: 'Cari Tombol Harga/Kontak', selector: 'a[href*="harga"]', status: 'ok', durationMs: 250, domNote: 'Tautan navigasi harga ditemukan.', mockViewportLabel: 'Desktop Chromium' },
                              { stepNumber: 3, action: 'click', target: 'Klik Tautan Paket', selector: 'a[href*="harga"]', status: 'ok', durationMs: 400, httpStatus: 200, domNote: 'Navigasi ke halaman harga berhasil.', mockViewportLabel: 'Desktop Chromium' },
                              { stepNumber: 4, action: 'extract', target: 'Ekstrak Nominal Harga', selector: '.price-tag', status: 'ok', durationMs: 460, domNote: 'Informasi harga paket berhasil dibaca oleh agent.', mockViewportLabel: 'Desktop Chromium' },
                            ],
                            competitorComparison: [
                              { name: project.brand.name, success: true, steps: 4, durationMs: 1420 },
                              ...(project.brand.competitors || []).slice(0, 2).map((c) => ({ name: c.name, success: true, steps: 4, durationMs: 1500 })),
                            ],
                          };
                          onAddAgentRun(mockRun);
                          setSelectedRunId(mockRun.id);
                          setLiveAgentError(null);
                          setLiveAgentErrorStatus(null);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 shadow-xs"
                      >
                        <Bot className="h-3.5 w-3.5" />
                        Jalankan Demo Agen Offline Instan
                      </button>
                    </div>
                  )}
                </div>
              )}
            </form>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex flex-col gap-4 border-b border-slate-100 pb-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900">{t.simTitle}</h2>
                <p className="text-xs text-slate-500">
                  Bukti langkah eksekusi DOM, network status, dan titik gagal agent di situs Anda
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <label htmlFor="agent-profile" className="sr-only">
                  Profil Environment Agent
                </label>
                <select
                  id="agent-profile"
                  value={selectedProfile}
                  onChange={(e) => setSelectedProfile(e.target.value as AgentTaskRun['profile'])}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700"
                >
                  <option value="desktop-chromium">Desktop Chromium (ID Proxy)</option>
                  <option value="mobile-viewport">Mobile Viewport (390×844)</option>
                  <option value="claude-agent-ua">Claude-User / Signed Agent UA</option>
                </select>
                <button
                  type="button"
                  onClick={handleReplaySimulation}
                  disabled={isSimulating || !activeRun}
                  className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  {isSimulating ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Play className="h-3.5 w-3.5" />
                  )}
                  {isSimulating ? 'Memutar Trace...' : t.runSimBtn}
                </button>
              </div>
            </div>

            {/* Scenario Selector */}
            <div className="mt-4 flex flex-wrap gap-2">
              {project.agentRuns.map((run) => (
                <button
                  key={run.id}
                  type="button"
                  onClick={() => {
                    setSelectedRunId(run.id);
                    setActiveStepIdx(0);
                  }}
                  className={`rounded-lg border px-3.5 py-2 text-left text-xs transition-colors ${
                    activeRun?.id === run.id
                      ? 'border-blue-600 bg-blue-50 text-slate-900'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span className="font-mono font-semibold">{run.scenarioCode}</span> · {run.title}{' '}
                  <span
                    className={`ml-1.5 font-medium ${
                      run.success ? 'text-emerald-700' : 'text-red-700'
                    }`}
                  >
                    ({run.success ? 'Sukses' : 'Gagal'})
                  </span>
                </button>
              ))}
            </div>

            {activeRun && (
              <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
                {/* Left: Step-by-step Trace */}
                <div className="space-y-2 lg:col-span-6">
                  <div className="flex items-center justify-between gap-3 text-xs text-slate-500">
                    <span>
                      Target: {activeRun.goal}
                    </span>
                    <span className="font-mono tabular-nums whitespace-nowrap shrink-0">
                      {activeRun.totalDurationMs} ms · ${activeRun.estimatedCostUsd.toFixed(2)}
                    </span>
                  </div>

                  {activeRun.failureReason && (
                    <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
                      <span className="font-semibold">Akar Masalah: </span>
                      {activeRun.failureReason}
                    </div>
                  )}

                  <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                    {activeRun.steps.map((step, idx) => (
                      <button
                        key={step.stepNumber}
                        type="button"
                        onClick={() => setActiveStepIdx(idx)}
                        className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors ${
                          idx === activeStepIdx ? 'bg-blue-50/70' : 'bg-white hover:bg-slate-50'
                        }`}
                      >
                        <span className="mt-0.5 font-mono text-xs font-semibold text-slate-500 tabular-nums">
                          0{step.stepNumber}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-medium text-slate-900">
                              [{step.action}] {step.target}
                            </span>
                            <span
                              className={`text-[11px] font-medium whitespace-nowrap ${
                                step.status === 'ok'
                                  ? 'text-emerald-700'
                                  : step.status === 'warning'
                                  ? 'text-amber-700'
                                  : 'text-red-700'
                              }`}
                            >
                              {step.status === 'ok'
                                ? 'OK'
                                : step.status === 'warning'
                                ? 'Peringatan'
                                : 'Gagal'}
                            </span>
                          </div>
                          <p className="mt-0.5 font-mono text-[11px] text-slate-500 truncate">
                            {step.selector} · {step.durationMs} ms
                            {step.httpStatus ? ` · HTTP ${step.httpStatus}` : ''}
                          </p>
                        </div>
                        <ChevronRight className="mt-1 h-3.5 w-3.5 text-slate-400 shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>

                {/* Right: Trace Frame & Competitor Table */}
                <div className="space-y-4 lg:col-span-6">
                  {currentStep && (
                    <div className="rounded-lg border border-slate-200 bg-slate-900 p-4 text-slate-100">
                      <div className="flex items-center justify-between border-b border-slate-800 pb-2.5 text-xs">
                        <span className="inline-flex items-center gap-1.5 font-mono text-slate-300">
                          <Bot className="h-3.5 w-3.5" />
                          {selectedProfile} · Langkah 0{currentStep.stepNumber}
                        </span>
                        <span className="font-mono text-slate-400">
                          {currentStep.mockViewportLabel}
                        </span>
                      </div>
                      <div className="mt-3 space-y-2 text-xs">
                        <p className="text-slate-200 leading-relaxed">{currentStep.domNote}</p>
                        <p className="font-mono text-[11px] text-slate-400">
                          Selector: {currentStep.selector}
                        </p>
                        {currentStep.consoleError && (
                          <div className="rounded bg-red-950/60 border border-red-800/60 px-3 py-2 font-mono text-[11px] text-red-200">
                            Console: {currentStep.consoleError}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="rounded-lg border border-slate-200 p-4">
                    <h3 className="text-xs font-semibold text-slate-900">
                      Benchmark Tugas yang Sama vs Kompetitor
                    </h3>
                    <table className="mt-2.5 w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500">
                          <th className="py-1.5 font-medium">Brand</th>
                          <th className="py-1.5 font-medium">Hasil</th>
                          <th className="py-1.5 text-right font-medium">Langkah</th>
                          <th className="py-1.5 text-right font-medium">Durasi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {activeRun.competitorComparison.map((comp) => (
                          <tr key={comp.name}>
                            <td className="py-2 font-medium text-slate-900">{comp.name}</td>
                            <td
                              className={`py-2 font-medium ${
                                comp.success ? 'text-emerald-700' : 'text-red-700'
                              }`}
                            >
                              {comp.success ? 'Berhasil' : 'Gagal'}
                            </td>
                            <td className="py-2 text-right font-mono tabular-nums text-slate-700">
                              {comp.steps}
                            </td>
                            <td className="py-2 text-right font-mono tabular-nums text-slate-700">
                              {(comp.durationMs / 1000).toFixed(1)}s
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
