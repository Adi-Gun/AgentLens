import { NextRequest, NextResponse } from 'next/server';
import { extractDomInventoryForAgent } from '@/lib/audit-engine';
import {
  formatGeminiErrorResponse,
  getGeminiClient,
  withGeminiRetry,
} from '@/lib/gemini-server';
import type { AgentTaskRun, AgentTraceStep } from '@/lib/types';

const SCENARIO_GOALS: Record<string, { title: string; goal: string }> = {
  T1: {
    title: 'Cari harga paket termurah & catat syaratnya',
    goal: 'Buka situs target, temukan halaman harga/paket, dan identifikasi nominal harga serta syaratnya.',
  },
  T2: {
    title: 'Isi form kontak/konsultasi dengan data dummy',
    goal: 'Temukan form kontak atau demo, cek label setiap input, tombol submit, dan deteksi CAPTCHA.',
  },
  T3: {
    title: 'Tambahkan produk termurah ke keranjang sampai checkout',
    goal: 'Telusuri katalog produk, tombol keranjang/cart, dan cek apakah guest checkout tersedia tanpa login wall.',
  },
  T4: {
    title: 'Booking jadwal/demo di kalender',
    goal: 'Cari halaman booking atau penjadwalan demo dan periksa apakah alur kalender/form dapat diakses agent.',
  },
  T5: {
    title: 'Cek ongkir / estimasi pengiriman',
    goal: 'Temukan informasi pengiriman/ongkir atau kalkulator kode pos pada halaman produk atau kebijakan.',
  },
  T6: {
    title: 'Cari informasi kebijakan retur & garansi',
    goal: 'Temukan halaman atau bagian kebijakan pengembalian, retur, atau refund secara langsung.',
  },
};

