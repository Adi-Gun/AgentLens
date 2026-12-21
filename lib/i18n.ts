import type { Language } from './types';

export type NavSection =
  | 'overview'
  | 'visibility'
  | 'agent-audit'
  | 'crawler-logs'
  | 'action-center'
  | 'reports-pricing'
  | 'account'
  | 'projects'
  | 'content-studio';

export const COPY: Record<
  Language,
  {
    nav: Record<NavSection, string>;
    ctaNewAudit: string;
    projectLabel: string;
    addProject: string;
    overview: {
      title: string;
      subtitle: string;
      aiVisibility: string;
      arsScore: string;
      taskSuccess: string;
      crawlGap: string;
      quickActions: string;
      runLiveCheck: string;
      runAgentSim: string;
      weeklyPriorities: string;
      methodologyNote: string;
    };
    visibility: {
      title: string;
      subtitle: string;
      runPromptLabel: string;
      runBtn: string;
      runningBtn: string;
      suggestBtn: string;
      suggestingBtn: string;
      sovTitle: string;
      citationsTitle: string;
      answersTitle: string;
      filterAll: string;
    };
    audit: {
      title: string;
      subtitle: string;
      urlLabel: string;
      auditBtn: string;
      auditingBtn: string;
      tabStatic: string;
      tabSimulator: string;
      botMatrixTitle: string;
      noJsTitle: string;
      lighthouseTitle: string;
      acpTitle: string;
      simTitle: string;
      runSimBtn: string;
    };
    logs: {
      title: string;
      subtitle: string;
      summary30dTitle: string;
      parserTitle: string;
      parseBtn: string;
      uploadBtn: string;
    };
    actions: {
      title: string;
      subtitle: string;
      copyCode: string;
      copied: string;
    };
    reports: {
      title: string;
      subtitle: string;
      printBtn: string;
      shareBtn: string;
      pricingTitle: string;
    };
  }
