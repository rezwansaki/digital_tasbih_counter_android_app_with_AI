import { escapeHtml } from '../escapeHtml.js';

/**
 * Render a shared top app bar icon button.
 * @param {object} options
 * @param {string} options.action
 * @param {string} options.icon
 * @param {string} options.ariaLabel
 * @param {string} [options.title]
 * @param {string} [options.hoverClass]
 * @returns {string}
 */
export function renderHeaderIconButton({
  action,
  icon,
  ariaLabel,
  title = ariaLabel,
  hoverClass = 'hover:bg-light-surface-container dark:hover:bg-dark-surface-container',
}) {
  return `
    <button
      type="button"
      data-action="${escapeHtml(action)}"
      aria-label="${escapeHtml(ariaLabel)}"
      title="${escapeHtml(title)}"
      class="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant/40 dark:border-dark-outline-variant/40 text-light-on-surface-variant dark:text-dark-on-surface-variant transition-colors duration-tap-feedback ease-tap-feedback focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary ${hoverClass}"
    >
      <span class="material-symbols-outlined text-title-md" aria-hidden="true">${escapeHtml(icon)}</span>
    </button>
  `;
}

/**
 * Render the shared Top App Bar for Home and History screens.
 * @param {object} options
 * @param {string} options.title
 * @param {string} options.subtitle
 * @param {string} options.badgeText
 * @param {string} [options.badgeId]
 * @param {boolean} options.isDark
 * @param {string} [options.extraActionsHtml]
 * @returns {string}
 */
export function renderHeaderBar({
  title,
  subtitle,
  badgeText,
  badgeId,
  isDark,
  extraActionsHtml = '',
}) {
  const themeButton = renderHeaderIconButton({
    action: 'toggle-theme',
    icon: isDark ? 'light_mode' : 'dark_mode',
    ariaLabel: isDark ? 'Switch to light theme' : 'Switch to dark theme',
    title: isDark ? 'Light mode' : 'Dark mode',
  });

  return `
    <header class="px-page-margin pt-[calc(1.5rem+env(safe-area-inset-top))] pb-gutter-sm flex items-center justify-between gap-gutter-md">
      <div class="flex flex-col min-w-0">
        <h1 class="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">${escapeHtml(title)}</h1>
        <p class="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">${escapeHtml(subtitle)}</p>
      </div>

      <div class="flex items-center gap-gutter-sm shrink-0">
        <div class="px-gutter-md py-gutter-xs rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant/40 dark:border-dark-outline-variant/40">
          <span ${badgeId ? `id="${escapeHtml(badgeId)}"` : ''} class="font-label text-label-md text-light-primary dark:text-dark-primary tabular-nums">${escapeHtml(badgeText)}</span>
        </div>
        ${themeButton}
        ${extraActionsHtml}
      </div>
    </header>
  `;
}
