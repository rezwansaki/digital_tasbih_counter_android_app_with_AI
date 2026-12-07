/**
 * Render the persistent Material Design 3 bottom navigation bar.
 * @param {'home' | 'history'} activeTab
 * @returns {string}
 */
export function renderBottomNav(activeTab) {
  const isHome = activeTab === 'home';
  const isHistory = activeTab === 'history';

  const activePill =
    'bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container';
  const inactiveTabText =
    'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface';
  const activeLabel = 'text-light-on-surface dark:text-dark-on-surface';

  return `
    <nav aria-label="Main navigation" class="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border-t border-light-outline-variant/40 dark:border-dark-outline-variant/40 px-gutter-xl py-gutter-sm pb-[calc(0.5rem+env(safe-area-inset-bottom))]">
      <div class="grid grid-cols-2 gap-gutter-md">
        <button
          type="button"
          data-nav-tab="home"
          ${isHome ? 'aria-current="page"' : ''}
          class="flex flex-col items-center justify-center gap-gutter-xs py-gutter-xs rounded-md transition-colors duration-tap-feedback ease-tap-feedback focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary ${isHome ? '' : inactiveTabText}"
        >
          <span class="inline-flex items-center justify-center px-gutter-md py-gutter-xs rounded-full transition-colors duration-surface-enter ease-surface-enter ${isHome ? activePill : ''}">
            <span class="material-symbols-outlined text-title-lg ${isHome ? 'material-symbols-filled' : ''}" aria-hidden="true">home</span>
          </span>
          <span class="font-label text-label-md ${isHome ? activeLabel : ''}">Home</span>
        </button>

        <button
          type="button"
          data-nav-tab="history"
          ${isHistory ? 'aria-current="page"' : ''}
          class="flex flex-col items-center justify-center gap-gutter-xs py-gutter-xs rounded-md transition-colors duration-tap-feedback ease-tap-feedback focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary ${isHistory ? '' : inactiveTabText}"
        >
          <span class="inline-flex items-center justify-center px-gutter-md py-gutter-xs rounded-full transition-colors duration-surface-enter ease-surface-enter ${isHistory ? activePill : ''}">
            <span class="material-symbols-outlined text-title-lg ${isHistory ? 'material-symbols-filled' : ''}" aria-hidden="true">history</span>
          </span>
          <span class="font-label text-label-md ${isHistory ? activeLabel : ''}">History</span>
        </button>
      </div>
    </nav>
  `;
}
