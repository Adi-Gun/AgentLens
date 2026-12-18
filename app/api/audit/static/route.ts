import { NextRequest, NextResponse } from 'next/server';
import {
  analyzeHtmlForAgentReadiness,
  buildStaticAuditFromFetch,
} from '@/lib/audit-engine';
import type { PageNoJsSummary } from '@/lib/types';

function isBlockedHostname(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (
    lower === 'localhost' ||
    lower === '127.0.0.1' ||
    lower === '0.0.0.0' ||
    lower === '::1' ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal')
  ) {
    return true;
  }
  if (/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.)/.test(lower)) {
    return true;
  }
  return false;
}

async function safeFetchText(
  targetUrl: string,
  timeoutMs = 8000
): Promise<{ ok: boolean; status: number; text: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(targetUrl, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'AgentLens-Auditor/1.0 (+https://agentlens.ai)',
        Accept: 'text/html,text/plain,application/xhtml+xml;q=0.9,*/*;q=0.8',
      },
      redirect: 'follow',
    });
    const text = await res.text();
    return { ok: res.ok, status: res.status, text: text.slice(0, 250000) };
  } finally {
    clearTimeout(timer);
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { url?: string };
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

    const origin = parsed.origin;
    const startedAt = Date.now();

    const [pageRes, robotsRes, llmsRes, llmsFullRes] = await Promise.allSettled([
      safeFetchText(parsed.toString()),
      safeFetchText(`${origin}/robots.txt`, 5000),
      safeFetchText(`${origin}/llms.txt`, 5000),
      safeFetchText(`${origin}/llms-full.txt`, 5000),
    ]);

    const fetchDurationMs = Date.now() - startedAt;

    if (pageRes.status === 'rejected') {
      return NextResponse.json(
        {
          error: `Gagal mengambil halaman ${parsed.toString()}: ${
            pageRes.reason instanceof Error
              ? pageRes.reason.message
              : 'Timeout atau jaringan menolak koneksi.'
          }`,
        },
        { status: 502 }
      );
    }

    const robotsRaw =
      robotsRes.status === 'fulfilled' && robotsRes.value.ok ? robotsRes.value.text : '';
    const llmsTxtFound =
      llmsRes.status === 'fulfilled' && llmsRes.value.ok && llmsRes.value.text.trim().length > 10;
    const llmsFullTxtFound =
      llmsFullRes.status === 'fulfilled' &&
      llmsFullRes.value.ok &&
      llmsFullRes.value.text.trim().length > 10;
    const llmsTxtPreview =
      llmsRes.status === 'fulfilled' && llmsRes.value.ok ? llmsRes.value.text.slice(0, 600) : '';

    // Check up to 4 additional key subpages for No-JS coverage
    const candidateSubpaths = [
      { path: '/pricing', altPath: '/harga', label: 'Harga / Pricing' },
      { path: '/products', altPath: '/produk', label: 'Produk / Layanan' },
      { path: '/contact', altPath: '/kontak', label: 'Kontak / Booking' },
      { path: '/faq', altPath: '/about', label: 'FAQ / Kebijakan' },
    ];

    const rootCheck = analyzeHtmlForAgentReadiness(pageRes.value.text);
    const pagesChecked: PageNoJsSummary[] = [
      {
        url: parsed.toString(),
        label: 'Halaman Target',
        httpStatus: pageRes.value.status,
        wordCount: rootCheck.noJsCheck.wordCount,
        hasPriceText: rootCheck.noJsCheck.hasPriceText,
        hasForm: rootCheck.noJsCheck.hasContactOrForm,
        looksLikeJsShell: rootCheck.noJsCheck.looksLikeJsShell,
      },
    ];

    const subResults = await Promise.allSettled(
      candidateSubpaths.map(async (item) => {
        const primary = await safeFetchText(`${origin}${item.path}`, 4000).catch(() => null);
        const chosen =
          primary && primary.status < 400
            ? { url: `${origin}${item.path}`, res: primary }
            : await safeFetchText(`${origin}${item.altPath}`, 4000)
                .then((r) => ({ url: `${origin}${item.altPath}`, res: r }))
                .catch(() => null);

        if (!chosen) {
          return {
            url: `${origin}${item.path}`,
            label: item.label,
            httpStatus: 404,
            wordCount: 0,
            hasPriceText: false,
            hasForm: false,
            looksLikeJsShell: false,
          } satisfies PageNoJsSummary;
        }
        const evalRes = analyzeHtmlForAgentReadiness(chosen.res.text);
        return {
          url: chosen.url,
          label: item.label,
          httpStatus: chosen.res.status,
          wordCount: evalRes.noJsCheck.wordCount,
          hasPriceText: evalRes.noJsCheck.hasPriceText,
          hasForm: evalRes.noJsCheck.hasContactOrForm,
          looksLikeJsShell: evalRes.noJsCheck.looksLikeJsShell,
        } satisfies PageNoJsSummary;
      })
    );

    for (const r of subResults) {
      if (r.status === 'fulfilled') {
        pagesChecked.push(r.value);
      }
    }

    const audit = buildStaticAuditFromFetch({
      url: parsed.toString(),
      httpStatus: pageRes.value.status,
      fetchDurationMs,
      robotsFound: robotsRaw.length > 0,
      robotsRaw,
      llmsTxtFound,
      llmsFullTxtFound,
      llmsTxtPreview,
      html: pageRes.value.text,
    });
    audit.pagesChecked = pagesChecked;

    return NextResponse.json({ audit });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal menjalankan audit statis.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
