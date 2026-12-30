import React, { useState } from 'react';
import {
  CheckCircle2,
  Plus,
  Save,
  Send,
  Trash2,
  Unlink,
} from 'lucide-react';
import { FilterPreset, PublicConfig } from '../types';

interface ConnectionScheduleViewProps {
  config: PublicConfig;
  saving: boolean;
  connecting: boolean;
  testing: boolean;
  onConnect: (botToken: string, channelId: string) => Promise<void>;
  onDisconnect: () => Promise<void>;
  onTestPublish: () => Promise<void>;
  onSaveConfig: (patch: Partial<PublicConfig>) => Promise<void>;
  onOpenTemplate: () => void;
}

const FILTER_OPTIONS: Array<{ id: FilterPreset; label: string; desc: string }> = [
  {
    id: 'best-iraq',
    label: 'الأفضل للعراق (تلقائي)',
    desc: 'أولوية لـ FakeTLS ومنفذ 443 وأقل بنك وأعلى ثبات.',
  },
  {
    id: 'faketls',
    label: 'FakeTLS فقط',
    desc: 'أكثر البروتوكولات مقاومة للحجب والتقييد.',
  },
  {
    id: 'fast',
    label: 'الأسرع استجابة (RTT)',
    desc: 'ترتيب مباشر حسب أقل زمن استجابة بالمللي ثانية.',
  },
  {
    id: 'stable',
    label: 'الأكثر ثباتاً',
    desc: 'أعلى نسبة تشغيل وأكبر عدد فحوصات ناجحة.',
  },
  {
    id: 'resilient',
    label: 'الأكثر مرونة',
    desc: 'مناسبة للشبكات المتقلبة والاتصال الضعيف.',
  },
  {
    id: 'all',
    label: 'جميع البروكسيات',
    desc: 'بدون استبعاد أي نوع بروتوكول.',
  },
];

const COUNTRY_CHOICES = [
  { code: 'IQ', label: '🇮🇶 العراق' },
  { code: 'DE', label: '🇩🇪 ألمانيا' },
  { code: 'NL', label: '🇳🇱 هولندا' },
  { code: 'FI', label: '🇫🇮 فنلندا' },
  { code: 'TR', label: '🇹🇷 تركيا' },
  { code: 'US', label: '🇺🇸 أمريكا' },
  { code: 'GB', label: '🇬🇧 بريطانيا' },
  { code: 'SE', label: '🇸🇪 السويد' },
  { code: 'FR', label: '🇫🇷 فرنسا' },
  { code: 'IR', label: '🇮🇷 إيران' },
];

