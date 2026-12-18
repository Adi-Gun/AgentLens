import { buildStaticAuditFromFetch, parseCrawlerLogs } from './audit-engine';
import type {
  ActionTaskItem,
  AgentTaskRun,
  ModelRunResult,
  ProjectBrand,
  PromptItem,
  StaticSiteAudit,
} from './types';

export interface ProjectDataset {
  brand: ProjectBrand;
  prompts: PromptItem[];
  runs: ModelRunResult[];
  staticAudit: StaticSiteAudit;
  agentRuns: AgentTaskRun[];
  rawLogsSample: string;
  actionTasks: ActionTaskItem[];
  crawlerSummary30d: {
    botId: string;
    vendor: string;
    category: 'search' | 'training' | 'user-triggered';
    crawlRequests: number;
    humanVisits: number;
    ratioLabel: string;
    status200Pct: number;
    status403Pct: number;
    avgBytesKb: number;
    mdFetchPct: number;
  }[];
}

const KOPINUSA_ROBOTS = `User-agent: *
Allow: /

User-agent: GPTBot
Disallow: /

User-agent: OAI-SearchBot
Disallow: /

User-agent: Claude-SearchBot
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: Bytespider
Disallow: /

Sitemap: https://kopinusa.id/sitemap.xml`;

const KOPINUSA_HTML = `<!DOCTYPE html>
<html lang="id">
<head>
  <title>KopiNusa B2B — Langganan Mesin & Biji Kopi Kantor Jakarta</title>
  <meta name="description" content="Solusi kopi kantor dan cafe dengan paket langganan bulanan mulai Rp 1.490.000." />
  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@type": "Organization",
    "name": "KopiNusa",
    "url": "https://kopinusa.id"
  }
  </script>
  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@type": "Product",
    "name": "Paket Kantor Pro",
    "offers": { "@type": "Offer", "price": "1490000", "priceCurrency": "IDR" }
  }
  </script>
</head>
<body>
  <main>
    <h1>Paket Langganan Kopi Kantor</h1>
    <p>Harga Paket Starter Rp 1.490.000 / bulan untuk 20 karyawan, sudah termasuk perawatan mesin dan pengiriman gratis Jabodetabek.</p>
    <p>Kebijakan retur 14 hari jika mesin bermasalah. Pengiriman gratis Jakarta &amp; Bandung.</p>
    <form action="/kontak">
      <label for="nama-pic">Nama PIC</label>
      <input id="nama-pic" type="text" />
      <input type="email" />
      <button type="button"></button>
      <button type="submit">Jadwalkan Tasting</button>
    </form>
  </main>
</body>
</html>`;

const TOKOBAJU_ROBOTS = `User-agent: *
Allow: /

User-agent: OAI-SearchBot
Allow: /

User-agent: ClaudeBot
Allow: /

User-agent: PerplexityBot
Allow: /`;

const TOKOBAJU_HTML = `<!DOCTYPE html>
<html lang="id">
<head>
  <title>LinenCraft.id — Kemeja Linen Lokal</title>
</head>
<body>
  <div id="__next">Loading...</div>
  <div class="cf-challenge">Verifying browser</div>
</body>
</html>`;

