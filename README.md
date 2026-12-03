# Vehicle Parking Violation System (VPVS) — Web Application

Interactive municipal E-Challan, field enforcement, payment settlement, dispute adjudication, and SPMP/SRS architecture portal built from the **VPVS SPMP v1.0** and **VPVS SRS v1.0** baselines.

## Quick Start

Because the application is built with zero external runtime dependencies (HTML5, CSS3, and modular ES6 JavaScript using standard script loading), you can open it immediately:

- **Option 1 (Direct):** Open `index.html` directly in Chrome, Edge, Firefox, or Safari.
- **Option 2 (Local Server):** Serve the `vpvs-web` folder with any static HTTP server (e.g., VS Code Live Server).

Use the **Reset Demo Data** button in the top bar anytime to restore the initial pre-seeded citations, cache records, transactions, and disputes.

## Implemented DFD Processes & SRS Requirements

| Module | DFD Process | SRS Coverage |
|---|---|---|
| **Traffic Warden Console** | Process 1.0 & Process 2.0 (2.1–2.4) | `FR-1.1`–`FR-1.3`, `FR-2.1`–`FR-2.4`, `NFR-03`, `NFR-04` |
| **Citizen E-Challan Portal** | Process 3.0 & Process 4.0 (4.1–4.2) | `FR-3.1`–`FR-3.3`, `FR-4.1`–`FR-4.2`, `PCI-DSS` tokenization |
| **Admin & Reports Dashboard** | Process 4.3 & Process 5.0 | `FR-4.3`, `FR-5.1`–`FR-5.2`, `NFR-07` externalized fine rules |
| **Data Stores Inspector** | D1, D2, D3, D4 + SMS/Email Outbox | Persistent `localStorage` simulation of D1–D4 |
| **DFD & SPMP/SRS Hub** | Level 0, 1, 2 DFDs + V-Model + Gantt | IEEE 1058 SPMP & IEEE 830 / 29148 SRS traceability |
