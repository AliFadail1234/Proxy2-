import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Upload,
  XCircle,
} from 'lucide-react';
import { ProxySourceStatus } from '../types';

interface SourcesImportViewProps {
  sources: ProxySourceStatus[];
  importing: boolean;
  onImport: (rawText: string, source: 'tgscope-import' | 'manual-import') => Promise<void>;
}

export const SourcesImportView: React.FC<SourcesImportViewProps> = ({
  sources,
  importing,
  onImport,
}) => {
  const [rawText, setRawText] = useState('');
  const [sourceType, setSourceType] = useState<'tgscope-import' | 'manual-import'>(
    'tgscope-import'
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rawText.trim()) return;
    await onImport(rawText, sourceType);
    setRawText('');
  };

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      {/* Live Source Status Table */}
      <div className="space-y-4 xl:col-span-7">
        <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              حالة مصادر البروكسيات
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              يحاول التطبيق جلب <span dir="ltr" className="font-mono">tgscope.io/iraq-proxies</span>{' '}
              تلقائياً، لكن عند تفعيل حماية Cloudflare يتحول تلقائياً للمصادر المفتوحة المفحوصة يومياً.
            </p>
          </div>

          {sources.length === 0 ? (
            <div className="px-5 py-10 text-center text-xs text-slate-500 dark:text-slate-400">
              اضغط &quot;تحديث البروكسيات&quot; من الشريط العلوي لفحص حالة المصادر.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {sources.map((src) => (
                <div
                  key={src.id}
                  className="flex flex-col justify-between gap-2 px-5 py-4 sm:flex-row sm:items-start"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      {src.status === 'ok' ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      ) : src.status === 'blocked' ? (
                        <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                      ) : (
                        <XCircle className="h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
                      )}
                      <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        {src.name}
                      </span>
                      <a
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-slate-400 hover:text-sky-600"
                        title="فتح المصدر"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                      {src.note}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2 text-xs font-medium tabular-nums sm:text-left">
                    <span
                      className={
                        src.status === 'ok'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : src.status === 'blocked'
                            ? 'text-amber-700 dark:text-amber-400'
                            : 'text-red-700 dark:text-red-400'
                      }
                    >
                      {src.status === 'ok'
                        ? 'يعمل'
                        : src.status === 'blocked'
                          ? 'محمي Cloudflare'
                          : 'تعذر الجلب'}
                    </span>
                    <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                      ·
                    </span>
                    <span className="font-mono text-slate-700 dark:text-slate-300">
                      {src.count} بروكسي
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Direct Paste / Import from tgscope.io */}
      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 xl:col-span-5 dark:border-slate-800 dark:bg-slate-900"
      >
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            استيراد سريع من tgscope.io أو أي نص
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            افتح صفحة <a
              href="https://tgscope.io/iraq-proxies"
              target="_blank"
              rel="noopener noreferrer"
              className="text-sky-600 underline underline-offset-2 dark:text-sky-400"
            >
              tgscope.io/iraq-proxies
            </a>{' '}
            في متصفحك، انسخ روابط البروكسيات أو كود الصفحة HTML والصقه هنا؛ سيستخرجها التطبيق
            تلقائياً ويثبّتها في مقدمة المنشور اليومي القادم.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => setSourceType('tgscope-import')}
            className={`flex-1 rounded-md px-3 py-1.5 text-xs font-medium ${
              sourceType === 'tgscope-import'
                ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            مصدر tgscope.io
          </button>
          <button
            type="button"
            onClick={() => setSourceType('manual-import')}
            className={`flex-1 rounded-md px-3 py-1.5 text-xs font-medium ${
              sourceType === 'manual-import'
                ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            استيراد يدوي عام
          </button>
        </div>

        <textarea
          rows={9}
          dir="ltr"
          value={rawText}
          onChange={(e) => setRawText(e.target.value)}
          placeholder={'الصق هنا روابط مثل:\nhttps://t.me/proxy?server=...&port=443&secret=ee...\ntg://proxy?server=...&port=8443&secret=...'}
          className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 font-mono text-xs leading-relaxed text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-sky-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
        />

        <button
          type="submit"
          disabled={importing || !rawText.trim()}
          className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-sky-700 disabled:opacity-50"
        >
          <Upload className="h-4 w-4" />
          <span>{importing ? 'جارٍ الاستخراج...' : 'استخراج وتثبيت البروكسيات'}</span>
        </button>
      </form>
    </div>
  );
};
