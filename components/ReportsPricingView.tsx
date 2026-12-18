'use client';

import React, { useState } from 'react';
import { Bell, Check, Printer, Share2 } from 'lucide-react';
import { computeAiVisibilityMetrics } from '@/lib/audit-engine';
import { COPY } from '@/lib/i18n';
import type { ProjectDataset } from '@/lib/seed-data';
import type { Language } from '@/lib/types';

interface ReportsPricingViewProps {
  project: ProjectDataset;
  lang: Language;
  onUpdateAgencyName: (name: string) => void;
}

export default function ReportsPricingView({
  project,
  lang,
  onUpdateAgencyName,
}: ReportsPricingViewProps) {
  const t = COPY[lang].reports;
  const [agencyName, setAgencyName] = useState(
    project.brand.whiteLabelAgency || 'Aksara Digital Agency'
  );
  const [alertChannel, setAlertChannel] = useState<'email' | 'slack' | 'telegram' | 'whatsapp'>(
    'slack'
  );
  const [webhookTarget, setWebhookTarget] = useState('#seo-ai-alerts');
  const [savedAlert, setSavedAlert] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);

  const metrics = computeAiVisibilityMetrics(
    project.runs,
    project.brand.name,
    project.brand.competitors.map((c) => c.name)
  );

  function handleSaveAgency(e: React.FormEvent) {
    e.preventDefault();
    onUpdateAgencyName(agencyName.trim() || 'Agency Partner');
    setSavedAlert(true);
    setTimeout(() => setSavedAlert(false), 1800);
  }

  async function handleCopyShareLink() {
    try {
      const shareUrl = `${window.location.origin}/?project=${project.brand.id}&share=readonly`;
      await navigator.clipboard.writeText(shareUrl);
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 1800);
    } catch {
      // Ignore clipboard permission errors
    }
  }

  const isEn = lang === 'en';

  const plans = [
    {
      name: 'Free',
      audience: isEn ? 'For initial single-domain validation' : 'Untuk validasi awal 1 domain',
      priceIdr: 'Rp 0',
      priceUsd: isEn ? '$0 / mo' : '$0 / bln',
      limits: isEn
        ? '1 project · static audit · 10 prompt runs/mo · 1 agent task'
        : '1 project · audit statis · 10 prompt run/bln · 1 agent task',
      highlighted: false,
    },
    {
      name: 'Starter',
      audience: isEn ? 'For early-stage brands & growth teams' : 'Untuk brand & tim growth awal',
      priceIdr: 'Rp 349rb',
      priceUsd: isEn ? '$25 / mo' : '$25 / bln',
      limits: isEn
        ? '1 project · 300 prompt runs/mo · 10 browser agent tasks/mo'
        : '1 project · 300 prompt run/bln · 10 browser agent task/bln',
      highlighted: false,
    },
    {
      name: 'Growth',
      audience: isEn ? 'For active SEO & e-commerce teams' : 'Untuk tim SEO & e-commerce aktif',
      priceIdr: 'Rp 999rb',
      priceUsd: isEn ? '$69 / mo' : '$69 / bln',
      limits: isEn
        ? '3 projects · 1,200 prompt runs/mo · 50 browser agent tasks/mo'
        : '3 project · 1.200 prompt run/bln · 50 browser agent task/bln',
      highlighted: true,
    },
    {
      name: 'Agency',
      audience: isEn ? 'For multi-brand agencies & consultants' : 'Untuk agency dengan klien multi-brand',
      priceIdr: 'Rp 2,49jt',
      priceUsd: isEn ? '$179 / mo' : '$179 / bln',
      limits: isEn
        ? '10 projects · 5,000 runs · 200 agent tasks · White-label PDF & API'
        : '10 project · 5.000 run · 200 agent task · White-label PDF & API',
      highlighted: false,
    },
  ];

  function handleExportJson() {
    const payload = JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        brand: project.brand,
        visibilityMetrics: metrics,
        staticAudit: project.staticAudit,
        agentRuns: project.agentRuns,
      },
      null,
      2
    );
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `agentlens-${project.brand.id}-report.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-medium text-emerald-700">
            {isEn
              ? 'Full Access Active · Unlimited Projects, Prompts & Agent Runs'
              : 'Mode Akses Penuh Aktif · Proyek, Prompt & Agent Run Tanpa Batas'}
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
            {t.title}
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-600">{t.subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3 no-print">
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            {isEn ? 'Export JSON' : 'Ekspor JSON'}
          </button>
          <button
            type="button"
            onClick={handleCopyShareLink}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            {copiedShare ? (
              <Check className="h-3.5 w-3.5 text-emerald-600" />
            ) : (
              <Share2 className="h-3.5 w-3.5" />
            )}
            {copiedShare ? (isEn ? 'Link Copied' : 'Link Disalin') : t.shareBtn}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
          >
            <Printer className="h-3.5 w-3.5" />
            {t.printBtn}
          </button>
        </div>
      </div>

      {/* White-Label Report Preview & Alert Setup */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7 space-y-5">
          <div className="flex items-center justify-between border-b border-slate-200 pb-4">
            <div>
              <p className="text-xs font-medium text-blue-700">{agencyName}</p>
              <h2 className="mt-0.5 text-lg font-semibold text-slate-900">
                {isEn
                  ? `Monthly AEO & Agent Readiness Report: ${project.brand.name}`
                  : `Laporan Bulanan AEO & Agent Readiness: ${project.brand.name}`}
              </h2>
              <p className="text-xs text-slate-500">
                {isEn
                  ? `Domain: ${project.brand.domain} · December 2026`
                  : `Domain: ${project.brand.domain} · Periode Desember 2026`}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 text-xs">
            <div className="rounded-lg bg-slate-50 p-3.5">
              <span className="text-slate-500">
                {isEn ? 'AI Visibility Score' : 'Skor Visibilitas AI'}
              </span>
              <p className="mt-1 font-mono text-xl font-semibold text-slate-900 tabular-nums">
                {metrics.aiVisibilityScore}/100
              </p>
            </div>
            <div className="rounded-lg bg-slate-50 p-3.5">
              <span className="text-slate-500">Agent Readiness (ARS)</span>
              <p className="mt-1 font-mono text-xl font-semibold text-slate-900 tabular-nums">
                {project.staticAudit.arsBreakdown.total}/100
              </p>
            </div>
            <div className="rounded-lg bg-slate-50 p-3.5">
              <span className="text-slate-500">Share of Voice</span>
              <p className="mt-1 font-mono text-xl font-semibold text-slate-900 tabular-nums">
                {metrics.shareOfVoice}%
              </p>
            </div>
          </div>

          <div className="space-y-2 text-xs text-slate-600">
            <p className="font-semibold text-slate-900">
              {isEn ? 'Transparent Metric Definitions:' : 'Definisi Metrik Transparan:'}
            </p>
            <p>
              {isEn
                ? '• AI Visibility Score = Mention Rate (40%) + Citation Rate (25%) + Avg Position (15%) + Sentiment (20%).'
                : '• AI Visibility Score = Mention Rate (40%) + Citation Rate (25%) + Posisi Rata-Rata (15%) + Sentimen (20%).'}
            </p>
            <p>
              {isEn
                ? '• Agent Readiness Score (ARS) = Crawler Access (20) + No-JS Content (20) + Structured Data (15) + Task Success (30) + Friction (15).'
                : '• Agent Readiness Score (ARS) = Akses Crawler (20) + Konten No-JS (20) + Data Terstruktur (15) + Task Success (30) + Friction (15).'}
            </p>
          </div>
        </div>

        {/* Agency White-Label & Alerts Form */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5 space-y-6 no-print">
          <form onSubmit={handleSaveAgency} className="space-y-4">
            <h2 className="text-base font-semibold text-slate-900">
              {isEn ? 'White-Label & Alert Settings' : 'Konfigurasi White-Label & Alert'}
            </h2>
            <div>
              <label htmlFor="agency-name-input" className="block text-xs font-medium text-slate-700">
                {isEn ? 'Agency Name on PDF Header' : 'Nama Agency pada Header PDF'}
              </label>
              <input
                id="agency-name-input"
                type="text"
                value={agencyName}
                onChange={(e) => setAgencyName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="alert-channel" className="block text-xs font-medium text-slate-700">
                  {isEn ? 'Notification Channel' : 'Kanal Notifikasi'}
                </label>
                <select
                  id="alert-channel"
                  value={alertChannel}
                  onChange={(e) =>
                    setAlertChannel(
                      e.target.value as 'email' | 'slack' | 'telegram' | 'whatsapp'
                    )
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                >
                  <option value="slack">Slack Webhook</option>
                  <option value="telegram">Telegram Bot</option>
                  <option value="whatsapp">WhatsApp</option>
                  <option value="email">{isEn ? 'Daily Email' : 'Email Harian'}</option>
                </select>
              </div>
              <div>
                <label htmlFor="alert-target" className="block text-xs font-medium text-slate-700">
                  {isEn ? 'Target / Channel' : 'Tujuan / Channel'}
                </label>
                <input
                  id="alert-target"
                  type="text"
                  value={webhookTarget}
                  onChange={(e) => setWebhookTarget(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900"
                />
              </div>
            </div>

            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800"
            >
              <Bell className="h-3.5 w-3.5" />
              {savedAlert
                ? isEn
                  ? 'Settings Saved'
                  : 'Pengaturan Tersimpan'
                : isEn
                ? 'Save Alert Settings'
                : 'Simpan Pengaturan Alert'}
            </button>
          </form>

          <div className="border-t border-slate-200 pt-5 space-y-3">
            <h2 className="text-base font-semibold text-slate-900">
              {isEn ? 'Account & Gemini API Settings' : 'Pengaturan Akun & Kunci API Gemini'}
            </h2>
            <div className="rounded-lg bg-slate-50 p-3.5 space-y-2 text-xs text-slate-700">
              <div className="flex justify-between">
                <span className="text-slate-500">Akun Login:</span>
                <span className="font-medium text-slate-900">aadi.gunawan17@gmail.com</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Status Lisensi:</span>
                <span className="font-medium text-emerald-700">Full Access (Agency Tier)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Model AI Aktif:</span>
                <span className="font-mono text-slate-900">gemini-3.5-flash</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Kunci API Gemini:</span>
                <span className="font-mono text-emerald-700">Terhubung (AI Studio Secrets)</span>
              </div>
            </div>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Untuk memperbarui API key, menambah kuota, atau mengganti billing, buka panel <strong>Settings &gt; Secrets</strong> di AI Studio.
            </p>
          </div>
        </div>
      </div>

      {/* Pricing Tiers */}
      <div className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">{t.pricingTitle}</h2>
          <p className="text-xs text-slate-500">
            {isEn
              ? '2 months free on annual billing. Supports IDR (Xendit/Midtrans) & USD (Stripe).'
              : 'Tagihan tahunan diskon 2 bulan. Mendukung pembayaran IDR (Xendit/Midtrans) & USD (Stripe).'}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {plans.map((plan) => (
            <div
              key={plan.name}
              className={`rounded-xl border p-5 ${
                plan.highlighted
                  ? 'border-blue-600 bg-white ring-1 ring-blue-600'
                  : 'border-slate-200 bg-white'
              }`}
            >
              <p className="text-xs font-medium text-slate-500">{plan.audience}</p>
              <h3 className="mt-1 text-lg font-semibold text-slate-900">{plan.name}</h3>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                  {plan.priceIdr}
                </span>
                <span className="text-xs text-slate-500">{plan.priceUsd}</span>
              </div>
              <p className="mt-3 border-t border-slate-100 pt-3 text-xs text-slate-600 leading-relaxed">
                {plan.limits}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
