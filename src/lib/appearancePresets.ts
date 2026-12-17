import campusBannerImg from '../assets/images/login_banner_campus_1797478628232.jpg';
import libraryBannerImg from '../assets/images/login_banner_library_1797478628758.jpg';
import geometricBannerImg from '../assets/images/login_banner_geometric_1797478630247.jpg';
import { SchoolSettings } from '../types/school';

export interface ColorPresetItem {
  id: string;
  label: string;
  hex: string;
  dashboardTheme: string;
  swatchClass: string;
}

export interface SidebarPresetItem {
  id: string;
  label: string;
  hex: string;
  swatchClass: string;
}

export interface BannerPresetItem {
  id: string;
  name: string;
  description: string;
  url: string;
}

export const PRIMARY_COLOR_PRESETS: ColorPresetItem[] = [
  { id: 'sky', label: 'Biru Langit', hex: '#0284c7', dashboardTheme: 'blue', swatchClass: 'bg-[#0284c7]' },
  { id: 'emerald', label: 'Hijau Zamrud', hex: '#059669', dashboardTheme: 'emerald', swatchClass: 'bg-[#059669]' },
  { id: 'indigo', label: 'Indigo Royal', hex: '#4f46e5', dashboardTheme: 'indigo', swatchClass: 'bg-[#4f46e5]' },
  { id: 'teal', label: 'Toska Modern', hex: '#0d9488', dashboardTheme: 'cyan', swatchClass: 'bg-[#0d9488]' },
  { id: 'amber', label: 'Emas Hangat', hex: '#d97706', dashboardTheme: 'amber', swatchClass: 'bg-[#d97706]' },
  { id: 'rose', label: 'Merah Delima', hex: '#e11d48', dashboardTheme: 'amber', swatchClass: 'bg-[#e11d48]' },
  { id: 'violet', label: 'Ungu Akademik', hex: '#7c3aed', dashboardTheme: 'indigo', swatchClass: 'bg-[#7c3aed]' },
  { id: 'blue', label: 'Biru Klasik', hex: '#2563eb', dashboardTheme: 'blue', swatchClass: 'bg-[#2563eb]' },
];

export const SIDEBAR_COLOR_PRESETS: SidebarPresetItem[] = [
  { id: 'navy_glass', label: 'Midnight Sapphire', hex: '#09152b', swatchClass: 'bg-[#09152b]' },
  { id: 'slate_dark', label: 'Dark Slate', hex: '#0f172a', swatchClass: 'bg-[#0f172a]' },
  { id: 'emerald_deep', label: 'Hijau Pesantren', hex: '#062c24', swatchClass: 'bg-[#062c24]' },
  { id: 'indigo_night', label: 'Indigo Malam', hex: '#17153b', swatchClass: 'bg-[#17153b]' },
  { id: 'charcoal', label: 'Arang Elegan', hex: '#18181b', swatchClass: 'bg-[#18181b]' },
  { id: 'teal_deep', label: 'Laut Dalam', hex: '#082f49', swatchClass: 'bg-[#082f49]' },
  { id: 'soft_slate', label: 'Abu Terang', hex: '#f1f5f9', swatchClass: 'bg-[#f1f5f9]' },
  { id: 'crisp_white', label: 'Putih Bersih', hex: '#ffffff', swatchClass: 'bg-[#ffffff]' },
];

export const BANNER_PRESETS: BannerPresetItem[] = [
  {
    id: 'none',
    name: 'Efek Cahaya Glass (Tanpa Foto)',
    description: 'Tampilan minimalis modern dengan pantulan cahaya kaca lembut.',
    url: '',
  },
  {
    id: 'campus',
    name: 'Kampus Modern Golden Hour',
    description: 'Arsitektur sekolah modern bernuansa hangat dan asri.',
    url: campusBannerImg,
  },
  {
    id: 'library',
    name: 'Perpustakaan & Ruang Baca',
    description: 'Suasana ruang literasi akademik yang cerah dan tenang.',
    url: libraryBannerImg,
  },
  {
    id: 'geometric',
    name: 'Arsitektur Geometris Navy-Gold',
    description: 'Pola arsitektural gelap beraksen emas yang elegan.',
    url: geometricBannerImg,
  },
];

