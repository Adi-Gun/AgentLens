import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeHtmlForAgentReadiness,
  computeAgentReadinessScore,
  computeAiVisibilityMetrics,
  evaluateCrawlerMatrix,
  generateLlmsTxt,
  generateRobotsTxt,
  parseCrawlerLogs,
  parseGscCsvPrompts,
} from './audit-engine';
import type { ModelRunResult } from './types';

test('evaluateCrawlerMatrix differentiates allowed search bots vs blocked training bots', () => {
  const robots = `
User-agent: *
Allow: /

User-agent: GPTBot
Disallow: /

User-agent: OAI-SearchBot
Allow: /
`;
  const matrix = evaluateCrawlerMatrix(robots);
  const gptBot = matrix.find((b) => b.id === 'GPTBot');
  const oaiSearch = matrix.find((b) => b.id === 'OAI-SearchBot');
  const perplexity = matrix.find((b) => b.id === 'PerplexityBot');

  assert.equal(gptBot?.status, 'blocked');
  assert.equal(oaiSearch?.status, 'allowed');
  assert.equal(perplexity?.status, 'allowed');
});

test('analyzeHtmlForAgentReadiness catches unlabeled buttons, JSON-LD, and WebMCP attributes', () => {
  const html = `
    <html>
      <head>
        <title>Kopi Nusantara - Harga Paket</title>
        <script type="application/ld+json">
          {"@context":"https://schema.org","@type":"Product","name":"Paket Langganan"}
        </script>
      </head>
      <body>
        <h1>Paket Kopi Rp 199.000 / bulan</h1>
        <form toolname="checkout_paket" tooldescription="Proses checkout paket kopi">
          <label for="email">Email</label>
          <input id="email" type="email" />
          <input type="text" />
          <button><svg></svg></button>
          <button type="submit">Beli Sekarang</button>
        </form>
      </body>
    </html>
  `;
  const res = analyzeHtmlForAgentReadiness(html);
  assert.equal(res.noJsCheck.hasPriceText, true);
  assert.equal(res.structuredData.hasProductOrOffer, true);
  assert.equal(res.agentUsability.unlabeledButtons, 1);
  assert.equal(res.agentUsability.unlabeledInputs, 1);
  assert.equal(res.agentUsability.hasWebMcpAttributes, true);
  assert.deepEqual(res.agentUsability.webMcpTools, ['checkout_paket']);
});

test('computeAgentReadinessScore computes transparent weighted ARS 0-100', () => {
  const matrix = evaluateCrawlerMatrix('User-agent: *\nAllow: /');
  const score = computeAgentReadinessScore({
    botMatrix: matrix,
    llmsTxtFound: true,
    wordCountNoJs: 400,
    looksLikeJsShell: false,
    hasPriceText: true,
    structuredDataTypesCount: 3,
    taskSuccessRate: 1,
    unlabeledButtons: 0,
    unlabeledInputs: 0,
    hasCaptchaSignal: false,
    fetchDurationMs: 420,
  });

  assert.equal(score.crawlerAccess, 20);
  assert.equal(score.noJsContent, 20);
  assert.equal(score.structuredData, 15);
  assert.equal(score.taskSuccess, 30);
  assert.equal(score.frictionAndSpeed, 15);
  assert.equal(score.total, 100);
});

