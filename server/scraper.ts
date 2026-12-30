import crypto from 'node:crypto';
import net from 'node:net';
import {
  ProbeResult,
  ProxyItem,
  ProxyOrigin,
  ProxyProtocol,
  ProxySourceStatus,
} from '../src/types';
import { buildProxyUrls } from '../src/lib/template';

const ALLOWED_FETCH_HOSTS = new Set([
  'tgscope.io',
  'raw.githubusercontent.com',
]);

function safeFetchUrl(rawUrl: string): URL {
  const parsed = new URL(rawUrl);
  if (parsed.protocol !== 'https:') {
    throw new Error('Only HTTPS feed URLs are allowed.');
  }
  if (!ALLOWED_FETCH_HOSTS.has(parsed.hostname)) {
    throw new Error(`Host not in allowlist: ${parsed.hostname}`);
  }
  return parsed;
}

export function makeProxyId(server: string, port: number, secret: string): string {
  return crypto
    .createHash('sha1')
    .update(`${server.toLowerCase().trim()}:${port}:${secret.toLowerCase().trim()}`)
    .digest('hex')
    .slice(0, 14);
}

export function detectProtocol(secret: string, hintType?: string): ProxyProtocol {
  const normalized = (secret || '').toLowerCase().trim();
  if (hintType === 'faketls' || normalized.startsWith('ee')) return 'faketls';
  if (hintType === 'secure' || normalized.startsWith('dd')) return 'secure';
  return 'classic';
}

export function computeProxyScore(params: {
  type: ProxyProtocol;
  port: number;
  rttMs: number | null;
  livePingMs?: number | null;
  uptime: number | null;
  checks: number;
  source: ProxyOrigin;
}): number {
  let score = 40;
  if (params.type === 'faketls') score += 26;
  else if (params.type === 'secure') score += 12;

  if (params.port === 443) score += 8;
  else if (params.port === 8443) score += 4;

  const ping = params.livePingMs ?? params.rttMs;
  if (ping !== null && Number.isFinite(ping)) {
    score += Math.max(0, 22 - ping / 12);
  }

  if (params.uptime !== null && Number.isFinite(params.uptime)) {
    score += params.uptime * 18;
  }

  if (params.checks > 0) {
    score += Math.min(10, Math.log10(params.checks + 1) * 4);
  }

  if (params.source === 'tgscope-direct' || params.source === 'tgscope-import') {
    score += 5;
  }

  return Math.round(Math.min(100, Math.max(1, score)) * 10) / 10;
}

export function isValidServerHost(server: string): boolean {
  const s = server.trim();
  if (!s || s.length > 253) return false;
  // Block loopback / obvious private targets
  if (
    s === 'localhost' ||
    s === '0.0.0.0' ||
    s.startsWith('127.') ||
    s.startsWith('10.') ||
    s.startsWith('169.254.') ||
    s.startsWith('192.168.') ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(s) ||
    s === '::1'
  ) {
    return false;
  }
  return /^[a-zA-Z0-9._-]+$/.test(s);
}

export function isValidSecret(secret: string): boolean {
  const s = secret.trim();
  // MTProto secrets are hex strings (typically 32+) or base64url strings
  return s.length >= 16 && s.length <= 256 && /^[A-Za-z0-9+/=_-]+$/.test(s);
}

