/* Interactive StarUML DFD (Level 0, 1, 2), V-Model, and Master Schedule Gantt Renderers */
(function (global) {
  "use strict";

  const ARROW_DEFS = `
    <defs>
      <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M 0 1 L 10 5 L 0 9 z" fill="#1e293b" />
      </marker>
    </defs>`;

  function entityBox(x, y, w, h, title, targetView) {
    const cls = targetView ? "dfd-node-interactive" : "";
    const attr = targetView ? `data-goto="${targetView}"` : "";
    return `
      <g class="${cls}" ${attr}>
        <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="#ffffff" stroke="#0f172a" stroke-width="2.2"/>
        <text x="${x + w / 2}" y="${y + h / 2 + 4}" text-anchor="middle" font-family="Inter,sans-serif" font-size="13" font-weight="700" fill="#0f172a">${title}</text>
      </g>`;
  }

  function processBox(x, y, w, h, num, line1, line2, targetView) {
    const cls = targetView ? "dfd-node-interactive" : "";
    const attr = targetView ? `data-goto="${targetView}"` : "";
    return `
      <g class="${cls}" ${attr}>
        <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="#eff6ff" stroke="#1d4ed8" stroke-width="2.2"/>
        <line x1="${x}" y1="${y + 26}" x2="${x + w}" y2="${y + 26}" stroke="#1d4ed8" stroke-width="1.4"/>
        <text x="${x + w / 2}" y="${y + 18}" text-anchor="middle" font-family="monospace" font-size="12" font-weight="800" fill="#1e40af">${num}</text>
        <text x="${x + w / 2}" y="${y + 47}" text-anchor="middle" font-family="Inter,sans-serif" font-size="12.5" font-weight="700" fill="#0f172a">${line1}</text>
        ${line2 ? `<text x="${x + w / 2}" y="${y + 64}" text-anchor="middle" font-family="Inter,sans-serif" font-size="11.5" font-weight="600" fill="#334155">${line2}</text>` : ""}
      </g>`;
  }

  function dataStoreBox(x, y, w, h, id, name) {
    return `
      <g class="dfd-node-interactive" data-goto="admin" data-admintab="datastores">
        <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#ecfdf5" stroke="#059669" stroke-width="2"/>
        <line x1="${x + 36}" y1="${y}" x2="${x + 36}" y2="${y + h}" stroke="#059669" stroke-width="1.8"/>
        <text x="${x + 18}" y="${y + h / 2 + 4}" text-anchor="middle" font-family="monospace" font-size="12" font-weight="800" fill="#065f46">${id}</text>
        <text x="${x + 46}" y="${y + h / 2 + 4}" font-family="Inter,sans-serif" font-size="12" font-weight="700" fill="#0f172a">${name}</text>
      </g>`;
  }

  function flowPath(d, labelX, labelY, label1, label2) {
    return `
      <g>
        <path d="${d}" fill="none" stroke="#1e293b" stroke-width="1.8" marker-end="url(#arrow)"/>
        <rect x="${labelX - 64}" y="${labelY - 12}" width="128" height="${label2 ? 28 : 16}" rx="4" fill="#f8fafc" opacity="0.92"/>
        <text x="${labelX}" y="${labelY}" text-anchor="middle" font-family="Inter,sans-serif" font-size="11" font-weight="600" fill="#334155">${label1}</text>
        ${label2 ? `<text x="${labelX}" y="${labelY + 13}" text-anchor="middle" font-family="Inter,sans-serif" font-size="11" font-weight="600" fill="#334155">${label2}</text>` : ""}
      </g>`;
  }

  function renderDFD(level) {
    if (String(level) === "0") {
      return {
        caption: "<strong>Level 0 Context Diagram:</strong> Process 0 (VPVS) connects four external entities — Traffic Warden, Vehicle Owner, RTO Registry Database, and Payment Gateway. Click Traffic Warden or Vehicle Owner to jump to their live portals.",
        svg: `
          <svg viewBox="0 0 880 420" xmlns="http://www.w3.org/2000/svg">
            ${ARROW_DEFS}
            ${entityBox(35, 45, 165, 64, "Traffic Warden", "warden")}
            ${entityBox(680, 45, 165, 64, "Vehicle Owner", "citizen")}
            ${entityBox(35, 305, 175, 68, "RTO Registry Database")}
            ${entityBox(680, 305, 165, 68, "Payment Gateway")}
            ${processBox(345, 160, 190, 96, "0", "Vehicle Parking", "Violation System", "home")}

            ${flowPath("M 200 68 L 415 68 L 415 160", 308, 60, "violation details &", "photo evidence")}
            ${flowPath("M 345 192 L 118 192 L 118 109", 215, 184, "ticket verification / print")}
            ${flowPath("M 465 160 L 465 68 L 680 68", 575, 60, "e-challan notice /", "fine detail")}
            ${flowPath("M 762 109 L 762 192 L 535 192", 650, 184, "appeal request &", "fine payment")}

            ${flowPath("M 345 228 L 118 228 L 118 305", 225, 222, "license plate query")}
            ${flowPath("M 210 339 L 415 339 L 415 256", 315, 333, "owner & vehicle details")}

            ${flowPath("M 535 228 L 762 228 L 762 305", 650, 222, "payment txn request")}
            ${flowPath("M 680 339 L 465 339 L 465 256", 575, 333, "payment auth & txn ID")}
          </svg>`
      };
    }

    if (String(level) === "1") {
      return {
        caption: "<strong>Level 1 System DFD:</strong> Decomposes Process 0 into Processes 1.0–5.0 backed by Data Stores D1–D4. Click any process (1.0–5.0) or data store (D1–D4) to open that live module!",
        svg: `
          <svg viewBox="0 0 940 520" xmlns="http://www.w3.org/2000/svg">
            ${ARROW_DEFS}
            ${entityBox(18, 200, 120, 62, "Traffic Warden", "warden")}
            ${entityBox(800, 185, 122, 62, "Vehicle Owner", "citizen")}
            ${entityBox(625, 22, 130, 56, "RTO Database")}
            ${entityBox(800, 415, 122, 62, "Payment Gateway")}

            ${processBox(180, 38, 135, 76, "1.0", "Validate", "Violation", "warden")}
            ${processBox(415, 38, 155, 76, "2.0", "Retrieve & Issue", "E-Challan", "warden")}
            ${processBox(565, 215, 150, 76, "3.0", "Process Fine", "Payment", "citizen")}
            ${processBox(565, 330, 150, 76, "4.0", "Manage Disputes", "& Appeals", "admin")}
            ${processBox(565, 435, 150, 70, "5.0", "Generate", "Reports", "admin")}

            ${dataStoreBox(175, 165, 210, 38, "D1", "Violation Records")}
            ${dataStoreBox(395, 165, 195, 38, "D2", "Vehicle & Owner Cache")}
            ${dataStoreBox(175, 290, 210, 38, "D3", "Payment Transactions")}
            ${dataStoreBox(175, 360, 210, 38, "D4", "Dispute Logs")}

            ${flowPath("M 78 200 L 78 76 L 180 76", 125, 68, "validated violation")}
            ${flowPath("M 248 114 L 248 165", 295, 140, "violation details")}
            ${flowPath("M 315 76 L 415 76", 365, 68, "unprocessed data")}
            ${flowPath("M 625 46 L 570 46", 598, 38, "verified owner")}
            ${flowPath("M 570 62 L 625 62", 598, 76, "plate number")}
            ${flowPath("M 492 114 L 492 165", 492, 140, "fetch owner")}
            ${flowPath("M 570 86 L 861 86 L 861 185", 740, 80, "e-challan notice")}

            ${flowPath("M 800 205 L 715 205 L 715 230", 760, 196, "challan ID & pay")}
            ${flowPath("M 715 256 L 800 256 L 800 230", 760, 272, "payment receipt")}
            ${flowPath("M 565 240 L 420 240 L 420 188 L 385 188", 470, 232, "paid status")}
            ${flowPath("M 565 268 L 440 268 L 440 309 L 385 309", 470, 302, "txn record")}

            ${flowPath("M 840 247 L 840 355 L 715 355", 785, 348, "appeal & docs")}
            ${flowPath("M 715 385 L 875 385 L 875 247", 795, 398, "appeal decision")}
            ${flowPath("M 565 378 L 385 378", 475, 370, "save dispute case")}

            ${flowPath("M 861 247 L 861 415", 895, 330, "gateway")}
            ${flowPath("M 155 184 L 145 184 L 145 470 L 565 470", 355, 462, "D1 violation records")}
            ${flowPath("M 565 485 L 78 485 L 78 262", 315, 498, "performance & collection reports")}
          </svg>`
      };
    }

    return {
      caption: "<strong>Level 2 Detail DFD (Process 2.0 Decomposition):</strong> Shows cache-first owner lookup (Sub-process 2.1 &rarr; D2), fallback external RTO API lookup (2.2), repeat-offender fine engine (2.3), and SMS/Email E-Challan dispatch updating D1 to 'Issued' (2.4).",
      svg: `
        <svg viewBox="0 0 900 440" xmlns="http://www.w3.org/2000/svg">
          ${ARROW_DEFS}
          ${dataStoreBox(250, 25, 210, 40, "D1", "Violation Records")}
          ${dataStoreBox(22, 165, 195, 46, "D2", "Vehicle & Owner Cache")}
          ${entityBox(275, 345, 165, 58, "RTO Database")}
          ${entityBox(730, 335, 145, 58, "Vehicle Owner", "citizen")}

          ${processBox(275, 135, 160, 74, "2.1", "Check Local", "Owner Cache", "warden")}
          ${processBox(400, 245, 175, 74, "2.2", "Fetch External RTO", "Registry Data", "warden")}
          ${processBox(535, 135, 155, 74, "2.3", "Calculate Fine", "& Penalties", "admin")}
          ${processBox(725, 135, 155, 74, "2.4", "Dispatch E-Challan", "Notification", "warden")}

          ${flowPath("M 355 65 L 355 135", 355, 100, "unprocessed data")}
          ${flowPath("M 275 178 L 217 178", 246, 168, "plate check")}
          ${flowPath("M 217 198 L 275 198", 246, 214, "cached owner")}
          ${flowPath("M 355 209 L 355 270 L 400 270", 355, 240, "cache miss")}
          ${flowPath("M 400 296 L 120 296 L 120 211", 255, 288, "cache new owner data")}
          ${flowPath("M 360 345 L 360 300 L 400 300", 315, 326, "API lookup")}
          ${flowPath("M 440 345 L 440 319", 495, 334, "verified owner")}

          ${flowPath("M 435 172 L 535 172", 485, 162, "verified owner")}
          ${flowPath("M 575 260 L 612 260 L 612 209", 625, 242, "RTO owner")}
          ${flowPath("M 690 172 L 725 172", 708, 156, "fine & due date")}
          ${flowPath("M 802 135 L 802 45 L 460 45", 645, 38, "update status to 'Issued'")}
          ${flowPath("M 802 209 L 802 335", 802, 275, "SMS / Email Notice")}
        </svg>`
    };
  }

  function renderVModel() {
    return `
      <svg viewBox="0 0 880 300" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block;">
        ${ARROW_DEFS}
        <!-- Left Descending Leg -->
        <rect x="20" y="20" width="210" height="48" rx="8" fill="#eff6ff" stroke="#1d4ed8" stroke-width="2"/>
        <text x="125" y="42" text-anchor="middle" font-size="12" font-weight="700" fill="#0f172a">User Requirements (URD)</text>
        <text x="125" y="58" text-anchor="middle" font-size="10.5" fill="#475569">Stakeholder &amp; Field Needs</text>

        <rect x="90" y="84" width="210" height="48" rx="8" fill="#eff6ff" stroke="#1d4ed8" stroke-width="2"/>
        <text x="195" y="106" text-anchor="middle" font-size="12" font-weight="700" fill="#0f172a">Software Requirements (SRS)</text>
        <text x="195" y="122" text-anchor="middle" font-size="10.5" fill="#475569">StarUML DFD L0, L1 &amp; L2 Baseline</text>

        <rect x="160" y="148" width="210" height="48" rx="8" fill="#eff6ff" stroke="#1d4ed8" stroke-width="2"/>
        <text x="265" y="170" text-anchor="middle" font-size="12" font-weight="700" fill="#0f172a">Architecture Spec (ADD)</text>
        <text x="265" y="186" text-anchor="middle" font-size="10.5" fill="#475569">Microservices, RTO &amp; Payment APIs</text>

        <rect x="230" y="212" width="210" height="48" rx="8" fill="#eff6ff" stroke="#1d4ed8" stroke-width="2"/>
        <text x="335" y="234" text-anchor="middle" font-size="12" font-weight="700" fill="#0f172a">Detailed Design (DDD)</text>
        <text x="335" y="250" text-anchor="middle" font-size="10.5" fill="#475569">D1–D4 Schemas &amp; Sub-processes 2.1–2.4</text>

        <!-- Base Implementation -->
        <rect x="448" y="242" width="185" height="48" rx="8" fill="#0b1528" stroke="#0b1528"/>
        <text x="540" y="264" text-anchor="middle" font-size="12" font-weight="700" fill="#ffffff">Implementation &amp; Coding</text>
        <text x="540" y="280" text-anchor="middle" font-size="10.5" fill="#94a3b8">Java / Spring Boot, Web &amp; Mobile</text>

        <!-- Right Ascending Leg -->
        <rect x="470" y="180" width="205" height="46" rx="8" fill="#ecfdf5" stroke="#059669" stroke-width="2"/>
        <text x="572" y="201" text-anchor="middle" font-size="12" font-weight="700" fill="#065f46">Unit Testing (UTP)</text>
        <text x="572" y="216" text-anchor="middle" font-size="10.5" fill="#475569">Fine Engine &amp; Validator Verification</text>

        <rect x="545" y="122" width="205" height="46" rx="8" fill="#ecfdf5" stroke="#059669" stroke-width="2"/>
        <text x="647" y="143" text-anchor="middle" font-size="12" font-weight="700" fill="#065f46">Integration Testing (ITP)</text>
        <text x="647" y="158" text-anchor="middle" font-size="10.5" fill="#475569">D2 Cache, RTO API &amp; Webhooks</text>

        <rect x="615" y="68" width="205" height="46" rx="8" fill="#ecfdf5" stroke="#059669" stroke-width="2"/>
        <text x="717" y="89" text-anchor="middle" font-size="12" font-weight="700" fill="#065f46">System Testing (STP)</text>
        <text x="717" y="104" text-anchor="middle" font-size="10.5" fill="#475569">End-to-End E-Challan &amp; Payment Flow</text>

        <rect x="660" y="14" width="205" height="46" rx="8" fill="#ecfdf5" stroke="#059669" stroke-width="2"/>
        <text x="762" y="35" text-anchor="middle" font-size="12" font-weight="700" fill="#065f46">Acceptance Testing (ATP)</text>
        <text x="762" y="50" text-anchor="middle" font-size="10.5" fill="#475569">Warden &amp; Citizen UAT Sign-off</text>

        <!-- Horizontal Verification Dashed Links -->
        <line x1="230" y1="42" x2="660" y2="42" stroke="#64748b" stroke-dasharray="5 4" stroke-width="1.5"/>
        <text x="445" y="36" text-anchor="middle" font-size="10.5" fill="#475569">Validates URD</text>

        <line x1="300" y1="102" x2="615" y2="95" stroke="#64748b" stroke-dasharray="5 4" stroke-width="1.5"/>
        <text x="455" y="92" text-anchor="middle" font-size="10.5" fill="#475569">Verifies SRS</text>

        <line x1="370" y1="168" x2="545" y2="150" stroke="#64748b" stroke-dasharray="5 4" stroke-width="1.5"/>
        <text x="458" y="152" text-anchor="middle" font-size="10.5" fill="#475569">Verifies ADD</text>

        <line x1="440" y1="228" x2="470" y2="210" stroke="#64748b" stroke-dasharray="5 4" stroke-width="1.5"/>
      </svg>`;
  }

  function renderGantt() {
    const deliverables = [
      { id: 1, name: "1. Preliminary Project Plan (SPMP)", lead: "Fatin Izzyan", days: 9, start: 0, dates: "03.12 – 11.12.2026", color: "#1e3a8a" },
      { id: 2, name: "2. Requirements Spec (SRS & DFDs)", lead: "Tham Mei Yee", days: 7, start: 9, dates: "12.12 – 18.12.2026", color: "#1d4ed8" },
      { id: 3, name: "3. System Analysis (StarUML Models)", lead: "Sakinah Binti Mohd Azam", days: 9, start: 16, dates: "19.12 – 27.12.2026", color: "#2563eb" },
      { id: 4, name: "4. Architecture Specification (ADD)", lead: "Nur Hidayah Binti Mazni", days: 13, start: 25, dates: "28.12 – 09.01.2027", color: "#0d9488" },
      { id: 5, name: "5. Component / Object Spec (DDD)", lead: "Rofithah Binti Omar", days: 9, start: 38, dates: "10.01 – 18.01.2027", color: "#059669" },
      { id: 6, name: "6. Source Code & Build (P1.0–P5.0)", lead: "Nur Hidayah & Team", days: 14, start: 47, dates: "19.01 – 01.02.2027", color: "#d97706" },
      { id: 7, name: "7. Test Plan & QA Execution (SVVP)", lead: "Tham Mei Yee (QAM)", days: 7, start: 61, dates: "02.02 – 08.02.2027", color: "#dc2626" },
      { id: 8, name: "8. Final Product Demo & Handover", lead: "Fatin Izzyan & Team", days: 5, start: 68, dates: "09.02 – 13.02.2027", color: "#4f46e5" }
    ];

    const totalDays = 73;
    const rows = deliverables.map((d) => {
      const leftPct = ((d.start / totalDays) * 100).toFixed(2);
      const widthPct = ((d.days / totalDays) * 100).toFixed(2);
      return `
        <div style="display:grid;grid-template-columns:255px 145px 1fr 125px;gap:0.75rem;align-items:center;padding:0.45rem 0;border-bottom:1px solid #e2e8f0;font-size:0.84rem;">
          <div style="font-weight:600;color:#0f172a;">${d.name}</div>
          <div style="color:#475569;font-size:0.8rem;">${d.lead}</div>
          <div style="background:#f1f5f9;border-radius:6px;height:20px;position:relative;overflow:hidden;">
            <div style="position:absolute;left:${leftPct}%;width:${widthPct}%;top:2px;bottom:2px;background:${d.color};border-radius:4px;color:#fff;font-size:0.72rem;display:flex;align-items:center;justify-content:center;font-weight:700;">
              ${d.days}d
            </div>
          </div>
          <div style="font-family:monospace;font-size:0.76rem;color:#334155;text-align:right;">${d.dates}</div>
        </div>`;
    }).join("");

    return `<div>${rows}</div>`;
  }

  global.VPVSDiagrams = {
    renderDFD,
    renderVModel,
    renderGantt
  };
})(window);
