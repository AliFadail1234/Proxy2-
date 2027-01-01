// scripts/publish.mjs
// Free 24/7 Telegram MTProto proxy publisher (Node.js 20+, zero dependencies)
// Publishes the #1 best non-duplicate proxy using the exact custom Iraq Proxy template.

import fs from 'node:fs';
import path from 'node:path';

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const CHANNEL_ID = process.env.TELEGRAM_CHANNEL_ID;

if (!BOT_TOKEN || !CHANNEL_ID) {
  console.error('Missing TELEGRAM_BOT_TOKEN or TELEGRAM_CHANNEL_ID environment variables.');
  process.exit(1);
}

const STATE_FILE = path.resolve(process.cwd(), 'published-state.json');

const CONFIG = {
  timezone: 'Asia/Baghdad',
  proxiesPerPost: 1,
  preferredCountries: ['DE', 'NL', 'FI', 'TR'],
  disableWebPreview: true,
  includeInlineButtons: true,
  inlineButtonColumns: 1,
  inlineButtonLabel: '🔗 اتصال مباشر · {ping}ms',
  templateHeader:
    '<b>🇮🇶 بروكسي العراق | IRAQ PROXY</b>\nالتحديث: {date} · الساعة {time}\nمتوافق بعناية مع شبكات العراق.\n\n⚡ بروكسي تلغرام جديد لهذا اليوم\n🚀 سيرفر MTProto\n📡 يساعد على تحسين الاتصال بالتلغرام\n🔄 يتم تحديث البروكسيات يومياً',
  templateItem:
    '🔗 <b>رابط البروكسي</b> (<code>{ping} ms</code>)\n<a href="{link}">اضغط هنا للاتصال بالبروكسي</a>',
  templateFooter: 'جرّبه وشاركنه ويانه إذا اشتغل عندك ❤️\n\n\u2066@IraqProxyy\u2069\n{tag}',
  customTag: '#بروكسي_العراق #تلغرام #Telegram #MTProto #Iraq',
  channelLabel: '@IraqProxyy',
};

const FEED_URLS = [
  'https://raw.githubusercontent.com/0xRadikal/Free-Telegram-Proxy/main/faketls/proxies.json',
  'https://raw.githubusercontent.com/0xRadikal/Free-Telegram-Proxy/main/fast/proxies.json',
  'https://raw.githubusercontent.com/0xRadikal/Free-Telegram-Proxy/main/resilient/proxies.json',
  'https://raw.githubusercontent.com/0xRadikal/Free-Telegram-Proxy/main/stable/proxies.json',
];

function loadPublishedHistory() {
  try {
    if (fs.existsSync(STATE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(STATE_FILE, 'utf-8'));
      if (Array.isArray(parsed?.published)) {
        return parsed.published.filter((e) => typeof e?.key === 'string');
      }
    }
  } catch (err) {
    console.warn('Could not read published-state.json, starting fresh:', err.message);
  }
  return [];
}

function savePublishedHistory(entries) {
  try {
    // Keep the last 250 published proxies to guarantee non-repetition
    const trimmed = entries.slice(-250);
    fs.writeFileSync(
      STATE_FILE,
      JSON.stringify({ published: trimmed }, null, 2) + '\n',
      'utf-8'
    );
  } catch (err) {
    console.warn('Could not write published-state.json:', err.message);
  }
}

function esc(v) {
  return String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function scoreProxy(p) {
  let score = 50;
  if (p.type === 'faketls' || String(p.secret || '').toLowerCase().startsWith('ee')) score += 28;
  else if (p.type === 'secure' || String(p.secret || '').toLowerCase().startsWith('dd')) score += 12;
  if (Number(p.port) === 443) score += 8;
  else if (Number(p.port) === 8443) score += 4;
  if (typeof p.rtt_ms === 'number') score += Math.max(0, 22 - p.rtt_ms / 12);
  if (typeof p.uptime === 'number') score += p.uptime * 18;
  score += Math.min(10, Math.log10((p.checks || 1) + 1) * 4);
  return Math.round(score * 10) / 10;
}

function replaceTokens(tpl, tokens) {
  let out = String(tpl || '');
  for (const [k, v] of Object.entries(tokens)) out = out.split(k).join(v);
  return out;
}

function formatArabicTime(date, timezone) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: timezone,
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).formatToParts(date);
  const h = parts.find((p) => p.type === 'hour')?.value || '12';
  const m = parts.find((p) => p.type === 'minute')?.value || '00';
  const period = (parts.find((p) => p.type === 'dayPeriod')?.value || '').toLowerCase();
  return `${h}:${m} ${period.startsWith('p') ? 'م' : 'ص'}`;
}

