import type {
  AiBotRule,
  BotAccessStatus,
  BotCategory,
  CrawlerLogEntry,
  ModelRunResult,
  StaticAuditIssue,
  StaticSiteAudit,
} from './types';

export interface KnownAiBotSpec {
  id: string;
  name: string;
  vendor: string;
  category: BotCategory;
  ipPrefixes: string[];
  recommendation: string;
}

export const KNOWN_AI_BOTS: KnownAiBotSpec[] = [
  {
    id: 'OAI-SearchBot',
    name: 'OAI-SearchBot',
    vendor: 'OpenAI',
    category: 'search',
    ipPrefixes: ['20.171.', '23.98.', '52.230.', '13.64.'],
    recommendation: 'Izinkan agar halaman produk & harga tampil di sitasi ChatGPT Search.',
  },
  {
    id: 'ChatGPT-User',
    name: 'ChatGPT-User',
    vendor: 'OpenAI',
    category: 'user-triggered',
    ipPrefixes: ['23.98.', '20.171.', '40.84.'],
    recommendation: 'Izinkan untuk kunjungan browsing real-time atas permintaan user.',
  },
  {
    id: 'GPTBot',
    name: 'GPTBot',
    vendor: 'OpenAI',
    category: 'training',
    ipPrefixes: ['20.15.', '40.83.', '52.230.', '20.171.'],
    recommendation: 'Opsional: boleh diblokir jika ingin cegah training tanpa mengganggu Search.',
  },
  {
    id: 'Claude-SearchBot',
    name: 'Claude-SearchBot',
    vendor: 'Anthropic',
    category: 'search',
    ipPrefixes: ['160.79.104.', '34.162.'],
    recommendation: 'Izinkan agar konten muncul di pencarian & sitasi Claude.',
  },
  {
    id: 'Claude-User',
    name: 'Claude-User',
    vendor: 'Anthropic',
    category: 'user-triggered',
    ipPrefixes: ['160.79.104.', '34.162.'],
    recommendation: 'Izinkan untuk aksi Claude in Chrome / fetch real-time.',
  },
  {
    id: 'ClaudeBot',
    name: 'ClaudeBot',
    vendor: 'Anthropic',
    category: 'training',
    ipPrefixes: ['160.79.104.', '34.162.'],
    recommendation: 'Opsional: kontrol terpisah dari Claude-SearchBot.',
  },
  {
    id: 'PerplexityBot',
    name: 'PerplexityBot',
    vendor: 'Perplexity',
    category: 'search',
    ipPrefixes: ['107.21.', '3.224.', '18.210.'],
    recommendation: 'Izinkan agar brand dikutip pada jawaban Sonar & Comet.',
  },
  {
    id: 'Perplexity-User',
    name: 'Perplexity-User',
    vendor: 'Perplexity',
    category: 'user-triggered',
    ipPrefixes: ['107.21.', '3.224.'],
    recommendation: 'Izinkan untuk browser agent Comet saat memeriksa harga/stok.',
  },
  {
    id: 'Google-Extended',
    name: 'Google-Extended',
    vendor: 'Google',
    category: 'training',
    ipPrefixes: ['66.249.', '34.100.'],
    recommendation: 'Mengatur kontrol Gemini training & grounding tambahan.',
  },
  {
    id: 'Googlebot',
    name: 'Googlebot',
    vendor: 'Google',
    category: 'search',
    ipPrefixes: ['66.249.', '64.233.'],
    recommendation: 'Wajib diizinkan untuk AI Overviews & AI Mode.',
  },
  {
    id: 'Applebot-Extended',
    name: 'Applebot-Extended',
    vendor: 'Apple',
    category: 'training',
    ipPrefixes: ['17.'],
    recommendation: 'Kontrol penggunaan konten untuk Apple Intelligence.',
  },
  {
    id: 'Meta-ExternalAgent',
    name: 'Meta-ExternalAgent',
    vendor: 'Meta',
    category: 'user-triggered',
    ipPrefixes: ['157.240.', '31.13.', '69.63.'],
    recommendation: 'Izinkan jika ingin tampil di Meta AI & ACP commerce.',
  },
  {
    id: 'Amazonbot',
    name: 'Amazonbot',
    vendor: 'Amazon',
    category: 'search',
    ipPrefixes: ['54.', '52.', '34.'],
    recommendation: 'Relevan untuk Alexa & Rufus product discovery.',
  },
  {
    id: 'CCBot',
    name: 'CCBot',
    vendor: 'Common Crawl',
    category: 'training',
    ipPrefixes: ['54.', '3.'],
    recommendation: 'Dataset terbuka; blokir jika tidak ingin masuk korpus training publik.',
  },
  {
    id: 'Bytespider',
    name: 'Bytespider',
    vendor: 'ByteDance',
    category: 'training',
    ipPrefixes: ['110.249.', '220.243.'],
    recommendation: 'Umumnya diblokir karena frekuensi crawl tinggi tanpa referral.',
  },
  {
    id: 'Diffbot',
    name: 'Diffbot',
    vendor: 'Diffbot',
    category: 'search',
    ipPrefixes: ['199.58.', '34.'],
    recommendation: 'Ekstraktor knowledge graph B2B.',
  },
];

