/* ==========================================================================
   Minimal GitHub-Style Contribution Heatmap (#lab)
   Reads local snapshot assets/data/github-contributions.json — instant & reliable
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
  if (count <= 4) return 2;
  if (count <= 7) return 3;
  return 4;
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

function formatUtcDate(d) {
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
}

function parseUtcDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function buildRollingGrid(rangeStart, rangeEnd, daysMap) {
  const start = parseUtcDate(rangeStart);
  const end = parseUtcDate(rangeEnd);
  const cells = [];
  const monthCols = [];
  let lastMonth = -1;

  for (let d = new Date(start), idx = 0; d <= end; d.setUTCDate(d.getUTCDate() + 1), idx++) {
    const col = Math.floor(idx / 7);
    const m = d.getUTCMonth();
    if (m !== lastMonth && d.getUTCDate() <= 7) {
      monthCols.push({ label: MONTHS[m], col });
      lastMonth = m;
    }

    const key = `${d.getUTCFullYear()}-${pad2(m + 1)}-${pad2(d.getUTCDate())}`;
    const count = Number(daysMap?.[key] || 0);
    cells.push({
      col,
      key,
      label: formatUtcDate(d),
      count,
      level: getLevel(count),
    });
  }

  const totalWeeks = Math.ceil(cells.length / 7);
  return { cells, monthCols, totalWeeks };
}

export async function initGithubHeatmap() {
  const root = document.getElementById('github-heatmap-card');
  if (!root) return;

  let data;
  try {
    const res = await fetch('assets/data/github-contributions.json');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    data = await res.json();
  } catch {
    root.innerHTML = `
      <div class="lc-head">
        <p class="lc-count">GitHub contributions</p>
        <a class="lc-profile-link" href="https://github.com/nitish1101" target="_blank" rel="noopener">@nitish1101 ↗</a>
      </div>`;
    return;
  }

  const defaultReadout = 'Hover or tap any square to inspect';
  const { cells, monthCols, totalWeeks } = buildRollingGrid(data.rangeStart, data.rangeEnd, data.days);

  const monthRowHtml = monthCols
    .map((m) => `<span class="lc-month" style="grid-column: ${m.col + 1};">${m.label}</span>`)
    .join('');

  const cellsHtml = cells
    .map((c) => {
      const word = c.count === 1 ? 'contribution' : 'contributions';
      const text = `${c.count} ${word} on ${c.label}`;
      return `<span class="lc-cell" data-level="${c.level}" data-label="${escapeHtml(text)}" title="${escapeHtml(text)}"${
        c.count > 0 ? ` tabindex="0" role="img" aria-label="${escapeHtml(text)}"` : ' aria-hidden="true"'
      }></span>`;
    })
    .join('');

  root.innerHTML = `
    <div class="lc-head">
      <p class="lc-count">
        <strong>${Number(data.totalContributions || 0).toLocaleString()}</strong> contributions in the last year
      </p>
      <a class="lc-profile-link" href="${escapeHtml(data.profileUrl)}" target="_blank" rel="noopener">
        @${escapeHtml(data.username)} ↗
      </a>
    </div>

    <div class="lc-scroll" aria-label="GitHub contribution heatmap for the last year">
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

  // On narrow screens, show the most recent active months (Oct–Dec) first
  const scroller = root.querySelector('.lc-scroll');
  const alignRecent = () => {
    if (scroller && scroller.scrollWidth > scroller.clientWidth) {
      scroller.scrollLeft = scroller.scrollWidth;
    }
  };
  requestAnimationFrame(alignRecent);
  window.addEventListener('resize', alignRecent, { passive: true });

  const updateReadout = (target) => {
    const cell = target?.closest?.('.lc-cell[data-label]');
    const readout = root.querySelector('#lc-readout');
    if (cell && readout) readout.textContent = cell.dataset.label;
  };

  root.addEventListener('click', (e) => updateReadout(e.target));
  root.addEventListener('pointerover', (e) => updateReadout(e.target));
  root.addEventListener('focusin', (e) => updateReadout(e.target));
  root.addEventListener('pointerleave', () => {
    const readout = root.querySelector('#lc-readout');
    if (readout) readout.textContent = defaultReadout;
  });
}
