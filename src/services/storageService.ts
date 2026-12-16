import type { AppSettings, RegisteredVoucher } from '../types/voucher';

const SETTINGS_KEY = 'comproscan_peru_settings_v1';
const VOUCHERS_KEY = 'comproscan_peru_vouchers_v1';

export const DEFAULT_SETTINGS: AppSettings = {
  geminiApiKey: '',
  geminiModel: 'gemini-4-hydrogen',
  defaultMarginPercent: 30,
};

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      geminiApiKey: typeof parsed.geminiApiKey === 'string' ? parsed.geminiApiKey : '',
      geminiModel:
        parsed.geminiModel === 'gemini-3.5-flash-lite'
          ? 'gemini-3.5-flash-lite'
          : 'gemini-4-hydrogen',
      defaultMarginPercent:
        typeof parsed.defaultMarginPercent === 'number' && Number.isFinite(parsed.defaultMarginPercent)
          ? parsed.defaultMarginPercent
          : 30,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadRegisteredVouchers(): RegisteredVoucher[] {
  try {
    const raw = localStorage.getItem(VOUCHERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as RegisteredVoucher[]) : [];
  } catch {
    return [];
  }
}

export function saveRegisteredVouchers(vouchers: RegisteredVoucher[]): void {
  try {
    localStorage.setItem(VOUCHERS_KEY, JSON.stringify(vouchers));
  } catch {
    // Ignore storage quota errors
  }
}