interface RobotsGroup {
  agents: string[];
  allows: string[];
  disallows: string[];
}

export function parseRobotsTxtGroups(robotsTxt: string): RobotsGroup[] {
  const groups: RobotsGroup[] = [];
  let current: RobotsGroup | null = null;
  let lastDirectiveWasAgent = false;

  const lines = robotsTxt.split(/\r?\n/);
  for (const rawLine of lines) {
    const commentIdx = rawLine.indexOf('#');
    const line = (commentIdx >= 0 ? rawLine.slice(0, commentIdx) : rawLine).trim();
    if (!line) continue;

    const colonIdx = line.indexOf(':');
    if (colonIdx === -1) continue;

    const key = line.slice(0, colonIdx).trim().toLowerCase();
    const value = line.slice(colonIdx + 1).trim();

    if (key === 'user-agent') {
      if (!current || !lastDirectiveWasAgent) {
        current = { agents: [], allows: [], disallows: [] };
        groups.push(current);
      }
      if (value) current.agents.push(value.toLowerCase());
      lastDirectiveWasAgent = true;
    } else if (key === 'disallow') {
      if (!current) {
        current = { agents: ['*'], allows: [], disallows: [] };
        groups.push(current);
      }
      current.disallows.push(value);
      lastDirectiveWasAgent = false;
    } else if (key === 'allow') {
      if (!current) {
        current = { agents: ['*'], allows: [], disallows: [] };
        groups.push(current);
      }
      current.allows.push(value);
      lastDirectiveWasAgent = false;
    }
  }

  return groups;
}

export function evaluateCrawlerMatrix(robotsTxt: string): AiBotRule[] {
  const groups = parseRobotsTxtGroups(robotsTxt);
  const wildcardGroups = groups.filter((g) => g.agents.includes('*'));

  return KNOWN_AI_BOTS.map((bot) => {
    const tokenLower = bot.id.toLowerCase();
    const specificGroups = groups.filter((g) =>
      g.agents.some((a) => a === tokenLower)
    );
    const activeGroups = specificGroups.length > 0 ? specificGroups : wildcardGroups;

    let status: BotAccessStatus = 'allowed';
    let matchedRule = specificGroups.length > 0 ? `User-agent: ${bot.id}` : 'Default (izinkan *)';

    if (activeGroups.length > 0) {
      const allDisallows = activeGroups.flatMap((g) => g.disallows);
      const allAllows = activeGroups.flatMap((g) => g.allows);

      const hasRootDisallow = allDisallows.some((d) => d === '/');
      const hasRootAllow = allAllows.some((a) => a === '/');
      const nonEmptyDisallows = allDisallows.filter((d) => d.length > 0 && d !== '/');

      if (hasRootDisallow && !hasRootAllow) {
        status = 'blocked';
        matchedRule = `${specificGroups.length > 0 ? bot.id : '*'} · Disallow: /`;
      } else if (nonEmptyDisallows.length > 0) {
        status = 'partial';
        matchedRule = `${specificGroups.length > 0 ? bot.id : '*'} · Disallow: ${nonEmptyDisallows[0]}`;
      } else if (hasRootAllow || allDisallows.some((d) => d === '')) {
        status = 'allowed';
        matchedRule = `${specificGroups.length > 0 ? bot.id : '*'} · Allow: /`;
      }
    }

    return {
      id: bot.id,
      name: bot.name,
      vendor: bot.vendor,
      category: bot.category,
      status,
      matchedRule,
      recommendation: bot.recommendation,
    };
  });
}

function stripTags(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function extractJsonLdTypes(html: string): { types: string[]; count: number } {
  const regex = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  const foundTypes = new Set<string>();
  let count = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(html)) !== null) {
    count += 1;
    try {
      const parsed = JSON.parse(match[1].trim()) as Record<string, unknown> | Record<string, unknown>[];
      const collect = (node: unknown) => {
        if (!node || typeof node !== 'object') return;
        if (Array.isArray(node)) {
          node.forEach(collect);
          return;
        }
        const obj = node as Record<string, unknown>;
        const t = obj['@type'];
        if (typeof t === 'string') foundTypes.add(t);
        if (Array.isArray(t)) {
          t.forEach((item) => {
            if (typeof item === 'string') foundTypes.add(item);
          });
        }
        if (Array.isArray(obj['@graph'])) {
          obj['@graph'].forEach(collect);
        }
      };
      collect(parsed);
    } catch {
      // Malformed JSON-LD still increments count but yields no valid type
    }
  }

  return { types: Array.from(foundTypes), count };
}

