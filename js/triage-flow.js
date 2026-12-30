/* ==========================================================================
   Interactive Animated Flowchart — LangGraph Multi-Agent Issue Triage & RCA
   - Clean, collapsed by default (zero wall of text)
   - Clickable / steppable tabs: Live Flow · Memory & Evals · Building Blocks
   - Hover, focus, or click any node to smoothly expand its details
   ========================================================================== */

const FLOWS = {
  live: {
    label: 'Live Flow',
    accent: 'emerald',
    steps: [
      {
        num: '01',
        title: 'Alert → Session',
        desc: 'Monitoring alert payload triggers a new stateful LangGraph session on the backend and checks incident memory first.',
        chips: ['Alert Payload', 'Stateful Session', 'Memory Lookup'],
      },
      {
        num: '02',
        title: 'Planner LLM',
        desc: 'Analyzes alert context, prior incident patterns, and service metadata to draft a structured investigation plan.',
        chips: ['Context Analysis', 'Investigation Plan'],
      },
      {
        num: '03',
        title: 'Orchestrator',
        desc: 'Leads execution step by step, dispatching scoped checks to specialists and pulling fresh telemetry via custom backend tools.',
        chips: ['Dynamic Routing', 'Custom Backend Tools', 'Step Telemetry'],
      },
      {
        num: '04',
        title: '5 Specialists',
        desc: 'Each specialist runs in its own isolated context window over a shared filesystem inside sandboxed environments.',
        chips: ['Log Search Agent', 'DB Agent', 'Filesystem Agent', 'Kafka Agent', 'K8s Pod Agent'],
      },
      {
        num: '05',
        title: 'Approve → RCA',
        desc: 'Synthesizes findings into a ready-to-fix RCA. Sensitive actions pause for human draft approval before posting to Teams or email.',
        chips: ['Permission Gate', 'Human Approval', 'Teams / Email', 'MCP'],
      },
    ],
  },
  eval: {
    label: 'Memory & Evals',
    accent: 'indigo',
    steps: [
      {
        num: '01',
        title: 'Memory Store',
        desc: 'Coordinator checks past incidents before diagnosing recurring patterns and writes resolved RCAs back when done.',
        chips: ['Past Incidents', 'Pattern Recall', 'Write-back'],
      },
      {
        num: '02',
        title: 'Unknown Issue',
        desc: 'Unseen production failure modes that are not yet covered by existing eval scenarios are flagged automatically.',
        chips: ['Novel Failure', 'Gap Capture'],
      },
      {
        num: '03',
        title: 'Daily Eval Job',
        desc: 'A separate scheduled job replays each unknown issue offline and drafts the expected RCA investigation steps.',
        chips: ['Offline Replay', 'Expected Steps'],
      },
      {
        num: '04',
        title: 'Dev Approval',
        desc: 'Developers review the drafted investigation path and approve or refine the expected outcome before promotion.',
        chips: ['Human-in-the-Loop', 'Quality Review'],
      },
      {
        num: '05',
        title: 'Eval Test Suite',
        desc: 'Approved scenarios join the regression eval suite and outcome graders so the system gets sharper with every outage.',
        chips: ['Regression Guard', 'Outcome Graders'],
      },
    ],
  },
};

