/* VPVS Data Store & Business Logic Engine (Processes 1.0 - 5.0 & Data Stores D1 - D4) */
(function (global) {
  "use strict";

  const STORAGE_KEY = "vpvs_state_v1";

  /**
   * Generate a realistic SVG photo evidence image as a Data URL showing a parked vehicle,
   * street curb markings, ANPR license plate box, GPS coordinates, and timestamp watermark.
   */
  function generateEvidenceImage(plate, violationTitle, gps, timestamp, colorHex) {
    const bgAccent = colorHex || "#1e293b";
    const safePlate = (plate || "UNKNOWN").toUpperCase();
    const safeTitle = (violationTitle || "Parking Violation").slice(0, 34);
    const safeGps = gps || "18.5204° N, 73.8567° E";
    const safeTime = timestamp || new Date().toISOString().replace("T", " ").slice(0, 19);

    const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#334155"/>
      <stop offset="60%" stop-color="#475569"/>
      <stop offset="100%" stop-color="#1e293b"/>
    </linearGradient>
    <linearGradient id="road" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#1e293b"/>
      <stop offset="100%" stop-color="#0f172a"/>
    </linearGradient>
  </defs>
  <rect width="640" height="215" fill="url(#sky)"/>
  <rect y="215" width="640" height="145" fill="url(#road)"/>
  <!-- City skyline silhouettes -->
  <rect x="20" y="75" width="75" height="140" fill="#1e293b" opacity="0.65"/>
  <rect x="110" y="45" width="90" height="170" fill="#0f172a" opacity="0.6"/>
  <rect x="440" y="60" width="85" height="155" fill="#0f172a" opacity="0.6"/>
  <rect x="540" y="90" width="80" height="125" fill="#1e293b" opacity="0.65"/>
  <!-- Red No-Parking Curb -->
  <rect x="0" y="215" width="640" height="14" fill="#dc2626"/>
  <rect x="40" y="215" width="40" height="14" fill="#f8fafc"/>
  <rect x="160" y="215" width="40" height="14" fill="#f8fafc"/>
  <rect x="280" y="215" width="40" height="14" fill="#f8fafc"/>
  <rect x="400" y="215" width="40" height="14" fill="#f8fafc"/>
  <rect x="520" y="215" width="40" height="14" fill="#f8fafc"/>
  <!-- No-Parking Signpost -->
  <rect x="556" y="78" width="6" height="137" fill="#cbd5e1"/>
  <circle cx="559" cy="72" r="24" fill="#ffffff" stroke="#dc2626" stroke-width="6"/>
  <line x1="544" y1="57" x2="574" y2="87" stroke="#dc2626" stroke-width="5"/>
  <text x="559" y="78" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800" font-size="18" fill="#0f172a">P</text>
  <!-- Vehicle Silhouette -->
  <g transform="translate(150,130)">
    <path d="M52 52 L92 12 L245 12 L292 52 L332 62 L332 108 L18 108 L18 65 Z" fill="${bgAccent}" stroke="#94a3b8" stroke-width="2"/>
    <path d="M98 20 L165 20 L165 52 L64 52 Z" fill="#93c5fd" opacity="0.55"/>
    <path d="M175 20 L238 20 L276 52 L175 52 Z" fill="#93c5fd" opacity="0.55"/>
    <circle cx="82" cy="110" r="24" fill="#020617" stroke="#64748b" stroke-width="4"/>
    <circle cx="82" cy="110" r="10" fill="#cbd5e1"/>
    <circle cx="268" cy="110" r="24" fill="#020617" stroke="#64748b" stroke-width="4"/>
    <circle cx="268" cy="110" r="10" fill="#cbd5e1"/>
    <!-- ANPR Detected License Plate Box -->
    <rect x="130" y="76" width="112" height="26" rx="4" fill="#fef08a" stroke="#10b981" stroke-width="2.5"/>
    <text x="186" y="94" text-anchor="middle" font-family="monospace" font-weight="800" font-size="13" fill="#0f172a">${safePlate}</text>
  </g>
  <!-- ANPR HUD Overlay -->
  <rect x="14" y="14" width="235" height="28" rx="6" fill="rgba(11,21,40,0.85)" stroke="#34d399"/>
  <text x="24" y="32" font-family="monospace" font-size="12" font-weight="700" fill="#34d399">ANPR LOCK: ${safePlate}</text>
  <rect x="14" y="314" width="612" height="32" rx="6" fill="rgba(11,21,40,0.88)"/>
  <text x="24" y="334" font-family="monospace" font-size="11.5" fill="#f8fafc">${safeTitle} | GPS: ${safeGps} | ${safeTime}</text>
</svg>`.trim();

    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }

  function createDefaultState() {
    const fineRules = [
      { code: "NP-01", title: "No-Parking Zone Obstruction", baseFine: 1000, repeatPenalty: 500, dueDays: 15 },
      { code: "FH-02", title: "Fire Hydrant / Emergency Lane Block", baseFine: 2000, repeatPenalty: 1000, dueDays: 10 },
      { code: "CW-03", title: "Pedestrian Crosswalk / Sidewalk", baseFine: 1200, repeatPenalty: 600, dueDays: 15 },
      { code: "DP-04", title: "Double Parking / Traffic Lane Block", baseFine: 1500, repeatPenalty: 750, dueDays: 15 },
      { code: "DA-05", title: "Unauthorized Disabled Bay Parking", baseFine: 2500, repeatPenalty: 1000, dueDays: 10 },
      { code: "EP-06", title: "Expired Meter / Permit Overstay", baseFine: 500, repeatPenalty: 250, dueDays: 20 }
    ];

    // Simulated External RTO Registry Database (Process 2.2)
    const rtoRegistry = {
      "MH-12-AB-4589": {
        plate: "MH-12-AB-4589",
        ownerName: "Aarav Deshmukh",
        phone: "+91 98230 44120",
        email: "aarav.deshmukh@example.com",
        address: "42 FC Road, Shivajinagar, Pune",
        vehicleClass: "LMV Sedan (Silver)"
      },
      "KA-01-MJ-9021": {
        plate: "KA-01-MJ-9021",
        ownerName: "Priya Nair",
        phone: "+91 99001 78234",
        email: "priya.nair@example.com",
        address: "18 Indiranagar 100ft Rd, Bengaluru",
        vehicleClass: "LMV Hatchback (Blue)"
      },
      "DL-04-CX-7721": {
        plate: "DL-04-CX-7721",
        ownerName: "Rohan Malhotra",
        phone: "+91 98112 50918",
        email: "rohan.malhotra@example.com",
        address: "B-14 Janakpuri, New Delhi",
        vehicleClass: "SUV Compact (Charcoal)"
      },
      "GJ-05-RT-2044": {
        plate: "GJ-05-RT-2044",
        ownerName: "Meera Patel",
        phone: "+91 97254 11902",
        email: "meera.patel@example.com",
        address: "9 Athwa Lines, Surat",
        vehicleClass: "LMV Sedan (Slate)"
      },
      "TN-09-XY-3310": {
        plate: "TN-09-XY-3310",
        ownerName: "Karthik Subramanian",
        phone: "+91 98409 61277",
        email: "karthik.s@example.com",
        address: "27 T. Nagar North Usman Rd, Chennai",
        vehicleClass: "LMV Crossover (Teal)"
      }
    };

    // Data Store D2: Vehicle & Owner Cache (note: TN-09-XY-3310 is intentionally omitted so testing it triggers a live Cache Miss -> RTO Fetch!)
    const d2OwnerCache = [
      {
        plate: "MH-12-AB-4589",
        ownerName: "Aarav Deshmukh",
        phone: "+91 98230 44120",
        email: "aarav.deshmukh@example.com",
        vehicleClass: "LMV Sedan (Silver)",
        source: "RTO Registry Sync",
        cachedAt: "2026-12-01T09:15:00"
      },
      {
        plate: "KA-01-MJ-9021",
        ownerName: "Priya Nair",
        phone: "+91 99001 78234",
        email: "priya.nair@example.com",
        vehicleClass: "LMV Hatchback (Blue)",
        source: "RTO Registry Sync",
        cachedAt: "2026-12-02T11:30:00"
      },
      {
        plate: "DL-04-CX-7721",
        ownerName: "Rohan Malhotra",
        phone: "+91 98112 50918",
        email: "rohan.malhotra@example.com",
        vehicleClass: "SUV Compact (Charcoal)",
        source: "RTO Registry Sync",
        cachedAt: "2026-12-02T14:20:00"
      },
      {
        plate: "GJ-05-RT-2044",
        ownerName: "Meera Patel",
        phone: "+91 97254 11902",
        email: "meera.patel@example.com",
        vehicleClass: "LMV Sedan (Slate)",
        source: "RTO Registry Sync",
        cachedAt: "2026-12-01T16:45:00"
      }
    ];

    // Data Store D1: Violation Records
    const d1Violations = [
      {
        challanId: "ECH-2026-1001",
        plate: "MH-12-AB-4589",
        ownerName: "Aarav Deshmukh",
        violationCode: "NP-01",
        violationTitle: "No-Parking Zone Obstruction",
        zone: "Zone A — Central Business District",
        gps: "18.5204° N, 73.8567° E",
        timestamp: "2026-12-01 10:22:14",
        dueDate: "2026-12-16",
        wardenId: "TW-042",
        baseFine: 1000,
        repeatPenalty: 0,
        totalFine: 1000,
        status: "Issued",
        cacheHit: true,
        notes: "Parked beside red municipal no-parking curb during peak hour.",
        photoUrl: generateEvidenceImage("MH-12-AB-4589", "NP-01 No-Parking Zone", "18.5204 N, 73.8567 E", "2026-12-01 10:22:14", "#475569")
      },
      {
        challanId: "ECH-2026-1002",
        plate: "MH-12-AB-4589",
        ownerName: "Aarav Deshmukh",
        violationCode: "FH-02",
        violationTitle: "Fire Hydrant / Emergency Lane Block",
        zone: "Zone C — Civic Hospital Corridor",
        gps: "18.5289° N, 73.8742° E",
        timestamp: "2026-12-03 09:40:05",
        dueDate: "2026-12-13",
        wardenId: "TW-019",
        baseFine: 2000,
        repeatPenalty: 1000,
        totalFine: 3000,
        status: "Issued",
        cacheHit: true,
        notes: "Repeat offender — blocking emergency hospital hydrant bay.",
        photoUrl: generateEvidenceImage("MH-12-AB-4589", "FH-02 Fire Hydrant Block", "18.5289 N, 73.8742 E", "2026-12-03 09:40:05", "#334155")
      },
      {
        challanId: "ECH-2026-1003",
        plate: "DL-04-CX-7721",
        ownerName: "Rohan Malhotra",
        violationCode: "CW-03",
        violationTitle: "Pedestrian Crosswalk / Sidewalk",
        zone: "Zone B — Transit & Rail Hub",
        gps: "18.5284° N, 73.8739° E",
        timestamp: "2026-12-02 15:12:48",
        dueDate: "2026-12-17",
        wardenId: "TW-042",
        baseFine: 1200,
        repeatPenalty: 0,
        totalFine: 1200,
        status: "Disputed",
        cacheHit: true,
        notes: "Rear tires resting on pedestrian zebra crossing.",
        photoUrl: generateEvidenceImage("DL-04-CX-7721", "CW-03 Crosswalk Block", "18.5284 N, 73.8739 E", "2026-12-02 15:12:48", "#1e293b")
      },
      {
        challanId: "ECH-2026-1004",
        plate: "KA-01-MJ-9021",
        ownerName: "Priya Nair",
        violationCode: "EP-06",
        violationTitle: "Expired Meter / Permit Overstay",
        zone: "Zone D — Market & Heritage Precinct",
        gps: "18.5162° N, 73.8553° E",
        timestamp: "2026-12-02 12:05:31",
        dueDate: "2026-12-22",
        wardenId: "TW-031",
        baseFine: 500,
        repeatPenalty: 0,
        totalFine: 500,
        status: "Paid",
        cacheHit: true,
        notes: "Smart meter session expired by 45 minutes.",
        photoUrl: generateEvidenceImage("KA-01-MJ-9021", "EP-06 Expired Meter", "18.5162 N, 73.8553 E", "2026-12-02 12:05:31", "#1d4ed8")
      },
      {
        challanId: "ECH-2026-1005",
        plate: "GJ-05-RT-2044",
        ownerName: "Meera Patel",
        violationCode: "DP-04",
        violationTitle: "Double Parking / Traffic Lane Block",
        zone: "Zone A — Central Business District",
        gps: "18.5218° N, 73.8591° E",
        timestamp: "2026-12-03 13:18:22",
        dueDate: "2026-12-18",
        wardenId: "TW-042",
        baseFine: 1500,
        repeatPenalty: 0,
        totalFine: 1500,
        status: "Paid",
        cacheHit: false,
        notes: "Double-parked along main arterial lane.",
        photoUrl: generateEvidenceImage("GJ-05-RT-2044", "DP-04 Double Parking", "18.5218 N, 73.8591 E", "2026-12-03 13:18:22", "#334155")
      }
    ];

    // Data Store D3: Payment Transactions (PCI-DSS tokenized)
    const d3Payments = [
      {
        txnId: "PGW-TXN-884120",
        authCode: "AUTH-9921A",
        challanId: "ECH-2026-1004",
        plate: "KA-01-MJ-9021",
        methodToken: "UPI •••• 7823 (Tokenized)",
        amount: 500,
        paidAt: "2026-12-02 16:40:10"
      },
      {
        txnId: "PGW-TXN-884395",
        authCode: "AUTH-4108C",
        challanId: "ECH-2026-1005",
        plate: "GJ-05-RT-2044",
        methodToken: "VISA •••• 4412 (Tokenized)",
        amount: 1500,
        paidAt: "2026-12-03 14:02:55"
      }
    ];

    // Data Store D4: Dispute Logs
    const d4Disputes = [
      {
        disputeId: "DSP-2026-301",
        challanId: "ECH-2026-1003",
        plate: "DL-04-CX-7721",
        ownerName: "Rohan Malhotra",
        reason: "Medical / Vehicle Breakdown Emergency",
        statement: "Alternator failed near Transit Hub signal; hazard lights were on and municipal breakdown slip #BD-902 is attached.",
        attachmentName: "breakdown_tow_slip_BD902.pdf",
        submittedAt: "2026-12-02 17:45:00",
        status: "Pending Review",
        reviewerNotes: "",
        resolvedAt: null
      }
    ];

    // Notification Outbox
    const notifications = [
      {
        timestamp: "2026-12-03 14:02:56",
        channel: "Email + SMS",
        recipient: "Meera Patel (+91 97254 11902)",
        subject: "Payment Receipt — ECH-2026-1005",
        summary: "Rs. 1,500 settled via PGW-TXN-884395. Status updated to Paid."
      },
      {
        timestamp: "2026-12-03 09:40:07",
        channel: "SMS + Email",
        recipient: "Aarav Deshmukh (+91 98230 44120)",
        subject: "E-Challan Issued — ECH-2026-1002",
        summary: "FH-02 violation. Fine Rs. 3,000 (incl. Rs. 1,000 repeat penalty). Due 2026-12-13."
      },
      {
        timestamp: "2026-12-02 17:45:02",
        channel: "Email",
        recipient: "Rohan Malhotra (rohan.malhotra@example.com)",
        subject: "Dispute Logged — DSP-2026-301",
        summary: "Appeal received for ECH-2026-1003. Late-fee escalation suspended pending review."
      }
    ];

    return {
      config: { cacheTtlDays: 30 },
      stats: { cacheHits: 4, cacheMisses: 1 },
      fineRules,
      rtoRegistry,
      d1Violations,
      d2OwnerCache,
      d3Payments,
      d4Disputes,
      notifications,
      nextChallanSeq: 1006,
      nextDisputeSeq: 302
    };
  }

  function loadState() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const fresh = createDefaultState();
        saveState(fresh);
        return fresh;
      }
      return JSON.parse(raw);
    } catch (e) {
      return createDefaultState();
    }
  }

  function saveState(state) {
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      // Ignore storage quota errors in restricted modes
    }
  }

  let state = loadState();

  function formatDateTime(dateObj) {
    const d = dateObj || new Date();
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  }

  function addDaysStr(days) {
    const d = new Date();
    d.setDate(d.getDate() + Number(days || 15));
    return d.toISOString().slice(0, 10);
  }

  function pushNotification(channel, recipient, subject, summary) {
    state.notifications.unshift({
      timestamp: formatDateTime(new Date()),
      channel,
      recipient,
      subject,
      summary
    });
    if (state.notifications.length > 50) state.notifications.length = 50;
  }

  // Process 1.0 + Process 2.0 (Sub-processes 2.1 - 2.4)
  function issueViolation(payload) {
    const plate = (payload.plate || "").trim().toUpperCase();
    // Validate license plate syntax (FR-1.2)
    if (!/^[A-Z0-9-]{5,15}$/.test(plate)) {
      throw new Error("Invalid license plate syntax (FR-1.2). Use 5–15 alphanumeric/hyphen characters, e.g., MH-12-AB-4589.");
    }
    if (!payload.photoUrl) {
      throw new Error("Photographic evidence is mandatory (FR-1.2). Capture a snapshot or upload an image.");
    }
    if (!payload.gps || !payload.gps.trim()) {
      throw new Error("GPS coordinates are required for evidentiary compliance (FR-1.2).");
    }

    const rule = state.fineRules.find((r) => r.code === payload.violationCode);
    if (!rule) throw new Error("Selected violation category code not found.");

    const nowStr = formatDateTime(new Date());
    const challanId = `ECH-2026-${state.nextChallanSeq++}`;

    // Process 1.0: Create Unprocessed record in D1
    const record = {
      challanId,
      plate,
      ownerName: "Pending Resolution",
      violationCode: rule.code,
      violationTitle: rule.title,
      zone: payload.zone,
      gps: payload.gps.trim(),
      timestamp: nowStr,
      dueDate: addDaysStr(rule.dueDays),
      wardenId: "TW-042",
      baseFine: rule.baseFine,
      repeatPenalty: 0,
      totalFine: rule.baseFine,
      status: "Unprocessed",
      cacheHit: false,
      notes: (payload.notes || "").trim() || "Field capture verified via Warden Mobile Console.",
      photoUrl: payload.photoUrl
    };
    state.d1Violations.unshift(record);

    // Sub-process 2.1: Check Local Owner Cache (D2)
    const ttlMs = (state.config.cacheTtlDays || 30) * 86400000;
    const cached = state.d2OwnerCache.find((c) => c.plate === plate);
    const cacheValid = cached && (Date.now() - new Date(cached.cachedAt).getTime() < ttlMs);

    let ownerData = null;
    let cacheHit = false;

    if (cacheValid) {
      ownerData = cached;
      cacheHit = true;
      state.stats.cacheHits += 1;
    } else {
      // Sub-process 2.2: Fetch External RTO Registry Data
      cacheHit = false;
      state.stats.cacheMisses += 1;
      ownerData = state.rtoRegistry[plate];
      if (!ownerData) {
        // Simulate external RTO registry synthesis for any valid citizen plate
        ownerData = {
          plate,
          ownerName: "Registered Owner (" + plate + ")",
          phone: "+91 98" + Math.floor(10000000 + Math.random() * 89999999),
          email: plate.toLowerCase().replace(/[^a-z0-9]/g, "") + "@rto-citizen.in",
          address: "Registered Municipal Jurisdiction",
          vehicleClass: "LMV Private Vehicle"
        };
        state.rtoRegistry[plate] = ownerData;
      }
      // Write newly fetched owner data to D2
      const newCacheEntry = {
        plate: ownerData.plate,
        ownerName: ownerData.ownerName,
        phone: ownerData.phone,
        email: ownerData.email,
        vehicleClass: ownerData.vehicleClass,
        source: "RTO API Fetch (P2.2)",
        cachedAt: new Date().toISOString().slice(0, 19)
      };
      const existingIdx = state.d2OwnerCache.findIndex((c) => c.plate === plate);
      if (existingIdx >= 0) state.d2OwnerCache[existingIdx] = newCacheEntry;
      else state.d2OwnerCache.unshift(newCacheEntry);
    }

    // Sub-process 2.3: Calculate Fine & Repeat-Offender Penalties (check prior violations in D1)
    const priorCount = state.d1Violations.filter(
      (v) => v.plate === plate && v.challanId !== challanId && v.status !== "Cancelled"
    ).length;
    const repeatPenalty = priorCount > 0 ? rule.repeatPenalty : 0;
    const totalFine = rule.baseFine + repeatPenalty;

    // Sub-process 2.4: Dispatch SMS/Email Notice & update D1 status to 'Issued'
    record.ownerName = ownerData.ownerName;
    record.repeatPenalty = repeatPenalty;
    record.totalFine = totalFine;
    record.cacheHit = cacheHit;
    record.status = "Issued";

    pushNotification(
      "SMS + Email",
      `${ownerData.ownerName} (${ownerData.phone})`,
      `E-Challan Issued — ${challanId}`,
      `${rule.code} (${rule.title}). Total Fine: Rs. ${totalFine.toLocaleString("en-IN")}. Due: ${record.dueDate}.`
    );

    saveState(state);
    return { record, ownerData, cacheHit, priorCount };
  }

  // Process 3.0: Process Fine Payment
  function payChallan(challanId, method, cardLast4) {
    const rec = state.d1Violations.find((v) => v.challanId === challanId);
    if (!rec) throw new Error("Challan not found.");
    if (rec.status === "Paid") throw new Error("This E-Challan is already paid.");
    if (rec.status === "Cancelled") throw new Error("Cancelled E-Challans do not require payment.");
    if (rec.status === "Disputed") throw new Error("This E-Challan is on hold pending dispute adjudication.");

    const txnId = "PGW-TXN-" + Math.floor(100000 + Math.random() * 899999);
    const authCode = "AUTH-" + Math.random().toString(36).substring(2, 7).toUpperCase();
    const paidAt = formatDateTime(new Date());

    let methodToken = "UPI Instant (Tokenized)";
    if (method === "CARD") {
      const digits = (cardLast4 || "8891").replace(/\D/g, "").slice(-4) || "8891";
      methodToken = `CARD •••• ${digits} (Tokenized)`;
    } else if (method === "NETBANK") {
      methodToken = "NetBanking •••• 01 (Tokenized)";
    }

    const txn = {
      txnId,
      authCode,
      challanId: rec.challanId,
      plate: rec.plate,
      methodToken,
      amount: rec.totalFine,
      paidAt
    };

    // ACID-style synchronized update across D3 and D1
    state.d3Payments.unshift(txn);
    rec.status = "Paid";

    const owner = state.d2OwnerCache.find((c) => c.plate === rec.plate);
    pushNotification(
      "Email + SMS",
      owner ? `${owner.ownerName} (${owner.phone})` : rec.ownerName,
      `Payment Receipt — ${rec.challanId}`,
      `Paid Rs. ${rec.totalFine.toLocaleString("en-IN")} via ${txnId}. Official receipt generated.`
    );

    saveState(state);
    return { record: rec, transaction: txn };
  }

  // Process 4.1 & 4.2: Submit Citizen Dispute / Appeal
  function submitDispute(challanId, reason, statement, attachmentName) {
    const rec = state.d1Violations.find((v) => v.challanId === challanId);
    if (!rec) throw new Error("Challan not found.");
    if (rec.status !== "Issued" && rec.status !== "Active") {
      throw new Error(`Cannot appeal a citation with status '${rec.status}'.`);
    }

    const disputeId = `DSP-2026-${state.nextDisputeSeq++}`;
    const dispute = {
      disputeId,
      challanId: rec.challanId,
      plate: rec.plate,
      ownerName: rec.ownerName,
      reason,
      statement: statement.trim(),
      attachmentName: attachmentName || "citizen_permit_reference.pdf",
      submittedAt: formatDateTime(new Date()),
      status: "Pending Review",
      reviewerNotes: "",
      resolvedAt: null
    };

    state.d4Disputes.unshift(dispute);
    rec.status = "Disputed"; // Freeze late-fee escalation (FR-4.2)

    pushNotification(
      "Email",
      rec.ownerName,
      `Dispute Logged — ${disputeId}`,
      `Appeal submitted for ${rec.challanId}. Status placed on hold ('Disputed') pending supervisor review.`
    );

    saveState(state);
    return dispute;
  }

  // Process 4.3: Adjudicate Dispute (Approve / Reject)
  function resolveDispute(disputeId, decision, reviewerNotes) {
    const disp = state.d4Disputes.find((d) => d.disputeId === disputeId);
    if (!disp) throw new Error("Dispute case not found.");
    const rec = state.d1Violations.find((v) => v.challanId === disp.challanId);

    disp.status = decision === "Approved" ? "Approved" : "Rejected";
    disp.reviewerNotes = (reviewerNotes || "").trim() || (decision === "Approved" ? "Valid supporting proof verified." : "Field photographic evidence confirms violation.");
    disp.resolvedAt = formatDateTime(new Date());

    if (rec) {
      rec.status = decision === "Approved" ? "Cancelled" : "Active";
    }

    pushNotification(
      "SMS + Email",
      disp.ownerName,
      `Appeal ${disp.status} — ${disp.challanId}`,
      `Dispute ${disp.disputeId} was ${disp.status}. Citation status is now '${rec ? rec.status : "Updated"}'.`
    );

    saveState(state);
    return { dispute: disp, record: rec };
  }

  function updateFineRule(code, baseFine, repeatPenalty, dueDays) {
    const rule = state.fineRules.find((r) => r.code === code);
    if (!rule) return;
    rule.baseFine = Math.max(0, Number(baseFine) || 0);
    rule.repeatPenalty = Math.max(0, Number(repeatPenalty) || 0);
    rule.dueDays = Math.max(1, Number(dueDays) || 15);
    saveState(state);
  }

  function updateCacheTtl(days) {
    state.config.cacheTtlDays = Math.max(1, Number(days) || 30);
    saveState(state);
  }

  function resetDemo() {
    state = createDefaultState();
    saveState(state);
    return state;
  }

  global.VPVSStore = {
    getState: () => state,
    generateEvidenceImage,
    issueViolation,
    payChallan,
    submitDispute,
    resolveDispute,
    updateFineRule,
    updateCacheTtl,
    resetDemo
  };
})(window);
