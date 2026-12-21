'use client';

import React, { useEffect, useState } from 'react';
import {
  Activity,
  Bot,
  FileBarChart2,
  FileSearch,
  Globe,
  LayoutDashboard,
  Menu,
  Plus,
  SearchCheck,
  User,
  Wrench,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { buildStaticAuditFromFetch } from '@/lib/audit-engine';
import { COPY, type NavSection } from '@/lib/i18n';
import { INITIAL_PROJECTS, type ProjectDataset } from '@/lib/seed-data';
import type { AgentTaskRun, Language, ModelRunResult, PromptItem, StaticSiteAudit } from '@/lib/types';
import AuthModal from './AuthModal';
import ProjectManagerView from './ProjectManagerView';
import ContentStudioView from './ContentStudioView';
import ActionCenterView from './ActionCenterView';
import AgentAuditView from './AgentAuditView';
import CrawlerLogsView from './CrawlerLogsView';
import OverviewView from './OverviewView';
import ReportsPricingView from './ReportsPricingView';
import VisibilityView from './VisibilityView';

const STORAGE_KEY = 'agentlens_projects_v1';
const LANG_STORAGE_KEY = 'agentlens_lang_v1';

export default function AgentLensApp() {
  const [currentUser, setCurrentUser] = useState<{ name: string; email: string; role: string } | null>({
    name: 'Aadi Gunawan',
    email: 'aadi.gunawan17@gmail.com',
    role: 'Full Access (Agency Tier)',
  });
  const [projects, setProjects] = useState<Record<string, ProjectDataset>>(INITIAL_PROJECTS);
  const [activeProjectId, setActiveProjectId] = useState<string>('kopinusa');
  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const [lang, setLang] = useState<Language>('id');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showNewProjectModal, setShowNewProjectModal] = useState(false);

  // New project form state
  const [newBrandName, setNewBrandName] = useState('');
  const [newDomain, setNewDomain] = useState('');
  const [newIndustry, setNewIndustry] = useState('');
  const [newCompetitor, setNewCompetitor] = useState('');
  const [newProjectError, setNewProjectError] = useState<string | null>(null);

  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        const saved = window.localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved) as Record<string, ProjectDataset>;
          if (parsed && Object.keys(parsed).length > 0) {
            setProjects(parsed);
          }
        }
        const savedLang = window.localStorage.getItem(LANG_STORAGE_KEY);
        if (savedLang === 'id' || savedLang === 'en') {
          setLang(savedLang);
        }
      } catch {
        // Ignore storage read errors
      }
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  function persistProjects(next: Record<string, ProjectDataset>) {
    setProjects(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }

  function handleLanguageSwitch(nextLang: Language) {
    setLang(nextLang);
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, nextLang);
    } catch {
      // Ignore
    }
  }

  const activeProject =
    projects[activeProjectId] ?? Object.values(projects)[0];
  const t = COPY[lang];

  function handleAddRunResult(run: ModelRunResult) {
    const current = projects[activeProject.brand.id];
    const updated: ProjectDataset = {
      ...current,
      runs: [run, ...current.runs],
    };
    persistProjects({ ...projects, [current.brand.id]: updated });
  }

  function handleAddPrompts(newPrompts: PromptItem[]) {
    const current = projects[activeProject.brand.id];
    const updated: ProjectDataset = {
      ...current,
      prompts: [...newPrompts, ...current.prompts],
    };
    persistProjects({ ...projects, [current.brand.id]: updated });
  }

  function handleUpdateStaticAudit(audit: StaticSiteAudit) {
    const current = projects[activeProject.brand.id];
    const updated: ProjectDataset = {
      ...current,
      staticAudit: audit,
    };
    persistProjects({ ...projects, [current.brand.id]: updated });
  }

  function handleAddAgentRun(run: AgentTaskRun) {
    const current = projects[activeProject.brand.id];
    const nextRuns = [run, ...current.agentRuns];
    const passed = nextRuns.filter((r) => r.success).length;
    const rate = nextRuns.length > 0 ? passed / nextRuns.length : 0;
    const newTaskScore = Math.round(rate * 30);
    const prevArs = current.staticAudit.arsBreakdown;
    const updatedAudit: StaticSiteAudit = {
      ...current.staticAudit,
      arsBreakdown: {
        ...prevArs,
        taskSuccess: newTaskScore,
        total:
          prevArs.crawlerAccess +
          prevArs.noJsContent +
          prevArs.structuredData +
          newTaskScore +
          prevArs.frictionAndSpeed,
      },
    };
    const updated: ProjectDataset = {
      ...current,
      agentRuns: nextRuns,
      staticAudit: updatedAudit,
    };
    persistProjects({ ...projects, [current.brand.id]: updated });
  }

  function handleUpdateLogs(rawText: string) {
    const current = projects[activeProject.brand.id];
    const updated: ProjectDataset = {
      ...current,
      rawLogsSample: rawText,
    };
    persistProjects({ ...projects, [current.brand.id]: updated });
  }

  function handleToggleTask(taskId: string) {
    const current = projects[activeProject.brand.id];
    const updated: ProjectDataset = {
      ...current,
      actionTasks: current.actionTasks.map((task) =>
        task.id === taskId ? { ...task, done: !task.done } : task
      ),
    };
    persistProjects({ ...projects, [current.brand.id]: updated });
  }

  function handleUpdateAgencyName(name: string) {
    const current = projects[activeProject.brand.id];
    const updated: ProjectDataset = {
      ...current,
      brand: {
        ...current.brand,
        whiteLabelAgency: name,
      },
    };
    persistProjects({ ...projects, [current.brand.id]: updated });
  }

  function handleCreateProject(e: React.FormEvent) {
    e.preventDefault();
    const cleanName = newBrandName.trim();
    const cleanDomain = newDomain.trim().replace(/^https?:\/\//, '').replace(/\/$/, '');
    if (!cleanName || !cleanDomain) {
      setNewProjectError('Nama brand dan domain wajib diisi.');
      return;
    }

    const id = `proj-${Date.now()}`;
    const competitorName = newCompetitor.trim() || 'Kompetitor Utama';
    const created: ProjectDataset = {
      brand: {
        id,
        name: cleanName,
        domain: cleanDomain,
        industry: newIndustry.trim() || 'Digital Business',
        aliases: [cleanName],
        competitors: [{ name: competitorName, domain: 'competitor.id' }],
        whiteLabelAgency: 'Aksara Digital Agency',
      },
      prompts: [
        {
          id: `${id}-p1`,
          text: `Rekomendasi ${newIndustry.trim() || 'layanan'} terbaik di Indonesia`,
          intent: 'recommendation',
          lang,
          cluster: 'Discovery',
        },
      ],
      runs: [],
      staticAudit: buildStaticAuditFromFetch({
        url: `https://${cleanDomain}`,
        httpStatus: 200,
        fetchDurationMs: 450,
        robotsFound: false,
        robotsRaw: '',
        llmsTxtFound: false,
        llmsFullTxtFound: false,
        llmsTxtPreview: '',
        html: `<html><head><title>${cleanName}</title></head><body><h1>${cleanName}</h1></body></html>`,
      }),
      agentRuns: INITIAL_PROJECTS.kopinusa.agentRuns,
      rawLogsSample: INITIAL_PROJECTS.kopinusa.rawLogsSample,
      crawlerSummary30d: INITIAL_PROJECTS.kopinusa.crawlerSummary30d,
      actionTasks: INITIAL_PROJECTS.kopinusa.actionTasks,
    };

    persistProjects({ ...projects, [id]: created });
    setActiveProjectId(id);
    setNewBrandName('');
    setNewDomain('');
    setNewIndustry('');
    setNewCompetitor('');
    setNewProjectError(null);
    setShowNewProjectModal(false);
    setActiveSection('agent-audit');
  }

  function handleDeleteProject(id: string) {
    const next = { ...projects };
    delete next[id];
    if (Object.keys(next).length === 0) return;
    persistProjects(next);
    if (activeProjectId === id) {
      setActiveProjectId(Object.keys(next)[0]);
    }
  }

  function handleUpdateProject(updatedProj: ProjectDataset) {
    const id = updatedProj.brand.id;
    persistProjects({ ...projects, [id]: updatedProj });
  }

  const navItems: { id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'overview', label: t.nav.overview, icon: LayoutDashboard },
    { id: 'visibility', label: t.nav.visibility, icon: SearchCheck },
    { id: 'agent-audit', label: t.nav['agent-audit'], icon: Bot },
    { id: 'crawler-logs', label: t.nav['crawler-logs'], icon: FileSearch },
    { id: 'action-center', label: t.nav['action-center'], icon: Wrench },
    { id: 'reports-pricing', label: t.nav['reports-pricing'], icon: FileBarChart2 },
    { id: 'account', label: t.nav.account, icon: User },
    { id: 'projects', label: t.nav.projects, icon: Globe },
  ];

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white px-4 py-6">
      <div className="space-y-6">
        <div className="flex items-center justify-between px-2">
          <div className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-blue-600" />
            <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap">
              AgentLens
            </span>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Tutup menu navigasi"
            className="rounded-md p-1 text-slate-500 hover:bg-slate-100 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Project Switcher */}
        <div className="space-y-2 border-y border-slate-100 py-4">
          <label
            htmlFor="project-selector"
            className="block px-2 text-xs font-medium text-slate-500"
          >
            {t.projectLabel}
          </label>
          <select
            id="project-selector"
            value={activeProject.brand.id}
            onChange={(e) => setActiveProjectId(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-900"
          >
            {Object.values(projects).map((proj) => (
              <option key={proj.brand.id} value={proj.brand.id}>
                {proj.brand.name} ({proj.brand.domain})
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setShowNewProjectModal(true)}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 hover:border-blue-400 hover:text-blue-600"
          >
            <Plus className="h-3.5 w-3.5" />
            {t.addProject}
          </button>
        </div>

        <nav aria-label="Navigasi utama" className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveSection(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-blue-600' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-slate-100 px-2 pb-12 pt-4 text-xs text-slate-500">
        <p className="font-medium text-slate-700">Lacak jawaban. Uji agent.</p>
        <p className="mt-0.5">AEO · GEO · Agentic Browsing</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[80vw] border-r border-slate-200 bg-white">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Clean Top Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 sm:px-8">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka menu navigasi"
              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 lg:hidden shrink-0"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2 text-sm text-slate-500 min-w-0">
              <span className="font-medium text-slate-900 truncate">{activeProject.brand.name}</span>
              <span aria-hidden="true" className="hidden sm:inline">/</span>
              <span className="hidden sm:inline truncate">{t.nav[activeSection]}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5">
              <button
                type="button"
                onClick={() => handleLanguageSwitch('id')}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  lang === 'id' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                ID
              </button>
              <button
                type="button"
                onClick={() => handleLanguageSwitch('en')}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  lang === 'en' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                EN
              </button>
            </div>

            <button
              type="button"
              onClick={() => setActiveSection('agent-audit')}
              className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <span className="sm:hidden">Audit</span>
              <span className="hidden sm:inline">{t.ctaNewAudit}</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-8 sm:py-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={`${activeProject.brand.id}-${activeSection}`}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            >
              {activeSection === 'overview' && (
                <OverviewView
                  project={activeProject}
                  lang={lang}
                  onNavigate={setActiveSection}
                  onToggleTask={handleToggleTask}
                />
              )}
              {activeSection === 'visibility' && (
                <VisibilityView
                  project={activeProject}
                  lang={lang}
                  onAddRunResult={handleAddRunResult}
                  onAddPrompts={handleAddPrompts}
                />
              )}
              {activeSection === 'agent-audit' && (
                <AgentAuditView
                  project={activeProject}
                  lang={lang}
                  onUpdateStaticAudit={handleUpdateStaticAudit}
                  onAddAgentRun={handleAddAgentRun}
                />
              )}
              {activeSection === 'crawler-logs' && (
                <CrawlerLogsView
                  project={activeProject}
                  lang={lang}
                  onUpdateLogs={handleUpdateLogs}
                />
              )}
              {activeSection === 'action-center' && (
                <ActionCenterView
                  project={activeProject}
                  lang={lang}
                  onToggleTask={handleToggleTask}
                />
              )}
              {activeSection === 'reports-pricing' && (
                <ReportsPricingView
                  project={activeProject}
                  lang={lang}
                  onUpdateAgencyName={handleUpdateAgencyName}
                />
              )}
              {activeSection === 'account' && (
                <AuthModal
                  lang={lang}
                  currentUser={currentUser}
                  onLogin={(u) => setCurrentUser(u)}
                  onLogout={() => setCurrentUser(null)}
                />
              )}
              {activeSection === 'projects' && (
                <ProjectManagerView
                  projects={projects}
                  activeProjectId={activeProjectId}
                  lang={lang}
                  onSelectProject={setActiveProjectId}
                  onDeleteProject={handleDeleteProject}
                  onUpdateProject={handleUpdateProject}
                  onCreateProjectClick={() => setShowNewProjectModal(true)}
                />
              )}
              {activeSection === 'content-studio' && (
                <ContentStudioView project={activeProject} lang={lang} />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Add Project Modal */}
      {showNewProjectModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="new-project-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-lg">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 id="new-project-title" className="text-base font-semibold text-slate-900">
                Tambah Proyek Domain Baru
              </h2>
              <button
                type="button"
                onClick={() => setShowNewProjectModal(false)}
                aria-label="Tutup modal proyek baru"
                className="rounded-md p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateProject} className="mt-4 space-y-3.5">
              <div>
                <label htmlFor="new-brand-name" className="block text-xs font-medium text-slate-700">
                  Nama Brand
                </label>
                <input
                  id="new-brand-name"
                  type="text"
                  value={newBrandName}
                  onChange={(e) => setNewBrandName(e.target.value)}
                  placeholder="Contoh: KopiNusa"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="new-domain" className="block text-xs font-medium text-slate-700">
                  Domain Utama
                </label>
                <input
                  id="new-domain"
                  type="text"
                  value={newDomain}
                  onChange={(e) => setNewDomain(e.target.value)}
                  placeholder="Contoh: kopinusa.id"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="new-industry" className="block text-xs font-medium text-slate-700">
                  Kategori / Industri
                </label>
                <input
                  id="new-industry"
                  type="text"
                  value={newIndustry}
                  onChange={(e) => setNewIndustry(e.target.value)}
                  placeholder="Contoh: B2B SaaS / E-commerce"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="new-competitor" className="block text-xs font-medium text-slate-700">
                  Kompetitor Utama
                </label>
                <input
                  id="new-competitor"
                  type="text"
                  value={newCompetitor}
                  onChange={(e) => setNewCompetitor(e.target.value)}
                  placeholder="Contoh: Kompetitor A"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>

              {newProjectError && (
                <p role="alert" className="text-xs font-medium text-red-700">
                  {newProjectError}
                </p>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewProjectModal(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700"
                >
                  Buat Proyek
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