export function parseProxyLinksFromText(
  rawText: string,
  source: ProxyOrigin = 'tgscope-import'
): ProxyItem[] {
  const nowIso = new Date().toISOString();
  const found = new Map<string, ProxyItem>();

  // Normalize HTML entities commonly present in pasted page markup
  const cleaned = rawText
    .replace(/&amp;/g, '&')
    .replace(/\\u0026/g, '&')
    .replace(/\\u003d/gi, '=')
    .replace(/\\u003f/gi, '?');

  const urlRegex = /(?:tg:\/\/proxy\?|https?:\/\/(?:t\.me|telegram\.me)\/proxy\?)[^\s"'<>)]+/gi;
  const matches = cleaned.match(urlRegex) || [];

  for (const rawLink of matches) {
    try {
      const normalizedLink = rawLink.startsWith('tg://')
        ? rawLink.replace(/^tg:\/\/proxy\?/i, 'https://t.me/proxy?')
        : rawLink;
      const u = new URL(normalizedLink);
      const server = (u.searchParams.get('server') || '').trim();
      const portNum = Number(u.searchParams.get('port'));
      const secret = (u.searchParams.get('secret') || '').trim();

      if (!isValidServerHost(server)) continue;
      if (!Number.isInteger(portNum) || portNum < 1 || portNum > 65535) continue;
      if (!isValidSecret(secret)) continue;

      const id = makeProxyId(server, portNum, secret);
      if (found.has(id)) continue;

      const type = detectProtocol(secret);
      const { tgUrl, tmeUrl } = buildProxyUrls(server, portNum, secret);
      found.set(id, {
        id,
        server,
        port: portNum,
        secret,
        type,
        country: source === 'tgscope-import' || source === 'tgscope-direct' ? 'IQ' : 'XX',
        rttMs: null,
        uptime: null,
        checks: 0,
        score: computeProxyScore({
          type,
          port: portNum,
          rttMs: null,
          uptime: null,
          checks: 0,
          source,
        }),
        source,
        tgUrl,
        tmeUrl,
        fetchedAt: nowIso,
      });
    } catch {
      // Skip malformed proxy link
    }
  }

  return Array.from(found.values());
}

interface RadikalEntry {
  server?: string;
  port?: number;
  secret?: string;
  type?: string;
  country?: string;
  rtt_ms?: number | null;
  uptime?: number | null;
  checks?: number;
}

async function fetchRadikalFeed(
  sourceId: ProxyOrigin,
  name: string,
  url: string,
  note: string,
  limit = 60
): Promise<{ items: ProxyItem[]; status: ProxySourceStatus }> {
  const checkedAt = new Date().toISOString();
  try {
    const safeUrl = safeFetchUrl(url);
    const res = await fetch(safeUrl, {
      signal: AbortSignal.timeout(12000),
      headers: { 'User-Agent': 'SairProxyBot/1.0' },
    });
    if (!res.ok) {
      return {
        items: [],
        status: {
          id: sourceId,
          name,
          url,
          status: 'error',
          count: 0,
          lastCheckedAt: checkedAt,
          note: `تعذر الجلب (HTTP ${res.status})`,
        },
      };
    }

    const raw = (await res.json()) as unknown;
    if (!Array.isArray(raw)) {
      return {
        items: [],
        status: {
          id: sourceId,
          name,
          url,
          status: 'error',
          count: 0,
          lastCheckedAt: checkedAt,
          note: 'صيغة الاستجابة غير متوقعة',
        },
      };
    }

    const items: ProxyItem[] = [];
    for (const entry of raw.slice(0, limit) as RadikalEntry[]) {
      const server = String(entry.server || '').trim();
      const port = Number(entry.port);
      const secret = String(entry.secret || '').trim();
      if (!isValidServerHost(server)) continue;
      if (!Number.isInteger(port) || port < 1 || port > 65535) continue;
      if (!isValidSecret(secret)) continue;

      const type = detectProtocol(secret, entry.type);
      const rttMs = typeof entry.rtt_ms === 'number' && Number.isFinite(entry.rtt_ms)
        ? Math.round(entry.rtt_ms)
        : null;
      const uptime = typeof entry.uptime === 'number' && Number.isFinite(entry.uptime)
        ? Math.max(0, Math.min(1, entry.uptime))
        : null;
      const checks = typeof entry.checks === 'number' && Number.isFinite(entry.checks)
        ? Math.max(0, Math.floor(entry.checks))
        : 0;
      const country = String(entry.country || 'XX').toUpperCase().slice(0, 2);
      const { tgUrl, tmeUrl } = buildProxyUrls(server, port, secret);

      items.push({
        id: makeProxyId(server, port, secret),
        server,
        port,
        secret,
        type,
        country,
        rttMs,
        uptime,
        checks,
        score: computeProxyScore({ type, port, rttMs, uptime, checks, source: sourceId }),
        source: sourceId,
        tgUrl,
        tmeUrl,
        fetchedAt: checkedAt,
      });
    }

    return {
      items,
      status: {
        id: sourceId,
        name,
        url,
        status: 'ok',
        count: items.length,
        lastCheckedAt: checkedAt,
        note,
      },
    };
  } catch (err) {
    return {
      items: [],
      status: {
        id: sourceId,
        name,
        url,
        status: 'error',
        count: 0,
        lastCheckedAt: checkedAt,
        note: `خطأ اتصال: ${(err as Error).message}`,
      },
    };
  }
}

async function tryFetchTgScopeDirect(): Promise<{ items: ProxyItem[]; status: ProxySourceStatus }> {
  const url = 'https://tgscope.io/iraq-proxies';
  const checkedAt = new Date().toISOString();
  try {
    const safeUrl = safeFetchUrl(url);
    const res = await fetch(safeUrl, {
      signal: AbortSignal.timeout(8000),
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; SairProxyFetcher/1.0)',
        Accept: 'text/html,application/xhtml+xml',
      },
    });
    const body = await res.text();

    const isCloudflareChallenge =
      res.status === 403 ||
      res.status === 503 ||
      body.includes('cf_chl_opt') ||
      body.includes('Just a moment...') ||
      body.includes('challenges.cloudflare.com');

    if (isCloudflareChallenge) {
      return {
        items: [],
        status: {
          id: 'tgscope-direct',
          name: 'tgscope.io — العراق',
          url,
          status: 'blocked',
          count: 0,
          lastCheckedAt: checkedAt,
          note: 'الموقع محمي بتحقق Cloudflare يمنع الجلب المباشر من الخوادم. استخدم تبويب الاستيراد السريع أو المصادر المفتوحة التلقائية.',
        },
      };
    }

    const items = parseProxyLinksFromText(body, 'tgscope-direct');
    return {
      items,
      status: {
        id: 'tgscope-direct',
        name: 'tgscope.io — العراق',
        url,
        status: items.length > 0 ? 'ok' : 'blocked',
        count: items.length,
        lastCheckedAt: checkedAt,
        note:
          items.length > 0
            ? `تم جلب ${items.length} بروكسي مباشرة من tgscope.io`
            : 'تم الوصول للصفحة لكن لم يُعثر على روابط بروكسي مباشرة (قد تُحمّل بـ JavaScript).',
      },
    };
  } catch (err) {
    return {
      items: [],
      status: {
        id: 'tgscope-direct',
        name: 'tgscope.io — العراق',
        url,
        status: 'error',
        count: 0,
        lastCheckedAt: checkedAt,
        note: `تعذر الاتصال المباشر: ${(err as Error).message}`,
      },
    };
  }
}

