import { AppConfig, ProxyItem, ProxyProtocol } from '../types';

export interface CountryInfo {
  code: string;
  nameAr: string;
  flag: string;
}

const COUNTRY_MAP: Record<string, { nameAr: string; flag: string }> = {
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
  BH: { nameAr: 'البحرين', flag: '🇧🇭' },
  KW: { nameAr: 'الكويت', flag: '🇰🇼' },
  CZ: { nameAr: 'التشيك', flag: '🇨🇿' },
  EE: { nameAr: 'إستونيا', flag: '🇪🇪' },
  LV: { nameAr: 'لاتفيا', flag: '🇱🇻' },
  LT: { nameAr: 'ليتوانيا', flag: '🇱🇹' },
  RO: { nameAr: 'رومانيا', flag: '🇷🇴' },
  BG: { nameAr: 'بلغاريا', flag: '🇧🇬' },
  UA: { nameAr: 'أوكرانيا', flag: '🇺🇦' },
  KZ: { nameAr: 'كازاخستان', flag: '🇰🇿' },
  AU: { nameAr: 'أستراليا', flag: '🇦🇺' },
  BR: { nameAr: 'البرازيل', flag: '🇧🇷' },
  IN: { nameAr: 'الهند', flag: '🇮🇳' },
  KR: { nameAr: 'كوريا', flag: '🇰🇷' },
  HK: { nameAr: 'هونغ كونغ', flag: '🇭🇰' },
  NO: { nameAr: 'النرويج', flag: '🇳🇴' },
  DK: { nameAr: 'الدنمارك', flag: '🇩🇰' },
  BE: { nameAr: 'بلجيكا', flag: '🇧🇪' },
  IE: { nameAr: 'أيرلندا', flag: '🇮🇪' },
  PT: { nameAr: 'البرتغال', flag: '🇵🇹' },
  GR: { nameAr: 'اليونان', flag: '🇬🇷' },
  HU: { nameAr: 'المجر', flag: '🇭🇺' },
  SK: { nameAr: 'سلوفاكيا', flag: '🇸🇰' },
  SI: { nameAr: 'سلوفينيا', flag: '🇸🇮' },
  AM: { nameAr: 'أرمينيا', flag: '🇦🇲' },
  GE: { nameAr: 'جورجيا', flag: '🇬🇪' },
  AZ: { nameAr: 'أذربيجان', flag: '🇦🇿' },
  CY: { nameAr: 'قبرص', flag: '🇨🇾' },
  MD: { nameAr: 'مولدوفا', flag: '🇲🇩' },
  RS: { nameAr: 'صربيا', flag: '🇷🇸' },
  HR: { nameAr: 'كرواتيا', flag: '🇭🇷' },
};

export function getCountryInfo(code: string | null | undefined): CountryInfo {
  const normalized = (code || '').toUpperCase().trim();
  const match = COUNTRY_MAP[normalized];
  if (match) {
    return { code: normalized, ...match };
  }
  return {
    code: normalized || 'XX',
    nameAr: normalized || 'دولي',
    flag: '🌐',
  };
}

