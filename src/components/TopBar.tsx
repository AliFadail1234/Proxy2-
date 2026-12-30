import React from 'react';
import { Menu, RefreshCw, Send } from 'lucide-react';
import { NavSection } from '../types';

interface TopBarProps {
  activeSection: NavSection;
  onOpenMobile: () => void;
  onRefresh: () => void;
  onPublishNow: () => void;
  refreshing: boolean;
  publishing: boolean;
  canPublish: boolean;
}

const SECTION_TITLES: Record<NavSection, string> = {
  overview: 'لوحة التحكم',
  template: 'القالب والمعاينة',
  connection: 'الربط والجدولة اليومية',
  sources: 'المصادر والاستيراد',
  automation: 'التشغيل المجاني 24/7',
  history: 'سجل النشر',
};

export const TopBar: React.FC<TopBarProps> = ({
  activeSection,
  onOpenMobile,
  onRefresh,
  onPublishNow,
  refreshing,
  publishing,
  canPublish,
}) => {
  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur-sm sm:px-6 lg:px-8 dark:border-slate-800 dark:bg-slate-900/95">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobile}
          aria-label="فتح القائمة"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 lg:hidden dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <Menu className="h-4 w-4" />
        </button>
        <h1 className="truncate text-base font-semibold text-slate-900 sm:text-lg dark:text-slate-100">
          {SECTION_TITLES[activeSection]}
        </h1>
      </div>

      <div className="flex shrink-0 items-center gap-2.5">
        <button
          type="button"
          onClick={onRefresh}
          disabled={refreshing}
          className="inline-flex min-h-[40px] shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60 sm:text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
          <span className="hidden sm:inline">تحديث البروكسيات</span>
        </button>

        <button
          type="button"
          onClick={onPublishNow}
          disabled={publishing || !canPublish}
          title={!canPublish ? 'اربط البوت وحدد القناة أولاً من صفحة الربط والجدولة' : 'نشر أفضل البروكسيات الآن'}
          className="inline-flex min-h-[40px] shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-sky-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
        >
          <Send className={`h-4 w-4 -rotate-45 ${publishing ? 'opacity-60' : ''}`} />
          <span>{publishing ? 'جارٍ النشر...' : 'نشر الآن'}</span>
        </button>
      </div>
    </header>
  );
};