test('computeAiVisibilityMetrics computes Mention Rate, Citation Share, SoV, and composite score', () => {
  const runs: ModelRunResult[] = [
    {
      id: '1',
      promptId: 'p1',
      promptText: 'Rekomendasi kopi langganan',
      model: 'gemini-search',
      modelLabel: 'Gemini Search',
      runAt: '2026-12-18T00:00:00Z',
      answerMarkdown: 'BrandKita sangat direkomendasikan.',
      brandMentioned: true,
      mentionPosition: 1,
      sentiment: 'positive',
      competitorsMentioned: ['KompetitorA'],
      citations: [
        { url: 'https://brandkita.id/harga', domain: 'brandkita.id', position: 1 },
        { url: 'https://kompas.com/kopi', domain: 'kompas.com', position: 2 },
      ],
      brandCited: true,
      latencyMs: 900,
      estimatedCostUsd: 0.01,
    },
    {
      id: '2',
      promptId: 'p2',
      promptText: 'Harga kopi kantor Jakarta',
      model: 'chatgpt-search',
      modelLabel: 'ChatGPT Search',
      runAt: '2026-12-18T00:00:00Z',
      answerMarkdown: 'KompetitorA dan KompetitorB populer.',
      brandMentioned: false,
      mentionPosition: null,
      sentiment: 'neutral',
      competitorsMentioned: ['KompetitorA', 'KompetitorB'],
      citations: [{ url: 'https://kompetitora.id', domain: 'kompetitora.id', position: 1 }],
      brandCited: false,
      latencyMs: 1100,
      estimatedCostUsd: 0.02,
    },
  ];

  const metrics = computeAiVisibilityMetrics(runs, 'BrandKita', ['KompetitorA', 'KompetitorB']);
  assert.equal(metrics.mentionRate, 50);
  assert.equal(metrics.citationRate, 50);
  assert.equal(metrics.avgPosition, 1);
  assert.equal(metrics.shareOfVoice, 25); // 1 / (1 + 2 + 1)
  assert.equal(metrics.topCitedDomains[0].count, 1);
  assert.ok(metrics.aiVisibilityScore > 0 && metrics.aiVisibilityScore <= 100);
});

test('parseCrawlerLogs verifies official IP prefixes and detects markdown fetches', () => {
  const sample = [
    '20.171.207.11 - - [18/Dec/2026:07:10:12 +0000] "GET /harga.md HTTP/2.0" 200 4200 "-" "OAI-SearchBot/1.0"',
    '198.51.100.44 - - [18/Dec/2026:07:11:00 +0000] "GET /produk HTTP/2.0" 403 512 "-" "PerplexityBot/1.0"',
  ].join('\n');

  const parsed = parseCrawlerLogs(sample);
  assert.equal(parsed.length, 2);
  assert.equal(parsed[0].botId, 'OAI-SearchBot');
  assert.equal(parsed[0].verifiedIp, true);
  assert.equal(parsed[0].format, 'markdown');
  assert.equal(parsed[1].botId, 'PerplexityBot');
  assert.equal(parsed[1].verifiedIp, false);
  assert.equal(parsed[1].status, 403);
});

test('generators produce valid robots.txt and llms.txt output', () => {
  const robots = generateRobotsTxt('allow-search-block-training', 'https://tokokita.id/sitemap.xml');
  assert.ok(robots.includes('User-agent: OAI-SearchBot'));
  assert.ok(robots.includes('User-agent: GPTBot\nDisallow: /'));

  const llms = generateLlmsTxt({
    brandName: 'TokoKita',
    domain: 'tokokita.id',
    summary: 'Platform B2B kopi.',
    pricingUrl: 'https://tokokita.id/harga',
    docsOrFaqUrl: 'https://tokokita.id/faq',
    contactUrl: 'https://tokokita.id/kontak',
  });
  assert.ok(llms.includes('# TokoKita'));
  assert.ok(llms.includes('https://tokokita.id/harga'));
});

test('parseGscCsvPrompts parses GSC CSV exports and classifies intent without duplicates', () => {
  const csv = [
    'Top queries,Clicks,Impressions,CTR,Position',
    '"harga sewa mesin kopi kantor",120,2400,5%,3.1',
    'kopinusa vs otten coffee,45,900,5%,2.4',
    'harga sewa mesin kopi kantor,120,2400,5%,3.1',
    'cara merawat mesin espresso kantor,30,600,5%,4.2',
  ].join('\n');

  const prompts = parseGscCsvPrompts(csv, 'id');
  assert.equal(prompts.length, 3);
  assert.equal(prompts[0].intent, 'pricing');
  assert.equal(prompts[1].intent, 'comparison');
  assert.equal(prompts[2].intent, 'how-to');
});

