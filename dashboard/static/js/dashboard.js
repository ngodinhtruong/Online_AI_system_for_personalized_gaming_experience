const state = {
  running: true,
  timer: null,
  refreshMs: 1000,
  lastUsersByLabel: {},
  lastLabelStats: null,
  lastTimeline: null,
  lastMetrics: null,
  filterText: ""
};

function nowStr() {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const mi = String(d.getMinutes()).padStart(2, "0");
  const ss = String(d.getSeconds()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd} ${hh}:${mi}:${ss}`;
}

function setStatus(running) {
  state.running = running;
  document.getElementById("statusText").textContent = running ? "Running" : "Paused";
  document.getElementById("btnToggle").textContent = running ? "Pause" : "Resume";
}

function safeText(v) {
  if (v === null || v === undefined) return "";
  return String(v);
}

function getColumns(rows) {
  if (!rows || rows.length === 0) return [];
  const keys = Object.keys(rows[0]);
  const prefer = ["player_id", "prediction", "predicted_label", "PredictedEngagement", "created_at"];
  const ordered = [];
  for (const k of prefer) if (keys.includes(k)) ordered.push(k);
  for (const k of keys) if (!ordered.includes(k)) ordered.push(k);
  return ordered.slice(0, 12);
}

function rowMatchesFilter(row, filterText) {
  if (!filterText) return true;
  const ft = filterText.toLowerCase();
  for (const k of Object.keys(row)) {
    const v = safeText(row[k]).toLowerCase();
    if (v.includes(ft)) return true;
  }
  return false;
}

function renderAccordion(data) {
  const root = document.getElementById("accRoot");
  const labels = Object.keys(data || {}).sort((a, b) => {
    const na = Number(a), nb = Number(b);
    if (!Number.isNaN(na) && !Number.isNaN(nb)) return na - nb;
    return a.localeCompare(b);
  });

  let totalRows = 0;
  let html = "";

  for (const label of labels) {
    const rowsAll = data[label] || [];
    const rows = rowsAll.filter(r => rowMatchesFilter(r, state.filterText));
    totalRows += rows.length;

    const cols = getColumns(rows.length ? rows : rowsAll);
    const countText = `${rows.length}/${rowsAll.length}`;

    html += `<div class="accItem">`;
    html += `<button class="accBtn" type="button" data-label="${label}">`;
    html += `<div>Label ${safeText(label)}</div>`;
    html += `<span>${countText} rows</span>`;
    html += `</button>`;
    html += `<div class="accBody" id="accBody_${label}">`;

    if (!rows.length) {
      html += `<div class="muted">No rows match current filter</div>`;
    } else {
      html += `<div style="max-height:420px; overflow:auto; border-radius:12px; border:1px solid rgba(255,255,255,.06);">`;
      html += `<table><thead><tr>`;
      for (const c of cols) html += `<th>${safeText(c)}</th>`;
      html += `</tr></thead><tbody>`;

      for (const r of rows) {
        html += `<tr>`;
        for (const c of cols) html += `<td>${safeText(r[c])}</td>`;
        html += `</tr>`;
      }
      html += `</tbody></table></div>`;
    }

    html += `</div></div>`;
  }

  root.innerHTML = html;
  document.getElementById("tableMeta").textContent = `${labels.length} labels, ${totalRows} visible rows`;

  const btns = root.querySelectorAll(".accBtn");
  btns.forEach(btn => {
    btn.addEventListener("click", () => {
      const label = btn.getAttribute("data-label");
      const body = document.getElementById(`accBody_${label}`);
      body.classList.toggle("open");
    });
  });
}

function plotTimeline(d) {
  const el = document.getElementById("timelineChart");
  if (!d || !d.time) return;

  const layout = {
    margin: { l: 45, r: 20, t: 10, b: 40 },
    paper_bgcolor: "rgba(0,0,0,0)",
    plot_bgcolor: "rgba(0,0,0,0)",
    xaxis: { title: "Time", gridcolor: "rgba(255,255,255,0.08)", tickfont: { color: "rgba(231,238,252,0.85)" } },
    yaxis: { title: "Rows", gridcolor: "rgba(255,255,255,0.08)", tickfont: { color: "rgba(231,238,252,0.85)" } },
    legend: { orientation: "h", x: 0, y: 1.15, font: { color: "rgba(231,238,252,0.85)" } }
  };

  const config = { responsive: true, displayModeBar: false };

  Plotly.react(el, [
    { x: d.time, y: d.input, name: "Input", type: "scatter", mode: "lines" },
    { x: d.time, y: d.processed, name: "Processed", type: "scatter", mode: "lines" }
  ], layout, config);

  const n = d.time.length;
  const meta = n ? `points: ${n}, last: ${d.time[n - 1]}` : "no data";
  document.getElementById("timelineMeta").textContent = meta;
}

function plotLabels(d) {
  if (!d || !d.labels || d.labels.length === 0) return;

  const baseLayout = {
    margin: { l: 45, r: 20, t: 10, b: 45 },
    paper_bgcolor: "rgba(0,0,0,0)",
    plot_bgcolor: "rgba(0,0,0,0)",
    xaxis: { gridcolor: "rgba(255,255,255,0.08)", tickfont: { color: "rgba(231,238,252,0.85)" } },
    yaxis: { gridcolor: "rgba(255,255,255,0.08)", tickfont: { color: "rgba(231,238,252,0.85)" } }
  };
  const config = { responsive: true, displayModeBar: false };

  Plotly.react("labelBar", [{
    x: d.labels,
    y: d.counts,
    type: "bar"
  }], baseLayout, config);

  Plotly.react("labelPie", [{
    labels: d.labels,
    values: d.counts,
    type: "pie",
    textinfo: "label+percent"
  }], {
    margin: { l: 10, r: 10, t: 10, b: 10 },
    paper_bgcolor: "rgba(0,0,0,0)",
    plot_bgcolor: "rgba(0,0,0,0)",
    legend: { font: { color: "rgba(231,238,252,0.85)" } }
  }, config);
}

function applyMetrics(d) {
  if (!d) return;
  state.lastMetrics = d;

  document.getElementById("kpiTotalInput").textContent = safeText(d.total_input);
  document.getElementById("kpiTotalPred").textContent = safeText(d.total_predictions);
  document.getElementById("kpiTotalPlayers").textContent = safeText(d.total_players);
  document.getElementById("kpiSparkRate").textContent = safeText(d.spark_rate);

  const lag = Math.max(0, (d.total_input || 0) - (d.total_predictions || 0));
  document.getElementById("lagVal").textContent = safeText(lag);
}

async function fetchJson(url) {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error(`${url} ${res.status}`);
  return await res.json();
}

async function refreshAll() {
  if (!state.running) return;

  try {
    const [m, t, ls, ub] = await Promise.all([
      fetchJson("/api/metrics"),
      fetchJson("/api/timeline"),
      fetchJson("/api/label_stats"),
      fetchJson("/api/users_by_label")
    ]);

    applyMetrics(m);
    state.lastTimeline = t;
    state.lastLabelStats = ls;
    state.lastUsersByLabel = ub;

    plotTimeline(t);
    plotLabels(ls);
    renderAccordion(ub);

    document.getElementById("lastUpdated").textContent = nowStr();
  } catch (e) {
    document.getElementById("statusText").textContent = "Error";
  }
}

function startTimer() {
  if (state.timer) clearInterval(state.timer);
  state.timer = setInterval(refreshAll, state.refreshMs);
}

function initUi() {
  document.getElementById("refreshMs").addEventListener("change", (ev) => {
    const v = Number(ev.target.value);
    state.refreshMs = Number.isFinite(v) ? v : 1000;
    startTimer();
  });

  document.getElementById("btnToggle").addEventListener("click", () => {
    setStatus(!state.running);
    if (state.running) refreshAll();
  });

  document.getElementById("btnRefresh").addEventListener("click", () => {
    refreshAll();
  });

  document.getElementById("btnCollapse").addEventListener("click", () => {
    const bodies = document.querySelectorAll(".accBody");
    bodies.forEach(b => b.classList.remove("open"));
  });

  document.getElementById("tableFilter").addEventListener("input", (ev) => {
    state.filterText = (ev.target.value || "").trim();
    renderAccordion(state.lastUsersByLabel || {});
  });

  setStatus(true);
  startTimer();
  refreshAll();
}

document.addEventListener("DOMContentLoaded", initUi);