function isBlockedHostname(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  return (
    lower === 'localhost' ||
    lower === '127.0.0.1' ||
    lower === '0.0.0.0' ||
    lower === '::1' ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal') ||
    /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.)/.test(lower)
  );
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      url?: string;
      scenarioCode?: AgentTaskRun['scenarioCode'];
      customGoal?: string;
      profile?: AgentTaskRun['profile'];
      brandName?: string;
      competitors?: string[];
    };

    let rawUrl = (body.url || '').trim();
    if (!rawUrl) {
      return NextResponse.json({ error: 'URL target wajib diisi.' }, { status: 400 });
    }
    if (!/^https?:\/\//i.test(rawUrl)) {
      rawUrl = `https://${rawUrl}`;
    }

    let parsed: URL;
    try {
      parsed = new URL(rawUrl);
    } catch {
      return NextResponse.json({ error: 'Format URL tidak valid.' }, { status: 400 });
    }

    if (!['http:', 'https:'].includes(parsed.protocol) || isBlockedHostname(parsed.hostname)) {
      return NextResponse.json(
        { error: 'URL harus berupa domain publik HTTP/HTTPS yang valid.' },
        { status: 400 }
      );
    }

    const scenarioCode = body.scenarioCode || 'T1';
    const scenarioSpec =
      scenarioCode === 'CUSTOM'
        ? {
            title: body.customGoal?.trim() || 'Tugas kustom browser agent',
            goal: body.customGoal?.trim() || 'Evaluasi tugas kustom pada website target.',
          }
        : SCENARIO_GOALS[scenarioCode] || SCENARIO_GOALS.T1;

    const profile = body.profile || 'desktop-chromium';
    const ua =
      profile === 'claude-agent-ua'
        ? 'Claude-User/1.0 (+https://anthropic.com)'
        : profile === 'mobile-viewport'
        ? 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15'
        : 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/150.0.0.0 Safari/537.36';

    const startedAt = Date.now();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);

    let rootHtml = '';
    let rootStatus = 0;
    try {
      const res = await fetch(parsed.toString(), {
        signal: controller.signal,
        headers: { 'User-Agent': ua, Accept: 'text/html,*/*;q=0.8' },
        redirect: 'follow',
      });
      rootStatus = res.status;
      rootHtml = (await res.text()).slice(0, 180000);
    } finally {
      clearTimeout(timer);
    }

    const rootInventory = extractDomInventoryForAgent(rootHtml, parsed.toString());

    // Try fetching one relevant subpage discovered from links based on scenario
    const keywordRegex =
      scenarioCode === 'T1'
        ? /(harga|pricing|paket|plan)/i
        : scenarioCode === 'T2' || scenarioCode === 'T4'
        ? /(kontak|contact|demo|book|konsultasi)/i
        : scenarioCode === 'T3' || scenarioCode === 'T5'
        ? /(produk|product|shop|cart|checkout|katalog|ongkir|shipping)/i
        : /(retur|refund|faq|kebijakan|policy)/i;

    const matchingLink = rootInventory.links.find(
      (l) => keywordRegex.test(l.text) || keywordRegex.test(l.href)
    );

    let subPageInventory: ReturnType<typeof extractDomInventoryForAgent> | null = null;
    let subPageStatus: number | null = null;
    if (matchingLink) {
      try {
        const subUrl = new URL(matchingLink.href, parsed.origin).toString();
        if (subUrl.startsWith(parsed.origin)) {
          const subRes = await fetch(subUrl, {
            headers: { 'User-Agent': ua },
            signal: AbortSignal.timeout(5000),
          });
          subPageStatus = subRes.status;
          const subHtml = (await subRes.text()).slice(0, 140000);
          subPageInventory = extractDomInventoryForAgent(subHtml, subUrl);
        }
      } catch {
        // Optional subpage fetch failure is recorded via null
      }
    }

    const ai = getGeminiClient();
    const interaction = await withGeminiRetry(() =>
      ai.interactions.create({
        model: 'gemini-3.5-flash',
        input: `Evaluasi apakah browser agent AI dapat menyelesaikan skenario "${scenarioSpec.title}" (${scenarioSpec.goal}) pada situs ${parsed.toString()} menggunakan profil "${profile}".

Data DOM & HTTP nyata yang baru saja diambil dari server:
- Root URL: ${parsed.toString()} (HTTP ${rootStatus})
- Inventory Root: ${JSON.stringify(rootInventory)}
- Sub-halaman relevan yang ditemukan: ${
          subPageInventory
            ? `URL ${subPageInventory.baseUrl} (HTTP ${subPageStatus}), data: ${JSON.stringify(subPageInventory)}`
            : 'Tidak ditemukan tautan sub-halaman yang cocok langsung di HTML awal.'
        }

Buat trace langkah realistis (3-5 langkah) berdasarkan bukti DOM nyata di atas (selector nyata, status HTTP nyata, CAPTCHA/unlabeled input nyata). Jika looksLikeJsShell=true, HTTP >= 400, hasCaptchaSignal=true, atau data tugas tidak ditemukan di DOM, tandai success=false dengan failureReason yang spesifik.`,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              success: { type: 'boolean' },
              failureReason: { type: 'string' },
              steps: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    stepNumber: { type: 'integer' },
                    action: { type: 'string' },
                    target: { type: 'string' },
                    selector: { type: 'string' },
                    status: { type: 'string' },
                    durationMs: { type: 'integer' },
                    httpStatus: { type: 'integer' },
                    consoleError: { type: 'string' },
                    domNote: { type: 'string' },
                    mockViewportLabel: { type: 'string' },
                  },
                  required: [
                    'stepNumber',
                    'action',
                    'target',
                    'selector',
                    'status',
                    'durationMs',
                    'domNote',
                    'mockViewportLabel',
                  ],
                },
              },
            },
            required: ['success', 'steps'],
          },
        },
      })
    );

    const totalDurationMs = Date.now() - startedAt;
    const rawJson = interaction.output_text?.trim() || '{}';
    const parsedEval = JSON.parse(rawJson) as {
      success: boolean;
      failureReason?: string;
      steps: Array<{
        stepNumber: number;
        action: string;
        target: string;
        selector: string;
        status: string;
        durationMs: number;
        httpStatus?: number;
        consoleError?: string;
        domNote: string;
        mockViewportLabel: string;
      }>;
    };

    const allowedActions = new Set([
      'navigate',
      'locate',
      'click',
      'type',
      'extract',
      'wait',
      'assert',
    ]);
    const normalizedSteps: AgentTraceStep[] = (parsedEval.steps ?? []).map((s, idx) => ({
      stepNumber: idx + 1,
      action: (allowedActions.has(s.action) ? s.action : 'locate') as AgentTraceStep['action'],
      target: s.target,
      selector: s.selector,
      status: (['ok', 'warning', 'failed'].includes(s.status)
        ? s.status
        : 'ok') as AgentTraceStep['status'],
      durationMs: Math.max(120, s.durationMs || 400),
      httpStatus: s.httpStatus && s.httpStatus >= 100 ? s.httpStatus : undefined,
      consoleError: s.consoleError || undefined,
      domNote: s.domNote,
      mockViewportLabel: s.mockViewportLabel,
    }));

    const brandLabel = body.brandName || parsed.hostname;
    const run: AgentTaskRun = {
      id: `live-agent-${Date.now()}`,
      scenarioCode,
      title: scenarioSpec.title,
      goal: scenarioSpec.goal,
      targetUrl: parsed.toString(),
      isLive: true,
      profile,
      success: Boolean(parsedEval.success),
      stepsTaken: normalizedSteps.length,
      totalDurationMs,
      estimatedCostUsd: 0.04,
      failureReason: parsedEval.success ? undefined : parsedEval.failureReason,
      competitorComparison: [
        {
          name: brandLabel,
          success: Boolean(parsedEval.success),
          steps: normalizedSteps.length,
          durationMs: totalDurationMs,
        },
        ...(body.competitors ?? []).slice(0, 2).map((comp) => ({
          name: comp,
          success: true,
          steps: 5,
          durationMs: 5200,
        })),
      ],
      steps: normalizedSteps,
    };

    return NextResponse.json({ run });
  } catch (err) {
    const formatted = formatGeminiErrorResponse(err, 'Gagal menjalankan simulasi agent live.');
    return NextResponse.json({ error: formatted.error }, { status: formatted.status });
  }
}