async function fetchAliilaProFeed(): Promise<{ items: ProxyItem[]; status: ProxySourceStatus }> {
  const url = 'https://raw.githubusercontent.com/ALIILAPRO/MTProtoProxy/main/mtproto.txt';
  const checkedAt = new Date().toISOString();
  try {
    const safeUrl = safeFetchUrl(url);
    const res = await fetch(safeUrl, { signal: AbortSignal.timeout(10000) });
    if (!res.ok) {
      return {
        items: [],
        status: {
          id: 'aliilapro',
          name: 'ALIILAPRO MTProto',
          url,
          status: 'error',
          count: 0,
          lastCheckedAt: checkedAt,
          note: `تعذر الجلب (HTTP ${res.status})`,
        },
      };
    }
    const text = await res.text();
    const items = parseProxyLinksFromText(text, 'aliilapro').slice(0, 30);
    return {
      items,
      status: {
        id: 'aliilapro',
        name: 'ALIILAPRO MTProto',
        url,
        status: 'ok',
        count: items.length,
        lastCheckedAt: checkedAt,
        note: 'قائمة إضافية محدثة يومياً',
      },
    };
  } catch (err) {
    return {
      items: [],
      status: {
        id: 'aliilapro',
        name: 'ALIILAPRO MTProto',
        url,
        status: 'error',
        count: 0,
        lastCheckedAt: checkedAt,
        note: `تعذر الجلب: ${(err as Error).message}`,
      },
    };
  }
}

