import { RenderedInlineButton } from '../src/lib/template';

const TELEGRAM_TOKEN_RE = /^\d{6,15}:[A-Za-z0-9_-]{25,64}$/;
const CHANNEL_ID_RE = /^(?:@[A-Za-z][A-Za-z0-9_]{3,31}|-100\d{6,16}|-\d{5,16})$/;

export function isValidBotToken(token: string): boolean {
  return TELEGRAM_TOKEN_RE.test(token.trim());
}

export function isValidChannelId(channelId: string): boolean {
  return CHANNEL_ID_RE.test(channelId.trim());
}

function mapTelegramErrorToArabic(description: string): string {
  const lower = description.toLowerCase();
  if (lower.includes('unauthorized')) return 'رمز البوت (Bot Token) غير صحيح أو تم إلغاؤه.';
  if (lower.includes('chat not found')) return 'القناة غير موجودة أو لم تتم إضافة البوت إليها.';
  if (lower.includes('bot is not a member') || lower.includes('forbidden')) {
    return 'البوت ليس مشرفاً في القناة أو لا يملك صلاحية النشر.';
  }
  if (lower.includes('not enough rights')) {
    return 'يرجى منح البوت صلاحية نشر الرسائل (Post Messages) داخل القناة.';
  }
  if (lower.includes('can\'t parse entities')) {
    return 'يوجد خطأ في وسوم HTML داخل القالب (تحقق من إغلاق <b> و <code> و <a>).';
  }
  if (lower.includes('too many requests')) {
    return 'تم تجاوز حد الإرسال المؤقت لتلكرام، انتظر قليلاً ثم أعد المحاولة.';
  }
  return description || 'حدث خطأ أثناء الاتصال بخادم تلكرام.';
}

async function telegramCall<T>(
  botToken: string,
  method: string,
  body?: Record<string, unknown>
): Promise<{ ok: true; result: T } | { ok: false; error: string }> {
  if (!isValidBotToken(botToken)) {
    return { ok: false, error: 'صيغة رمز البوت غير صحيحة. يجب أن تكون مثل 123456789:ABC...' };
  }

  try {
    const res = await fetch(`https://api.telegram.org/bot${botToken}/${method}`, {
      method: body ? 'POST' : 'GET',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(12000),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      result?: T;
      description?: string;
    };
    if (!data.ok || data.result === undefined) {
      return {
        ok: false,
        error: mapTelegramErrorToArabic(data.description || `HTTP ${res.status}`),
      };
    }
    return { ok: true, result: data.result };
  } catch (err) {
    return {
      ok: false,
      error: `تعذر الوصول إلى خوادم تلكرام: ${(err as Error).message}`,
    };
  }
}

export interface BotInfo {
  id: number;
  is_bot: boolean;
  first_name: string;
  username?: string;
}

export interface ChatInfo {
  id: number;
  type: string;
  title?: string;
  username?: string;
}

export interface SentMessage {
  message_id: number;
  chat: ChatInfo;
}

export async function verifyBot(botToken: string) {
  return telegramCall<BotInfo>(botToken, 'getMe');
}

export async function verifyChannel(botToken: string, channelId: string) {
  if (!isValidChannelId(channelId)) {
    return {
      ok: false as const,
      error: 'صيغة معرف القناة غير صحيحة. استخدم @username أو معرف رقمي مثل -1001234567890.',
    };
  }
  return telegramCall<ChatInfo>(botToken, 'getChat', { chat_id: channelId.trim() });
}

export async function sendChannelPost(params: {
  botToken: string;
  channelId: string;
  text: string;
  disableWebPreview: boolean;
  inlineKeyboard?: RenderedInlineButton[][];
}) {
  if (!isValidChannelId(params.channelId)) {
    return {
      ok: false as const,
      error: 'معرف القناة غير صالح.',
    };
  }

  const body: Record<string, unknown> = {
    chat_id: params.channelId.trim(),
    text: params.text,
    parse_mode: 'HTML',
    disable_web_page_preview: Boolean(params.disableWebPreview),
  };

  if (params.inlineKeyboard && params.inlineKeyboard.length > 0) {
    body.reply_markup = { inline_keyboard: params.inlineKeyboard };
  }

  return telegramCall<SentMessage>(params.botToken, 'sendMessage', body);
}
