'use client';

import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  FileText,
  ShieldAlert,
  Upload,
} from 'lucide-react';
import { parseCrawlerLogs } from '@/lib/audit-engine';
import { COPY } from '@/lib/i18n';
import type { ProjectDataset } from '@/lib/seed-data';
import type { CrawlerLogEntry, Language } from '@/lib/types';

interface CrawlerLogsViewProps {
  project: ProjectDataset;
  lang: Language;
  onUpdateLogs: (rawText: string) => void;
}

export default function CrawlerLogsView({
  project,
  lang,
  onUpdateLogs,
}: CrawlerLogsViewProps) {
  const t = COPY[lang].logs;
  const [rawInput, setRawInput] = useState(project.rawLogsSample);
  const [parsedEntries, setParsedEntries] = useState<CrawlerLogEntry[]>(() =>
    parseCrawlerLogs(project.rawLogsSample)
  );
  const [filterBot, setFilterBot] = useState<string>('all');
  const fileInputRef = useRef<HTMLInputElement>(null);

  function handleAnalyze() {
    const entries = parseCrawlerLogs(rawInput);
    setParsedEntries(entries);
    onUpdateLogs(rawInput);
  }

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      setRawInput(content);
      const entries = parseCrawlerLogs(content);
      setParsedEntries(entries);
      onUpdateLogs(content);
    };
    reader.readAsText(file);
  }

  const uniqueBots = Array.from(new Set(parsedEntries.map((e) => e.botId)));
  const displayedEntries = parsedEntries.filter(
    (entry) => filterBot === 'all' || entry.botId === filterBot
  );

  const verifiedCount = parsedEntries.filter((e) => e.verifiedIp).length;
  const blocked403Count = parsedEntries.filter((e) => e.status === 403 || e.status === 451).length;
  const mdFetchCount = parsedEntries.filter((e) => e.format === 'markdown').length;

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-medium text-slate-500">
          {project.brand.domain} · Nginx / Cloudflare Log Ingestion · Verifikasi IP Resmi
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
          {t.title}
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-slate-600">{t.subtitle}</p>
      </div>

      {/* 30-Day Crawl vs Visit Table */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-base font-semibold text-slate-900">{t.summary30dTitle}</h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Crawler AI membaca ribuan halaman tanpa tercatat di Google Analytics. Buka token Search agar dikutip, blokir token Training jika perlu.
        </p>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 font-medium">Bot Crawler</th>
                <th className="py-2 font-medium">Tipe</th>
                <th className="py-2 text-right font-medium">Request 30h</th>
                <th className="py-2 text-right font-medium">Kunjungan AI</th>
                <th className="py-2 text-right font-medium">Rasio Crawl:Visit</th>
                <th className="py-2 text-right font-medium">200 OK</th>
                <th className="py-2 text-right font-medium">403 Blok</th>
                <th className="py-2 text-right font-medium">Ambil .md</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {project.crawlerSummary30d.map((row) => (
                <tr key={row.botId} className="hover:bg-slate-50">
                  <td className="py-2.5 font-mono font-medium text-slate-900 whitespace-nowrap">
                    {row.botId}
                  </td>
                  <td className="py-2.5 text-slate-600 whitespace-nowrap">
                    {row.vendor} · {row.category}
                  </td>
                  <td className="py-2.5 text-right font-mono text-slate-900 tabular-nums">
                    {row.crawlRequests.toLocaleString('id-ID')}
                  </td>
                  <td className="py-2.5 text-right font-mono text-slate-700 tabular-nums">
                    {row.humanVisits.toLocaleString('id-ID')}
                  </td>
                  <td className="py-2.5 text-right font-mono font-medium text-slate-900 tabular-nums">
                    {row.ratioLabel}
                  </td>
                  <td className="py-2.5 text-right font-mono text-emerald-700 tabular-nums">
                    {row.status200Pct}%
                  </td>
                  <td
                    className={`py-2.5 text-right font-mono tabular-nums ${
                      row.status403Pct > 50 && row.category === 'search'
                        ? 'font-semibold text-red-700'
                        : 'text-slate-600'
                    }`}
                  >
                    {row.status403Pct}%
                  </td>
                  <td className="py-2.5 text-right font-mono text-slate-700 tabular-nums">
                    {row.mdFetchPct}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Live Log Parser */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">{t.parserTitle}</h2>
            <p className="text-xs text-slate-500">
              Mendukung format standar Nginx / Apache / Cloudflare Logpush
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".log,.txt"
              onChange={handleFileUpload}
              className="sr-only"
              id="log-file-upload"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <Upload className="h-3.5 w-3.5" />
              {t.uploadBtn}
            </button>
            <button
              type="button"
              onClick={handleAnalyze}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
            >
              <FileText className="h-3.5 w-3.5" />
              {t.parseBtn}
            </button>
          </div>
        </div>

        <div>
          <label htmlFor="raw-log-textarea" className="sr-only">
            Tempel baris log Nginx atau Cloudflare
          </label>
          <textarea
            id="raw-log-textarea"
            rows={5}
            value={rawInput}
            onChange={(e) => setRawInput(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-slate-50 p-3 font-mono text-xs text-slate-800 focus:border-blue-600 focus:bg-white focus:outline-none"
          />
        </div>

        {/* Parsed Summary Strip */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4">
          <div className="flex flex-wrap items-center gap-5 text-xs text-slate-700 tabular-nums">
            <span>
              Total baris terurai: <strong className="font-mono">{parsedEntries.length}</strong>
            </span>
            <span>
              IP Bot Terverifikasi: <strong className="font-mono text-emerald-700">{verifiedCount}</strong>
            </span>
            <span>
              Status 403/451: <strong className="font-mono text-amber-700">{blocked403Count}</strong>
            </span>
            <span>
              Permintaan Markdown (.md): <strong className="font-mono">{mdFetchCount}</strong>
            </span>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="log-bot-filter" className="sr-only">
              Filter Bot
            </label>
            <select
              id="log-bot-filter"
              value={filterBot}
              onChange={(e) => setFilterBot(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700"
            >
              <option value="all">Semua Bot ({parsedEntries.length})</option>
              {uniqueBots.map((bot) => (
                <option key={bot} value={bot}>
                  {bot}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 font-medium">Bot / Agen</th>
                <th className="py-2 font-medium">IP &amp; Verifikasi</th>
                <th className="py-2 font-medium">Path</th>
                <th className="py-2 font-medium">Format</th>
                <th className="py-2 text-right font-medium">Status</th>
                <th className="py-2 text-right font-medium">Ukuran</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {displayedEntries.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-slate-500">
                    Tidak ada baris log yang cocok dengan format Nginx/Cloudflare.
                  </td>
                </tr>
              ) : (
                displayedEntries.map((entry, idx) => (
                  <tr key={`${entry.ip}-${idx}`} className="hover:bg-slate-50">
                    <td className="py-2.5 font-mono font-medium text-slate-900 whitespace-nowrap">
                      {entry.botId}
                    </td>
                    <td className="py-2.5 font-mono whitespace-nowrap">
                      <span className="text-slate-700">{entry.ip}</span>{' '}
                      {entry.verifiedIp ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Verified
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-amber-700">
                          <ShieldAlert className="h-3.5 w-3.5" />
                          Unverified / Spoof?
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 font-mono text-slate-800">{entry.path}</td>
                    <td className="py-2.5 font-mono text-slate-500">{entry.format}</td>
                    <td
                      className={`py-2.5 text-right font-mono font-medium tabular-nums ${
                        entry.status >= 400 ? 'text-red-700' : 'text-emerald-700'
                      }`}
                    >
                      {entry.status}
                    </td>
                    <td className="py-2.5 text-right font-mono text-slate-600 tabular-nums">
                      {(entry.bytes / 1024).toFixed(1)} KB
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