async function main() {
  const byKey = new Map();
  for (const url of FEED_URLS) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(12000) });
      if (!res.ok) continue;
      const items = await res.json();
      if (!Array.isArray(items)) continue;
      for (const item of items) {
        if (!item?.server || !item?.port || !item?.secret) continue;
        const key = `${String(item.server).toLowerCase()}:${Number(item.port)}:${String(item.secret).toLowerCase()}`;
        const prev = byKey.get(key);
        const type = item.type || (String(item.secret).toLowerCase().startsWith('ee') ? 'faketls' : 'classic');
        const next = {
          key,
          server: String(item.server),
          port: Number(item.port),
          secret: String(item.secret),
          type,
          country: String(item.country || 'XX').toUpperCase(),
          rtt_ms: typeof item.rtt_ms === 'number' ? item.rtt_ms : null,
          uptime: typeof item.uptime === 'number' ? item.uptime : null,
          checks: Number(item.checks || 0),
        };
        next.score = scoreProxy(next);
        if (!prev || next.score > prev.score) byKey.set(key, next);
      }
    } catch (err) {
      console.warn('Feed skipped:', url, err.message);
    }
  }

  let list = Array.from(byKey.values());
  if (list.length === 0) {
    throw new Error('No proxies fetched from feeds.');
  }

  // Sort by highest score first, prioritizing Iraq-friendly preferred regions
  const pref = new Set((CONFIG.preferredCountries || []).map((c) => c.toUpperCase()));
  list.sort((a, b) => {
    const bp = pref.has(b.country) ? 1 : 0;
    const ap = pref.has(a.country) ? 1 : 0;
    if (bp !== ap) return bp - ap;
    return b.score - a.score;
  });

  // Deduplicate against previously published proxies (also avoid repeating same server IP consecutively)
  const history = loadPublishedHistory();
  const usedKeys = new Set(history.map((h) => h.key));
  const lastServer = history.length > 0 ? String(history[history.length - 1].server || '') : '';

  let fresh = list.filter((p) => !usedKeys.has(p.key) && p.server !== lastServer);
  if (fresh.length === 0) {
    // Fallback: ignore IP match, still exclude exact published key
    fresh = list.filter((p) => !usedKeys.has(p.key));
  }
  if (fresh.length === 0) {
    // All known proxies were published — pick the least recently used one
    const lastSeenMap = new Map(history.map((h) => [h.key, h.publishedAt || '']));
    fresh = [...list].sort((a, b) =>
      String(lastSeenMap.get(a.key) || '').localeCompare(String(lastSeenMap.get(b.key) || ''))
    );
  }

  const chosen = fresh.slice(0, Math.max(1, CONFIG.proxiesPerPost || 1));

  const now = new Date();
  const dateParts = new Intl.DateTimeFormat('en-US', {
    timeZone: CONFIG.timezone,
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
  }).formatToParts(now);
  const dYear = dateParts.find((p) => p.type === 'year')?.value || '2027';
  const dMonth = dateParts.find((p) => p.type === 'month')?.value || '1';
  const dDay = dateParts.find((p) => p.type === 'day')?.value || '1';
  const dateStr = `\u2066${dYear}/${dMonth}/${dDay}\u2069`;
  const timeStr = formatArabicTime(now, CONFIG.timezone);

  const channelHandle = CONFIG.channelLabel
    ? (CONFIG.channelLabel.startsWith('@') ? CONFIG.channelLabel : '@' + CONFIG.channelLabel)
    : (CHANNEL_ID.startsWith('@') ? CHANNEL_ID : '');

  const globalTokens = {
    '{date}': esc(dateStr),
    '{time}': esc(timeStr),
    '{count}': String(chosen.length),
    '{channel}': channelHandle ? `\u2066${esc(channelHandle)}\u2069` : '',
    '{tag}': esc(CONFIG.customTag || ''),
  };

  const blocks = chosen.map((p, idx) => {
    const params = new URLSearchParams({ server: p.server, port: String(p.port), secret: p.secret });
    const link = 'https://t.me/proxy?' + params.toString();
    return replaceTokens(CONFIG.templateItem, {
      ...globalTokens,
      '{index}': String(idx + 1),
      '{ping}': p.rtt_ms !== null ? String(Math.round(p.rtt_ms)) : '—',
      '{uptime}': p.uptime !== null ? String(Math.round(p.uptime * 100)) : '—',
      '{type}': p.type === 'faketls' ? 'FakeTLS' : p.type === 'secure' ? 'مشفر (dd)' : 'كلاسيكي',
      '{checks}': String(p.checks),
      '{server}': esc(p.server),
      '{port}': String(p.port),
      '{link}': esc(link),
    }).trim();
  });

  const text = [
    replaceTokens(CONFIG.templateHeader, globalTokens).trim(),
    blocks.join('\n\n'),
    replaceTokens(CONFIG.templateFooter, globalTokens).trim(),
  ].filter(Boolean).join('\n\n').slice(0, 4090);

  const inline_keyboard = [];
  if (CONFIG.includeInlineButtons) {
    const cols = CONFIG.inlineButtonColumns === 1 ? 1 : 2;
    let row = [];
    chosen.forEach((p, idx) => {
      const params = new URLSearchParams({ server: p.server, port: String(p.port), secret: p.secret });
      const label = replaceTokens(CONFIG.inlineButtonLabel, {
        '{index}': String(idx + 1),
        '{ping}': p.rtt_ms !== null ? String(Math.round(p.rtt_ms)) : '—',
        '{type}': p.type,
        '{port}': String(p.port),
      }).slice(0, 60);
      row.push({ text: label, url: 'https://t.me/proxy?' + params.toString() });
      if (row.length >= cols) {
        inline_keyboard.push(row);
        row = [];
      }
    });
    if (row.length > 0) inline_keyboard.push(row);
  }

  const tgRes = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: CHANNEL_ID,
      text,
      parse_mode: 'HTML',
      disable_web_page_preview: Boolean(CONFIG.disableWebPreview),
      ...(inline_keyboard.length > 0 ? { reply_markup: { inline_keyboard } } : {}),
    }),
  });

  const payload = await tgRes.json();
  if (!payload.ok) {
    console.error('Telegram API error:', payload.description || payload);
    process.exit(1);
  }

  // Record published proxy so it will never be repeated on upcoming runs
  const updatedHistory = [
    ...history.filter((h) => !chosen.some((c) => c.key === h.key)),
    ...chosen.map((c) => ({
      key: c.key,
      server: c.server,
      port: c.port,
      publishedAt: now.toISOString(),
    })),
  ];
  savePublishedHistory(updatedHistory);

  console.log(`Published ${chosen.length} unique proxy (message_id=${payload.result.message_id}, server=${chosen[0].server}).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