export function analyzeHtmlForAgentReadiness(html: string) {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? titleMatch[1].trim() : '';

  const descMatch =
    html.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']*)["']/i) ??
    html.match(/<meta[^>]*content=["']([^"']*)["'][^>]*name=["']description["']/i);
  const metaDescription = descMatch ? descMatch[1].trim() : '';

  const visibleText = stripTags(html);
  const words = visibleText ? visibleText.split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;

  const hasPriceText = /(rp\s?\d|idr\s?\d|\$\s?\d|harga|pricing|paket|\/bln|\/month)/i.test(
    visibleText
  );
  const hasContactOrForm = /<form[\s>]/i.test(html) || /(kontak|contact|hubungi|booking|checkout)/i.test(visibleText);

  const looksLikeJsShell =
    wordCount < 60 &&
    (/id=["'](__next|root|app)["']/i.test(html) ||
      /enable javascript/i.test(html) ||
      /loading\.\.\./i.test(visibleText));

  const missingElements: string[] = [];
  if (!title) missingElements.push('Tag <title> tidak ditemukan pada HTML mentah');
  if (!hasPriceText) missingElements.push('Informasi harga/paket tidak terbaca tanpa eksekusi JS');
  if (looksLikeJsShell) missingElements.push('Konten utama bergantung pada client-side JS rendering');
  if (!hasContactOrForm) missingElements.push('Form kontak/aksi utama tidak ditemukan di HTML statis');

  const jsonLd = extractJsonLdTypes(html);
  const typesLower = jsonLd.types.map((t) => t.toLowerCase());

  // Buttons & inputs accessibility
  const buttonMatches = html.match(/<button\b[\s\S]*?<\/button>/gi) ?? [];
  let unlabeledButtons = 0;
  for (const btn of buttonMatches) {
    const hasAria = /aria-label=["'][^"']+["']/i.test(btn) || /title=["'][^"']+["']/i.test(btn);
    const innerText = btn.replace(/<[^>]+>/g, '').trim();
    if (!hasAria && innerText.length === 0) {
      unlabeledButtons += 1;
    }
  }

  const inputMatches = html.match(/<input\b[^>]*>/gi) ?? [];
  const labelForMatches = Array.from(html.matchAll(/<label[^>]*for=["']([^"']+)["']/gi)).map(
    (m) => m[1]
  );
  let totalInputs = 0;
  let unlabeledInputs = 0;
  for (const inp of inputMatches) {
    if (/type=["'](hidden|submit|button)["']/i.test(inp)) continue;
    totalInputs += 1;
    const idMatch = inp.match(/id=["']([^"']+)["']/i);
    const hasLabel = idMatch ? labelForMatches.includes(idMatch[1]) : false;
    const hasAria = /aria-label=["'][^"']+["']/i.test(inp) || /placeholder=["'][^"']+["']/i.test(inp);
    if (!hasLabel && !hasAria) {
      unlabeledInputs += 1;
    }
  }

  const webMcpToolMatches = Array.from(html.matchAll(/toolname=["']([^"']+)["']/gi)).map((m) => m[1]);
  const hasWebMcpAttributes =
    webMcpToolMatches.length > 0 || /tooldescription=/i.test(html);

  const hasCaptchaSignal = /(g-recaptcha|hcaptcha|turnstile|cf-challenge|captcha)/i.test(html);
  const hasLoginWallSignal = /(sign in to continue|login required|masuk untuk melanjutkan)/i.test(
    visibleText
  );

  const hasCatalogFeedSignal =
    typesLower.includes('product') ||
    typesLower.includes('itemlist') ||
    /\/products\.json|\/feed|acp|checkout/i.test(html);
  const hasReturnPolicySignal = /(retur|pengembalian|refund|return policy)/i.test(visibleText);
  const hasShippingPolicySignal = /(ongkir|pengiriman|shipping|delivery)/i.test(visibleText);
  const guestCheckoutLikely = !hasLoginWallSignal && (hasCatalogFeedSignal || /cart|keranjang|checkout/i.test(html));

  const acpChecks = [
    hasCatalogFeedSignal,
    hasReturnPolicySignal,
    hasShippingPolicySignal,
    guestCheckoutLikely,
  ];
  const acpScorePercent = Math.round((acpChecks.filter(Boolean).length / acpChecks.length) * 100);

  return {
    noJsCheck: {
      title,
      metaDescription,
      wordCount,
      hasPriceText,
      hasContactOrForm,
      looksLikeJsShell,
      missingElements,
    },
    structuredData: {
      foundTypes: jsonLd.types,
      hasProductOrOffer: typesLower.includes('product') || typesLower.includes('offer'),
      hasFaq: typesLower.includes('faqpage'),
      hasOrganization: typesLower.includes('organization'),
      hasLocalBusiness: typesLower.includes('localbusiness'),
      rawCount: jsonLd.count,
    },
    agentUsability: {
      totalButtons: buttonMatches.length,
      unlabeledButtons,
      totalInputs,
      unlabeledInputs,
      hasWebMcpAttributes,
      webMcpTools: webMcpToolMatches,
      hasCaptchaSignal,
      hasLoginWallSignal,
      lighthouseAgenticChecklist: [
        {
          label: 'Accessible names on buttons & controls',
          passed: unlabeledButtons === 0,
          note:
            unlabeledButtons === 0
              ? 'Semua tombol memiliki label teks atau aria-label.'
              : `${unlabeledButtons} tombol tanpa accessible name menyulitkan browser agent.`,
        },
        {
          label: 'Form input labeling & semantics',
          passed: unlabeledInputs === 0,
          note:
            unlabeledInputs === 0
              ? 'Input form terhubung dengan label/aria-label.'
              : `${unlabeledInputs} field input tidak memiliki label eksplisit.`,
        },
        {
          label: 'WebMCP toolname / tooldescription attributes',
          passed: hasWebMcpAttributes,
          note: hasWebMcpAttributes
            ? `Terdeteksi atribut WebMCP (${webMcpToolMatches.join(', ') || 'tooldescription'}).`
            : 'Belum memakai atribut WebMCP pada form/aksi utama (eksperimental Chrome 150+).',
        },
        {
          label: 'No blocking CAPTCHA or login gate',
          passed: !hasCaptchaSignal && !hasLoginWallSignal,
          note:
            !hasCaptchaSignal && !hasLoginWallSignal
              ? 'Tidak terdeteksi challenge CAPTCHA pada render awal.'
              : 'Challenge CAPTCHA atau login wall berisiko memblokir browser agent.',
        },
      ],
    },
    acpReadiness: {
      hasCatalogFeedSignal,
      hasReturnPolicySignal,
      hasShippingPolicySignal,
      guestCheckoutLikely,
      scorePercent: acpScorePercent,
    },
  };
}

export interface ArsInputs {
  botMatrix: AiBotRule[];
  llmsTxtFound: boolean;
  wordCountNoJs: number;
  looksLikeJsShell: boolean;
  hasPriceText: boolean;
  structuredDataTypesCount: number;
  taskSuccessRate: number; // 0..1
  unlabeledButtons: number;
  unlabeledInputs: number;
  hasCaptchaSignal: boolean;
  fetchDurationMs: number;
}

export function computeAgentReadinessScore(input: ArsInputs) {
  // 1. Crawler Access (max 20)
  const searchBots = input.botMatrix.filter((b) => b.category === 'search' || b.category === 'user-triggered');
  const allowedSearchBots = searchBots.filter((b) => b.status === 'allowed').length;
  const searchRatio = searchBots.length > 0 ? allowedSearchBots / searchBots.length : 1;
  const crawlerAccess = Math.round(searchRatio * 16 + (input.llmsTxtFound ? 4 : 0));

  // 2. No-JS Content Readability (max 20)
  let noJsContent = 0;
  if (!input.looksLikeJsShell) {
    noJsContent += input.wordCountNoJs >= 150 ? 12 : input.wordCountNoJs >= 60 ? 8 : 4;
  }
  if (input.hasPriceText) noJsContent += 8;
  noJsContent = Math.min(20, noJsContent);

  // 3. Structured Data (max 15)
  const structuredData = Math.min(15, input.structuredDataTypesCount * 5);

  // 4. Task Success (max 30)
  const taskSuccess = Math.round(Math.max(0, Math.min(1, input.taskSuccessRate)) * 30);

  // 5. Friction / Speed / Blocks (max 15)
  let frictionAndSpeed = 15;
  if (input.hasCaptchaSignal) frictionAndSpeed -= 6;
  if (input.unlabeledButtons > 0) frictionAndSpeed -= Math.min(4, input.unlabeledButtons * 2);
  if (input.unlabeledInputs > 0) frictionAndSpeed -= Math.min(3, input.unlabeledInputs);
  if (input.fetchDurationMs > 2000) frictionAndSpeed -= 2;
  frictionAndSpeed = Math.max(0, frictionAndSpeed);

  const total = crawlerAccess + noJsContent + structuredData + taskSuccess + frictionAndSpeed;

  return {
    crawlerAccess,
    noJsContent,
    structuredData,
    taskSuccess,
    frictionAndSpeed,
    total,
  };
}

export function buildStaticAuditFromFetch(params: {
  url: string;
  httpStatus: number;
  fetchDurationMs: number;
  robotsFound: boolean;
  robotsRaw: string;
  llmsTxtFound: boolean;
  llmsFullTxtFound: boolean;
  llmsTxtPreview: string;
  html: string;
  assumedTaskSuccessRate?: number;
}): StaticSiteAudit {
  const botMatrix = evaluateCrawlerMatrix(params.robotsRaw);
  const htmlEval = analyzeHtmlForAgentReadiness(params.html);
  const taskRate = params.assumedTaskSuccessRate ?? (htmlEval.agentUsability.hasCaptchaSignal ? 0.33 : 0.67);

  const arsBreakdown = computeAgentReadinessScore({
    botMatrix,
    llmsTxtFound: params.llmsTxtFound,
    wordCountNoJs: htmlEval.noJsCheck.wordCount,
    looksLikeJsShell: htmlEval.noJsCheck.looksLikeJsShell,
    hasPriceText: htmlEval.noJsCheck.hasPriceText,
    structuredDataTypesCount: htmlEval.structuredData.foundTypes.length,
    taskSuccessRate: taskRate,
    unlabeledButtons: htmlEval.agentUsability.unlabeledButtons,
    unlabeledInputs: htmlEval.agentUsability.unlabeledInputs,
    hasCaptchaSignal: htmlEval.agentUsability.hasCaptchaSignal,
    fetchDurationMs: params.fetchDurationMs,
  });

  const issues: StaticAuditIssue[] = [];
  const blockedSearchBots = botMatrix.filter(
    (b) => (b.category === 'search' || b.category === 'user-triggered') && b.status === 'blocked'
  );
  if (blockedSearchBots.length > 0) {
    issues.push({
      id: 'robots-search-blocked',
      area: 'robots',
      severity: 'critical',
      title: `${blockedSearchBots.length} bot AI Search/User diblokir di robots.txt`,
      detail: `Bot berikut terblokir: ${blockedSearchBots.map((b) => b.name).join(', ')}. Ini mencegah brand dikutip di AI Search.`,
    });
  } else {
    issues.push({
      id: 'robots-search-ok',
      area: 'robots',
      severity: 'pass',
      title: 'Akses AI Search & User-Agent terbuka',
      detail: 'OAI-SearchBot, Claude-SearchBot, dan PerplexityBot diizinkan membaca halaman.',
    });
  }

  if (!params.llmsTxtFound) {
    issues.push({
      id: 'llms-missing',
      area: 'llms',
      severity: 'warning',
      title: 'File /llms.txt belum ditemukan',
      detail: 'Tambahkan /llms.txt sebagai indeks ringkas Markdown agar crawler AI memahami halaman produk & harga lebih cepat.',
    });
  }

  if (htmlEval.noJsCheck.looksLikeJsShell || !htmlEval.noJsCheck.hasPriceText) {
    issues.push({
      id: 'nojs-gap',
      area: 'nojs',
      severity: 'critical',
      title: 'Gap konten tanpa JavaScript',
      detail: htmlEval.noJsCheck.missingElements[0] || 'Data harga/konten kunci tidak muncul pada HTML mentah.',
    });
  }

  if (htmlEval.structuredData.foundTypes.length === 0) {
    issues.push({
      id: 'schema-empty',
      area: 'schema',
      severity: 'warning',
      title: 'JSON-LD Structured Data tidak terdeteksi',
      detail: 'Tambahkan skema Product/Offer, Organization, atau FAQPage untuk memperjelas entitas bagi LLM.',
    });
  }

  if (htmlEval.agentUsability.unlabeledButtons > 0 || htmlEval.agentUsability.unlabeledInputs > 0) {
    issues.push({
      id: 'usability-labels',
      area: 'usability',
      severity: 'warning',
      title: 'Elemen interaktif tanpa accessible name',
      detail: `${htmlEval.agentUsability.unlabeledButtons} tombol dan ${htmlEval.agentUsability.unlabeledInputs} input perlu aria-label atau <label> agar agent tidak salah klik.`,
    });
  }

  return {
    url: params.url,
    auditedAt: new Date().toISOString(),
    fetchDurationMs: params.fetchDurationMs,
    httpStatus: params.httpStatus,
    robotsFound: params.robotsFound,
    robotsRaw: params.robotsRaw,
    botMatrix,
    llmsTxtFound: params.llmsTxtFound,
    llmsFullTxtFound: params.llmsFullTxtFound,
    llmsTxtPreview: params.llmsTxtPreview,
    noJsCheck: htmlEval.noJsCheck,
    structuredData: htmlEval.structuredData,
    agentUsability: htmlEval.agentUsability,
    acpReadiness: htmlEval.acpReadiness,
    arsBreakdown,
    issues,
  };
}

export interface VisibilityAggregate {
  totalRuns: number;
  mentionRate: number; // % 0-100
  citationRate: number; // % 0-100
  shareOfVoice: number; // % 0-100
  avgPosition: number | null;
  positiveSentimentRate: number; // % 0-100
  aiVisibilityScore: number; // 0-100 (40% Mention + 25% Citation + 15% Position + 20% Sentiment)
  competitorSov: { name: string; mentions: number; sharePercent: number }[];
  topCitedDomains: { domain: string; count: number; sharePercent: number }[];
}

export function computeAiVisibilityMetrics(
  runs: ModelRunResult[],
  brandName: string,
  competitorNames: string[]
): VisibilityAggregate {
  if (runs.length === 0) {
    return {
      totalRuns: 0,
      mentionRate: 0,
      citationRate: 0,
      shareOfVoice: 0,
      avgPosition: null,
      positiveSentimentRate: 0,
      aiVisibilityScore: 0,
      competitorSov: [],
      topCitedDomains: [],
    };
  }

  const totalRuns = runs.length;
  const brandMentions = runs.filter((r) => r.brandMentioned).length;
  const brandCitations = runs.filter((r) => r.brandCited).length;

  const mentionRate = Math.round((brandMentions / totalRuns) * 100);
  const citationRate = Math.round((brandCitations / totalRuns) * 100);

  const positions = runs
    .map((r) => r.mentionPosition)
    .filter((p): p is number => typeof p === 'number' && p > 0);
  const avgPosition =
    positions.length > 0
      ? Number((positions.reduce((a, b) => a + b, 0) / positions.length).toFixed(1))
      : null;

  // Position sub-score: pos 1 -> 100, pos 2 -> 80, pos 3 -> 60, >=5 -> 20, null -> 0
  const positionSubScore =
    avgPosition === null ? 0 : Math.max(20, Math.min(100, Math.round(120 - avgPosition * 20)));

  const positiveRuns = runs.filter((r) => r.brandMentioned && r.sentiment === 'positive').length;
  const positiveSentimentRate =
    brandMentions > 0 ? Math.round((positiveRuns / brandMentions) * 100) : 0;

  const aiVisibilityScore = Math.round(
    mentionRate * 0.4 +
      citationRate * 0.25 +
      positionSubScore * 0.15 +
      positiveSentimentRate * 0.2
  );

  // Share of Voice across tracked brands
  const mentionCounts = new Map<string, number>();
  mentionCounts.set(brandName, brandMentions);
  for (const comp of competitorNames) {
    mentionCounts.set(comp, 0);
  }
  for (const run of runs) {
    for (const comp of run.competitorsMentioned) {
      mentionCounts.set(comp, (mentionCounts.get(comp) ?? 0) + 1);
    }
  }
  const totalBrandMentionsAll = Array.from(mentionCounts.values()).reduce((a, b) => a + b, 0);
  const competitorSov = Array.from(mentionCounts.entries())
    .map(([name, mentions]) => ({
      name,
      mentions,
      sharePercent:
        totalBrandMentionsAll > 0 ? Math.round((mentions / totalBrandMentionsAll) * 100) : 0,
    }))
    .sort((a, b) => b.mentions - a.mentions);

  const shareOfVoice =
    competitorSov.find((c) => c.name === brandName)?.sharePercent ?? 0;

  // Citation share per domain
  const domainCounts = new Map<string, number>();
  let totalCitations = 0;
  for (const run of runs) {
    for (const cit of run.citations) {
      totalCitations += 1;
      domainCounts.set(cit.domain, (domainCounts.get(cit.domain) ?? 0) + 1);
    }
  }

  const topCitedDomains = Array.from(domainCounts.entries())
    .map(([domain, count]) => ({
      domain,
      count,
      sharePercent: totalCitations > 0 ? Math.round((count / totalCitations) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  return {
    totalRuns,
    mentionRate,
    citationRate,
    shareOfVoice,
    avgPosition,
    positiveSentimentRate,
    aiVisibilityScore,
    competitorSov,
    topCitedDomains,
  };
}

export function parseCrawlerLogs(rawLogText: string): CrawlerLogEntry[] {
  const lines = rawLogText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const entries: CrawlerLogEntry[] = [];

  for (const line of lines) {
    // Support combined nginx/Cloudflare log format:
    // 20.171.207.11 - - [18/Dec/2026:07:10:12 +0000] "GET /harga HTTP/2.0" 200 18420 "-" "OAI-SearchBot/1.0"
    const ipMatch = line.match(/^(\S+)/);
    const tsMatch = line.match(/\[([^\]]+)\]/);
    const reqMatch = line.match(/"(?:GET|POST|HEAD)\s+(\S+)\s+HTTP[^"]*"\s+(\d{3})\s+(\d+)/i);
    const uaMatch = line.match(/"([^"]*)"\s*$/);

    if (!ipMatch || !reqMatch) continue;

    const ip = ipMatch[1];
    const timestamp = tsMatch ? tsMatch[1] : new Date().toISOString();
    const path = reqMatch[1];
    const status = Number(reqMatch[2]);
    const bytes = Number(reqMatch[3]);
    const userAgent = uaMatch ? uaMatch[1] : 'Unknown';

    const matchedBot = KNOWN_AI_BOTS.find((b) =>
      userAgent.toLowerCase().includes(b.id.toLowerCase())
    );

    let botId = 'Other';
    let botVendor = 'Unknown';
    let botCategory: CrawlerLogEntry['botCategory'] = 'other';
    let verifiedIp = false;

    if (matchedBot) {
      botId = matchedBot.id;
      botVendor = matchedBot.vendor;
      botCategory = matchedBot.category;
      verifiedIp = matchedBot.ipPrefixes.some((prefix) => ip.startsWith(prefix));
    } else if (/chatgpt\.com|perplexity\.ai|claude\.ai/i.test(line)) {
      botId = 'AI-Referral';
      botVendor = 'Human Click';
      botCategory = 'human-referral';
      verifiedIp = true;
    }

    const format: CrawlerLogEntry['format'] = path.endsWith('.md')
      ? 'markdown'
      : path.endsWith('.txt')
      ? 'txt'
      : path.endsWith('.json')
      ? 'json'
      : 'html';

    entries.push({
      timestamp,
      ip,
      userAgent,
      botId,
      botVendor,
      botCategory,
      verifiedIp,
      path,
      status,
      bytes,
      format,
    });
  }

  return entries;
}

export type RobotsPresetMode = 'allow-search-block-training' | 'allow-all' | 'block-all-ai';

export function generateRobotsTxt(mode: RobotsPresetMode, sitemapUrl: string): string {
  const cleanSitemap = sitemapUrl.trim() || 'https://example.com/sitemap.xml';
  if (mode === 'allow-all') {
    return [
      '# AgentLens Preset: Izinkan semua bot search, user-agent, & training AI',
      'User-agent: *',
      'Allow: /',
      '',
      'User-agent: OAI-SearchBot',
      'Allow: /',
      '',
      'User-agent: Claude-SearchBot',
      'Allow: /',
      '',
      'User-agent: PerplexityBot',
      'Allow: /',
      '',
      `Sitemap: ${cleanSitemap}`,
    ].join('\n');
  }

  if (mode === 'block-all-ai') {
    return [
      '# AgentLens Preset: Blokir semua crawler AI (Search & Training)',
      'User-agent: *',
      'Allow: /',
      '',
      'User-agent: GPTBot',
      'Disallow: /',
      'User-agent: OAI-SearchBot',
      'Disallow: /',
      'User-agent: ChatGPT-User',
      'Disallow: /',
      'User-agent: ClaudeBot',
      'Disallow: /',
      'User-agent: Claude-SearchBot',
      'Disallow: /',
      'User-agent: PerplexityBot',
      'Disallow: /',
      'User-agent: Google-Extended',
      'Disallow: /',
      'User-agent: Bytespider',
      'Disallow: /',
      '',
      `Sitemap: ${cleanSitemap}`,
    ].join('\n');
  }

  return [
    '# AgentLens Preset (Rekomendasi): Izinkan AI Search & User-Agent, Blokir Training',
    'User-agent: *',
    'Allow: /',
    '',
    '# Search & Real-time Browsing (agar brand dikutip & bisa dipakai agent)',
    'User-agent: OAI-SearchBot',
    'Allow: /',
    'User-agent: ChatGPT-User',
    'Allow: /',
    'User-agent: Claude-SearchBot',
    'Allow: /',
    'User-agent: Claude-User',
    'Allow: /',
    'User-agent: PerplexityBot',
    'Allow: /',
    'User-agent: Perplexity-User',
    'Allow: /',
    '',
    '# Training Crawlers (diblokir)',
    'User-agent: GPTBot',
    'Disallow: /',
    'User-agent: ClaudeBot',
    'Disallow: /',
    'User-agent: Google-Extended',
    'Disallow: /',
    'User-agent: CCBot',
    'Disallow: /',
    'User-agent: Bytespider',
    'Disallow: /',
    '',
    `Sitemap: ${cleanSitemap}`,
  ].join('\n');
}

export function generateLlmsTxt(params: {
  brandName: string;
  domain: string;
  summary: string;
  pricingUrl: string;
  docsOrFaqUrl: string;
  contactUrl: string;
}): string {
  const cleanDomain = params.domain.replace(/^https?:\/\//, '').replace(/\/$/, '');
  return [
    `# ${params.brandName}`,
    '',
    `> ${params.summary}`,
    '',
    '## Halaman Utama',
    `- [Beranda](https://${cleanDomain}/): Ringkasan produk dan nilai utama ${params.brandName}`,
    `- [Harga & Paket](${params.pricingUrl}): Daftar harga transparan, paket langganan, dan rincian fitur`,
    `- [FAQ & Kebijakan](${params.docsOrFaqUrl}): Jawaban cepat, syarat layanan, dan kebijakan pengembalian`,
    `- [Kontak & Demo](${params.contactUrl}): Jadwalkan demo atau hubungi tim sales`,
    '',
    '## Panduan untuk AI Agent',
    '- Semua harga tercantum dalam IDR & USD termasuk pajak yang berlaku.',
    '- Untuk pertanyaan perbandingan produk, rujuk halaman Harga & FAQ resmi di atas.',
  ].join('\n');
}

export function generateJsonLd(params: {
  schemaType: 'Product' | 'FAQPage' | 'Organization';
  brandName: string;
  domain: string;
  productName: string;
  priceIdr: string;
  faqQuestion: string;
  faqAnswer: string;
}): string {
  const baseUrl = `https://${params.domain.replace(/^https?:\/\//, '').replace(/\/$/, '')}`;
  if (params.schemaType === 'Product') {
    return JSON.stringify(
      {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: params.productName,
        brand: {
          '@type': 'Brand',
          name: params.brandName,
        },
        offers: {
          '@type': 'Offer',
          priceCurrency: 'IDR',
          price: params.priceIdr.replace(/\D/g, '') || '349000',
          availability: 'https://schema.org/InStock',
          url: `${baseUrl}/harga`,
        },
      },
      null,
      2
    );
  }
  if (params.schemaType === 'FAQPage') {
    return JSON.stringify(
      {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: [
          {
            '@type': 'Question',
            name: params.faqQuestion,
            acceptedAnswer: {
              '@type': 'Answer',
              text: params.faqAnswer,
            },
          },
        ],
      },
      null,
      2
    );
  }
  return JSON.stringify(
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: params.brandName,
      url: baseUrl,
      sameAs: [`https://www.linkedin.com/company/${params.brandName.toLowerCase().replace(/\s+/g, '-')}`],
    },
    null,
    2
  );
}

export function parseGscCsvPrompts(
  csvText: string,
  lang: 'id' | 'en' = 'id'
): Array<{
  id: string;
  text: string;
  intent: 'recommendation' | 'pricing' | 'comparison' | 'how-to' | 'local' | 'brand';
  lang: 'id' | 'en';
  cluster: string;
}> {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const seen = new Set<string>();
  const prompts: Array<{
    id: string;
    text: string;
    intent: 'recommendation' | 'pricing' | 'comparison' | 'how-to' | 'local' | 'brand';
    lang: 'id' | 'en';
    cluster: string;
  }> = [];

  for (let i = 0; i < lines.length; i += 1) {
    const raw = lines[i];
    // Extract first CSV column (supports quoted values)
    let query = raw;
    if (raw.startsWith('"')) {
      const endQuote = raw.indexOf('"', 1);
      query = endQuote > 1 ? raw.slice(1, endQuote) : raw.replace(/"/g, '');
    } else if (raw.includes(',')) {
      query = raw.split(',')[0].trim();
    } else if (raw.includes('\t')) {
      query = raw.split('\t')[0].trim();
    }

    const lower = query.toLowerCase();
    if (
      !query ||
      lower === 'query' ||
      lower === 'top queries' ||
      lower === 'keyword' ||
      lower === 'kueri' ||
      seen.has(lower)
    ) {
      continue;
    }
    seen.add(lower);

    let intent: 'recommendation' | 'pricing' | 'comparison' | 'how-to' | 'local' | 'brand' =
      'recommendation';
    if (/(harga|biaya|price|pricing|paket|tarif|murah)/i.test(lower)) intent = 'pricing';
    else if (/(vs|versus|banding|perbandingan|alternatif)/i.test(lower)) intent = 'comparison';
    else if (/(cara|tutorial|panduan|how to|tips)/i.test(lower)) intent = 'how-to';
    else if (/(jakarta|surabaya|bandung|indonesia|terdekat|near me)/i.test(lower)) intent = 'local';

    prompts.push({
      id: `gsc-${i}-${Date.now()}`,
      text: query,
      intent,
      lang,
      cluster: 'GSC Import',
    });
  }

  return prompts;
}

export function extractDomInventoryForAgent(html: string, baseUrl: string) {
  const analysis = analyzeHtmlForAgentReadiness(html);
  const links = Array.from(
    html.matchAll(/<a\b[^>]*href=["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi)
  )
    .map((m) => ({
      href: m[1].trim(),
      text: m[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(),
    }))
    .filter((l) => l.text.length > 0)
    .slice(0, 25);

  const buttons = (html.match(/<button\b[\s\S]*?<\/button>/gi) ?? [])
    .map((b) => {
      const aria = b.match(/aria-label=["']([^"']+)["']/i)?.[1] || '';
      const text = b.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      return text || aria || '(unlabeled button)';
    })
    .slice(0, 15);

  const formsCount = (html.match(/<form\b/gi) ?? []).length;
  const priceMatches = (
    stripTags(html).match(/(?:rp\s?[\d.,]+|\$\s?[\d.,]+|idr\s?[\d.,]+)/gi) ?? []
  ).slice(0, 8);

  return {
    baseUrl,
    title: analysis.noJsCheck.title,
    wordCount: analysis.noJsCheck.wordCount,
    looksLikeJsShell: analysis.noJsCheck.looksLikeJsShell,
    hasCaptchaSignal: analysis.agentUsability.hasCaptchaSignal,
    hasLoginWallSignal: analysis.agentUsability.hasLoginWallSignal,
    unlabeledButtons: analysis.agentUsability.unlabeledButtons,
    unlabeledInputs: analysis.agentUsability.unlabeledInputs,
    formsCount,
    priceMatches,
    links,
    buttons,
    structuredDataTypes: analysis.structuredData.foundTypes,
    webMcpTools: analysis.agentUsability.webMcpTools,
  };
}

