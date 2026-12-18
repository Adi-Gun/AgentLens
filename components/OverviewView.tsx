'use client';

import React from 'react';
import {
  ArrowRight,
  Bot,
  CheckSquare,
  FileSearch,
  Globe,
  SearchCheck,
  Square,
  AlertTriangle,
} from 'lucide-react';
import { computeAiVisibilityMetrics } from '@/lib/audit-engine';
import { COPY, type NavSection } from '@/lib/i18n';
import type { ProjectDataset } from '@/lib/seed-data';
import type { Language } from '@/lib/types';

interface OverviewViewProps {
  project: ProjectDataset;
  lang: Language;
  onNavigate: (section: NavSection) => void;
  onToggleTask: (taskId: string) => void;
}

export default function OverviewView({
  project,
  lang,
  onNavigate,
  onToggleTask,
}: OverviewViewProps) {
  const t = COPY[lang].overview;
  const visibility = computeAiVisibilityMetrics(
    project.runs,
    project.brand.name,
    project.brand.competitors.map((c) => c.name)
  );
  const ars = project.staticAudit.arsBreakdown;
  const totalTasks = project.agentRuns.length;
  const passedTasks = project.agentRuns.filter((r) => r.success).length;
  const taskRatePct = totalTasks > 0 ? Math.round((passedTasks / totalTasks) * 100) : 0;

  const totalCrawls = project.crawlerSummary30d.reduce((acc, row) => acc + row.crawlRequests, 0);
  const totalHumanVisits = project.crawlerSummary30d.reduce((acc, row) => acc + row.humanVisits, 0);
  const crawlRatio = totalHumanVisits > 0 ? Math.round(totalCrawls / totalHumanVisits) : totalCrawls;

  const priorityTasks = project.actionTasks.filter((task) => task.thisWeek);

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500">
            {project.brand.domain} · {project.brand.industry} · {project.runs.length} sampel AI
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
            {t.title}
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-600">{t.subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('visibility')}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 whitespace-nowrap shrink-0"
          >
            <SearchCheck className="h-4 w-4" />
            {t.runLiveCheck}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('agent-audit')}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Bot className="h-4 w-4" />
            {t.runAgentSim}
          </button>
        </div>
      </div>

      {/* 4 Core KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">{t.aiVisibility}</span>
            <Globe className="h-4 w-4 text-slate-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-mono text-3xl font-semibold text-slate-900 tabular-nums">
              {visibility.aiVisibilityScore}
            </span>
            <span className="text-xs text-slate-500 tabular-nums">/ 100</span>
          </div>
          <p className="mt-2 text-xs text-slate-600 tabular-nums">
            Mention {visibility.mentionRate}% · Sitasi {visibility.citationRate}% · SoV {visibility.shareOfVoice}%
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">{t.arsScore}</span>
            <Bot className="h-4 w-4 text-slate-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-mono text-3xl font-semibold text-slate-900 tabular-nums">
              {ars.total}
            </span>
            <span className="text-xs text-slate-500 tabular-nums">/ 100</span>
          </div>
          <p className="mt-2 truncate text-xs text-slate-600 tabular-nums">
            Crawler {ars.crawlerAccess}/20 · No-JS {ars.noJsContent}/20 · Task {ars.taskSuccess}/30
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">{t.taskSuccess}</span>
            <CheckSquare className="h-4 w-4 text-slate-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-mono text-3xl font-semibold text-slate-900 tabular-nums">
              {taskRatePct}%
            </span>
            <span className="text-xs text-slate-500 tabular-nums">
              ({passedTasks}/{totalTasks} skenario)
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-600">
            {passedTasks === totalTasks
              ? 'Semua skenario agent berhasil.'
              : 'Ditemukan hambatan pada form/interaksi.'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">{t.crawlGap}</span>
            <FileSearch className="h-4 w-4 text-slate-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-mono text-3xl font-semibold text-slate-900 tabular-nums">
              {crawlRatio.toLocaleString('id-ID')}:1
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-600 tabular-nums">
            {totalCrawls.toLocaleString('id-ID')} crawl bot vs {totalHumanVisits} kunjungan AI
          </p>
        </div>
      </div>

      {/* Main Split: Audit Findings + Weekly Priorities */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Temuan Kesiapan Agent &amp; Crawler
              </h2>
              <p className="text-xs text-slate-500">
                Audit terakhir: {project.staticAudit.url} · HTTP {project.staticAudit.httpStatus} ·{' '}
                {project.staticAudit.fetchDurationMs} ms
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('agent-audit')}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 whitespace-nowrap shrink-0"
            >
              Detail Audit
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {project.staticAudit.issues.map((issue) => (
              <div key={issue.id} className="flex items-start gap-3 py-4">
                <span
                  className={`mt-0.5 inline-flex items-center gap-1 text-xs font-medium whitespace-nowrap shrink-0 ${
                    issue.severity === 'critical'
                      ? 'text-red-700'
                      : issue.severity === 'warning'
                      ? 'text-amber-700'
                      : 'text-emerald-700'
                  }`}
                >
                  <AlertTriangle className="h-3.5 w-3.5" />
                  {issue.severity === 'critical'
                    ? 'Kritis'
                    : issue.severity === 'warning'
                    ? 'Perhatian'
                    : 'Lolos'}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-slate-900">{issue.title}</p>
                  <p className="mt-0.5 text-xs text-slate-600 leading-relaxed">{issue.detail}</p>
                </div>
              </div>
            ))}
          </div>

          {/* ARS Transparent Breakdown Bar */}
          <div className="mt-4 border-t border-slate-100 pt-4">
            <p className="text-xs font-medium text-slate-700">
              Komposisi Agent Readiness Score ({ars.total}/100)
            </p>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-5">
              {[
                { label: 'Crawler', val: ars.crawlerAccess, max: 20 },
                { label: 'No-JS', val: ars.noJsContent, max: 20 },
                { label: 'Schema', val: ars.structuredData, max: 15 },
                { label: 'Task Run', val: ars.taskSuccess, max: 30 },
                { label: 'Friction', val: ars.frictionAndSpeed, max: 15 },
              ].map((item) => (
                <div key={item.label} className="bg-slate-50 px-3 py-2 rounded-lg">
                  <span className="block text-[11px] text-slate-500">{item.label}</span>
                  <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                    {item.val}/{item.max}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">{t.weeklyPriorities}</h2>
              <p className="text-xs text-slate-500">Diurutkan berdasarkan Impact × Effort</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('action-center')}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 whitespace-nowrap shrink-0"
            >
              Action Center
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {priorityTasks.map((task) => (
              <div key={task.id} className="flex items-start gap-3 py-3.5">
                <button
                  type="button"
                  onClick={() => onToggleTask(task.id)}
                  aria-label={`Tandai tugas ${task.title}`}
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
                    className={`text-sm font-medium ${
                      task.done ? 'line-through text-slate-400' : 'text-slate-900'
                    }`}
                  >
                    {task.title}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {task.pillar} · Impact: {task.impact} · Effort: {task.effort}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <p className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-500">
            {t.methodologyNote}
          </p>
        </div>
      </div>
    </div>
  );
}