export function getProtocolLabel(type: ProxyProtocol): string {
  switch (type) {
    case 'faketls':
      return 'FakeTLS';
    case 'secure':
      return 'مشفر (dd)';
    default:
      return 'كلاسيكي';
  }
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildProxyUrls(server: string, port: number, secret: string): {
  tgUrl: string;
  tmeUrl: string;
} {
  const params = new URLSearchParams({
    server,
    port: String(port),
    secret,
  });
  return {
    tgUrl: `tg://proxy?${params.toString()}`,
    tmeUrl: `https://t.me/proxy?${params.toString()}`,
  };
}

export interface TemplatePreset {
  id: string;
  name: string;
  description: string;
  header: string;
  item: string;
  footer: string;
  buttonLabel: string;
  includeButtons: boolean;
  columns: 1 | 2;
}

export const TEMPLATE_PRESETS: TemplatePreset[] = [
  {
    id: 'iraq-proxy-custom',
    name: 'بروكسي العراق (قالبك المخصص)',
    description: 'القالب المخصص لقناة @IraqProxyy بدون اسم دولة أو علم — أفضل بروكسي يومي غير مكرر.',
    header:
      '<b>🇮🇶 بروكسي العراق | IRAQ PROXY</b>\nالتحديث: {date} · الساعة {time}\nمتوافق بعناية مع شبكات العراق.\n\n⚡ بروكسي تلغرام جديد لهذا اليوم\n🚀 سيرفر MTProto\n📡 يساعد على تحسين الاتصال بالتلغرام\n🔄 يتم تحديث البروكسيات يومياً',
    item:
      '🔗 <b>رابط البروكسي</b> (<code>{ping} ms</code>)\n<a href="{link}">اضغط هنا للاتصال بالبروكسي</a>',
    footer:
      'جرّبه وشاركنه ويانه إذا اشتغل عندك ❤️\n\n\u2066@IraqProxyy\u2069\n{tag}',
    buttonLabel: '🔗 اتصال مباشر · {ping}ms',
    includeButtons: true,
    columns: 1,
  },
  {
    id: 'iraq-daily-clean',
    name: 'العراق اليومي — أنيق',
    description: 'قالب واضح ومرتب بأزرار اتصال مباشرة وتفاصيل السرعة والثبات.',
    header: '<b>أفضل بروكسيات تلكرام اليومية</b>\nالتحديث: {date} · الساعة {time}\nمختارة بعناية للتوافق مع شبكات العراق.',
    item: '<b>{index}.</b> {flag} <b>{country}</b> · <code>{ping} ms</code> · {type}\nالاستقرار: {uptime}% · <a href="{link}">اضغط للاتصال المباشر</a>',
    footer: 'تم النشر تلقائياً · {count} بروكسي مفحوص\n{tag}\n{channel}',
    buttonLabel: 'بروكسي {index} · {flag} {ping}ms',
    includeButtons: true,
    columns: 2,
  },
  {
    id: 'minimal-fast',
    name: 'مختصر وسريع',
    description: 'رسالة قصيرة تركز على الأزرار فقط دون إطالة في النص.',
    header: '<b>بروكسيات سريعة · {date}</b>\nاختر أحد الأزرار بالأسفل للاتصال فوراً:',
    item: '{index}. {flag} {country} — <code>{ping} ms</code>',
    footer: 'تحديث يومي الساعة {time}\n{channel}',
    buttonLabel: 'اتصال #{index} · {country} ({ping}ms)',
    includeButtons: true,
    columns: 2,
  },
  {
    id: 'detailed-tech',
    name: 'تقني مفصل',
    description: 'يعرض السيرفر والمنفذ ونسبة الثبات وعدد الفحوصات.',
    header: '<b>قائمة بروكسيات MTProto المفحوصة</b>\nالتاريخ: {date} · الساعة {time}\nالعدد: {count} بروكسيات مصنفة حسب الأداء',
    item: '<b>#{index} {flag} {country}</b> ({type})\nالخادم: <code>{server}:{port}</code>\nالبنك: <code>{ping} ms</code> · الثبات: {uptime}% · الفحوصات: {checks}\n<a href="{link}">تفعيل البروكسي</a>',
    footer: 'إذا بطأ أحد البروكسيات جرّب التالي في القائمة.\n{tag}\n{channel}',
    buttonLabel: 'تفعيل #{index} ({ping}ms)',
    includeButtons: true,
    columns: 1,
  },
];

export const TEMPLATE_VARIABLES: Array<{ token: string; label: string }> = [
  { token: '{date}', label: 'التاريخ' },
  { token: '{time}', label: 'الوقت' },
  { token: '{count}', label: 'العدد' },
  { token: '{channel}', label: 'القناة' },
  { token: '{tag}', label: 'الوسم' },
  { token: '{index}', label: 'الترتيب' },
  { token: '{flag}', label: 'العلم' },
  { token: '{country}', label: 'الدولة' },
  { token: '{ping}', label: 'البنك (ms)' },
  { token: '{uptime}', label: 'الثبات %' },
  { token: '{type}', label: 'البروتوكول' },
  { token: '{checks}', label: 'عدد الفحوصات' },
  { token: '{server}', label: 'الخادم' },
  { token: '{port}', label: 'المنفذ' },
  { token: '{link}', label: 'رابط البروكسي' },
];

export function formatDateTimeInTz(date: Date, timezone: string): {
  dateStr: string;
  timeStr: string;
  hhmm: string;
  dayKey: string;
} {
  let safeTz = timezone || 'Asia/Baghdad';
  try {
    Intl.DateTimeFormat('en-US', { timeZone: safeTz });
  } catch {
    safeTz = 'Asia/Baghdad';
  }

  const dateParts = new Intl.DateTimeFormat('en-US', {
    timeZone: safeTz,
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
  }).formatToParts(date);
  const dYear = dateParts.find((p) => p.type === 'year')?.value || '2027';
  const dMonth = dateParts.find((p) => p.type === 'month')?.value || '1';
  const dDay = dateParts.find((p) => p.type === 'day')?.value || '1';
  const dateStr = `\u2066${dYear}/${dMonth}/${dDay}\u2069`;

  const timeParts = new Intl.DateTimeFormat('en-GB', {
    timeZone: safeTz,
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).formatToParts(date);
  const rawHour = timeParts.find((p) => p.type === 'hour')?.value || '12';
  const rawMin = timeParts.find((p) => p.type === 'minute')?.value || '00';
  const dayPeriod = (timeParts.find((p) => p.type === 'dayPeriod')?.value || '').toLowerCase();
  const timeStr = `${rawHour}:${rawMin} ${dayPeriod.startsWith('p') ? 'م' : 'ص'}`;

  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: safeTz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);

  const getPart = (t: string) => parts.find((p) => p.type === t)?.value || '00';
  const hh = getPart('hour') === '24' ? '00' : getPart('hour');
  const mm = getPart('minute');
  const yyyy = getPart('year');
  const mo = getPart('month');
  const dd = getPart('day');

  return {
    dateStr,
    timeStr,
    hhmm: `${hh}:${mm}`,
    dayKey: `${yyyy}-${mo}-${dd}`,
  };
}

export interface RenderedInlineButton {
  text: string;
  url: string;
}

export interface RenderedTelegramPost {
  text: string;
  inlineKeyboard: RenderedInlineButton[][];
}

function replaceAllTokens(template: string, tokens: Record<string, string>): string {
  let out = template;
  for (const [key, val] of Object.entries(tokens)) {
    out = out.split(key).join(val);
  }
  return out;
}

export function renderTelegramPost(
  config: Pick<
    AppConfig,
    | 'templateHeader'
    | 'templateItem'
    | 'templateFooter'
    | 'inlineButtonLabel'
    | 'inlineButtonColumns'
    | 'includeInlineButtons'
    | 'channelUsername'
    | 'channelId'
    | 'customTag'
    | 'timezone'
  >,
  proxies: ProxyItem[],
  now: Date = new Date()
): RenderedTelegramPost {
  const { dateStr, timeStr } = formatDateTimeInTz(now, config.timezone);
  const channelHandle = config.channelUsername
    ? config.channelUsername.startsWith('@')
      ? config.channelUsername
      : `@${config.channelUsername}`
    : config.channelId?.startsWith('@')
      ? config.channelId
      : '';

  const globalTokens: Record<string, string> = {
    '{date}': escapeHtml(dateStr),
    '{time}': escapeHtml(timeStr),
    '{count}': String(proxies.length),
    '{channel}': channelHandle ? `\u2066${escapeHtml(channelHandle)}\u2069` : '',
    '{tag}': escapeHtml(config.customTag || ''),
  };

  const header = replaceAllTokens(config.templateHeader || '', globalTokens).trim();
  const footer = replaceAllTokens(config.templateFooter || '', globalTokens).trim();

  const itemBlocks = proxies.map((p, idx) => {
    const info = getCountryInfo(p.country);
    const ping = p.livePingMs ?? p.rttMs;
    const uptimePct = p.uptime !== null ? String(Math.round(p.uptime * 100)) : '—';
    const itemTokens: Record<string, string> = {
      ...globalTokens,
      '{index}': String(idx + 1),
      '{flag}': info.flag,
      '{country}': escapeHtml(info.nameAr),
      '{ping}': ping !== null && ping !== undefined ? String(Math.round(ping)) : '—',
      '{uptime}': uptimePct,
      '{type}': escapeHtml(getProtocolLabel(p.type)),
      '{checks}': String(p.checks || 0),
      '{server}': escapeHtml(p.server),
      '{port}': String(p.port),
      '{link}': escapeHtml(p.tmeUrl),
    };
    return replaceAllTokens(config.templateItem || '', itemTokens).trim();
  });

  const sections = [header, itemBlocks.join('\n\n'), footer].filter(Boolean);
  const text = sections.join('\n\n').slice(0, 4090);

  const inlineKeyboard: RenderedInlineButton[][] = [];
  if (config.includeInlineButtons && proxies.length > 0) {
    const cols = config.inlineButtonColumns === 1 ? 1 : 2;
    let currentRow: RenderedInlineButton[] = [];
    proxies.forEach((p, idx) => {
      const info = getCountryInfo(p.country);
      const ping = p.livePingMs ?? p.rttMs;
      const btnText = replaceAllTokens(
        config.inlineButtonLabel || '🔗 اتصال مباشر · {ping}ms',
        {
          '{index}': String(idx + 1),
          '{flag}': info.flag,
          '{country}': info.nameAr,
          '{ping}': ping !== null && ping !== undefined ? String(Math.round(ping)) : '—',
          '{type}': getProtocolLabel(p.type),
          '{port}': String(p.port),
        }
      ).slice(0, 60);

      currentRow.push({
        text: btnText,
        url: p.tmeUrl,
      });

      if (currentRow.length >= cols) {
        inlineKeyboard.push(currentRow);
        currentRow = [];
      }
    });
    if (currentRow.length > 0) {
      inlineKeyboard.push(currentRow);
    }
  }

  return { text, inlineKeyboard };
}

export function selectProxiesForPublish(
  proxies: ProxyItem[],
  config: Pick<
    AppConfig,
    'filterPreset' | 'proxiesPerPost' | 'preferredCountries' | 'avoidRecentlyPublished'
  >
): ProxyItem[] {
  let pool = proxies.filter((p) => !p.excluded);

  const pinned = pool.filter((p) => p.pinned);
  let rest = pool.filter((p) => !p.pinned);

  if (config.filterPreset === 'faketls') {
    rest = rest.filter((p) => p.type === 'faketls');
  } else if (config.filterPreset === 'fast') {
    rest = [...rest].sort((a, b) => {
      const pa = a.livePingMs ?? a.rttMs ?? 9999;
      const pb = b.livePingMs ?? b.rttMs ?? 9999;
      return pa - pb;
    });
  } else if (config.filterPreset === 'stable') {
    rest = [...rest].sort((a, b) => {
      const ua = a.uptime ?? 0;
      const ub = b.uptime ?? 0;
      if (ub !== ua) return ub - ua;
      return b.checks - a.checks;
    });
  } else if (config.filterPreset === 'resilient') {
    rest = [...rest].sort((a, b) => {
      const fa = a.type === 'faketls' ? 1 : 0;
      const fb = b.type === 'faketls' ? 1 : 0;
      if (fb !== fa) return fb - fa;
      return b.score - a.score;
    });
  } else {
    rest = [...rest].sort((a, b) => b.score - a.score);
  }

  if (config.preferredCountries.length > 0) {
    const prefSet = new Set(config.preferredCountries.map((c) => c.toUpperCase()));
    rest = [...rest].sort((a, b) => {
      const ap = prefSet.has(a.country.toUpperCase()) ? 1 : 0;
      const bp = prefSet.has(b.country.toUpperCase()) ? 1 : 0;
      if (bp !== ap) return bp - ap;
      return 0;
    });
  }

  if (config.avoidRecentlyPublished) {
    const dayAgo = Date.now() - 24 * 60 * 60 * 1000;
    const fresh = rest.filter((p) => !p.lastPublishedAt || Date.parse(p.lastPublishedAt) < dayAgo);
    const old = rest.filter((p) => p.lastPublishedAt && Date.parse(p.lastPublishedAt) >= dayAgo);
    rest = [...fresh, ...old];
  }

  const limit = Math.max(1, Math.min(20, config.proxiesPerPost || 5));
  return [...pinned, ...rest].slice(0, limit);
}

/**
 * Generates UTC cron expressions matching configured HH:mm times in Asia/Baghdad (UTC+3)
 * or falls back cleanly to standard offset conversion.
 */
function localTimeToUtcCron(hhmm: string, timezone: string): string {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return '0 6 * * *';

  // Estimate offset for the target timezone using current UTC instant
  const now = new Date();
  const safeTz = (() => {
    try {
      Intl.DateTimeFormat('en-US', { timeZone: timezone });
      return timezone;
    } catch {
      return 'Asia/Baghdad';
    }
  })();

  const localParts = new Intl.DateTimeFormat('en-GB', {
    timeZone: safeTz,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(now);
  const localH = Number(localParts.find((p) => p.type === 'hour')?.value ?? '0') % 24;
  const localM = Number(localParts.find((p) => p.type === 'minute')?.value ?? '0');

  const utcMinutes = now.getUTCHours() * 60 + now.getUTCMinutes();
  const localMinutes = localH * 60 + localM;
  let offsetMin = localMinutes - utcMinutes;
  if (offsetMin > 720) offsetMin -= 1440;
  if (offsetMin < -720) offsetMin += 1440;

  let targetUtcMin = (h * 60 + m - offsetMin) % 1440;
  if (targetUtcMin < 0) targetUtcMin += 1440;
  const utcH = Math.floor(targetUtcMin / 60);
  const utcM = targetUtcMin % 60;
  return `${utcM} ${utcH} * * *`;
}

export function generateGitHubWorkflowYaml(config: Pick<
  AppConfig,
  'scheduleTimes' | 'timezone'
>): string {
  const times = config.scheduleTimes.length > 0 ? config.scheduleTimes : ['09:00'];
  const cronLines = times.map((t) => `    - cron: '${localTimeToUtcCron(t, config.timezone)}'  # ${t} (${config.timezone})`).join('\n');

  return `name: Daily Telegram Proxies Publisher

on:
  schedule:
${cronLines}
  workflow_dispatch:

permissions:
  contents: write

jobs:
  publish:
    runs-on: ubuntu-22.04
    timeout-minutes: 5
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Setup Node.js 22
        uses: actions/setup-node@v4
        with:
          node-version: '22'

      - name: Fetch, rank, deduplicate & publish best proxy
        env:
          TELEGRAM_BOT_TOKEN: \${{ secrets.TELEGRAM_BOT_TOKEN }}
          TELEGRAM_CHANNEL_ID: \${{ secrets.TELEGRAM_CHANNEL_ID }}
        run: node scripts/publish.mjs

      - name: Save published history to prevent duplicates
        run: |
          if [ -f published-state.json ]; then
            git config user.name "github-actions[bot]"
            git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
            git add published-state.json
            if ! git diff --cached --quiet; then
              git commit -m "chore: record published proxy [skip ci]"
              git push
            fi
          fi
`;
}

export function generateStandalonePublishScript(config: AppConfig): string {
  const safeConfig = {
    timezone: config.timezone || 'Asia/Baghdad',
    proxiesPerPost: config.proxiesPerPost,
    filterPreset: config.filterPreset,
    preferredCountries: config.preferredCountries,
    disableWebPreview: config.disableWebPreview,
    includeInlineButtons: config.includeInlineButtons,
    inlineButtonColumns: config.inlineButtonColumns,
    inlineButtonLabel: config.inlineButtonLabel,
    templateHeader: config.templateHeader,
    templateItem: config.templateItem,
    templateFooter: config.templateFooter,
    customTag: config.customTag,
    channelLabel: config.channelUsername || '',
  };

  return `// scripts/publish.mjs
// Free 24/7 Telegram MTProto proxy publisher (Node.js 20+, zero dependencies)
// Secrets are read strictly from environment variables (GitHub Actions Secrets).

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const CHANNEL_ID = process.env.TELEGRAM_CHANNEL_ID;

if (!BOT_TOKEN || !CHANNEL_ID) {
  console.error('Missing TELEGRAM_BOT_TOKEN or TELEGRAM_CHANNEL_ID environment variables.');
  process.exit(1);
}

const CONFIG = ${JSON.stringify(safeConfig, null, 2)};

const FEED_URLS = [
  'https://raw.githubusercontent.com/0xRadikal/Free-Telegram-Proxy/main/faketls/proxies.json',
  'https://raw.githubusercontent.com/0xRadikal/Free-Telegram-Proxy/main/fast/proxies.json',
  'https://raw.githubusercontent.com/0xRadikal/Free-Telegram-Proxy/main/resilient/proxies.json',
  'https://raw.githubusercontent.com/0xRadikal/Free-Telegram-Proxy/main/stable/proxies.json',
];

const COUNTRY_AR = ${JSON.stringify(COUNTRY_MAP, null, 2)};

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
        const key = \`\${item.server}:\${item.port}:\${item.secret}\`;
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
  if (CONFIG.filterPreset === 'faketls') list = list.filter((p) => p.type === 'faketls');
  if (CONFIG.filterPreset === 'fast') list.sort((a, b) => (a.rtt_ms ?? 9999) - (b.rtt_ms ?? 9999));
  else if (CONFIG.filterPreset === 'stable') list.sort((a, b) => (b.uptime ?? 0) - (a.uptime ?? 0) || b.checks - a.checks);
  else list.sort((a, b) => b.score - a.score);

  if (Array.isArray(CONFIG.preferredCountries) && CONFIG.preferredCountries.length > 0) {
    const pref = new Set(CONFIG.preferredCountries.map((c) => c.toUpperCase()));
    list.sort((a, b) => (pref.has(b.country) ? 1 : 0) - (pref.has(a.country) ? 1 : 0));
  }

  const chosen = list.slice(0, Math.max(1, Math.min(20, CONFIG.proxiesPerPost || 5)));
  if (chosen.length === 0) {
    throw new Error('No proxies fetched from feeds.');
  }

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
  const dateStr = \`\u2066\${dYear}/\${dMonth}/\${dDay}\u2069\`;
  const timeStr = new Intl.DateTimeFormat('en-GB', {
    timeZone: CONFIG.timezone,
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(now);

  const channelHandle = CONFIG.channelLabel
    ? (CONFIG.channelLabel.startsWith('@') ? CONFIG.channelLabel : '@' + CONFIG.channelLabel)
    : (CHANNEL_ID.startsWith('@') ? CHANNEL_ID : '');

  const globalTokens = {
    '{date}': esc(dateStr),
    '{time}': esc(timeStr),
    '{count}': String(chosen.length),
    '{channel}': esc(channelHandle),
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
    blocks.join('\\n\\n'),
    replaceTokens(CONFIG.templateFooter, globalTokens).trim(),
  ].filter(Boolean).join('\\n\\n').slice(0, 4090);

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
      if (row.length >= cols) { inline_keyboard.push(row); row = []; }
    });
    if (row.length > 0) inline_keyboard.push(row);
  }

  const tgRes = await fetch(\`https://api.telegram.org/bot\${BOT_TOKEN}/sendMessage\`, {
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
  console.log(\`Published \${chosen.length} proxies (message_id=\${payload.result.message_id}).\`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
`;
}
