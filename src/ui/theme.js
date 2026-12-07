import { getSetting, setSetting } from '../db/index.js';

export const THEME_OPTIONS = ['system', 'light', 'dark'];

const LIGHT_THEME_COLOR = '#F8FAF5';
const DARK_THEME_COLOR = '#111412';

let currentPreference = 'system';
let mediaQuery = null;

function resolveIsDark(preference) {
  if (preference === 'dark') return true;
  if (preference === 'light') return false;
  return Boolean(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
}

export function applyThemePreference(preference) {
  currentPreference = THEME_OPTIONS.includes(preference) ? preference : 'system';
  const isDark = resolveIsDark(currentPreference);

  document.documentElement.classList.toggle('dark', isDark);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', isDark ? DARK_THEME_COLOR : LIGHT_THEME_COLOR);
  }

  return isDark;
}

export function getThemePreference() {
  return currentPreference;
}

export function isDarkActive() {
  return document.documentElement.classList.contains('dark');
}

export async function loadAndApplyTheme(onSystemChange) {
  if (window.matchMedia && !mediaQuery) {
    mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    mediaQuery.addEventListener('change', () => {
      if (currentPreference === 'system') {
        applyThemePreference('system');
        if (typeof onSystemChange === 'function') {
          onSystemChange();
        }
      }
    });
  }

  const saved = await getSetting('theme', 'system');
  applyThemePreference(saved ?? 'system');
  return currentPreference;
}

export async function saveThemePreference(preference) {
  const valid = THEME_OPTIONS.includes(preference) ? preference : 'system';
  applyThemePreference(valid);
  await setSetting('theme', valid);
  return valid;
}

export async function toggleLightDarkTheme() {
  const next = isDarkActive() ? 'light' : 'dark';
  return saveThemePreference(next);
}
