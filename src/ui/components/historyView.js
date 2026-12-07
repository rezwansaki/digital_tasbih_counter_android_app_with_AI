import { escapeHtml, formatDateHeading, formatDisplayTime } from '../escapeHtml.js';
import { renderHeaderBar, renderHeaderIconButton } from './headerBar.js';

/**
 * Render the History screen matching the Stitch History reference.
 * @param {object} state
 * @param {{ totalCount: number, completedCycles: number, entryCount: number }} state.dailySummary
 * @param {Array<{ date: string, label: string, entries: Array }>} state.historyGroups
 * @param {boolean} state.isDark
 * @returns {string}
 */
export function renderHistoryView({ dailySummary, historyGroups, isDark }) {
  const todayTotal = dailySummary?.totalCount ?? 0;
  const completedCycles = dailySummary?.completedCycles ?? 0;
  const cycleWord = completedCycles === 1 ? 'cycle' : 'cycles';
  const hasEntries = historyGroups.length > 0;

  const clearBtn = hasEntries
    ? renderHeaderIconButton({
        action: 'open-clear-history',
        icon: 'delete_sweep',
        ariaLabel: 'Clear history',
        title: 'Clear history',
        hoverClass:
          'hover:text-light-error dark:hover:text-dark-error hover:bg-light-surface-container dark:hover:bg-dark-surface-container',
      })
    : '';

  const headerHtml = renderHeaderBar({
    title: 'History',
    subtitle: 'Recent dhikr log',
    badgeText: `Today: ${todayTotal}`,
    isDark,
    extraActionsHtml: clearBtn,
  });

  const groupsHtml = hasEntries
    ? historyGroups
        .map((group) => {
          const heading = formatDateHeading(group.date, group.label);
          const cardsHtml = group.entries
            .map((entry) => {
              const displayTime = formatDisplayTime(entry.recordedTime, entry.recordedAt);
              const iconName = entry.isCompleted ? 'check_circle' : 'schedule';
              const iconColor = entry.isCompleted
                ? 'text-light-primary dark:text-dark-primary'
                : 'text-light-outline dark:text-dark-outline';

              return `
                <div
                  role="button"
                  tabindex="0"
                  data-history-id="${entry.id}"
                  aria-label="${escapeHtml(entry.tasbihName)}, ${entry.countValue} of ${entry.targetCount}, ${escapeHtml(displayTime)}"
                  class="p-gutter-md rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/40 dark:border-dark-outline-variant/40 flex items-center justify-between gap-gutter-md hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low transition-colors duration-tap-feedback ease-tap-feedback cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
                >
                  <div class="flex flex-col gap-gutter-xs min-w-0">
                    <h3 class="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">${escapeHtml(entry.tasbihName)}</h3>
                    <p class="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">${escapeHtml(displayTime)}</p>
                  </div>
                  <div class="flex items-center gap-gutter-sm shrink-0">
                    <span class="font-mono text-mono-md text-light-primary dark:text-dark-primary tabular-nums">${entry.countValue} / ${entry.targetCount}</span>
                    <span class="material-symbols-outlined text-title-md ${iconColor}" aria-hidden="true">${iconName}</span>
                  </div>
                </div>
              `;
            })
            .join('');

          return `
            <section aria-label="${escapeHtml(heading)} Tasbih entries" class="flex flex-col gap-gutter-sm">
              <h2 class="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant px-gutter-xs">${escapeHtml(heading)}</h2>
              <div class="flex flex-col gap-gutter-sm">
                ${cardsHtml}
              </div>
            </section>
          `;
        })
        .join('')
    : `
      <section aria-label="Empty history" class="flex-1 flex flex-col items-center justify-center py-gutter-lg">
        <article class="w-full p-gutter-xl rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/40 dark:border-dark-outline-variant/40 flex flex-col items-center text-center gap-gutter-sm">
          <span class="inline-flex items-center justify-center w-12 h-12 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-primary dark:text-dark-primary">
            <span class="material-symbols-outlined text-headline-md" aria-hidden="true">history</span>
          </span>
          <h2 class="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">No dhikr history yet</h2>
          <p class="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-xs">
            Completed Tasbih cycles and saved partial counts will appear here with date and time.
          </p>
        </article>
      </section>
    `;

  return `
    ${headerHtml}

    <main class="flex-1 px-page-margin py-gutter-sm pb-gutter-lg flex flex-col gap-gutter-lg">
      <!-- Today Summary Card -->
      <section aria-label="Daily summary">
        <article class="p-gutter-md rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/40 dark:border-dark-outline-variant/40 flex items-center justify-between gap-gutter-md">
          <div class="flex flex-col gap-gutter-xs">
            <span class="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Completed Today</span>
            <span class="font-headline text-headline-lg-mobile text-light-on-surface dark:text-dark-on-surface tabular-nums">${todayTotal}</span>
          </div>
          <div class="flex flex-col items-end gap-gutter-xs">
            <span class="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container">
              <span class="material-symbols-outlined text-label-lg text-light-primary dark:text-dark-primary" aria-hidden="true">check_circle</span>
              <span class="font-label text-label-md tabular-nums">${completedCycles} ${cycleWord}</span>
            </span>
          </div>
        </article>
      </section>

      ${groupsHtml}
    </main>
  `;
}
