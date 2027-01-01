import React, { useMemo, useState } from 'react';
import {
  Activity,
  Check,
  Copy,
  ExternalLink,
  EyeOff,
  Pin,
  Search,
  Send,
} from 'lucide-react';
import {
  NavSection,
  ProxyItem,
  PublicConfig,
} from '../types';
import {
  getCountryInfo,
  getProtocolLabel,
  selectProxiesForPublish,
} from '../lib/template';

interface OverviewViewProps {
  config: PublicConfig;
  proxies: ProxyItem[];
  lastFetchedAt: string | null;
  nextScheduledLocalLabel: string | null;
  loading: boolean;
  probingIds: Set<string>;
  onProbe: (id: string) => void;
  onTogglePin: (proxy: ProxyItem) => void;
  onToggleExclude: (proxy: ProxyItem) => void;
  onNavigate: (section: NavSection) => void;
  onCopy: (text: string, label: string) => void;
}

type TableFilter = 'all' | 'queued' | 'faketls' | 'pinned' | 'tgscope';

export const OverviewView: React.FC<OverviewViewProps> = ({
  config,
  proxies,
  lastFetchedAt,
  nextScheduledLocalLabel,
  loading,
  probingIds,
  onProbe,
  onTogglePin,
  onToggleExclude,
  onNavigate,
  onCopy,
}) => {
  const [filter, setFilter] = useState<TableFilter>('all');
  const [query, setQuery] = useState('');

  const queuedIds = useMemo(() => {
    const chosen = selectProxiesForPublish(proxies, config);
    return new Set(chosen.map((p) => p.id));
  }, [proxies, config]);

  const stats = useMemo(() => {
    const fakeTlsCount = proxies.filter((p) => p.type === 'faketls').length;
    const avgPingList = proxies
      .map((p) => p.livePingMs ?? p.rttMs)
      .filter((n): n is number => typeof n === 'number' && Number.isFinite(n));
    const avgPing =
      avgPingList.length > 0
        ? Math.round(avgPingList.reduce((a, b) => a + b, 0) / avgPingList.length)
        : null;
    return {
      total: proxies.length,
      fakeTlsCount,
      queuedCount: queuedIds.size,
      avgPing,
    };
  }, [proxies, queuedIds]);

  const filteredProxies = useMemo(() => {
    const q = query.trim().toLowerCase();
    return proxies.filter((p) => {
      if (filter === 'queued' && !queuedIds.has(p.id)) return false;
      if (filter === 'faketls' && p.type !== 'faketls') return false;
      if (filter === 'pinned' && !p.pinned) return false;
      if (
        filter === 'tgscope' &&
        p.source !== 'tgscope-direct' &&
        p.source !== 'tgscope-import'
      ) {
        return false;
      }
      if (!q) return true;
      const country = getCountryInfo(p.country);
      return (
        p.server.toLowerCase().includes(q) ||
        String(p.port).includes(q) ||
        country.nameAr.toLowerCase().includes(q) ||
        p.country.toLowerCase().includes(q) ||
        p.type.toLowerCase().includes(q)
      );
    });
  }, [proxies, filter, query, queuedIds]);

  const isConnected = config.botTokenConfigured && Boolean(config.channelId);

  const formatLastUpdated = (iso: string | null) => {
    if (!iso) return 'لم يُحدَّث بعد';
    try {
      return new Intl.DateTimeFormat('ar-IQ', {
        hour: '2-digit',
        minute: '2-digit',
        day: 'numeric',
        month: 'short',
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  };

  return (
    <div className="space-y-6">
      {/* Compact Onboarding Banner when Bot/Channel is not yet linked */}
      {!isConnected && (
        <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900">
          <div className="max-w-2xl">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              خطوتان فقط لتفعيل النشر اليومي التلقائي
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              اربط بوت تلكرام الخاص بك وحدد معرف قناتك لتبدأ الجدولة اليومية فوراً. وللعمل المجاني
              الدائم بدون فتح التطبيق، يمكنك تصدير سير عمل GitHub Actions الجاهز بنقرة واحدة.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate('connection')}
              className="inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-sky-700"
            >
              <Send className="h-4 w-4 -rotate-45" />
              <span>ربط القناة الآن</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('automation')}
              className="inline-flex min-h-[40px] items-center whitespace-nowrap rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              التشغيل 24/7
            </button>
          </div>
        </div>
      )}

      {/* 4-Column Summary Strip (Single Elevation, Hairline Dividers) */}
      <div className="grid grid-cols-2 divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white sm:grid-cols-4 sm:divide-x sm:divide-x-reverse sm:divide-y-0 dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
        <div className="p-4 sm:p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            البروكسيات الجاهزة
          </div>
          <div className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums dark:text-slate-100">
            {loading && stats.total === 0 ? '—' : stats.total}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            آخر تحديث: {formatLastUpdated(lastFetchedAt)}
          </div>
        </div>

        <div className="p-4 sm:p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            مؤهلة للنشر القادم
          </div>
          <div className="mt-1.5 font-mono text-2xl font-semibold text-sky-700 tabular-nums dark:text-sky-400">
            {stats.queuedCount}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            من أصل {config.proxiesPerPost} مطلوبة بكل منشور
          </div>
        </div>

        <div className="p-4 sm:p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            بروكسيات FakeTLS
          </div>
          <div className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums dark:text-slate-100">
            {loading && stats.total === 0 ? '—' : stats.fakeTlsCount}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            الأفضل لتجاوز قيود الشبكات
          </div>
        </div>

        <div className="p-4 sm:p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {config.autoPublishEnabled ? 'الموعد التلقائي القادم' : 'جدولة GitHub اليومية'}
          </div>
          <div className="mt-1.5 truncate text-base font-semibold text-slate-900 dark:text-slate-100">
            {config.autoPublishEnabled && nextScheduledLocalLabel
              ? nextScheduledLocalLabel
              : '9 ص · 3 م · 9 م'}
          </div>
          <div className="mt-1 text-xs text-slate-500 tabular-nums dark:text-slate-400">
            {config.autoPublishEnabled
              ? stats.avgPing !== null
                ? `متوسط البنك: ${stats.avgPing}ms`
                : 'بانتظار الفحص'
              : 'توقيت بغداد · عبر GitHub Actions'}
          </div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/70 p-1 dark:bg-slate-800/80">
          {(
            [
              { id: 'all', label: 'الكل' },
              { id: 'queued', label: `مختارة للنشر (${stats.queuedCount})` },
              { id: 'faketls', label: 'FakeTLS' },
              { id: 'pinned', label: 'مثبتة' },
              { id: 'tgscope', label: 'tgscope.io' },
            ] as Array<{ id: TableFilter; label: string }>
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`min-h-[34px] whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors shrink-0 ${
                filter === tab.id
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="بحث بالخادم، المنفذ أو الدولة..."
            className="min-h-[40px] w-full rounded-lg border border-slate-200 bg-white pr-9 pl-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>
      </div>

      {/* High-Density Ranked Proxy Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        {loading && proxies.length === 0 ? (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="flex items-center justify-between gap-4 px-4 py-3.5">
                <div className="h-4 w-48 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-4 w-24 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-4 w-20 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
              </div>
            ))}
          </div>
        ) : filteredProxies.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
              لا توجد بروكسيات مطابقة للفلتر الحالي
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {filter === 'tgscope'
                ? 'يمكنك لصق روابط tgscope.io مباشرة من صفحة المصادر والاستيراد.'
                : 'جرّب تغيير البحث أو اضغط تحديث البروكسيات لجلب أحدث قائمة.'}
            </p>
            {filter === 'tgscope' && (
              <button
                type="button"
                onClick={() => onNavigate('sources')}
                className="mt-4 inline-flex min-h-[40px] items-center rounded-lg bg-sky-600 px-4 py-2 text-xs font-medium text-white hover:bg-sky-700"
              >
                فتح الاستيراد من tgscope.io
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-right text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
                  <th className="px-4 py-3 font-medium">#</th>
                  <th className="px-4 py-3 font-medium">الخادم والمنفذ</th>
                  <th className="px-4 py-3 font-medium">الموقع والبروتوكول</th>
                  <th className="px-4 py-3 font-medium">البنك</th>
                  <th className="px-4 py-3 font-medium">الاستقرار</th>
                  <th className="px-4 py-3 font-medium">التقييم</th>
                  <th className="px-4 py-3 text-left font-medium">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {filteredProxies.slice(0, 80).map((proxy, idx) => {
                  const country = getCountryInfo(proxy.country);
                  const ping = proxy.livePingMs ?? proxy.rttMs;
                  const isQueued = queuedIds.has(proxy.id);
                  const isProbing = probingIds.has(proxy.id);
                  const uptimePct =
                    proxy.uptime !== null ? `${Math.round(proxy.uptime * 100)}%` : '—';

                  const pingColor =
                    proxy.liveReachable === false
                      ? 'text-red-600 dark:text-red-400'
                      : ping !== null && ping <= 120
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : ping !== null && ping <= 260
                          ? 'text-amber-700 dark:text-amber-400'
                          : 'text-slate-600 dark:text-slate-400';

                  return (
                    <tr
                      key={proxy.id}
                      className={`transition-colors hover:bg-slate-50/90 dark:hover:bg-slate-800/40 ${
                        proxy.excluded ? 'opacity-45' : ''
                      }`}
                    >
                      <td className="px-4 py-3 font-mono text-xs text-slate-400 tabular-nums">
                        {idx + 1}
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span
                            dir="ltr"
                            className="font-mono text-[13px] font-medium text-slate-900 dark:text-slate-100"
                          >
                            {proxy.server}:{proxy.port}
                          </span>
                          {proxy.pinned && (
                            <span className="text-[11px] font-medium text-sky-600 dark:text-sky-400">
                              مثبت
                            </span>
                          )}
                          {isQueued && !proxy.excluded && (
                            <span
                              className="inline-flex items-center gap-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400"
                              title="مُدرج في المنشور القادم"
                            >
                              <Check className="h-3 w-3" />
                              مختار
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5 text-[11.5px] text-slate-500 dark:text-slate-400">
                          <span>
                            {proxy.source === 'tgscope-import' ||
                            proxy.source === 'tgscope-direct'
                              ? 'tgscope.io'
                              : proxy.source === 'manual-import'
                                ? 'استيراد يدوي'
                                : proxy.source === 'aliilapro'
                                  ? 'ALIILAPRO'
                                  : 'مفحوص تلقائياً'}
                          </span>
                          {proxy.lastPublishedAt && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>نُشر سابقاً</span>
                            </>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-3 text-xs text-slate-700 dark:text-slate-300">
                        <div className="flex items-center gap-1.5">
                          <span>{country.flag}</span>
                          <span>{country.nameAr}</span>
                          <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                            ·
                          </span>
                          <span className="text-slate-500 dark:text-slate-400">
                            {getProtocolLabel(proxy.type)}
                          </span>
                        </div>
                      </td>

                      <td className={`px-4 py-3 font-mono text-xs font-medium tabular-nums ${pingColor}`}>
                        {proxy.liveReachable === false
                          ? 'غير متصل'
                          : ping !== null
                            ? `${ping} ms`
                            : '—'}
                      </td>

                      <td className="px-4 py-3 font-mono text-xs text-slate-600 tabular-nums dark:text-slate-400">
                        {uptimePct}
                        {proxy.checks > 0 && (
                          <span className="mr-1.5 text-[11px] text-slate-400">
                            ({proxy.checks})
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                        {proxy.score.toFixed(1)}
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => onProbe(proxy.id)}
                            disabled={isProbing}
                            title="فحص سرعة الاتصال TCP مباشرة"
                            className="flex h-8 w-8 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-sky-700 disabled:opacity-40 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-sky-400"
                          >
                            <Activity className={`h-3.5 w-3.5 ${isProbing ? 'animate-pulse' : ''}`} />
                          </button>

                          <button
                            type="button"
                            onClick={() => onTogglePin(proxy)}
                            title={proxy.pinned ? 'إلغاء التثبيت' : 'تثبيت في أعلى المنشور'}
                            className={`flex h-8 w-8 items-center justify-center rounded-md transition-colors ${
                              proxy.pinned
                                ? 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-400'
                                : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800'
                            }`}
                          >
                            <Pin className="h-3.5 w-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => onToggleExclude(proxy)}
                            title={proxy.excluded ? 'إعادة تضمين' : 'استبعاد من النشر'}
                            className={`flex h-8 w-8 items-center justify-center rounded-md transition-colors ${
                              proxy.excluded
                                ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400'
                                : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800'
                            }`}
                          >
                            <EyeOff className="h-3.5 w-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => onCopy(proxy.tmeUrl, 'تم نسخ رابط البروكسي')}
                            title="نسخ رابط t.me/proxy"
                            className="flex h-8 w-8 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>

                          <a
                            href={proxy.tmeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="فتح في تلكرام"
                            className="flex h-8 w-8 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-sky-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-sky-400"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {filteredProxies.length > 80 && (
              <div className="border-t border-slate-100 px-4 py-2.5 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                يتم عرض أفضل 80 بروكسي من أصل {filteredProxies.length}. استخدم البحث للتصفية.
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