export const ConnectionScheduleView: React.FC<ConnectionScheduleViewProps> = ({
  config,
  saving,
  connecting,
  testing,
  onConnect,
  onDisconnect,
  onTestPublish,
  onSaveConfig,
  onOpenTemplate,
}) => {
  const [botToken, setBotToken] = useState('');
  const [channelId, setChannelId] = useState(config.channelId || '');

  const [autoPublishEnabled, setAutoPublishEnabled] = useState(config.autoPublishEnabled);
  const [timezone, setTimezone] = useState(config.timezone || 'Asia/Baghdad');
  const [scheduleTimes, setScheduleTimes] = useState<string[]>(
    config.scheduleTimes.length > 0 ? config.scheduleTimes : ['09:00']
  );
  const [newTime, setNewTime] = useState('15:00');
  const [proxiesPerPost, setProxiesPerPost] = useState(config.proxiesPerPost);
  const [filterPreset, setFilterPreset] = useState<FilterPreset>(config.filterPreset);
  const [preferredCountries, setPreferredCountries] = useState<string[]>(
    config.preferredCountries
  );
  const [avoidRecentlyPublished, setAvoidRecentlyPublished] = useState(
    config.avoidRecentlyPublished
  );

  const handleConnectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onConnect(botToken.trim(), channelId.trim());
    setBotToken('');
  };

  const addTimeSlot = () => {
    if (!newTime || scheduleTimes.includes(newTime) || scheduleTimes.length >= 6) return;
    setScheduleTimes((prev) => [...prev, newTime].sort());
  };

  const removeTimeSlot = (time: string) => {
    if (scheduleTimes.length <= 1) return;
    setScheduleTimes((prev) => prev.filter((t) => t !== time));
  };

  const toggleCountry = (code: string) => {
    setPreferredCountries((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  };

  const handleSaveSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSaveConfig({
      autoPublishEnabled,
      timezone,
      scheduleTimes,
      proxiesPerPost,
      filterPreset,
      preferredCountries,
      avoidRecentlyPublished,
    });
  };

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      {/* Telegram Bot & Channel Connection */}
      <div className="space-y-6 xl:col-span-5">
        <form
          onSubmit={handleConnectSubmit}
          className="space-y-5 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
        >
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              ربط بوت تلكرام والقناة
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              يُحفظ رمز البوت على الخادم فقط ولا يُعرض في المتصفح بعد التحقق. تأكد من إضافة البوت
              كمشرف (Admin) مع صلاحية نشر الرسائل داخل قناتك. لحفظ الربط بشكل دائم عند تحديث
              التطبيق أو إعادة تشغيل الخادم، أضف{' '}
              <span dir="ltr" className="font-mono text-slate-700 dark:text-slate-300">
                TELEGRAM_BOT_TOKEN
              </span>{' '}
              و{' '}
              <span dir="ltr" className="font-mono text-slate-700 dark:text-slate-300">
                TELEGRAM_CHANNEL_ID
              </span>{' '}
              في إعدادات الأسرار (Secrets).
            </p>
          </div>

          {config.botTokenConfigured && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200">
              <div className="flex items-center gap-2 font-semibold">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>البوت متصل وجاهز</span>
              </div>
              <div className="mt-1.5 space-y-0.5 text-[11.5px] opacity-90">
                <div>
                  البوت:{' '}
                  <span dir="ltr" className="font-mono">
                    @{config.botUsername || 'connected'}
                  </span>{' '}
                  · {config.botTokenMasked}
                </div>
                {config.channelId && (
                  <div>
                    القناة: {config.channelTitle || config.channelId}{' '}
                    <span dir="ltr" className="font-mono">
                      ({config.channelId})
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label
                htmlFor="bot-token"
                className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                رمز البوت (Bot Token من @BotFather)
              </label>
              <input
                id="bot-token"
                type="password"
                dir="ltr"
                value={botToken}
                onChange={(e) => setBotToken(e.target.value)}
                placeholder={
                  config.botTokenConfigured
                    ? 'اتركه فارغاً للإبقاء على الرمز الحالي'
                    : '123456789:AAH...'
                }
                autoComplete="off"
                className="min-h-[42px] w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="channel-id"
                className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                معرف القناة (عامة أو خاصة)
              </label>
              <input
                id="channel-id"
                type="text"
                dir="ltr"
                value={channelId}
                onChange={(e) => setChannelId(e.target.value)}
                placeholder="@your_channel أو -1001234567890"
                className="min-h-[42px] w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="submit"
              disabled={connecting}
              className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-sky-700 disabled:opacity-60"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>{connecting ? 'جارٍ التحقق...' : 'تحقق وحفظ الربط'}</span>
            </button>

            {config.botTokenConfigured && config.channelId && (
              <button
                type="button"
                onClick={onTestPublish}
                disabled={testing}
                className="inline-flex min-h-[42px] items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <Send className="h-4 w-4 -rotate-45" />
                <span>{testing ? 'جارٍ الإرسال...' : 'إرسال اختبار'}</span>
              </button>
            )}
          </div>

          {config.botTokenConfigured && !config.botTokenFromEnv && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 dark:border-slate-800">
              <button
                type="button"
                onClick={onOpenTemplate}
                className="text-xs font-medium text-sky-600 hover:text-sky-700 dark:text-sky-400"
              >
                تعديل شكل وقالب النص ←
              </button>
              <button
                type="button"
                onClick={onDisconnect}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-red-600 hover:text-red-700 dark:text-red-400"
              >
                <Unlink className="h-3.5 w-3.5" />
                <span>فصل البوت وحذف الرمز المحفوظ</span>
              </button>
            </div>
          )}
        </form>

        {/* Short Step-by-step BotFather Guide */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            كيف تحصل على البوت خلال دقيقة واحدة؟
          </h3>
          <ol className="mt-3 space-y-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            <li>1. افتح تلكرام وابحث عن <span dir="ltr" className="font-mono text-slate-900 dark:text-slate-200">@BotFather</span> ثم أرسل الأمر <span dir="ltr" className="font-mono text-slate-900 dark:text-slate-200">/newbot</span>.</li>
            <li>2. اختر اسماً ويوزر للبوت ثم انسخ الـ Token الذي يظهر لك.</li>
            <li>3. أضف البوت إلى قناتك كمشرف (Administrator) مع تفعيل صلاحية نشر الرسائل.</li>
            <li>4. الصق الرمز ومعرف قناتك بالأعلى واضغط تحقق وحفظ الربط.</li>
          </ol>
        </div>
      </div>

      {/* Daily Schedule & Ranking Settings */}
      <form
        onSubmit={handleSaveSchedule}
        className="space-y-6 rounded-xl border border-slate-200 bg-white p-5 xl:col-span-7 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              الجدولة اليومية التلقائية
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              يجدد الخادم قائمة البروكسيات تلقائياً ثم ينشر أفضلها في المواعيد المحددة.
            </p>
          </div>
          <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-slate-900 dark:text-slate-100">
            <input
              type="checkbox"
              checked={autoPublishEnabled}
              onChange={(e) => setAutoPublishEnabled(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
            />
            <span>تفعيل النشر التلقائي</span>
          </label>
        </div>

        {/* Timezone & Times */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="tz-select"
              className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              المنطقة الزمنية
            </label>
            <select
              id="tz-select"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="min-h-[42px] w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="Asia/Baghdad">توقيت بغداد (UTC+3)</option>
              <option value="Asia/Riyadh">توقيت الرياض (UTC+3)</option>
              <option value="Asia/Dubai">توقيت دبي (UTC+4)</option>
              <option value="Africa/Cairo">توقيت القاهرة (UTC+2)</option>
              <option value="Europe/Istanbul">توقيت إسطنبول (UTC+3)</option>
              <option value="UTC">التوقيت العالمي (UTC)</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="count-input"
              className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              عدد البروكسيات في كل منشور
            </label>
            <input
              id="count-input"
              type="number"
              min={1}
              max={20}
              value={proxiesPerPost}
              onChange={(e) => setProxiesPerPost(Number(e.target.value))}
              className="min-h-[42px] w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 tabular-nums focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>
        </div>

        <div>
          <div className="mb-2 text-xs font-medium text-slate-700 dark:text-slate-300">
            أوقات النشر اليومية (حتى 6 مواعيد يومياً)
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {scheduleTimes.map((time) => (
              <div
                key={time}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm text-slate-900 tabular-nums dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <span>{time}</span>
                {scheduleTimes.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeTimeSlot(time)}
                    aria-label={`حذف الوقت ${time}`}
                    className="text-slate-400 hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}

            <div className="flex items-center gap-1.5">
              <input
                type="time"
                value={newTime}
                onChange={(e) => setNewTime(e.target.value)}
                className="min-h-[38px] rounded-lg border border-slate-200 bg-white px-2.5 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
              <button
                type="button"
                onClick={addTimeSlot}
                disabled={scheduleTimes.length >= 6}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>إضافة</span>
              </button>
            </div>
          </div>
        </div>

        {/* Ranking Preset */}
        <div className="border-t border-slate-100 pt-5 dark:border-slate-800">
          <div className="mb-2.5 text-xs font-medium text-slate-700 dark:text-slate-300">
            معيار اختيار وتصنيف الأفضل
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {FILTER_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFilterPreset(opt.id)}
                className={`rounded-lg border p-3 text-right transition-colors ${
                  filterPreset === opt.id
                    ? 'border-sky-600 bg-sky-50/70 dark:border-sky-500 dark:bg-sky-950/40'
                    : 'border-slate-200 hover:border-slate-300 dark:border-slate-700 dark:hover:border-slate-600'
                }`}
              >
                <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {opt.label}
                </div>
                <div className="mt-0.5 text-[11.5px] text-slate-500 dark:text-slate-400">
                  {opt.desc}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Preferred Countries */}
        <div>
          <div className="mb-2 text-xs font-medium text-slate-700 dark:text-slate-300">
            أولوية الدول القريبة والأسرع (اختياري)
          </div>
          <div className="flex flex-wrap gap-2">
            {COUNTRY_CHOICES.map((c) => {
              const selected = preferredCountries.includes(c.code);
              return (
                <button
                  key={c.code}
                  type="button"
                  onClick={() => toggleCountry(c.code)}
                  className={`min-h-[34px] rounded-lg border px-3 py-1 text-xs font-medium transition-colors ${
                    selected
                      ? 'border-sky-600 bg-sky-600 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {c.label}
                </button>
              );
            })}
          </div>
        </div>

        <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-slate-700 dark:text-slate-300">
          <input
            type="checkbox"
            checked={avoidRecentlyPublished}
            onChange={(e) => setAvoidRecentlyPublished(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
          />
          <span>تجنب تكرار البروكسيات التي نُشرت خلال آخر 24 ساعة</span>
        </label>

        <div className="flex justify-end border-t border-slate-100 pt-4 dark:border-slate-800">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-sky-600 px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-sky-700 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            <span>{saving ? 'جارٍ الحفظ...' : 'حفظ إعدادات الجدولة'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
