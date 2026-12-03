/* VPVS Main Application Controller */
(function (global) {
  "use strict";

  const Store = global.VPVSStore;
  const Diagrams = global.VPVSDiagrams;

  let currentView = "home";
  let currentDfdLevel = "1";
  let wardenPhotoDataUrl = "";
  let lastFilteredReportRows = [];

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatRs(num) {
    return "Rs. " + Number(num || 0).toLocaleString("en-IN");
  }

  function toast(msg, type) {
    const wrap = document.getElementById("toast-container");
    const el = document.createElement("div");
    el.className = "toast" + (type === "warn" ? " toast-warn" : type === "error" ? " toast-error" : "");
    el.textContent = msg;
    wrap.appendChild(el);
    setTimeout(() => {
      el.remove();
    }, 3800);
  }

  function switchView(viewName, subTab) {
    currentView = viewName;
    document.querySelectorAll(".view-section").forEach((s) => s.classList.remove("active"));
    const target = document.getElementById("view-" + viewName);
    if (target) target.classList.add("active");

    document.querySelectorAll(".nav-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.view === viewName);
    });

    if (viewName === "admin" && subTab) {
      switchAdminTab(subTab);
    }

    renderActiveView();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function switchAdminTab(tabName) {
    document.querySelectorAll("[data-admintab]").forEach((b) => {
      b.classList.toggle("active", b.dataset.admintab === tabName);
    });
    document.querySelectorAll("#view-admin .subtab-panel").forEach((p) => {
      p.classList.toggle("active", p.id === "admintab-" + tabName);
    });
    renderAdmin();
  }

  function switchDocsTab(tabName) {
    document.querySelectorAll("[data-docstab]").forEach((b) => {
      b.classList.toggle("active", b.dataset.docstab === tabName);
    });
    document.querySelectorAll("#view-docs .subtab-panel").forEach((p) => {
      p.classList.toggle("active", p.id === "docstab-" + tabName);
    });
  }

  function renderActiveView() {
    renderHome();
    if (currentView === "citizen") renderCitizenResults();
    if (currentView === "warden") populateViolationSelects();
    if (currentView === "admin") renderAdmin();
    if (currentView === "docs") renderDocs();
    updateDisputeBadge();
  }

  function updateDisputeBadge() {
    const pending = Store.getState().d4Disputes.filter((d) => d.status === "Pending Review").length;
    const badge = document.getElementById("badge-pending-disputes");
    if (badge) badge.textContent = String(pending);
  }

  /* ==================== HOME VIEW ==================== */
  function renderHome() {
    const st = Store.getState();
    const total = st.d1Violations.length;
    const paidSum = st.d3Payments.reduce((acc, p) => acc + p.amount, 0);
    const pendingFines = st.d1Violations
      .filter((v) => v.status === "Issued" || v.status === "Active")
      .reduce((acc, v) => acc + v.totalFine, 0);
    const pendingDisputes = st.d4Disputes.filter((d) => d.status === "Pending Review").length;

    const kpiHtml = `
      <div class="kpi-mini"><span>Total Citations (D1)</span><strong>${total}</strong></div>
      <div class="kpi-mini"><span>Collected Revenue (D3)</span><strong>${formatRs(paidSum)}</strong></div>
      <div class="kpi-mini"><span>Outstanding Fines</span><strong>${formatRs(pendingFines)}</strong></div>
      <div class="kpi-mini"><span>Pending Disputes (D4)</span><strong>${pendingDisputes}</strong></div>
    `;
    document.getElementById("home-kpis").innerHTML = kpiHtml;

    const totalLookups = (st.stats.cacheHits || 0) + (st.stats.cacheMisses || 0);
    const hitRate = totalLookups ? Math.round((st.stats.cacheHits / totalLookups) * 100) : 0;
    document.getElementById("home-cache-rate").textContent = `${hitRate}% (${st.stats.cacheHits}/${totalLookups} hits)`;
    document.getElementById("home-cache-bar").style.width = `${hitRate}%`;

    const tbody = document.getElementById("home-recent-tbody");
    tbody.innerHTML = st.d1Violations.slice(0, 6).map((v) => `
      <tr>
        <td class="mono"><strong>${esc(v.challanId)}</strong></td>
        <td class="mono">${esc(v.plate)}</td>
        <td><code>${esc(v.violationCode)}</code> ${esc(v.violationTitle)}</td>
        <td><div>${esc(v.zone)}</div><small class="muted">${esc(v.timestamp)}</small></td>
        <td><strong>${formatRs(v.totalFine)}</strong></td>
        <td><span class="status-badge status-${esc(v.status.split(" ")[0])}">${esc(v.status)}</span></td>
        <td><button class="btn btn-outline btn-sm" data-inspect-challan="${esc(v.challanId)}">View / Pay</button></td>
      </tr>
    `).join("");
  }

  /* ==================== CITIZEN PORTAL (P3.0 & P4.0) ==================== */
  function renderCitizenResults(overrideQuery) {
    const input = document.getElementById("citizen-query");
    const query = (overrideQuery !== undefined ? overrideQuery : input.value).trim().toUpperCase();
    const st = Store.getState();

    const matches = query
      ? st.d1Violations.filter(
          (v) => v.challanId.toUpperCase().includes(query) || v.plate.toUpperCase().includes(query)
        )
      : st.d1Violations;

    const container = document.getElementById("citizen-results");
    if (!matches.length) {
      container.innerHTML = `
        <div class="card" style="grid-column:1/-1;text-align:center;padding:2rem;">
          <h3>No E-Challan Records Found</h3>
          <p class="muted">No citations matched <code>${esc(query)}</code> in Data Store D1. Try one of the quick lookup samples above or click "Show All Demo Citations".</p>
        </div>`;
      return;
    }

    container.innerHTML = matches.map((v) => {
      const txn = st.d3Payments.find((p) => p.challanId === v.challanId);
      const disp = st.d4Disputes.find((d) => d.challanId === v.challanId);
      const canPay = v.status === "Issued" || v.status === "Active";
      const canAppeal = v.status === "Issued" || v.status === "Active";

      return `
        <article class="challan-card">
          <div class="challan-card-top">
            <div>
              <div class="challan-id-label">${esc(v.challanId)}</div>
              <small class="muted">Plate: <strong class="mono">${esc(v.plate)}</strong> · Owner: ${esc(v.ownerName)}</small>
            </div>
            <span class="status-badge status-${esc(v.status.split(" ")[0])}">${esc(v.status)}</span>
          </div>

          <div class="challan-photo-wrap">
            <img src="${esc(v.photoUrl)}" alt="Violation photo evidence for ${esc(v.challanId)}" />
            <div class="photo-overlay-badge">
              <span>GPS: ${esc(v.gps)}</span>
              <span>${esc(v.timestamp)}</span>
            </div>
          </div>

          <div class="challan-body">
            <div class="meta-kv-grid">
              <div class="meta-kv"><span>Violation</span><strong>${esc(v.violationCode)} — ${esc(v.violationTitle)}</strong></div>
              <div class="meta-kv"><span>Patrol Zone</span><strong>${esc(v.zone)}</strong></div>
              <div class="meta-kv"><span>Warden / Lookup</span><strong>${esc(v.wardenId)} (${v.cacheHit ? "D2 Cache Hit" : "RTO Sync"})</strong></div>
              <div class="meta-kv"><span>Payment Due Date</span><strong>${esc(v.dueDate)}</strong></div>
            </div>

            <div class="fine-breakdown">
              <div class="fine-line"><span>Base Statutory Fine</span><span>${formatRs(v.baseFine)}</span></div>
              <div class="fine-line"><span>Repeat-Offender Surcharge</span><span>${formatRs(v.repeatPenalty)}</span></div>
              <div class="fine-line fine-total"><span>Total Payable</span><span>${formatRs(v.totalFine)}</span></div>
            </div>

            ${disp ? `<div class="alert alert-info"><strong>Dispute ${esc(disp.disputeId)} (${esc(disp.status)}):</strong> ${esc(disp.reason)}${disp.reviewerNotes ? `<br/><small>Reviewer: ${esc(disp.reviewerNotes)}</small>` : ""}</div>` : ""}
            ${txn ? `<div class="alert" style="background:#ecfdf5;border:1px solid #a7f3d0;color:#065f46;"><strong>Settled:</strong> ${esc(txn.txnId)} (${esc(txn.methodToken)}) on ${esc(txn.paidAt)}</div>` : ""}

            <div class="challan-actions">
              ${canPay ? `<button class="btn btn-emerald btn-sm" data-open-pay="${esc(v.challanId)}">Pay Now (${formatRs(v.totalFine)})</button>` : ""}
              ${canAppeal ? `<button class="btn btn-outline btn-sm" data-open-dispute="${esc(v.challanId)}">Raise Dispute / Appeal</button>` : ""}
              ${txn ? `<button class="btn btn-primary btn-sm" data-open-receipt="${esc(v.challanId)}">View / Print Digital Receipt</button>` : ""}
            </div>
          </div>
        </article>`;
    }).join("");
  }

  /* ==================== PAYMENT & DISPUTE MODALS ==================== */
  function openPaymentModal(challanId) {
    const rec = Store.getState().d1Violations.find((v) => v.challanId === challanId);
    if (!rec) return;
    document.getElementById("pay-challan-id").value = rec.challanId;
    document.getElementById("pay-summary-box").innerHTML = `
      <div><strong>Challan ID:</strong> <span class="mono">${esc(rec.challanId)}</span> · <strong>Plate:</strong> <span class="mono">${esc(rec.plate)}</span></div>
      <div><strong>Violation:</strong> ${esc(rec.violationTitle)}</div>
      <div style="margin-top:0.35rem;font-size:1.05rem;"><strong>Payable Amount:</strong> <span style="color:#059669;font-weight:800;">${formatRs(rec.totalFine)}</span></div>
    `;
    document.getElementById("modal-payment").classList.remove("hidden");
  }

  function openDisputeModal(challanId) {
    const rec = Store.getState().d1Violations.find((v) => v.challanId === challanId);
    if (!rec) return;
    document.getElementById("disp-challan-id").value = rec.challanId;
    document.getElementById("disp-summary-box").innerHTML = `
      <div><strong>Challan ID:</strong> <span class="mono">${esc(rec.challanId)}</span> · <strong>Plate:</strong> <span class="mono">${esc(rec.plate)}</span></div>
      <div><strong>Recorded At:</strong> ${esc(rec.timestamp)} · ${esc(rec.zone)}</div>
    `;
    document.getElementById("disp-statement").value = "";
    document.getElementById("modal-dispute").classList.remove("hidden");
  }

  function openReceiptModal(challanId) {
    const st = Store.getState();
    const rec = st.d1Violations.find((v) => v.challanId === challanId);
    const txn = st.d3Payments.find((p) => p.challanId === challanId);
    if (!rec || !txn) return;

    document.getElementById("receipt-print-area").innerHTML = `
      <div class="receipt-sheet">
        <div class="receipt-top">
          <div>
            <div style="font-size:0.75rem;text-transform:uppercase;letter-spacing:0.06em;color:#475569;">Municipal Traffic Enforcement &amp; Smart Mobility Authority</div>
            <h3 style="margin:0.2rem 0;">VPVS Official Digital Payment Receipt</h3>
            <small class="muted">Process 3.0 · PCI-DSS Tokenized Reconciliation</small>
          </div>
          <div class="receipt-stamp">PAID &amp; SETTLED</div>
        </div>
        <div class="meta-kv-grid" style="margin-bottom:1rem;">
          <div class="meta-kv"><span>Gateway Transaction ID</span><strong class="mono">${esc(txn.txnId)}</strong></div>
          <div class="meta-kv"><span>Authorization Code</span><strong class="mono">${esc(txn.authCode)}</strong></div>
          <div class="meta-kv"><span>E-Challan ID</span><strong class="mono">${esc(rec.challanId)}</strong></div>
          <div class="meta-kv"><span>Vehicle License Plate</span><strong class="mono">${esc(rec.plate)}</strong></div>
          <div class="meta-kv"><span>Registered Owner</span><strong>${esc(rec.ownerName)}</strong></div>
          <div class="meta-kv"><span>Payment Timestamp</span><strong>${esc(txn.paidAt)}</strong></div>
          <div class="meta-kv"><span>Payment Method Token</span><strong>${esc(txn.methodToken)}</strong></div>
          <div class="meta-kv"><span>Violation Code</span><strong>${esc(rec.violationCode)} — ${esc(rec.violationTitle)}</strong></div>
        </div>
        <div class="fine-breakdown">
          <div class="fine-line"><span>Base Fine</span><span>${formatRs(rec.baseFine)}</span></div>
          <div class="fine-line"><span>Repeat Penalty</span><span>${formatRs(rec.repeatPenalty)}</span></div>
          <div class="fine-line fine-total"><span>Total Amount Settled</span><span>${formatRs(txn.amount)}</span></div>
        </div>
        <p style="margin-top:0.9rem;font-size:0.76rem;color:#475569;">
          This computer-generated receipt confirms atomic settlement across Data Stores D1 (Violation Records) and D3 (Payment Transactions).
        </p>
      </div>
    `;
    document.getElementById("modal-receipt").classList.remove("hidden");
  }

  /* ==================== WARDEN CONSOLE (P1.0 & P2.0) ==================== */
  function populateViolationSelects() {
    const rules = Store.getState().fineRules;
    const wSel = document.getElementById("w-violation");
    const curW = wSel.value;
    wSel.innerHTML = rules.map((r) =>
      `<option value="${esc(r.code)}">${esc(r.code)} — ${esc(r.title)} (${formatRs(r.baseFine)})</option>`
    ).join("");
    if (curW) wSel.value = curW;

    const repCat = document.getElementById("rep-category");
    if (repCat) {
      const curR = repCat.value;
      repCat.innerHTML = `<option value="ALL">All Categories</option>` + rules.map((r) =>
        `<option value="${esc(r.code)}">${esc(r.code)} — ${esc(r.title)}</option>`
      ).join("");
      if (curR) repCat.value = curR;
    }
  }

  function resetPipelineUI() {
    document.getElementById("pipeline-status-badge").textContent = "Idle";
    document.querySelectorAll("#warden-pipeline-steps li").forEach((li) => {
      li.className = "";
    });
  }

  function animatePipeline(result) {
    const steps = document.querySelectorAll("#warden-pipeline-steps li");
    const badge = document.getElementById("pipeline-status-badge");
    badge.textContent = "Executing...";
    steps.forEach((li) => { li.className = ""; });

    const setStep = (code, cls, text) => {
      const li = document.querySelector(`#warden-pipeline-steps li[data-step="${code}"]`);
      if (!li) return;
      li.className = cls;
      li.querySelector(".p-step-detail").textContent = text;
    };

    setStep("1.0", "step-running", "Validating syntax, GPS & photo evidence...");
    setTimeout(() => {
      setStep("1.0", "step-done", `Persisted ${result.record.challanId} to D1 ('Unprocessed')`);
      setStep("2.1", "step-running", `Querying D2 Owner Cache for ${result.record.plate}...`);
    }, 220);

    setTimeout(() => {
      if (result.cacheHit) {
        setStep("2.1", "step-done", `CACHE HIT (< 45 ms) — Owner: ${result.ownerData.ownerName}`);
        setStep("2.2", "step-skipped", "Skipped external RTO API (D2 cache hit saved API quota)");
      } else {
        setStep("2.1", "step-done", "CACHE MISS in D2 — forwarding to Sub-process 2.2");
        setStep("2.2", "step-done", `RTO API fetched ${result.ownerData.ownerName} & cached in D2`);
      }
      setStep("2.3", "step-running", "Checking D1 repeat history & computing fine...");
    }, 520);

    setTimeout(() => {
      setStep("2.3", "step-done", `Base ${formatRs(result.record.baseFine)} + Repeat ${formatRs(result.record.repeatPenalty)} = ${formatRs(result.record.totalFine)}`);
      setStep("2.4", "step-done", `SMS/Email dispatched to ${result.ownerData.phone} · D1 = 'Issued'`);
      badge.textContent = "Completed (Issued)";
      renderThermalSlip(result);
    }, 850);
  }

  function renderThermalSlip(result) {
    const r = result.record;
    const slipEl = document.getElementById("warden-ticket-output");
    slipEl.className = "thermal-slip";
    slipEl.innerHTML = `
      <h4>MUNICIPAL PARKING ENFORCEMENT SLIP</h4>
      <div class="thermal-row"><span>E-Challan ID:</span><strong>${esc(r.challanId)}</strong></div>
      <div class="thermal-row"><span>License Plate:</span><strong>${esc(r.plate)}</strong></div>
      <div class="thermal-row"><span>Owner (RTO):</span><span>${esc(r.ownerName)}</span></div>
      <div class="thermal-row"><span>Violation:</span><span>${esc(r.violationCode)}</span></div>
      <div class="thermal-row"><span>Zone:</span><span>${esc(r.zone.split("—")[0].trim())}</span></div>
      <div class="thermal-row"><span>GPS:</span><span>${esc(r.gps)}</span></div>
      <div class="thermal-row"><span>Issued At:</span><span>${esc(r.timestamp)}</span></div>
      <div class="thermal-row"><span>Lookup Mode:</span><span>${result.cacheHit ? "D2 Cache Hit" : "RTO API Fetch"}</span></div>
      <div class="thermal-row" style="border-top:1px dashed #64748b;margin-top:0.35rem;padding-top:0.35rem;">
        <strong>TOTAL FINE:</strong><strong>${formatRs(r.totalFine)}</strong>
      </div>
      <div class="thermal-row"><span>Pay Due Date:</span><span>${esc(r.dueDate)}</span></div>
      <div style="text-align:center;margin-top:0.5rem;font-size:0.72rem;">Pay or appeal online at VPVS Citizen Portal</div>
    `;
    document.getElementById("btn-print-slip").disabled = false;
  }

  /* ==================== ADMIN: DISPUTES, REPORTS, RULES, DATA STORES ==================== */
  function renderAdmin() {
    renderAdminDisputes();
    populateViolationSelects();
    renderAdminReports();
    renderAdminRules();
    renderDataStores();
  }

  function renderAdminDisputes() {
    const st = Store.getState();
    const wrap = document.getElementById("admin-disputes-list");
    if (!st.d4Disputes.length) {
      wrap.innerHTML = `<div class="card"><p class="muted">No dispute cases logged in Data Store D4.</p></div>`;
      return;
    }

    wrap.innerHTML = st.d4Disputes.map((d) => {
      const rec = st.d1Violations.find((v) => v.challanId === d.challanId);
      const isPending = d.status === "Pending Review";
      return `
        <div class="dispute-review-card">
          <div class="card-header" style="margin-bottom:0.4rem;">
            <div>
              <strong class="mono">${esc(d.disputeId)}</strong> · Challan <strong class="mono">${esc(d.challanId)}</strong> (${esc(d.plate)})
              <div class="muted">Submitted by ${esc(d.ownerName)} on ${esc(d.submittedAt)}</div>
            </div>
            <span class="status-badge status-${esc(d.status.split(" ")[0])}">${esc(d.status)}</span>
          </div>

          <div class="dispute-compare">
            <div>
              <div class="muted" style="margin-bottom:0.25rem;font-weight:600;">Warden Field Evidence (D1)</div>
              ${rec ? `<img src="${esc(rec.photoUrl)}" alt="Evidence for ${esc(d.challanId)}" />` : ""}
              <small class="muted">${rec ? `${esc(rec.violationCode)} · ${esc(rec.gps)}` : ""}</small>
            </div>
            <div class="dispute-box">
              <strong>Citizen Appeal Reason (D4)</strong>
              <p style="margin-top:0.35rem;"><strong>${esc(d.reason)}</strong></p>
              <p>${esc(d.statement)}</p>
              <small class="muted">Attachment: <code>${esc(d.attachmentName)}</code></small>
            </div>
            <div class="dispute-box">
              <strong>Supervisor Adjudication (FR-4.3)</strong>
              ${isPending ? `
                <div class="form-group" style="margin-top:0.5rem;">
                  <label>Reviewer Decision Notes</label>
                  <input type="text" id="rev-note-${esc(d.disputeId)}" placeholder="Optional adjudication notes..." />
                </div>
                <div class="btn-row" style="margin-top:0.75rem;">
                  <button class="btn btn-emerald btn-sm" data-resolve-dispute="${esc(d.disputeId)}" data-decision="Approved">Approve (Cancel Challan)</button>
                  <button class="btn btn-danger btn-sm" data-resolve-dispute="${esc(d.disputeId)}" data-decision="Rejected">Reject (Mark Active)</button>
                </div>
              ` : `
                <p style="margin-top:0.4rem;"><strong>Decision:</strong> ${esc(d.status)}</p>
                <p><strong>Notes:</strong> ${esc(d.reviewerNotes)}</p>
                <small class="muted">Resolved: ${esc(d.resolvedAt)}</small>
              `}
            </div>
          </div>
        </div>`;
    }).join("");
  }

  function renderAdminReports() {
    const st = Store.getState();
    const zoneFilter = document.getElementById("rep-zone").value;
    const statusFilter = document.getElementById("rep-status").value;
    const catFilter = document.getElementById("rep-category").value;
    const fromDate = document.getElementById("rep-from").value;
    const toDate = document.getElementById("rep-to").value;

    const rows = st.d1Violations.filter((v) => {
      if (zoneFilter !== "ALL" && v.zone !== zoneFilter) return false;
      if (statusFilter !== "ALL" && v.status !== statusFilter) return false;
      if (catFilter !== "ALL" && v.violationCode !== catFilter) return false;
      const vDate = v.timestamp.slice(0, 10);
      if (fromDate && vDate < fromDate) return false;
      if (toDate && vDate > toDate) return false;
      return true;
    });
    lastFilteredReportRows = rows;

    const totalAmt = rows.reduce((a, r) => a + r.totalFine, 0);
    const collectedAmt = rows.filter((r) => r.status === "Paid").reduce((a, r) => a + r.totalFine, 0);
    const outstandingAmt = rows.filter((r) => r.status === "Issued" || r.status === "Active").reduce((a, r) => a + r.totalFine, 0);

    document.getElementById("report-kpis").innerHTML = `
      <div class="kpi-card"><span>Filtered Violations</span><strong>${rows.length}</strong></div>
      <div class="kpi-card"><span>Total Assessed Fines</span><strong>${formatRs(totalAmt)}</strong></div>
      <div class="kpi-card"><span>Collected Revenue (Paid)</span><strong style="color:#059669;">${formatRs(collectedAmt)}</strong></div>
      <div class="kpi-card"><span>Collectible Outstanding</span><strong style="color:#d97706;">${formatRs(outstandingAmt)}</strong></div>
    `;

    // Zone Bar Chart SVG
    const zones = [
      "Zone A — Central Business District",
      "Zone B — Transit & Rail Hub",
      "Zone C — Civic Hospital Corridor",
      "Zone D — Market & Heritage Precinct"
    ];
    const zoneStats = zones.map((z) => {
      const zRows = rows.filter((r) => r.zone === z);
      return {
        label: z.split("—")[0].trim(),
        paid: zRows.filter((r) => r.status === "Paid").reduce((a, r) => a + r.totalFine, 0),
        unpaid: zRows.filter((r) => r.status !== "Paid" && r.status !== "Cancelled").reduce((a, r) => a + r.totalFine, 0)
      };
    });
    const maxZone = Math.max(1000, ...zoneStats.map((z) => z.paid + z.unpaid));
    const barsSvg = zoneStats.map((z, idx) => {
      const y = 18 + idx * 44;
      const paidW = Math.round((z.paid / maxZone) * 280);
      const unpaidW = Math.round((z.unpaid / maxZone) * 280);
      return `
        <text x="8" y="${y + 16}" font-size="12" font-weight="600" fill="#334155">${esc(z.label)}</text>
        <rect x="80" y="${y + 2}" width="${paidW}" height="20" rx="4" fill="#059669"/>
        <rect x="${80 + paidW}" y="${y + 2}" width="${unpaidW}" height="20" rx="4" fill="#f59e0b"/>
        <text x="${88 + paidW + unpaidW}" y="${y + 16}" font-size="11" font-family="monospace" fill="#0f172a">${formatRs(z.paid + z.unpaid)}</text>
      `;
    }).join("");
    document.getElementById("chart-zone-revenue").innerHTML = `
      <svg viewBox="0 0 460 205" xmlns="http://www.w3.org/2000/svg">
        ${barsSvg}
        <rect x="80" y="185" width="12" height="10" rx="2" fill="#059669"/><text x="97" y="194" font-size="11" fill="#475569">Collected (Paid)</text>
        <rect x="200" y="185" width="12" height="10" rx="2" fill="#f59e0b"/><text x="217" y="194" font-size="11" fill="#475569">Pending / Disputed</text>
      </svg>`;

    // Status Breakdown Horizontal Bars
    const statuses = [
      { key: "Paid", color: "#059669" },
      { key: "Issued", color: "#d97706" },
      { key: "Disputed", color: "#2563eb" },
      { key: "Active", color: "#dc2626" },
      { key: "Cancelled", color: "#64748b" }
    ];
    const maxCount = Math.max(1, rows.length);
    const statusSvg = statuses.map((s, idx) => {
      const count = rows.filter((r) => r.status === s.key).length;
      const w = Math.round((count / maxCount) * 260);
      const y = 16 + idx * 36;
      return `
        <text x="8" y="${y + 16}" font-size="12" font-weight="600" fill="#334155">${s.key}</text>
        <rect x="92" y="${y + 3}" width="260" height="18" rx="4" fill="#f1f5f9"/>
        <rect x="92" y="${y + 3}" width="${w}" height="18" rx="4" fill="${s.color}"/>
        <text x="362" y="${y + 16}" font-size="12" font-family="monospace" font-weight="700" fill="#0f172a">${count}</text>
      `;
    }).join("");
    document.getElementById("chart-status-breakdown").innerHTML = `
      <svg viewBox="0 0 420 205" xmlns="http://www.w3.org/2000/svg">${statusSvg}</svg>`;

    document.getElementById("report-table-tbody").innerHTML = rows.map((v) => `
      <tr>
        <td class="mono">${esc(v.challanId)}</td>
        <td class="mono">${esc(v.plate)}</td>
        <td>${esc(v.ownerName)}</td>
        <td><code>${esc(v.violationCode)}</code></td>
        <td>${esc(v.zone.split("—")[0].trim())}</td>
        <td class="mono">${esc(v.timestamp.slice(0, 10))}</td>
        <td><strong>${formatRs(v.totalFine)}</strong></td>
        <td><span class="status-badge status-${esc(v.status.split(" ")[0])}">${esc(v.status)}</span></td>
      </tr>
    `).join("") || `<tr><td colspan="8" class="muted" style="text-align:center;">No records match selected filters.</td></tr>`;
  }

  function exportReportCSV() {
    const headers = ["ChallanID", "Plate", "Owner", "Code", "Violation", "Zone", "Timestamp", "DueDate", "BaseFine", "RepeatPenalty", "TotalFine", "Status"];
    const lines = [headers.join(",")];
    lastFilteredReportRows.forEach((r) => {
      const vals = [r.challanId, r.plate, r.ownerName, r.violationCode, r.violationTitle, r.zone, r.timestamp, r.dueDate, r.baseFine, r.repeatPenalty, r.totalFine, r.status]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`);
      lines.push(vals.join(","));
    });
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `vpvs_enforcement_report_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    toast("CSV report exported (Process 5.0 / FR-5.2).");
  }

  function renderAdminRules() {
    const st = Store.getState();
    document.getElementById("cfg-cache-ttl").value = st.config.cacheTtlDays;
    document.getElementById("rules-tbody").innerHTML = st.fineRules.map((r) => `
      <tr>
        <td class="mono"><strong>${esc(r.code)}</strong></td>
        <td>${esc(r.title)}</td>
        <td><input type="number" class="rule-input" id="rule-base-${esc(r.code)}" value="${esc(r.baseFine)}" /></td>
        <td><input type="number" class="rule-input" id="rule-rep-${esc(r.code)}" value="${esc(r.repeatPenalty)}" /></td>
        <td><input type="number" class="rule-input" id="rule-due-${esc(r.code)}" value="${esc(r.dueDays)}" /></td>
        <td><button class="btn btn-primary btn-sm" data-save-rule="${esc(r.code)}">Save</button></td>
      </tr>
    `).join("");
  }

  function renderDataStores() {
    const st = Store.getState();
    document.getElementById("ds-d1-count").textContent = `${st.d1Violations.length} rows`;
    document.getElementById("ds-d1-tbody").innerHTML = st.d1Violations.map((v) => `
      <tr>
        <td class="mono">${esc(v.challanId)}</td>
        <td class="mono">${esc(v.plate)}</td>
        <td><code>${esc(v.violationCode)}</code></td>
        <td>${formatRs(v.totalFine)}</td>
        <td><span class="status-badge status-${esc(v.status.split(" ")[0])}">${esc(v.status)}</span></td>
      </tr>
    `).join("");

    document.getElementById("ds-d2-count").textContent = `${st.d2OwnerCache.length} rows`;
    document.getElementById("ds-d2-tbody").innerHTML = st.d2OwnerCache.map((c) => `
      <tr>
        <td class="mono">${esc(c.plate)}</td>
        <td>${esc(c.ownerName)}</td>
        <td class="mono">${esc(c.phone)}</td>
        <td>${esc(c.source)}</td>
        <td class="mono">${esc(c.cachedAt.slice(0, 16))}</td>
      </tr>
    `).join("");

    document.getElementById("ds-d3-count").textContent = `${st.d3Payments.length} rows`;
    document.getElementById("ds-d3-tbody").innerHTML = st.d3Payments.map((p) => `
      <tr>
        <td class="mono">${esc(p.txnId)}</td>
        <td class="mono">${esc(p.challanId)}</td>
        <td>${esc(p.methodToken)}</td>
        <td>${formatRs(p.amount)}</td>
        <td class="mono">${esc(p.paidAt)}</td>
      </tr>
    `).join("");

    document.getElementById("ds-d4-count").textContent = `${st.d4Disputes.length} rows`;
    document.getElementById("ds-d4-tbody").innerHTML = st.d4Disputes.map((d) => `
      <tr>
        <td class="mono">${esc(d.disputeId)}</td>
        <td class="mono">${esc(d.challanId)}</td>
        <td>${esc(d.reason)}</td>
        <td><span class="status-badge status-${esc(d.status.split(" ")[0])}">${esc(d.status)}</span></td>
        <td>${esc(d.reviewerNotes || "—")}</td>
      </tr>
    `).join("");

    document.getElementById("ds-notif-tbody").innerHTML = st.notifications.map((n) => `
      <tr>
        <td class="mono">${esc(n.timestamp)}</td>
        <td><span class="badge-pill">${esc(n.channel)}</span></td>
        <td>${esc(n.recipient)}</td>
        <td><strong>${esc(n.subject)}</strong></td>
        <td>${esc(n.summary)}</td>
      </tr>
    `).join("");
  }

  /* ==================== DOCS & DFD HUB ==================== */
  function renderDocs() {
    const dfd = Diagrams.renderDFD(currentDfdLevel);
    document.getElementById("dfd-canvas-container").innerHTML = dfd.svg;
    document.getElementById("dfd-caption").innerHTML = dfd.caption;
    document.getElementById("vmodel-diagram-wrap").innerHTML = Diagrams.renderVModel();
    document.getElementById("gantt-chart-wrap").innerHTML = Diagrams.renderGantt();
  }

  /* ==================== EVENT WIRING ==================== */
  function bindEvents() {
    // Primary nav & generic data-goto links (including interactive SVG DFD nodes!)
    document.addEventListener("click", (e) => {
      const nav = e.target.closest("[data-view]");
      if (nav) {
        switchView(nav.dataset.view);
        return;
      }

      const gotoEl = e.target.closest("[data-goto]");
      if (gotoEl) {
        switchView(gotoEl.dataset.goto, gotoEl.dataset.admintab);
        return;
      }

      const inspectEl = e.target.closest("[data-inspect-challan]");
      if (inspectEl) {
        document.getElementById("citizen-query").value = inspectEl.dataset.inspectChallan;
        switchView("citizen");
        renderCitizenResults(inspectEl.dataset.inspectChallan);
        return;
      }

      const sampleEl = e.target.closest("[data-sample-query]");
      if (sampleEl) {
        document.getElementById("citizen-query").value = sampleEl.dataset.sampleQuery;
        renderCitizenResults(sampleEl.dataset.sampleQuery);
        return;
      }

      const payEl = e.target.closest("[data-open-pay]");
      if (payEl) {
        openPaymentModal(payEl.dataset.openPay);
        return;
      }

      const dispEl = e.target.closest("[data-open-dispute]");
      if (dispEl) {
        openDisputeModal(dispEl.dataset.openDispute);
        return;
      }

      const recEl = e.target.closest("[data-open-receipt]");
      if (recEl) {
        openReceiptModal(recEl.dataset.openReceipt);
        return;
      }

      const closeModalEl = e.target.closest("[data-close-modal]");
      if (closeModalEl) {
        document.getElementById(closeModalEl.dataset.closeModal).classList.add("hidden");
        return;
      }

      const adminTabEl = e.target.closest("[data-admintab]");
      if (adminTabEl) {
        switchAdminTab(adminTabEl.dataset.admintab);
        return;
      }

      const docsTabEl = e.target.closest("[data-docstab]");
      if (docsTabEl) {
        switchDocsTab(docsTabEl.dataset.docstab);
        return;
      }

      const dfdSwitch = e.target.closest("[data-dfd]");
      if (dfdSwitch) {
        currentDfdLevel = dfdSwitch.dataset.dfd;
        document.querySelectorAll(".dfd-switch").forEach((b) => {
          b.classList.toggle("active", b.dataset.dfd === currentDfdLevel);
          b.classList.toggle("btn-primary", b.dataset.dfd === currentDfdLevel);
          b.classList.toggle("btn-outline", b.dataset.dfd !== currentDfdLevel);
        });
        renderDocs();
        return;
      }

      const resolveEl = e.target.closest("[data-resolve-dispute]");
      if (resolveEl) {
        const id = resolveEl.dataset.resolveDispute;
        const decision = resolveEl.dataset.decision;
        const noteInput = document.getElementById("rev-note-" + id);
        Store.resolveDispute(id, decision, noteInput ? noteInput.value : "");
        toast(`Dispute ${id} marked ${decision}. Citizen notified via SMS/Email.`);
        renderActiveView();
        return;
      }

      const saveRuleEl = e.target.closest("[data-save-rule]");
      if (saveRuleEl) {
        const code = saveRuleEl.dataset.saveRule;
        const base = document.getElementById("rule-base-" + code).value;
        const rep = document.getElementById("rule-rep-" + code).value;
        const due = document.getElementById("rule-due-" + code).value;
        Store.updateFineRule(code, base, rep, due);
        toast(`Fine schedule for ${code} updated (NFR-07).`);
        renderActiveView();
      }
    });

    // Citizen Search
    document.getElementById("citizen-search-form").addEventListener("submit", (e) => {
      e.preventDefault();
      renderCitizenResults();
    });

    document.getElementById("btn-citizen-show-all").addEventListener("click", () => {
      document.getElementById("citizen-query").value = "";
      renderCitizenResults("");
    });

    // Warden Console Actions
    document.getElementById("warden-high-contrast").addEventListener("change", (e) => {
      document.getElementById("view-warden").classList.toggle("high-contrast", e.target.checked);
    });

    document.getElementById("btn-refresh-gps").addEventListener("click", () => {
      const coords = [
        "18.5204° N, 73.8567° E",
        "18.5289° N, 73.8742° E",
        "18.5162° N, 73.8553° E",
        "18.5314° N, 73.8446° E"
      ];
      document.getElementById("w-gps").value = coords[Math.floor(Math.random() * coords.length)];
      toast("GNSS coordinates refreshed.");
    });

    document.getElementById("btn-generate-evidence").addEventListener("click", () => {
      const plate = (document.getElementById("w-plate").value || "TN-09-XY-3310").toUpperCase();
      const vCode = document.getElementById("w-violation").value || "NP-01";
      const gps = document.getElementById("w-gps").value || "18.5204° N, 73.8567° E";
      const now = new Date().toISOString().replace("T", " ").slice(0, 19);
      wardenPhotoDataUrl = Store.generateEvidenceImage(plate, vCode + " Field Capture", gps, now, "#334155");
      const preview = document.getElementById("w-evidence-preview");
      preview.classList.remove("empty");
      preview.innerHTML = `<img src="${esc(wardenPhotoDataUrl)}" alt="Captured violation evidence" />`;
      toast("ANPR photographic snapshot captured with GPS & timestamp.");
    });

    document.getElementById("w-photo-file").addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        wardenPhotoDataUrl = reader.result;
        const preview = document.getElementById("w-evidence-preview");
        preview.classList.remove("empty");
        preview.innerHTML = `<img src="${esc(wardenPhotoDataUrl)}" alt="Uploaded violation evidence" />`;
      };
      reader.readAsDataURL(file);
    });

    document.getElementById("warden-capture-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const errBox = document.getElementById("w-form-error");
      errBox.classList.add("hidden");

      try {
        const result = Store.issueViolation({
          plate: document.getElementById("w-plate").value,
          violationCode: document.getElementById("w-violation").value,
          zone: document.getElementById("w-zone").value,
          gps: document.getElementById("w-gps").value,
          notes: document.getElementById("w-notes").value,
          photoUrl: wardenPhotoDataUrl
        });
        animatePipeline(result);
        toast(`E-Challan ${result.record.challanId} issued (${result.cacheHit ? "D2 Cache Hit" : "RTO API Fetch"}).`);
        renderHome();
        updateDisputeBadge();
      } catch (err) {
        errBox.textContent = err.message;
        errBox.classList.remove("hidden");
        toast(err.message, "error");
      }
    });

    document.getElementById("btn-print-slip").addEventListener("click", () => {
      window.print();
    });

    // Payment Gateway Modal Submit (Process 3.0)
    document.getElementById("pay-method").addEventListener("change", (e) => {
      document.getElementById("pay-card-fields").classList.toggle("hidden", e.target.value !== "CARD");
    });

    document.getElementById("payment-gateway-form").addEventListener("submit", (e) => {
      e.preventDefault();
      try {
        const challanId = document.getElementById("pay-challan-id").value;
        const method = document.getElementById("pay-method").value;
        const last4 = document.getElementById("pay-card-last4").value;
        const res = Store.payChallan(challanId, method, last4);
        document.getElementById("modal-payment").classList.add("hidden");
        toast(`Payment authorized (${res.transaction.txnId}). Receipt generated!`);
        renderActiveView();
        openReceiptModal(challanId);
      } catch (err) {
        toast(err.message, "error");
      }
    });

    // Dispute Filing Modal Submit (Process 4.0)
    document.getElementById("dispute-filing-form").addEventListener("submit", (e) => {
      e.preventDefault();
      try {
        const challanId = document.getElementById("disp-challan-id").value;
        const reason = document.getElementById("disp-reason").value;
        const statement = document.getElementById("disp-statement").value;
        const fileEl = document.getElementById("disp-doc");
        const fileName = fileEl.files && fileEl.files[0] ? fileEl.files[0].name : "citizen_permit_reference.pdf";
        const disp = Store.submitDispute(challanId, reason, statement, fileName);
        document.getElementById("modal-dispute").classList.add("hidden");
        toast(`Appeal ${disp.disputeId} submitted. Late-fee escalation paused.`);
        renderActiveView();
      } catch (err) {
        toast(err.message, "error");
      }
    });

    document.getElementById("btn-print-receipt").addEventListener("click", () => window.print());

    // Reports filters & exports
    ["rep-zone", "rep-status", "rep-category", "rep-from", "rep-to"].forEach((id) => {
      document.getElementById(id).addEventListener("change", renderAdminReports);
    });
    document.getElementById("btn-export-csv").addEventListener("click", exportReportCSV);
    document.getElementById("btn-print-report").addEventListener("click", () => window.print());

    // TTL Config Save
    document.getElementById("btn-save-ttl").addEventListener("click", () => {
      const days = document.getElementById("cfg-cache-ttl").value;
      Store.updateCacheTtl(days);
      toast(`D2 Owner Cache TTL updated to ${days} days.`);
    });

    // Reset Demo Data
    document.getElementById("btn-reset-demo").addEventListener("click", () => {
      Store.resetDemo();
      wardenPhotoDataUrl = "";
      const preview = document.getElementById("w-evidence-preview");
      preview.classList.add("empty");
      preview.innerHTML = `<span>Click "Capture Live Scene Snapshot" or upload an image to attach evidentiary proof.</span>`;
      resetPipelineUI();
      renderActiveView();
      toast("Demo database (D1–D4) reset to SPMP/SRS baseline.");
    });
  }

  function init() {
    populateViolationSelects();
    bindEvents();
    renderActiveView();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})(window);
