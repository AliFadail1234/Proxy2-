// scripts/publish.mjs
// Free 24/7 Telegram MTProto proxy publisher (Node.js 20+, zero dependencies)
// Secrets are read strictly from environment variables (GitHub Actions Secrets).

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const CHANNEL_ID = process.env.TELEGRAM_CHANNEL_ID;

if (!BOT_TOKEN || !CHANNEL_ID) {
  console.error('Missing TELEGRAM_BOT_TOKEN or TELEGRAM_CHANNEL_ID environment variables.');
  process.exit(1);
}

const CONFIG = {
  timezone: 'Asia/Baghdad',
  proxiesPerPost: 6,
  filterPreset: 'best-iraq',
  preferredCountries: ['DE', 'NL', 'FI', 'TR'],
  disableWebPreview: true,
  includeInlineButtons: true,
  inlineButtonColumns: 2,
  inlineButtonLabel: '🔗 اتصال #{index} · {flag} {ping}ms',
  templateHeader:
    '<b>🇮🇶 بروكسي العراق | IRAQ PROXY</b>\nالتحديث: {date} · الساعة {time}\nمتوافق بعناية مع شبكات العراق.\n\n⚡ بروكسي تلغرام جديد لهذا اليوم\n🚀 سيرفر MTProto\n📡 يساعد على تحسين الاتصال بالتلغرام\n🔄 يتم تحديث البروكسيات يومياً',
  templateItem:
    '🔗 <b>رابط البروكسي #{index}:</b> {flag} {country} (<code>{ping} ms</code>)\n<a href="{link}">اضغط هنا للاتصال بالبروكسي</a>',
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

const COUNTRY_AR = {
  IQ: { nameAr: 'العراق', flag: '🇮🇶' },
  DE: { nameAr: 'ألمانيا', flag: '🇩🇪' },
  NL: { nameAr: 'هولندا', flag: '🇳🇱' },
  FI: { nameAr: 'فنلندا', flag: '🇫🇮' },
  US: { nameAr: 'أمريكا', flag: '🇺🇸' },
  GB: { nameAr: 'بريطانيا', flag: '🇬🇧' },
  FR: { nameAr: 'فرنسا', flag: '🇫🇷' },
  TR: { nameAr: 'تركيا', flag: '🇹🇷' },
  IR: { nameAr: 'إيران', flag: '🇮🇷' },
  RU: { nameAr: 'روسيا', flag: '🇷🇺' },
  SE: { nameAr: 'السويد', flag: '🇸🇪' },
  PL: { nameAr: 'بولندا', flag: '🇵🇱' },
  CH: { nameAr: 'سويسرا', flag: '🇨🇭' },
  AT: { nameAr: 'النمسا', flag: '🇦🇹' },
  ES: { nameAr: 'إسبانيا', flag: '🇪🇸' },
  IT: { nameAr: 'إيطاليا', flag: '🇮🇹' },
  CA: { nameAr: 'كندا', flag: '🇨🇦' },
  SG: { nameAr: 'سنغافورة', flag: '🇸🇬' },
  JP: { nameAr: 'اليابان', flag: '🇯🇵' },
  AE: { nameAr: 'الإمارات', flag: '🇦🇪' },
  SA: { nameAr: 'السعودية', flag: '🇸🇦' },
};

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
        const key = `${item.server}:${item.port}:${item.secret}`;
        const prev = byKey.get(key);
        const type = item.type || (String(item.secret).toLowerCase().startsWith('ee') ? 'faketls' : 'classic');
        const next = {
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
  list.sort((a, b) => b.score - a.score);

  if (Array.isArray(CONFIG.preferredCountries) && CONFIG.preferredCountries.length > 0) {
    const pref = new Set(CONFIG.preferredCountries.map((c) => c.toUpperCase()));
    list.sort((a, b) => (pref.has(b.country) ? 1 : 0) - (pref.has(a.country) ? 1 : 0));
  }

  const chosen = list.slice(0, Math.max(1, Math.min(20, CONFIG.proxiesPerPost || 6)));
  if (chosen.length === 0) {
    throw new Error('No proxies fetched from feeds.');
  }

  const now = new Date();
  const dateStr = new Intl.DateTimeFormat('ar-IQ', {
    timeZone: CONFIG.timezone,
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(now);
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
    const c = COUNTRY_AR[p.country] || { nameAr: p.country || 'دولي', flag: '🌐' };
    const params = new URLSearchParams({ server: p.server, port: String(p.port), secret: p.secret });
    const link = 'https://t.me/proxy?' + params.toString();
    return replaceTokens(CONFIG.templateItem, {
      ...globalTokens,
      '{index}': String(idx + 1),
      '{flag}': c.flag,
      '{country}': esc(c.nameAr),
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
      const c = COUNTRY_AR[p.country] || { nameAr: p.country || 'دولي', flag: '🌐' };
      const params = new URLSearchParams({ server: p.server, port: String(p.port), secret: p.secret });
      const label = replaceTokens(CONFIG.inlineButtonLabel, {
        '{index}': String(idx + 1),
        '{flag}': c.flag,
        '{country}': c.nameAr,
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
  console.log(`Published ${chosen.length} proxies (message_id=${payload.result.message_id}).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
