import React, { useState } from 'react';
import { CheckCircle2, ExternalLink, Trash2, XCircle } from 'lucide-react';
import { PublishLogEntry } from '../types';
import { TelegramPreview } from './TelegramPreview';

interface HistoryViewProps {
  history: PublishLogEntry[];
  onClearHistory: () => Promise<void>;
}

export const HistoryView: React.FC<HistoryViewProps> = ({ history, onClearHistory }) => {
  const [selected, setSelected] = useState<PublishLogEntry | null>(null);

  const formatTime = (iso: string) => {
    try {
      return new Intl.DateTimeFormat('ar-IQ', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  };

  const triggerLabel = (t: PublishLogEntry['trigger']) => {
    if (t === 'auto') return 'تلقائي';
    if (t === 'test') return 'اختبار';
    return 'يدوي';
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-600 dark:text-slate-400">
          إجمالي العمليات المسجلة:{' '}
          <span className="font-mono font-semibold text-slate-900 tabular-nums dark:text-slate-100">
            {history.length}
          </span>
        </p>

        {history.length > 0 && (
          <button
            type="button"
            onClick={onClearHistory}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-red-600 hover:bg-red-50 dark:border-slate-700 dark:bg-slate-800 dark:text-red-400 dark:hover:bg-red-950/30"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>مسح السجل</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div
          className={`overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 ${
            selected ? 'xl:col-span-7' : 'xl:col-span-12'
          }`}
        >
          {history.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                لا توجد عمليات نشر مسجلة بعد
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                بمجرد إرسال منشور اختباري أو يدوي أو تلقائي سيظهر هنا مع رابط الرسالة.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-right text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
                    <th className="px-4 py-3 font-medium">التوقيت</th>
                    <th className="px-4 py-3 font-medium">النوع</th>
                    <th className="px-4 py-3 font-medium">القناة</th>
                    <th className="px-4 py-3 font-medium">العدد</th>
                    <th className="px-4 py-3 font-medium">الحالة</th>
                    <th className="px-4 py-3 text-left font-medium">الرسالة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {history.map((entry) => (
                    <tr
                      key={entry.id}
                      onClick={() => setSelected(entry)}
                      className={`cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50 ${
                        selected?.id === entry.id ? 'bg-sky-50/50 dark:bg-sky-950/30' : ''
                      }`}
                    >
                      <td className="px-4 py-3 text-xs text-slate-600 tabular-nums dark:text-slate-400">
                        {formatTime(entry.timestamp)}
                      </td>
                      <td className="px-4 py-3 text-xs font-medium text-slate-800 dark:text-slate-200">
                        {triggerLabel(entry.trigger)}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-700 dark:text-slate-300">
                        {entry.channelTitle || entry.channelId}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-700 tabular-nums dark:text-slate-300">
                        {entry.proxyCount}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {entry.status === 'sent' ? (
                          <span className="inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            نُشر
                          </span>
                        ) : (
                          <span
                            className="inline-flex items-center gap-1 font-medium text-red-600 dark:text-red-400"
                            title={entry.error}
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            فشل
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-left">
                        {entry.messageUrl ? (
                          <a
                            href={entry.messageUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 text-xs font-medium text-sky-600 hover:text-sky-700 dark:text-sky-400"
                          >
                            <span>فتح</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {selected && (
          <div className="space-y-3 xl:col-span-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                تفاصيل المنشور
              </h3>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-slate-200"
              >
                إغلاق
              </button>
            </div>
            {selected.error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200">
                {selected.error}
              </div>
            )}
            <TelegramPreview
              channelTitle={selected.channelTitle}
              channelUsername={selected.channelId}
              text={selected.renderedPreview}
              inlineKeyboard={[]}
              timestampLabel={formatTime(selected.timestamp)}
            />
          </div>
        )}
      </div>
    </div>
  );
};