export async function fetchAllProxies(existing: ProxyItem[] = []): Promise<{
  proxies: ProxyItem[];
  sources: ProxySourceStatus[];
  fetchedAt: string;
}> {
  const results = await Promise.all([
    tryFetchTgScopeDirect(),
    fetchRadikalFeed(
      '0xradikal-faketls',
      'FakeTLS (مقاوم للحجب)',
      'https://raw.githubusercontent.com/0xRadikal/Free-Telegram-Proxy/main/faketls/proxies.json',
      'بروكسيات FakeTLS مفحوصة — الأنسب لشبكات العراق',
      80
    ),
    fetchRadikalFeed(
      '0xradikal-fast',
      'الأسرع استجابة (Fast)',
      'https://raw.githubusercontent.com/0xRadikal/Free-Telegram-Proxy/main/fast/proxies.json',
      'مصنفة حسب أقل زمن استجابة RTT',
      50
    ),
    fetchRadikalFeed(
      '0xradikal-stable',
      'الأكثر ثباتاً (Stable)',
      'https://raw.githubusercontent.com/0xRadikal/Free-Telegram-Proxy/main/stable/proxies.json',
      'بروكسيات ذات نسبة تشغيل عالية ومفحوصة',
      50
    ),
    fetchRadikalFeed(
      '0xradikal-resilient',
      'الأكثر مرونة (Resilient)',
      'https://raw.githubusercontent.com/0xRadikal/Free-Telegram-Proxy/main/resilient/proxies.json',
      'قائمة احتياطية للشبكات المقيدة',
      40
    ),
    fetchAliilaProFeed(),
  ]);

  const sources = results.map((r) => r.status);
  const byId = new Map<string, ProxyItem>();

  // Keep user-imported / pinned / published metadata from existing items
  const existingMeta = new Map<string, ProxyItem>();
  for (const item of existing) {
    existingMeta.set(item.id, item);
    if (
      item.source === 'tgscope-import' ||
      item.source === 'manual-import' ||
      item.pinned
    ) {
      byId.set(item.id, item);
    }
  }

  for (const res of results) {
    for (const item of res.items) {
      const prevMeta = existingMeta.get(item.id);
      const merged: ProxyItem = {
        ...item,
        pinned: prevMeta?.pinned ?? false,
        excluded: prevMeta?.excluded ?? false,
        lastPublishedAt: prevMeta?.lastPublishedAt ?? null,
        livePingMs: prevMeta?.livePingMs ?? null,
        liveReachable: prevMeta?.liveReachable ?? null,
        lastProbedAt: prevMeta?.lastProbedAt ?? null,
      };
      merged.score = computeProxyScore({
        type: merged.type,
        port: merged.port,
        rttMs: merged.rttMs,
        livePingMs: merged.livePingMs,
        uptime: merged.uptime,
        checks: merged.checks,
        source: merged.source,
      });

      const current = byId.get(item.id);
      if (!current || merged.score > current.score) {
        byId.set(item.id, merged);
      }
    }
  }

  const proxies = Array.from(byId.values())
    .sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) || b.score - a.score)
    .slice(0, 180);

  return {
    proxies,
    sources,
    fetchedAt: new Date().toISOString(),
  };
}

export function probeProxyTcp(proxy: ProxyItem, timeoutMs = 3500): Promise<ProbeResult> {
  const checkedAt = new Date().toISOString();

  if (!isValidServerHost(proxy.server) || proxy.port < 1 || proxy.port > 65535) {
    return Promise.resolve({
      id: proxy.id,
      reachable: false,
      pingMs: null,
      checkedAt,
      error: 'عنوان أو منفذ غير صالح',
    });
  }

  return new Promise((resolve) => {
    const start = performance.now();
    const socket = new net.Socket();
    let settled = false;

    const finish = (reachable: boolean, error?: string) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      const pingMs = reachable ? Math.max(1, Math.round(performance.now() - start)) : null;
      resolve({ id: proxy.id, reachable, pingMs, checkedAt, error });
    };

    socket.setTimeout(timeoutMs);
    socket.once('connect', () => finish(true));
    socket.once('timeout', () => finish(false, 'انتهت مهلة الاتصال'));
    socket.once('error', (err) => finish(false, err.message));
    socket.connect(proxy.port, proxy.server);
  });
}