export const DEFAULT_PRIMARY_HEX = '#0284c7';
export const DEFAULT_SIDEBAR_HEX = '#09152b';

export function normalizeHexColor(input?: string | null, fallback = DEFAULT_PRIMARY_HEX): string {
  const raw = String(input || '').trim();
  const match = raw.match(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/);
  if (!match) return fallback;
  if (match[1].length === 3) {
    const [r, g, b] = match[1].split('');
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  return `#${match[1].toLowerCase()}`;
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const normalized = normalizeHexColor(hex, DEFAULT_PRIMARY_HEX);
  const intVal = parseInt(normalized.slice(1), 16);
  return {
    r: (intVal >> 16) & 255,
    g: (intVal >> 8) & 255,
    b: intVal & 255,
  };
}

export function shiftHexLuminance(hex: string, amount: number): string {
  const { r, g, b } = hexToRgb(hex);
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  const nr = clamp(amount >= 0 ? r + (255 - r) * amount : r * (1 + amount));
  const ng = clamp(amount >= 0 ? g + (255 - g) * amount : g * (1 + amount));
  const nb = clamp(amount >= 0 ? b + (255 - b) * amount : b * (1 + amount));
  return `#${[nr, ng, nb].map((x) => x.toString(16).padStart(2, '0')).join('')}`;
}

export function isLightHexColor(hex?: string | null): boolean {
  const { r, g, b } = hexToRgb(normalizeHexColor(hex, DEFAULT_SIDEBAR_HEX));
  // Perceived luminance (WCAG relative brightness approximation)
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62;
}

export function mapHexToDashboardColorTheme(hex?: string | null): string {
  const norm = normalizeHexColor(hex, DEFAULT_PRIMARY_HEX);
  const matchedPreset = PRIMARY_COLOR_PRESETS.find((p) => p.hex.toLowerCase() === norm);
  if (matchedPreset) return matchedPreset.dashboardTheme;

  const { r, g, b } = hexToRgb(norm);
  if (g >= r && g >= b) {
    return b > r + 25 ? 'cyan' : 'emerald';
  }
  if (r >= g && r >= b) {
    return 'amber';
  }
  if (r > g + 25 && b > g + 25) {
    return 'indigo';
  }
  return 'blue';
}

export function applyAppearanceCssVariables(settings?: Partial<SchoolSettings> | null): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;

  const primary = normalizeHexColor(settings?.warnaUtama, DEFAULT_PRIMARY_HEX);
  const primaryLight = shiftHexLuminance(primary, 0.22);
  const primaryDark = shiftHexLuminance(primary, -0.24);
  const primaryText = shiftHexLuminance(primary, 0.42);
  const { r, g, b } = hexToRgb(primary);

  const sidebarHex = normalizeHexColor(settings?.warnaSidebar, DEFAULT_SIDEBAR_HEX);
  const sidebarIsLight = isLightHexColor(sidebarHex);
  const sidebarDeep = sidebarIsLight
    ? shiftHexLuminance(sidebarHex, -0.05)
    : shiftHexLuminance(sidebarHex, -0.35);
  const sidebarBorder = sidebarIsLight
    ? shiftHexLuminance(sidebarHex, -0.14)
    : shiftHexLuminance(sidebarHex, 0.16);

  const overlayPct = typeof settings?.loginBannerOverlayOpacity === 'number'
    ? Math.max(15, Math.min(90, settings.loginBannerOverlayOpacity))
    : 58;

  root.style.setProperty('--app-primary', primary);
  root.style.setProperty('--app-primary-light', primaryLight);
  root.style.setProperty('--app-primary-dark', primaryDark);
  root.style.setProperty('--app-primary-text', primaryText);
  root.style.setProperty('--app-primary-rgb', `${r}, ${g}, ${b}`);
  root.style.setProperty('--app-sidebar-bg', sidebarHex);
  root.style.setProperty('--app-sidebar-bg-deep', sidebarDeep);
  root.style.setProperty('--app-sidebar-border', sidebarBorder);
  root.style.setProperty('--app-login-overlay', (overlayPct / 100).toFixed(2));
}