export const INITIAL_PROJECTS: Record<string, ProjectDataset> = {
  kopinusa: {
    brand: {
      id: 'kopinusa',
      name: 'KopiNusa',
      domain: 'kopinusa.id',
      industry: 'B2B Coffee Subscription',
      aliases: ['KopiNusa', 'Kopi Nusa'],
      competitors: [
        { name: 'Otten Coffee', domain: 'ottencoffee.co.id' },
        { name: 'Kopi Kenangan', domain: 'kopikenangan.com' },
        { name: 'Fore Coffee', domain: 'fore.coffee' },
      ],
      whiteLabelAgency: 'Aksara Digital Agency',
    },
    prompts: [
      {
        id: 'p1',
        text: 'Rekomendasi vendor langganan mesin kopi kantor terbaik di Jakarta 2026',
        intent: 'recommendation',
        lang: 'id',
        cluster: 'B2B Office Coffee',
      },
      {
        id: 'p2',
        text: 'Berapa harga sewa mesin kopi otomatis untuk kantor 30 orang?',
        intent: 'pricing',
        lang: 'id',
        cluster: 'Pricing & Packages',
      },
      {
        id: 'p3',
        text: 'Perbandingan KopiNusa vs Otten Coffee untuk suplai biji kopi kafe',
        intent: 'comparison',
        lang: 'id',
        cluster: 'Competitor Comparison',
      },
      {
        id: 'p4',
        text: 'Cara memilih paket langganan kopi kantor termasuk maintenance mesin',
        intent: 'how-to',
        lang: 'id',
        cluster: 'Buyer Education',
      },
      {
        id: 'p5',
        text: 'Apakah KopiNusa terpercaya untuk kontrak B2B Jabodetabek?',
        intent: 'brand',
        lang: 'id',
        cluster: 'Brand Reputation',
      },
    ],
    runs: [
      {
        id: 'r1',
        promptId: 'p1',
        promptText: 'Rekomendasi vendor langganan mesin kopi kantor terbaik di Jakarta 2026',
        model: 'gemini-search',
        modelLabel: 'Gemini Search (Grounding)',
        runAt: '2026-12-17T09:30:00Z',
        answerMarkdown:
          'Untuk kebutuhan kantor di Jakarta, pilihan populer meliputi **Otten Coffee** (lengkap untuk perangkat komersial), **KopiNusa** (unggul di paket all-in termasuk maintenance rutin mulai Rp 1,49 jt/bln), serta layanan korporat dari **Fore Coffee**.',
        brandMentioned: true,
        mentionPosition: 2,
        sentiment: 'positive',
        competitorsMentioned: ['Otten Coffee', 'Fore Coffee'],
        citations: [
          { url: 'https://ottencoffee.co.id/b2b', domain: 'ottencoffee.co.id', title: 'Solusi B2B Otten', position: 1 },
          { url: 'https://kopinusa.id/harga', domain: 'kopinusa.id', title: 'Paket Kantor KopiNusa', position: 2 },
          { url: 'https://kompas.com/bisnis-kopi-kantor', domain: 'kompas.com', title: 'Tren Kopi Kantor 2026', position: 3 },
        ],
        brandCited: true,
        latencyMs: 1140,
        estimatedCostUsd: 0.014,
      },
      {
        id: 'r2',
        promptId: 'p1',
        promptText: 'Rekomendasi vendor langganan mesin kopi kantor terbaik di Jakarta 2026',
        model: 'chatgpt-search',
        modelLabel: 'ChatGPT Search',
        runAt: '2026-12-17T09:32:00Z',
        answerMarkdown:
          'Beberapa penyedia mesin kopi kantor di Jakarta antara lain **Otten Coffee** dan **Kopi Kenangan** untuk acara korporat. Cek direktori vendor lokal untuk kontrak servis tahunan.',
        brandMentioned: false,
        mentionPosition: null,
        sentiment: 'neutral',
        competitorsMentioned: ['Otten Coffee', 'Kopi Kenangan'],
        citations: [
          { url: 'https://ottencoffee.co.id/b2b', domain: 'ottencoffee.co.id', title: 'Otten B2B', position: 1 },
          { url: 'https://reddit.com/r/indonesia/comments/kopi-kantor', domain: 'reddit.com', title: 'Diskusi Vendor Kopi Kantor', position: 2 },
        ],
        brandCited: false,
        latencyMs: 1380,
        estimatedCostUsd: 0.022,
      },
      {
        id: 'r3',
        promptId: 'p2',
        promptText: 'Berapa harga sewa mesin kopi otomatis untuk kantor 30 orang?',
        model: 'perplexity-sonar',
        modelLabel: 'Perplexity Sonar',
        runAt: '2026-12-17T09:35:00Z',
        answerMarkdown:
          'Biaya sewa mesin kopi otomatis untuk 25–40 karyawan di Indonesia berkisar Rp 1,4 juta hingga Rp 3,5 juta per bulan. **KopiNusa** mempublikasikan paket transparan mulai Rp 1.490.000/bulan termasuk teknisi.',
        brandMentioned: true,
        mentionPosition: 1,
        sentiment: 'positive',
        competitorsMentioned: [],
        citations: [
          { url: 'https://kopinusa.id/harga', domain: 'kopinusa.id', title: 'Daftar Harga KopiNusa', position: 1 },
          { url: 'https://youtube.com/watch?v=kopib2b', domain: 'youtube.com', title: 'Review Mesin Kopi Kantor', position: 2 },
        ],
        brandCited: true,
        latencyMs: 960,
        estimatedCostUsd: 0.011,
      },
      {
        id: 'r4',
        promptId: 'p3',
        promptText: 'Perbandingan KopiNusa vs Otten Coffee untuk suplai biji kopi kafe',
        model: 'claude-web',
        modelLabel: 'Claude Web Search',
        runAt: '2026-12-17T09:40:00Z',
        answerMarkdown:
          '**Otten Coffee** unggul pada variasi SKU alat seduh, sedangkan **KopiNusa** berfokus pada kontrak langganan biji roast-to-order dan garansi penggantian unit dalam 24 jam di Jabodetabek.',
        brandMentioned: true,
        mentionPosition: 2,
        sentiment: 'positive',
        competitorsMentioned: ['Otten Coffee'],
        citations: [
          { url: 'https://ottencoffee.co.id', domain: 'ottencoffee.co.id', title: 'Otten Coffee', position: 1 },
          { url: 'https://kopinusa.id/faq', domain: 'kopinusa.id', title: 'FAQ B2B KopiNusa', position: 2 },
        ],
        brandCited: true,
        latencyMs: 1290,
        estimatedCostUsd: 0.019,
      },
      {
        id: 'r5',
        promptId: 'p4',
        promptText: 'Cara memilih paket langganan kopi kantor termasuk maintenance mesin',
        model: 'gemini-search',
        modelLabel: 'Gemini Search (Grounding)',
        runAt: '2026-12-17T09:44:00Z',
        answerMarkdown:
          'Pastikan vendor menyediakan SLA teknisi maksimal 1x24 jam, estimasi konsumsi cangkir harian, serta fleksibilitas upgrade mesin. Vendor seperti **Otten Coffee** dan **KopiNusa** menyediakan opsi uji rasa sebelum kontrak.',
        brandMentioned: true,
        mentionPosition: 2,
        sentiment: 'positive',
        competitorsMentioned: ['Otten Coffee'],
        citations: [
          { url: 'https://medium.com/@fnbjakarta/panduan-kopi-kantor', domain: 'medium.com', title: 'Panduan Pengadaan Kopi', position: 1 },
          { url: 'https://kopinusa.id/kontak', domain: 'kopinusa.id', title: 'Free Tasting KopiNusa', position: 2 },
        ],
        brandCited: true,
        latencyMs: 1050,
        estimatedCostUsd: 0.012,
      },
    ],
    staticAudit: buildStaticAuditFromFetch({
      url: 'https://kopinusa.id',
      httpStatus: 200,
      fetchDurationMs: 380,
      robotsFound: true,
      robotsRaw: KOPINUSA_ROBOTS,
      llmsTxtFound: false,
      llmsFullTxtFound: false,
      llmsTxtPreview: '',
      html: KOPINUSA_HTML,
      assumedTaskSuccessRate: 0.67,
    }),
    agentRuns: [
      {
        id: 'ar1',
        scenarioCode: 'T1',
        title: 'Cari harga paket termurah & catat syaratnya',
        goal: 'Buka halaman harga, temukan nominal paket kantor termurah, dan verifikasi apakah sudah termasuk maintenance.',
        profile: 'desktop-chromium',
        success: true,
        stepsTaken: 4,
        totalDurationMs: 4210,
        estimatedCostUsd: 0.07,
        competitorComparison: [
          { name: 'KopiNusa', success: true, steps: 4, durationMs: 4210 },
          { name: 'Otten Coffee', success: true, steps: 6, durationMs: 6890 },
          { name: 'Fore Coffee', success: false, steps: 5, durationMs: 7400 },
        ],
        steps: [
          {
            stepNumber: 1,
            action: 'navigate',
            target: 'https://kopinusa.id',
            selector: 'document',
            status: 'ok',
            durationMs: 680,
            httpStatus: 200,
            domNote: 'Halaman utama termuat (TTFB 190ms). Link navigasi "Harga" terdeteksi di accessibility tree.',
            mockViewportLabel: 'Beranda · kopinusa.id',
          },
          {
            stepNumber: 2,
            action: 'click',
            target: 'Link navigasi "Harga & Paket"',
            selector: 'nav a[href="/harga"]',
            status: 'ok',
            durationMs: 840,
            httpStatus: 200,
            domNote: 'Transisi ke /harga berhasil tanpa modal/cookie blocker.',
            mockViewportLabel: 'Halaman Harga · /harga',
          },
          {
            stepNumber: 3,
            action: 'extract',
            target: 'Kartu Paket Starter',
            selector: '[data-plan="starter"] .price-amount',
            status: 'ok',
            durationMs: 1450,
            domNote: 'Ditemukan teks "Rp 1.490.000 / bulan" + "termasuk perawatan mesin rutin".',
            mockViewportLabel: 'Ekstraksi Paket Starter',
          },
          {
            stepNumber: 4,
            action: 'assert',
            target: 'Output terstruktur harga & SLA',
            selector: 'summary',
            status: 'ok',
            durationMs: 1240,
            domNote: 'Tugas selesai: Rp 1.490.000/bulan untuk maksimal 20 karyawan.',
            mockViewportLabel: 'Tugas Selesai (4 langkah)',
          },
        ],
      },
      {
        id: 'ar2',
        scenarioCode: 'T2',
        title: 'Isi form jadwal tasting dengan data dummy',
        goal: 'Temukan form konsultasi, isi Nama PIC, Email kantor, lalu kirim permintaan.',
        profile: 'claude-agent-ua',
        success: false,
        stepsTaken: 4,
        totalDurationMs: 6150,
        estimatedCostUsd: 0.11,
        failureReason: 'Input email tidak memiliki <label> atau aria-label, dan tombol icon penutup modal tidak punya accessible name.',
        competitorComparison: [
          { name: 'KopiNusa', success: false, steps: 4, durationMs: 6150 },
          { name: 'Otten Coffee', success: true, steps: 5, durationMs: 5300 },
          { name: 'Fore Coffee', success: false, steps: 3, durationMs: 4100 },
        ],
        steps: [
          {
            stepNumber: 1,
            action: 'navigate',
            target: 'https://kopinusa.id/kontak',
            selector: 'document',
            status: 'ok',
            durationMs: 720,
            httpStatus: 200,
            domNote: 'Halaman kontak termuat dengan UA Claude-User/1.0.',
            mockViewportLabel: 'Halaman Kontak · /kontak',
          },
          {
            stepNumber: 2,
            action: 'type',
            target: 'Field Nama PIC ("Budi Santoso")',
            selector: 'input#nama-pic',
            status: 'ok',
            durationMs: 910,
            domNote: 'Label eksplisit "Nama PIC" ditemukan; nilai berhasil diisi.',
            mockViewportLabel: 'Isi Nama PIC',
          },
          {
            stepNumber: 3,
            action: 'locate',
            target: 'Field Email Perusahaan',
            selector: 'form input[type="email"]',
            status: 'warning',
            durationMs: 2100,
            consoleError: 'Accessibility tree ambiguity: 2 inputs without explicit label',
            domNote: 'Agent ragu antara input email newsletter footer dan input email form utama karena keduanya tanpa <label>.',
            mockViewportLabel: 'Ambiguitas Input Email',
          },
          {
            stepNumber: 4,
            action: 'click',
            target: 'Tombol "Jadwalkan Tasting"',
            selector: 'button[type="submit"]',
            status: 'failed',
            durationMs: 2420,
            httpStatus: 400,
            consoleError: 'Form validation failed: required email field empty on target form',
            domNote: 'Submit gagal karena email terisi di input footer yang salah.',
            mockViewportLabel: 'Gagal Submit (400)',
          },
        ],
      },
      {
        id: 'ar3',
        scenarioCode: 'T3',
        title: 'Tambahkan produk termurah ke keranjang sampai checkout',
        goal: 'Pilih paket termurah, tambah ke keranjang, lanjut ke halaman pembayaran tanpa login wajib.',
        profile: 'mobile-viewport',
        success: true,
        stepsTaken: 5,
        totalDurationMs: 5840,
        estimatedCostUsd: 0.13,
        competitorComparison: [
          { name: 'KopiNusa', success: true, steps: 5, durationMs: 5840 },
          { name: 'Otten Coffee', success: true, steps: 5, durationMs: 4920 },
          { name: 'Fore Coffee', success: false, steps: 4, durationMs: 6200 },
        ],
        steps: [
          {
            stepNumber: 1,
            action: 'navigate',
            target: 'https://kopinusa.id/produk',
            selector: 'document',
            status: 'ok',
            durationMs: 790,
            httpStatus: 200,
            domNote: 'Viewport mobile 390x844 termuat tanpa horizontal overflow.',
            mockViewportLabel: 'Katalog Produk · Mobile',
          },
          {
            stepNumber: 2,
            action: 'click',
            target: 'Urutkan: Harga Terendah',
            selector: 'select[name="sort"]',
            status: 'ok',
            durationMs: 920,
            domNote: 'Native <select> terbaca jelas; produk termurah muncul di urutan ke-1.',
            mockViewportLabel: 'Sort Harga Terendah',
          },
          {
            stepNumber: 3,
            action: 'click',
            target: 'Tambah ke Keranjang (Drip Pack 10s)',
            selector: 'button[data-sku="DRIP-10"]',
            status: 'ok',
            durationMs: 1120,
            httpStatus: 200,
            domNote: 'POST /api/cart -> 200 OK. Counter keranjang bertambah menjadi 1.',
            mockViewportLabel: 'Add to Cart Berhasil',
          },
          {
            stepNumber: 4,
            action: 'click',
            target: 'Lanjut ke Checkout',
            selector: 'a[href="/checkout"]',
            status: 'ok',
            durationMs: 1480,
            httpStatus: 200,
            domNote: 'Guest checkout tersedia tanpa login wall.',
            mockViewportLabel: 'Halaman Checkout',
          },
          {
            stepNumber: 5,
            action: 'assert',
            target: 'Verifikasi form alamat & metode bayar QRIS/VA',
            selector: '#payment-methods',
            status: 'ok',
            durationMs: 1530,
            domNote: 'Total tagihan Rp 89.000 + pilihan metode pembayaran tampil utuh.',
            mockViewportLabel: 'Checkout Siap (5 langkah)',
          },
        ],
      },
    ],
    rawLogsSample: [
      '20.171.207.11 - - [18/Dec/2026:07:02:11 +0000] "GET /harga HTTP/2.0" 403 512 "-" "OAI-SearchBot/1.0; +https://openai.com/searchbot"',
      '20.171.207.19 - - [18/Dec/2026:07:05:40 +0000] "GET /robots.txt HTTP/2.0" 200 318 "-" "OAI-SearchBot/1.0; +https://openai.com/searchbot"',
      '160.79.104.22 - - [18/Dec/2026:07:08:15 +0000] "GET /harga.md HTTP/2.0" 200 4820 "-" "Claude-SearchBot/1.0"',
      '160.79.104.45 - - [18/Dec/2026:07:09:01 +0000] "GET /kontak HTTP/2.0" 200 14320 "-" "Claude-User/1.0"',
      '107.21.14.88 - - [18/Dec/2026:07:11:34 +0000] "GET /faq HTTP/2.0" 200 11200 "-" "PerplexityBot/1.0"',
      '198.51.100.77 - - [18/Dec/2026:07:14:22 +0000] "GET /harga HTTP/2.0" 403 410 "-" "GPTBot/1.2"',
      '110.249.201.9 - - [18/Dec/2026:07:18:05 +0000] "GET /produk HTTP/2.0" 403 390 "-" "Bytespider/1.0"',
      '182.253.112.4 - - [18/Dec/2026:07:22:19 +0000] "GET /harga HTTP/2.0" 200 19840 "https://chatgpt.com/" "Mozilla/5.0"',
    ].join('\n'),
    crawlerSummary30d: [
      {
        botId: 'OAI-SearchBot',
        vendor: 'OpenAI (Search)',
        category: 'search',
        crawlRequests: 10340,
        humanVisits: 29,
        ratioLabel: '357 : 1',
        status200Pct: 12,
        status403Pct: 88,
        avgBytesKb: 1.4,
        mdFetchPct: 18,
      },
      {
        botId: 'PerplexityBot',
        vendor: 'Perplexity (Sonar/Comet)',
        category: 'search',
        crawlRequests: 10298,
        humanVisits: 1,
        ratioLabel: '10.298 : 1',
        status200Pct: 96,
        status403Pct: 4,
        avgBytesKb: 16.2,
        mdFetchPct: 34,
      },
      {
        botId: 'Claude-SearchBot',
        vendor: 'Anthropic (Claude)',
        category: 'search',
        crawlRequests: 4120,
        humanVisits: 11,
        ratioLabel: '375 : 1',
        status200Pct: 98,
        status403Pct: 2,
        avgBytesKb: 14.8,
        mdFetchPct: 41,
      },
      {
        botId: 'GPTBot',
        vendor: 'OpenAI (Training)',
        category: 'training',
        crawlRequests: 6850,
        humanVisits: 0,
        ratioLabel: 'Training only',
        status200Pct: 0,
        status403Pct: 100,
        avgBytesKb: 0.4,
        mdFetchPct: 0,
      },
      {
        botId: 'Bytespider',
        vendor: 'ByteDance',
        category: 'training',
        crawlRequests: 9120,
        humanVisits: 0,
        ratioLabel: 'Training only',
        status200Pct: 0,
        status403Pct: 100,
        avgBytesKb: 0.4,
        mdFetchPct: 0,
      },
    ],
    actionTasks: [
      {
        id: 't1',
        title: 'Buka blokir OAI-SearchBot di robots.txt',
        pillar: 'Crawler',
        impact: 'High',
        effort: 'Low',
        thisWeek: true,
        done: false,
        description: 'Saat ini 88% request OAI-SearchBot mendapat 403 sehingga ChatGPT Search tidak mengutip /harga.',
      },
      {
        id: 't2',
        title: 'Tambahkan <label> pada input email form konsultasi',
        pillar: 'Agentic AX',
        impact: 'High',
        effort: 'Low',
        thisWeek: true,
        done: false,
        description: 'Memperbaiki kegagalan skenario T2 pada Claude-User & Chrome Agentic Browsing.',
      },
      {
        id: 't3',
        title: 'Publikasikan /llms.txt dengan ringkasan harga B2B',
        pillar: 'Crawler',
        impact: 'Medium',
        effort: 'Low',
        thisWeek: true,
        done: false,
        description: 'Membantu crawler AI langsung membaca struktur paket tanpa menebak menu navigasi.',
      },
      {
        id: 't4',
        title: 'Tambahkan JSON-LD FAQPage & atribut WebMCP toolname',
        pillar: 'GEO/AEO',
        impact: 'Medium',
        effort: 'Medium',
        thisWeek: false,
        done: false,
        description: 'Siapkan form jadwal tasting agar kompatibel dengan standar WebMCP Chrome 150+.',
      },
    ],
  },
  linencraft: {
    brand: {
      id: 'linencraft',
      name: 'LinenCraft.id',
      domain: 'linencraft.id',
      industry: 'DTC Fashion E-Commerce',
      aliases: ['LinenCraft', 'Linen Craft'],
      competitors: [
        { name: 'Executive', domain: 'theexecutive.co.id' },
        { name: 'Uniqlo ID', domain: 'uniqlo.com' },
        { name: 'Erigo', domain: 'erigostore.co.id' },
      ],
      whiteLabelAgency: 'Aksara Digital Agency',
    },
    prompts: [
      {
        id: 'lp1',
        text: 'Rekomendasi brand kemeja linen pria lokal terbaik di Indonesia',
        intent: 'recommendation',
        lang: 'id',
        cluster: 'Category Discovery',
      },
      {
        id: 'lp2',
        text: 'Harga kemeja linen pria LinenCraft vs Uniqlo',
        intent: 'comparison',
        lang: 'id',
        cluster: 'Pricing Comparison',
      },
    ],
    runs: [
      {
        id: 'lr1',
        promptId: 'lp1',
        promptText: 'Rekomendasi brand kemeja linen pria lokal terbaik di Indonesia',
        model: 'gemini-search',
        modelLabel: 'Gemini Search (Grounding)',
        runAt: '2026-12-17T08:15:00Z',
        answerMarkdown:
          'Beberapa pilihan kemeja linen populer di Indonesia adalah **Uniqlo ID** dan **Executive**. Untuk brand lokal butik, beberapa ulasan forum menyebut **LinenCraft**, meski detail katalognya sulit diakses langsung.',
        brandMentioned: true,
        mentionPosition: 3,
        sentiment: 'neutral',
        competitorsMentioned: ['Uniqlo ID', 'Executive'],
        citations: [
          { url: 'https://uniqlo.com/id', domain: 'uniqlo.com', title: 'Uniqlo Linen Collection', position: 1 },
          { url: 'https://reddit.com/r/malefashionadvice', domain: 'reddit.com', title: 'Linen Shirts SEA', position: 2 },
        ],
        brandCited: false,
        latencyMs: 1210,
        estimatedCostUsd: 0.014,
      },
    ],
    staticAudit: buildStaticAuditFromFetch({
      url: 'https://linencraft.id',
      httpStatus: 200,
      fetchDurationMs: 1120,
      robotsFound: true,
      robotsRaw: TOKOBAJU_ROBOTS,
      llmsTxtFound: false,
      llmsFullTxtFound: false,
      llmsTxtPreview: '',
      html: TOKOBAJU_HTML,
      assumedTaskSuccessRate: 0.33,
    }),
    agentRuns: [
      {
        id: 'lar1',
        scenarioCode: 'T3',
        title: 'Tambahkan kemeja linen termurah ke keranjang',
        goal: 'Cari kemeja linen termurah dan bawa ke halaman checkout.',
        profile: 'desktop-chromium',
        success: false,
        stepsTaken: 2,
        totalDurationMs: 4950,
        estimatedCostUsd: 0.08,
        failureReason: 'Halaman terhenti pada Cloudflare Turnstile / cf-challenge untuk headless Chromium.',
        competitorComparison: [
          { name: 'LinenCraft.id', success: false, steps: 2, durationMs: 4950 },
          { name: 'Uniqlo ID', success: true, steps: 5, durationMs: 5400 },
          { name: 'Executive', success: true, steps: 6, durationMs: 6200 },
        ],
        steps: [
          {
            stepNumber: 1,
            action: 'navigate',
            target: 'https://linencraft.id',
            selector: 'document',
            status: 'warning',
            durationMs: 1850,
            httpStatus: 403,
            domNote: 'Deteksi shell kosong <div id="__next"> dan challenge interstitial.',
            mockViewportLabel: 'Challenge WAF',
          },
          {
            stepNumber: 2,
            action: 'wait',
            target: 'Tunggu konten katalog muncul',
            selector: '.product-grid',
            status: 'failed',
            durationMs: 3100,
            consoleError: 'Timeout 3000ms waiting for .product-grid (blocked by cf-challenge)',
            domNote: 'Browser agent tidak bisa melewati tantangan CAPTCHA otomatis.',
            mockViewportLabel: 'Terblokir CAPTCHA',
          },
        ],
      },
    ],
    rawLogsSample: [
      '107.21.14.88 - - [18/Dec/2026:07:11:34 +0000] "GET / HTTP/2.0" 200 1820 "-" "PerplexityBot/1.0"',
      '20.171.207.11 - - [18/Dec/2026:07:15:02 +0000] "GET /products HTTP/2.0" 200 1940 "-" "OAI-SearchBot/1.0"',
    ].join('\n'),
    crawlerSummary30d: [
      {
        botId: 'OAI-SearchBot',
        vendor: 'OpenAI (Search)',
        category: 'search',
        crawlRequests: 3210,
        humanVisits: 4,
        ratioLabel: '802 : 1',
        status200Pct: 100,
        status403Pct: 0,
        avgBytesKb: 1.9,
        mdFetchPct: 0,
      },
      {
        botId: 'PerplexityBot',
        vendor: 'Perplexity',
        category: 'search',
        crawlRequests: 2890,
        humanVisits: 1,
        ratioLabel: '2.890 : 1',
        status200Pct: 100,
        status403Pct: 0,
        avgBytesKb: 1.9,
        mdFetchPct: 0,
      },
    ],
    actionTasks: [
      {
        id: 'lt1',
        title: 'Aktifkan SSR / pre-rendering untuk halaman produk & harga',
        pillar: 'Agentic AX',
        impact: 'High',
        effort: 'High',
        thisWeek: true,
        done: false,
        description: 'Crawler menerima shell <div id="__next"> kosong (1.9 KB) tanpa harga atau stok.',
      },
      {
        id: 'lt2',
        title: 'Whitelist signed AI agent / matikan challenge pada /products',
        pillar: 'Crawler',
        impact: 'High',
        effort: 'Low',
        thisWeek: true,
        done: false,
        description: 'Browser agent terblokir di langkah awal oleh challenge Cloudflare.',
      },
    ],
  },
};

export function getInitialParsedLogs(sample: string) {
  return parseCrawlerLogs(sample);
}
