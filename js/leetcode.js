/* ==========================================================================
   Interactive LeetCode Activity Heatmap (#lab)
   Reads local snapshot assets/data/leetcode.json — zero third-party downtime
   ========================================================================== */

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function getLevel(count) {
  if (!count || count <= 0) return 0;
  if (count <= 2) return 1;
  if (count <= 5) return 2;
  if (count <= 10) return 3;
  return 4;
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

function formatUtcDate(dateObj) {
  return `${MONTHS[dateObj.getUTCMonth()]} ${dateObj.getUTCDate()}, ${dateObj.getUTCFullYear()}`;
}

function buildYearGrid(year, daysMap) {
  const jan1 = new Date(Date.UTC(year, 0, 1));
  const dec31 = new Date(Date.UTC(year, 11, 31));
  const start = new Date(jan1);
  start.setUTCDate(jan1.getUTCDate() - jan1.getUTCDay()); // Sunday

  const end = new Date(dec31);
  end.setUTCDate(dec31.getUTCDate() + (6 - dec31.getUTCDay())); // Saturday

  const cells = [];
  const monthCols = [];
  let lastMonth = -1;
  let lastActiveWeek = 0;

  for (let d = new Date(start), idx = 0; d <= end; d.setUTCDate(d.getUTCDate() + 1), idx++) {
    const col = Math.floor(idx / 7);
    const inYear = d.getUTCFullYear() === year;

    if (!inYear) {
      cells.push({ inYear: false, col });
      continue;
    }

    const m = d.getUTCMonth();
    if (m !== lastMonth && d.getUTCDate() <= 7) {
      monthCols.push({ label: MONTHS[m], col });
      lastMonth = m;
    }

    const key = `${year}-${pad2(m + 1)}-${pad2(d.getUTCDate())}`;
    const count = Number(daysMap?.[key] || 0);
    if (count > 0) lastActiveWeek = col;

    cells.push({
      inYear: true,
      col,
      key,
      label: formatUtcDate(d),
      count,
      level: getLevel(count),
    });
  }

  const totalWeeks = Math.ceil(cells.length / 7);
  return { cells, monthCols, totalWeeks, lastActiveWeek };
}

export async function initLeetcodeHeatmap() {
  const root = document.getElementById('leetcode-card');
  if (!root) return;

  let data;
  try {
    const res = await fetch('assets/data/leetcode.json');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    data = await res.json();
  } catch {
    root.innerHTML = `
      <div class="lc-head">
        <div>
          <span class="chip chip-emerald">LeetCode · @nitish1101</span>
          <h3 class="lc-title">Problem-solving heatmap</h3>
        </div>
        <a class="btn btn-secondary lc-profile-btn" href="https://leetcode.com/u/nitish1101/" target="_blank" rel="noopener">View Profile ↗</a>
      </div>`;
    return;
  }

  const years = Array.isArray(data.activeYears) ? data.activeYears : [];
  if (!years.length) return;

  let selectedYear = years[0];
  const solved = data.solved || { all: 0, easy: 0, medium: 0, hard: 0 };
  const totalSolved = Math.max(1, solved.all || solved.easy + solved.medium + solved.hard);
  const pctEasy = ((solved.easy / totalSolved) * 100).toFixed(1);
  const pctMed = ((solved.medium / totalSolved) * 100).toFixed(1);
  const pctHard = ((solved.hard / totalSolved) * 100).toFixed(1);
  const defaultReadout = `Hover or tap any square · ${data.totalSubmissionsAllYears ?? 0} submissions across ${years.length} active years (Updated ${data.updatedAt || 'recently'})`;

  function render() {
    const yrInfo = data.years?.[String(selectedYear)] || {
      totalSubmissions: 0,
      activeDays: 0,
      maxStreak: 0,
      days: {},
    };
    const { cells, monthCols, totalWeeks, lastActiveWeek } = buildYearGrid(selectedYear, yrInfo.days);

    const monthRowHtml = monthCols
      .map(
        (m) => `<span class="lc-month" style="grid-column: ${m.col + 1};">${m.label}</span>`,
      )
      .join('');

    const cellsHtml = cells
      .map((c) => {
        if (!c.inYear) return '<span class="lc-cell lc-cell--spacer" aria-hidden="true"></span>';
        const word = c.count === 1 ? 'submission' : 'submissions';
        const text = `${c.count} ${word} on ${c.label}`;
        return `<span class="lc-cell" data-level="${c.level}" data-label="${escapeHtml(text)}" title="${escapeHtml(text)}"${
          c.count > 0 ? ` tabindex="0" role="img" aria-label="${escapeHtml(text)}"` : ' aria-hidden="true"'
        }></span>`;
      })
      .join('');

    root.innerHTML = `
      <div class="lc-head">
        <div class="lc-identity">
          <div class="lc-badge-row">
            <span class="chip chip-emerald">LeetCode · @${escapeHtml(data.username)}</span>
            <span class="lc-solved-total"><strong>${solved.all}</strong> Solved</span>
          </div>
          <div class="lc-breakdown">
            <div class="lc-bar" aria-hidden="true">
              <span class="lc-bar-easy" style="width: ${pctEasy}%;"></span>
              <span class="lc-bar-med" style="width: ${pctMed}%;"></span>
              <span class="lc-bar-hard" style="width: ${pctHard}%;"></span>
            </div>
            <div class="lc-split mono">
              <span class="lc-c-easy">${solved.easy} Easy</span>
              <span class="lc-c-med">${solved.medium} Medium</span>
              <span class="lc-c-hard">${solved.hard} Hard</span>
            </div>
          </div>
        </div>
        <a class="btn btn-secondary lc-profile-btn" href="${escapeHtml(data.profileUrl)}" target="_blank" rel="noopener">
          View on LeetCode ↗
        </a>
      </div>

      <div class="lc-toolbar">
        <div class="lc-years" role="group" aria-label="Select LeetCode activity year">
          ${years
            .map(
              (yr) =>
                `<button type="button" class="sound-pill" data-lc-year="${yr}" aria-pressed="${yr === selectedYear}">${yr}</button>`,
            )
            .join('')}
        </div>
        <div class="lc-metrics mono">
          <span><strong>${yrInfo.totalSubmissions}</strong> submissions</span>
          <span><strong>${yrInfo.activeDays}</strong> active days</span>
          <span><strong>${yrInfo.maxStreak}d</strong> max streak</span>
        </div>
      </div>

      <div class="lc-scroll" aria-label="${selectedYear} LeetCode submission heatmap">
        <div class="lc-calendar" style="--lc-weeks: ${totalWeeks};">
          <span class="lc-corner" aria-hidden="true"></span>
          <div class="lc-months" aria-hidden="true">${monthRowHtml}</div>
          <div class="lc-weekdays mono" aria-hidden="true">
            <span></span><span>Mon</span><span></span><span>Wed</span><span></span><span>Fri</span><span></span>
          </div>
          <div class="lc-grid">${cellsHtml}</div>
        </div>
      </div>

      <div class="lc-foot mono">
        <span id="lc-readout" class="lc-readout" aria-live="polite">${escapeHtml(defaultReadout)}</span>
        <span class="lc-legend" aria-hidden="true">
          <span>Less</span>
          <span class="lc-cell" data-level="0"></span>
          <span class="lc-cell" data-level="1"></span>
          <span class="lc-cell" data-level="2"></span>
          <span class="lc-cell" data-level="3"></span>
          <span class="lc-cell" data-level="4"></span>
          <span>More</span>
        </span>
      </div>
    `;

    // On narrow screens, auto-scroll horizontally so recent active weeks appear first
    const scroller = root.querySelector('.lc-scroll');
    if (scroller && scroller.scrollWidth > scroller.clientWidth && lastActiveWeek > 18) {
      const approxPerWeek = scroller.scrollWidth / totalWeeks;
      scroller.scrollLeft = Math.max(0, lastActiveWeek * approxPerWeek - scroller.clientWidth * 0.72);
    }
  }

  root.addEventListener('click', (e) => {
    const yearBtn = e.target.closest('[data-lc-year]');
    if (yearBtn) {
      selectedYear = Number(yearBtn.dataset.lcYear);
      render();
      return;
    }
    const cell = e.target.closest('.lc-cell[data-label]');
    const readout = root.querySelector('#lc-readout');
    if (cell && readout) {
      readout.textContent = cell.dataset.label;
    }
  });

  const updateReadout = (target) => {
    const cell = target?.closest?.('.lc-cell[data-label]');
    const readout = root.querySelector('#lc-readout');
    if (cell && readout) readout.textContent = cell.dataset.label;
  };

  root.addEventListener('pointerover', (e) => updateReadout(e.target));
  root.addEventListener('focusin', (e) => updateReadout(e.target));
  root.addEventListener('pointerleave', () => {
    const readout = root.querySelector('#lc-readout');
    if (readout) readout.textContent = defaultReadout;
  });

  render();
}