const BLOCKS = [
  {
    title: 'Sessions & Sandboxes',
    desc: 'One stateful session per alert; each specialist runs in its own isolated context window over a shared filesystem inside sandboxed environments.',
  },
  {
    title: 'Custom Tools & MCP',
    desc: 'Backend tool callbacks return live monitoring data to the same session, paired with MCP connectors for Teams, Slack, and Jira.',
  },
  {
    title: 'Incident Memory',
    desc: 'Reads past incidents before starting to flag recurring patterns, then writes resolved RCAs back so future alerts start with context.',
  },
  {
    title: 'Permission Policy',
    desc: 'Sensitive outbound actions pause for human draft approval before anything goes out to Teams or email.',
  },
];

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function initTriageFlow() {
  const root = document.getElementById('triage-interactive');
  if (!root) return;

  let activeTab = 'live'; // 'live' | 'eval' | 'blocks'
  let lockedIdx = null;   // null = collapsed until hover or click
  let hoverIdx = null;
  let openBlockIdx = null;

  const currentFlow = () => FLOWS[activeTab];
  const shownIdx = () => (hoverIdx !== null ? hoverIdx : lockedIdx);

  function renderDetail() {
    const drawer = root.querySelector('.tf-detail-wrap');
    const body = root.querySelector('.tf-detail-body');
    const flow = currentFlow();
    if (!drawer || !body || !flow) return;

    const idx = shownIdx();
    const isOpen = idx !== null;
    drawer.classList.toggle('is-open', isOpen);
    drawer.setAttribute('aria-hidden', String(!isOpen));

    const fill = root.querySelector('.tf-rail-fill');
    if (fill) {
      const pct = idx === null ? 0 : idx / (flow.steps.length - 1);
      fill.style.transform = `scaleX(${pct.toFixed(4)})`;
    }

    root.querySelectorAll('.tf-node').forEach((btn, i) => {
      const selected = i === idx;
      btn.classList.toggle('is-active', selected);
      btn.classList.toggle('is-passed', idx !== null && i < idx);
      btn.setAttribute('aria-pressed', String(i === lockedIdx));
    });

    const stepLabel = root.querySelector('.tf-step-counter');
    if (stepLabel) {
      stepLabel.textContent = idx === null ? 'Hover or click a stage' : `${String(idx + 1).padStart(2, '0')} / ${String(flow.steps.length).padStart(2, '0')}`;
    }

    if (idx !== null) {
      const step = flow.steps[idx];
      body.innerHTML = `
        <div class="tf-detail-head">
          <span class="tf-detail-kicker mono">STAGE ${step.num} · ${escapeHtml(step.title)}</span>
        </div>
        <p class="tf-detail-desc">${escapeHtml(step.desc)}</p>
        <div class="tf-detail-chips">
          ${step.chips.map((c) => `<span class="chip ${flow.accent === 'indigo' ? '' : 'chip-accent'}">${escapeHtml(c)}</span>`).join('')}
        </div>`;
    }
  }

  function render() {
    const isFlow = activeTab === 'live' || activeTab === 'eval';
    const flow = isFlow ? FLOWS[activeTab] : null;

    root.innerHTML = `
      <div class="tf-toolbar">
        <div class="tf-tabs" role="tablist" aria-label="Issue Triage architecture views">
          <button type="button" class="tf-tab" role="tab" data-tf-tab="live" aria-selected="${activeTab === 'live'}">Live Flow</button>
          <button type="button" class="tf-tab" role="tab" data-tf-tab="eval" aria-selected="${activeTab === 'eval'}">Memory &amp; Evals</button>
          <button type="button" class="tf-tab" role="tab" data-tf-tab="blocks" aria-selected="${activeTab === 'blocks'}">Building Blocks</button>
        </div>
        ${
          isFlow
            ? `<div class="tf-stepper">
                <span class="tf-step-counter mono">Hover or click a stage</span>
                <button type="button" class="icon-btn tf-step-btn" data-tf-step="-1" aria-label="Previous stage">‹</button>
                <button type="button" class="icon-btn tf-step-btn" data-tf-step="1" aria-label="Next stage">›</button>
              </div>`
            : `<span class="tf-step-counter mono">Hover or tap to expand</span>`
        }
      </div>

      ${
        isFlow
          ? `<div class="tf-stage" data-accent="${flow.accent}">
              <div class="tf-nodes-wrap">
                <div class="tf-rail" aria-hidden="true"><div class="tf-rail-fill"></div></div>
                <ol class="tf-nodes" role="group" aria-label="${escapeHtml(flow.label)} stages">
                  ${flow.steps
                    .map(
                      (s, i) => `
                      <li>
                        <button type="button" class="tf-node" data-tf-node="${i}" aria-pressed="${i === lockedIdx}">
                          <span class="tf-node-dot">${s.num}</span>
                          <span class="tf-node-title">${escapeHtml(s.title)}</span>
                        </button>
                      </li>`,
                    )
                    .join('')}
                </ol>
              </div>
              <div class="tf-detail-wrap" aria-hidden="true">
                <div class="tf-detail-inner">
                  <div class="tf-detail-body"></div>
                </div>
              </div>
            </div>`
          : `<div class="tf-blocks">
              ${BLOCKS.map(
                (b, i) => `
                <button type="button" class="tf-block${openBlockIdx === i ? ' is-open' : ''}" data-tf-block="${i}" aria-expanded="${openBlockIdx === i}">
                  <div class="tf-block-head">
                    <strong>${escapeHtml(b.title)}</strong>
                    <span class="tf-block-plus" aria-hidden="true">+</span>
                  </div>
                  <div class="tf-block-collapse">
                    <p>${escapeHtml(b.desc)}</p>
                  </div>
                </button>`,
              ).join('')}
            </div>`
      }
    `;

    if (isFlow) renderDetail();
  }

  root.addEventListener('click', (e) => {
    const tabBtn = e.target.closest('[data-tf-tab]');
    if (tabBtn) {
      const next = tabBtn.dataset.tfTab;
      if (next !== activeTab) {
        activeTab = next;
        lockedIdx = null;
        hoverIdx = null;
        openBlockIdx = null;
        render();
      }
      return;
    }

    const stepBtn = e.target.closest('[data-tf-step]');
    if (stepBtn && FLOWS[activeTab]) {
      const len = FLOWS[activeTab].steps.length;
      const delta = Number(stepBtn.dataset.tfStep);
      if (lockedIdx === null) lockedIdx = delta > 0 ? 0 : len - 1;
      else lockedIdx = (lockedIdx + delta + len) % len;
      hoverIdx = null;
      renderDetail();
      return;
    }

    const nodeBtn = e.target.closest('[data-tf-node]');
    if (nodeBtn) {
      const idx = Number(nodeBtn.dataset.tfNode);
      lockedIdx = lockedIdx === idx ? null : idx;
      hoverIdx = null;
      renderDetail();
      return;
    }

    const blockBtn = e.target.closest('[data-tf-block]');
    if (blockBtn) {
      const idx = Number(blockBtn.dataset.tfBlock);
      openBlockIdx = openBlockIdx === idx ? null : idx;
      root.querySelectorAll('.tf-block').forEach((el, i) => {
        const isOpen = i === openBlockIdx;
        el.classList.toggle('is-open', isOpen);
        el.setAttribute('aria-expanded', String(isOpen));
      });
    }
  });

  // Hover-to-expand preview for flowchart nodes (desktop pointer devices)
  root.addEventListener('pointerover', (e) => {
    if (e.pointerType !== 'mouse') return;
    const nodeBtn = e.target.closest('[data-tf-node]');
    if (nodeBtn) {
      hoverIdx = Number(nodeBtn.dataset.tfNode);
      renderDetail();
    }
  });

  root.addEventListener('pointerleave', (e) => {
    if (e.pointerType !== 'mouse') return;
    if (hoverIdx !== null) {
      hoverIdx = null;
      renderDetail();
    }
  });

  root.addEventListener('focusin', (e) => {
    const nodeBtn = e.target.closest('[data-tf-node]');
    if (nodeBtn) {
      hoverIdx = Number(nodeBtn.dataset.tfNode);
      renderDetail();
    }
  });

  root.addEventListener('focusout', (e) => {
    if (!root.contains(e.relatedTarget) && hoverIdx !== null) {
      hoverIdx = null;
      renderDetail();
    }
  });

  render();
}