> = {
  id: {
    nav: {
      overview: 'Ringkasan',
      visibility: 'Visibilitas AI',
      'agent-audit': 'Audit Agent',
      'crawler-logs': 'Log Crawler',
      'action-center': 'Action Center',
      'reports-pricing': 'Laporan & Paket',
      account: 'Akun & API',
      projects: 'Kelola Proyek',
      'content-studio': 'AEO Content Studio',
    },
    ctaNewAudit: 'Audit Situs Baru',
    projectLabel: 'Proyek Aktif',
    addProject: 'Tambah Proyek',
    overview: {
      title: 'Ringkasan Visibilitas & Kesiapan Agent',
      subtitle: 'Lacak jawaban AI, uji alur browser agent, dan pantau crawl-to-visit dari satu ruang kerja.',
      aiVisibility: 'Skor Visibilitas AI',
      arsScore: 'Agent Readiness Score (ARS)',
      taskSuccess: 'Agent Task Success Rate',
      crawlGap: 'Rasio Crawl-to-Visit AI',
      quickActions: 'Aksi Cepat',
      runLiveCheck: 'Cek Jawaban Gemini Live',
      runAgentSim: 'Buka Trace Browser Agent',
      weeklyPriorities: 'Prioritas Kerjakan Minggu Ini',
      methodologyNote: 'Semua skor dihitung dengan bobot transparan dan menyertakan tanggal serta jumlah sampel.',
    },
    visibility: {
      title: 'AI Answer Visibility (GEO / AEO Tracker)',
      subtitle: 'Pantau kapan brand-mu disebut dan dikutip oleh AI Search serta bandingkan Share of Voice dengan kompetitor.',
      runPromptLabel: 'Uji Prompt Baru via Gemini Google Search Grounding',
      runBtn: 'Jalankan Cek AI',
      runningBtn: 'Menjalankan...',
      suggestBtn: 'Cari Ide Prompt',
      suggestingBtn: 'Mencari...',
      sovTitle: 'Share of Voice vs Kompetitor',
      citationsTitle: 'Domain Sumber Paling Sering Dikutip',
      answersTitle: 'Log Jawaban & Sitasi Model AI',
      filterAll: 'Semua Intent',
    },
    audit: {
      title: 'Agentic Browsing Audit (AX / Agent Readiness)',
      subtitle: 'Uji keterbacaan HTML tanpa JavaScript, akses 16+ bot AI, WebMCP, ACP e-commerce, dan simulasi tugas browser agent.',
      urlLabel: 'URL Target untuk Audit Statis Langsung',
      auditBtn: 'Audit URL Ini',
      auditingBtn: 'Mengaudit...',
      tabStatic: 'Audit Statis & Bot Matrix',
      tabSimulator: 'Simulasi Browser Agent (Trace)',
      botMatrixTitle: 'Matriks Akses Crawler AI (robots.txt)',
      noJsTitle: 'Konten Tanpa JavaScript & Data Terstruktur',
      lighthouseTitle: 'Sinyal Agent-Usability & WebMCP (Chrome 150+)',
      acpTitle: 'Kesiapan Agentic Commerce (ACP)',
      simTitle: 'Simulasi Tugas Browser Agent & Perbandingan Kompetitor',
      runSimBtn: 'Jalankan Simulasi Agent',
    },
    logs: {
      title: 'AI Crawler Log Analytics',
      subtitle: 'Identifikasi request bot asli vs spoofed IP, pantau status 200/403, dan ukur traffic AI yang tak terlihat di GA.',
      summary30dTitle: 'Ringkasan 30 Hari: Request Crawler vs Kunjungan AI',
      parserTitle: 'Analisa Log Nginx / Cloudflare (Tempel atau Unggah)',
      parseBtn: 'Analisa Log',
      uploadBtn: 'Unggah File .log',
    },
    actions: {
      title: 'Action Center — Perbaiki & Buat Aset',
      subtitle: 'Hasilkan robots.txt, llms.txt, JSON-LD Schema, dan brief konten AEO siap pakai dalam satu klik.',
      copyCode: 'Salin Kode',
      copied: 'Tersalin',
    },
    reports: {
      title: 'Laporan White-Label, Alert & Paket Harga',
      subtitle: 'Siapkan laporan klien untuk agency, atur kanal notifikasi, dan kelola kuota kredit proyek.',
      printBtn: 'Cetak / Simpan PDF',
      shareBtn: 'Salin Link Publik',
      pricingTitle: 'Paket & Unit Ekonomi Kredit (IDR / USD)',
    },
  },
  en: {
    nav: {
      overview: 'Overview',
      visibility: 'AI Visibility',
      'agent-audit': 'Agent Audit',
      'crawler-logs': 'Crawler Logs',
      'action-center': 'Action Center',
      'reports-pricing': 'Reports & Plans',
      account: 'Account & API',
      projects: 'Manage Projects',
      'content-studio': 'AEO Content Studio',
    },
    ctaNewAudit: 'New Site Audit',
    projectLabel: 'Active Project',
    addProject: 'Add Project',
    overview: {
      title: 'AI Visibility & Agent Readiness Overview',
      subtitle: 'Track AI answer citations, test real browser agent flows, and monitor AI crawl-to-visit gaps.',
      aiVisibility: 'AI Visibility Score',
      arsScore: 'Agent Readiness Score (ARS)',
      taskSuccess: 'Agent Task Success Rate',
      crawlGap: 'AI Crawl-to-Visit Ratio',
      quickActions: 'Quick Actions',
      runLiveCheck: 'Run Live Gemini Check',
      runAgentSim: 'Inspect Agent Trace',
      weeklyPriorities: 'This Week Priorities',
      methodologyNote: 'All scores use transparent weights and display explicit sample size and model labels.',
    },
    visibility: {
      title: 'AI Answer Visibility (GEO / AEO Tracker)',
      subtitle: 'Track when AI models mention and cite your brand and compare Share of Voice against competitors.',
      runPromptLabel: 'Test New Prompt via Gemini Google Search Grounding',
      runBtn: 'Run AI Check',
      runningBtn: 'Running...',
      suggestBtn: 'Discover Prompts',
      suggestingBtn: 'Discovering...',
      sovTitle: 'Share of Voice vs Competitors',
      citationsTitle: 'Top Cited Source Domains',
      answersTitle: 'Model Answer & Citation Log',
      filterAll: 'All Intents',
    },
    audit: {
      title: 'Agentic Browsing Audit (AX / Agent Readiness)',
      subtitle: 'Inspect no-JS HTML readability, 16+ AI bot access, WebMCP, ACP readiness, and step-by-step browser agent traces.',
      urlLabel: 'Target URL for Live Static Audit',
      auditBtn: 'Audit This URL',
      auditingBtn: 'Auditing...',
      tabStatic: 'Static Audit & Bot Matrix',
      tabSimulator: 'Browser Agent Simulator (Trace)',
      botMatrixTitle: 'AI Crawler Access Matrix (robots.txt)',
      noJsTitle: 'No-JS Readability & Structured Data',
      lighthouseTitle: 'Agent-Usability & WebMCP Signals (Chrome 150+)',
      acpTitle: 'Agentic Commerce (ACP) Readiness',
      simTitle: 'Browser Agent Task Simulation & Competitor Benchmark',
      runSimBtn: 'Run Agent Simulation',
    },
    logs: {
      title: 'AI Crawler Log Analytics',
      subtitle: 'Verify official bot IPs vs spoofed user agents, inspect 200/403 status codes, and uncover invisible AI referrals.',
      summary30dTitle: '30-Day Summary: Crawler Requests vs AI Visits',
      parserTitle: 'Nginx / Cloudflare Log Analyzer (Paste or Upload)',
      parseBtn: 'Analyze Logs',
      uploadBtn: 'Upload .log File',
    },
    actions: {
      title: 'Action Center — Fix & Generate Assets',
      subtitle: 'Generate production-ready robots.txt presets, llms.txt, JSON-LD schemas, and AEO content briefs.',
      copyCode: 'Copy Code',
      copied: 'Copied',
    },
    reports: {
      title: 'White-Label Reports, Alerts & Pricing',
      subtitle: 'Export agency-branded PDF reports, configure alert webhooks, and compare credit tiers.',
      printBtn: 'Print / Save PDF',
      shareBtn: 'Copy Public Link',
      pricingTitle: 'Plans & Credit Economics (IDR / USD)',
    },
  },
};
