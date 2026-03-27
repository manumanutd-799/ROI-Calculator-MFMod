import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import jsPDF from "jspdf";
import "jspdf-autotable";

// ─── CONFIG ───────────────────────────────────────────────────────
const CONFIG = {
  contactEmail: "msadasivan@teksystems.com",
  companyName: "TEKsystems Global Services LLC",
  tagline: "Mainframe Modernization Solution Offering",
  marginPct: 0.35,
  contacts: [
    { name: "Manu Sadasivan", title: "Modernization Lead", email: "msadasivan@teksystems.com" },
    { name: "Santhosh Velliangiri", title: "Chief Architect, Mainframe Modernization", email: "svelliangiri@teksystems.com" },
  ],
};

// ─── BRAND ───────────────────────────────────────────────────────
const B = {
  primary: "#0033A0", accent: "#00A3E0",
  accentGlow: "rgba(0,163,224,0.3)", accentSoft: "rgba(0,163,224,0.1)",
  success: "#00B140", successGlow: "rgba(0,177,64,0.25)",
  warning: "#F2A900", danger: "#E4002B",
  bg: "#0B1120", surface: "#111D33", border: "#1E3050", borderFocus: "#00A3E0",
  text: "#F0F4F8", textMuted: "#94A8C4", textDim: "#5E7A9C",
  gradient: "linear-gradient(135deg, #0033A0, #00A3E0)",
  gradientSuccess: "linear-gradient(135deg, #00B140, #00A3E0)",
};
const inputStyle = { width: "100%", padding: "14px 16px", background: B.surface, border: `1px solid ${B.border}`, borderRadius: "10px", color: B.text, fontSize: "15px", outline: "none", transition: "border-color 0.2s, box-shadow 0.2s", boxSizing: "border-box", fontFamily: "'DM Sans', sans-serif" };

// ─── CALC ────────────────────────────────────────────────────────
function calcROI(inp) {
  const lab = inp.fteFCount * inp.avgSalary, fac = inp.annualMIPSCost * 0.08;
  const tco = inp.annualMIPSCost + inp.swLicensing + lab + fac;
  const cx = (inp.complexityMix.low * 0.3 + inp.complexityMix.medium * 0.5 + inp.complexityMix.high * 0.7) / 100;
  const rf = ({ banking: 1.15, insurance: 1.1, healthcare: 1.12, government: 1.18, retail: 1.05, manufacturing: 1.03 })[inp.industry] || 1.08;
  const crb = 0.48 - cx * 0.12, cloud = tco * (1 - crb);
  const tm = inp.appCount * 180000 * cx * rf * (1 + CONFIG.marginPct);
  const mL = Math.round(tm * 0.90), mH = Math.round(tm * 1.15), mM = Math.round(tm);
  const gs = tco - cloud, ns = gs - mM / Math.max(inp.timelineYears, 1);
  const rL = Math.max(Math.round(((ns * 0.85) / tco) * 100), 8), rH = Math.max(Math.round(((ns * 1.08) / tco) * 100), 12);
  const lr = Math.round(inp.fteFCount * 0.25);
  return {
    tco, cloud, mL, mM, mH, gs, ns, rL, rH,
    beL: Math.round((mL / gs) * 12), beH: Math.round((mH / gs) * 12),
    f5L: gs * 5 - mH, f5H: gs * 5 - mL,
    lr, ls: lr * inp.avgSalary, ag: Math.min(10, Math.round(7 + (1 - cx) * 3)),
    crp: Math.round(crb * 100),
    bk: { infra: Math.round(gs * 0.4), lic: Math.round(inp.swLicensing * 0.7), labor: lr * inp.avgSalary, fac: Math.round(fac * 0.9), ops: Math.round(gs * 0.15) },
  };
}

const fmt = (n) => { const a = Math.abs(n); return a >= 1e6 ? `$${(n / 1e6).toFixed(1)}M` : a >= 1e3 ? `$${(n / 1e3).toFixed(0)}K` : `$${n.toFixed(0)}`; };
const fR = (lo, hi) => `${fmt(lo)} - ${fmt(hi)}`;

// ─── EMAIL ───────────────────────────────────────────────────────
async function sendLead(c, inp, r) {
  try {
    const resp = await fetch(`https://formsubmit.co/ajax/${CONFIG.contactEmail}`, {
      method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ name: c.name, email: c.email, _subject: `[ROI Calculator] New Lead: ${c.org}`, _template: "table", Organization: c.org, Role: c.role || "N/A", Notes: c.notes || "None", "Est. ROI": `${r.rL}%-${r.rH}%`, "Current TCO": fmt(r.tco), "Investment": fR(r.mL, r.mH), Industry: inp.industry, Apps: inp.appCount, Timeline: `${inp.timelineYears}yr` }),
    });
    return resp.ok;
  } catch { return false; }
}

// ─── EXECUTIVE PDF ───────────────────────────────────────────────
function genPDF(inp, r, ct) {
  const doc = new jsPDF({ unit: "pt", format: "letter" });
  const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight();
  const M = 56, CW = W - M * 2;
  let y = 0, pg = 0;

  // Palette — restrained
  const navy = [0, 51, 160], cyan = [0, 140, 200], dk = [18, 24, 42], wh = [255, 255, 255];
  const body = [55, 65, 85], muted = [120, 135, 160], light = [235, 240, 248], rule = [210, 218, 230];

  const hdr = () => { pg++; doc.setDrawColor(...rule); doc.setLineWidth(0.4); doc.line(M, H - 42, W - M, H - 42); doc.setFontSize(7); doc.setTextColor(...muted); doc.setFont("helvetica", "normal"); doc.text(`${CONFIG.companyName}`, M, H - 28); doc.text("CONFIDENTIAL", W / 2, H - 28, { align: "center" }); doc.text(`${pg}`, W - M, H - 28, { align: "right" }); };

  const title = (t, sub) => {
    doc.setFontSize(22); doc.setTextColor(...navy); doc.setFont("helvetica", "bold"); doc.text(t, M, y);
    if (sub) { y += 16; doc.setFontSize(10); doc.setTextColor(...muted); doc.setFont("helvetica", "normal"); doc.text(sub, M, y); }
    y += 10; doc.setDrawColor(...cyan); doc.setLineWidth(1.5); doc.line(M, y, M + 40, y); y += 24;
  };

  const note = (t) => { doc.setFontSize(7); doc.setTextColor(160, 140, 70); doc.setFont("helvetica", "italic"); const l = doc.splitTextToSize(t, CW - 12); doc.text(l, M + 6, y); doc.setFont("helvetica", "normal"); y += l.length * 9 + 6; };

  const np = () => { if (pg > 0) { hdr(); doc.addPage(); } doc.setFillColor(...wh); doc.rect(0, 0, W, H, "F"); y = M; };

  const ck = (n) => { if (y + n > H - 56) { hdr(); doc.addPage(); doc.setFillColor(...wh); doc.rect(0, 0, W, H, "F"); y = M; } };

  // ═══ COVER ═══════════════════════════════════════════════════
  doc.setFillColor(...dk); doc.rect(0, 0, W, H, "F");

  // Thin top line
  doc.setFillColor(...cyan); doc.rect(0, 0, W, 3, "F");

  // Company
  y = 70;
  doc.setFontSize(10); doc.setTextColor(...cyan); doc.setFont("helvetica", "bold");
  doc.text(CONFIG.companyName.toUpperCase(), M, y);
  y += 6; doc.setDrawColor(...cyan); doc.setLineWidth(0.5); doc.line(M, y, M + 50, y);

  // Title
  y = 160;
  doc.setFontSize(44); doc.setTextColor(...wh); doc.setFont("helvetica", "bold");
  doc.text("Mainframe", M, y); y += 46;
  doc.text("Modernization", M, y); y += 46;
  doc.setTextColor(...cyan);
  doc.text("ROI Analysis", M, y);

  // ROI callout
  y = 320;
  doc.setFillColor(10, 30, 80); doc.roundedRect(M, y, 240, 75, 4, 4, "F");
  doc.setFontSize(9); doc.setTextColor(150, 180, 220); doc.setFont("helvetica", "normal");
  doc.text("ESTIMATED RETURN ON INVESTMENT", M + 18, y + 22);
  doc.setFontSize(34); doc.setTextColor(...wh); doc.setFont("helvetica", "bold");
  doc.text(`${r.rL}% - ${r.rH}%`, M + 18, y + 58);

  // Meta
  y = 430;
  const metaItems = [
    ["PREPARED FOR", ct.org || " - "], ["CONTACT", ct.name || " - "],
    ["INDUSTRY", inp.industry.charAt(0).toUpperCase() + inp.industry.slice(1)],
    ["DATE", new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })],
    ["REFERENCE", `TGS-ROI-${Date.now().toString(36).toUpperCase()}`],
  ];
  metaItems.forEach(([k, v]) => {
    doc.setFontSize(8); doc.setTextColor(100, 120, 155); doc.setFont("helvetica", "normal"); doc.text(k, M, y);
    doc.setFontSize(9); doc.setTextColor(210, 220, 235); doc.setFont("helvetica", "bold"); doc.text(v, M + 110, y);
    y += 16;
  });

  // Disclaimer
  const dY = H - 120;
  doc.setDrawColor(50, 55, 80); doc.setLineWidth(0.4); doc.line(M, dY, W - M, dY);
  doc.setFontSize(7); doc.setTextColor(140, 130, 90); doc.setFont("helvetica", "italic");
  const dTxt = "DISCLAIMER: This document contains preliminary estimates based on self-reported inputs and industry benchmarks. All figures are approximate ranges subject to material change following a detailed discovery engagement. This report does not constitute a proposal, statement of work, or contractual commitment by TEKsystems Global Services LLC. Actual outcomes will depend on application complexity, data dependencies, organizational readiness, and other factors to be identified during expert review.";
  doc.text(doc.splitTextToSize(dTxt, CW), M, dY + 14);
  hdr();

  // ═══ PAGE 2: EXECUTIVE SUMMARY ═════════════════════════════
  np();
  title("Executive Summary", "Preliminary assessment based on the information provided");

  // Key figure callouts — 2 column layout
  const kf = [
    ["Estimated ROI", `${r.rL}% - ${r.rH}%`, true],
    ["Current Annual TCO", fmt(r.tco), false],
    ["Projected Cloud TCO", fmt(r.cloud), false],
    ["Annual Gross Savings", fmt(r.gs), false],
    ["TEKsystems Investment*", fR(r.mL, r.mH), true],
    ["Break-Even Period*", `${r.beL} - ${r.beH} months`, false],
    ["5-Year Net Savings*", fR(r.f5L, r.f5H), false],
    ["Agility Index", `${r.ag} / 10`, false],
  ];

  const bW = (CW - 18) / 2, bH = 52;
  kf.forEach(([label, val, highlight], i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const bx = M + col * (bW + 18), by = y + row * (bH + 8);

    if (highlight) {
      doc.setFillColor(240, 244, 255); doc.roundedRect(bx, by, bW, bH, 3, 3, "F");
      doc.setDrawColor(...navy); doc.setLineWidth(0.6); doc.roundedRect(bx, by, bW, bH, 3, 3, "S");
    } else {
      doc.setFillColor(250, 251, 254); doc.roundedRect(bx, by, bW, bH, 3, 3, "F");
    }

    doc.setFontSize(8); doc.setTextColor(...muted); doc.setFont("helvetica", "normal");
    doc.text(label.toUpperCase(), bx + 14, by + 18);
    doc.setFontSize(17); doc.setTextColor(...(highlight ? navy : body)); doc.setFont("helvetica", "bold");
    doc.text(val, bx + 14, by + 40);
  });

  y += Math.ceil(kf.length / 2) * (bH + 8) + 18;

  note("Figures marked (*) are presented as estimated ranges. Final figures require a formal TEKsystems scoping engagement and Statement of Work.");
  note("ROI projections assume a modernization strategy aligned with TEKsystems methodology. Actual results depend on implementation approach and organizational factors.");
  hdr();

  // ═══ PAGE 3: SAVINGS ═══════════════════════════════════════
  np();
  title("Projected Annual Savings", "Estimated savings by category based on industry benchmarks");

  const sv = [
    ["Infrastructure", r.bk.infra, "Cloud compute and storage replacing on-premises mainframe hardware, MIPS charges, and data center costs"],
    ["Software Licensing", r.bk.lic, "Reduction of mainframe software licenses (CICS, DB2, IMS, MQ, ISV tools) through cloud-native alternatives"],
    ["Labor Optimization", r.bk.labor, `Redeployment of an estimated ${r.lr} FTEs through automation, DevOps adoption, and reduced operational overhead`],
    ["Facilities & Power", r.bk.fac, "Reduced data center footprint, cooling, power, and physical infrastructure costs"],
    ["Operational Efficiency", r.bk.ops, "Gains from CI/CD pipelines, automated testing, observability, and modern incident management"],
  ];
  const ts = sv.reduce((s, x) => s + x[1], 0);

  doc.autoTable({
    startY: y, margin: { left: M, right: M },
    head: [["Category", "Estimated Savings", "Share", "Basis of Estimate"]],
    body: sv.map(([c, v, d]) => [c, fmt(v), `${Math.round((v / ts) * 100)}%`, d]),
    foot: [["Total (Estimated)", fmt(ts), "100%", ""]],
    headStyles: { fillColor: navy, textColor: wh, fontStyle: "bold", fontSize: 8, cellPadding: 10 },
    bodyStyles: { fontSize: 8, textColor: body, cellPadding: 8, lineColor: rule, lineWidth: 0.3 },
    footStyles: { fillColor: light, textColor: navy, fontStyle: "bold", fontSize: 8, cellPadding: 10 },
    columnStyles: { 0: { cellWidth: 88, fontStyle: "bold" }, 1: { cellWidth: 88, halign: "right" }, 2: { cellWidth: 40, halign: "center" } },
    alternateRowStyles: { fillColor: [252, 253, 255] },
  });

  y = doc.lastAutoTable.finalY + 16;
  note("Savings estimates are derived from industry benchmarks for comparable mainframe environments. Actual savings depend on cloud provider pricing, architecture decisions, and negotiated rates.");
  note("Labor optimization assumes phased redeployment and upskilling  -  not immediate workforce reduction. TEKsystems offers specialized training to transition mainframe staff to modern technologies.");
  hdr();

  // ═══ PAGE 4: INVESTMENT ════════════════════════════════════
  np();
  title("TEKsystems Investment Overview", "Estimated engagement cost including professional services, tooling, and governance");

  // Investment box
  doc.setFillColor(...light); doc.roundedRect(M, y, CW, 65, 4, 4, "F");
  doc.setDrawColor(...navy); doc.setLineWidth(1); doc.line(M, y, M, y + 65);
  doc.setFontSize(8); doc.setTextColor(...muted); doc.setFont("helvetica", "bold");
  doc.text("ESTIMATED INVESTMENT RANGE", M + 18, y + 22);
  doc.setFontSize(26); doc.setTextColor(...navy); doc.setFont("helvetica", "bold");
  doc.text(fR(r.mL, r.mH), M + 18, y + 52);
  y += 84;

  const cpaL = Math.round(r.mL / inp.appCount), cpaH = Math.round(r.mH / inp.appCount);
  doc.autoTable({
    startY: y, margin: { left: M, right: M },
    head: [["Metric", "Range"]],
    body: [
      ["Total Engagement Cost", fR(r.mL, r.mH)],
      ["Per Application (avg.)", fR(cpaL, cpaH)],
      ["Annualized over " + inp.timelineYears + " years", fR(Math.round(r.mL / inp.timelineYears), Math.round(r.mH / inp.timelineYears))],
      ["Break-Even Period", `${r.beL} - ${r.beH} months`],
      ["5-Year Net Savings", fR(r.f5L, r.f5H)],
    ],
    headStyles: { fillColor: navy, textColor: wh, fontStyle: "bold", fontSize: 9, cellPadding: 10 },
    bodyStyles: { fontSize: 9, textColor: body, cellPadding: 10, lineColor: rule, lineWidth: 0.3 },
    columnStyles: { 0: { fontStyle: "bold", cellWidth: 200 }, 1: { halign: "right" } },
    alternateRowStyles: { fillColor: [252, 253, 255] },
  });
  y = doc.lastAutoTable.finalY + 18;

  doc.setFontSize(10); doc.setTextColor(...navy); doc.setFont("helvetica", "bold"); doc.text("Scope of Engagement", M, y); y += 16;
  const scope = ["Portfolio discovery, application rationalization, and dependency mapping", "Target architecture design, modernization strategy, and delivery roadmap", "Code refactoring, re-platforming, or application re-architecture", "Data migration  -  DB2, VSAM, IMS, flat files to target data stores", "Comprehensive QA: functional, regression, performance, and parity testing", "CI/CD pipeline setup, DevOps enablement, and cloud infrastructure", "Cutover planning, go-live execution, and production stabilization", "Knowledge transfer, workforce upskilling, and operational documentation", "TEKsystems project management, governance, and quality assurance"];
  scope.forEach((s) => { ck(14); doc.setFontSize(8.5); doc.setTextColor(...body); doc.setFont("helvetica", "normal"); doc.text(`*  ${s}`, M + 6, y); y += 13; });
  y += 8;
  note("Investment ranges are preliminary estimates. Final pricing requires a formal scoping engagement and will be documented in a Statement of Work (SOW).");
  hdr();

  // ═══ PAGE 5: TGS METHODOLOGY ═══════════════════════════════
  np();
  title("TEKsystems Modernization Methodology", "A proven, phased approach to mainframe transformation");

  const phases = [
    { n: "01", name: "ENVISION", dur: "2 weeks", desc: "Kick-off with business and IT leadership, envision workshops to document goals, pain points, and architectural preferences. Mainframe infrastructure and application assessment initiated. Access provisioning completed.", label: "ASSESSMENT" },
    { n: "02", name: "DIVE DEEP & ALIGN", dur: "6 weeks", desc: "Comprehensive portfolio discovery, application rationalization, and target architecture design. Modernization costs assessment, ROI modeling, delivery team alignment, QA strategy, and risk mitigation planning. High-level prioritized modernization backlog created.", label: "ASSESSMENT" },
    { n: "03", name: "ENABLE", dur: "12 weeks", desc: "Build architectural runway and target environment. Deploy modernization accelerators, CI/CD pipelines, QA frameworks, and data migration tooling. Perform proof-of-concept validations. Boundary system change management established.", label: "EXECUTION" },
    { n: "04", name: "DEVELOP & DELIVER", dur: "2-n Program Increments", desc: "Migration factory at scale  -  application re-write to target tech stack, data migration, continuous QA execution, pre/post cutover tasks, backout strategy, and progressive go-live. Delivered using SAFe methodology.", label: "EXECUTION" },
    { n: "05", name: "LIGHTS-ON", dur: "Annual Review", desc: "Site reliability engineering, warranty support, automated monitoring and alerting, performance optimization, and BAU operational handover. Continuous improvement and cost optimization.", label: "ONGOING" },
  ];

  phases.forEach((p, i) => {
    ck(75);
    // Phase label (assessment/execution)
    const labelColor = p.label === "ASSESSMENT" ? [0, 100, 180] : p.label === "EXECUTION" ? [0, 130, 60] : [120, 100, 40];
    doc.setFontSize(6.5); doc.setTextColor(...labelColor); doc.setFont("helvetica", "bold");
    doc.text(p.label, M + 42, y - 2);

    // Number
    doc.setFillColor(...navy); doc.roundedRect(M, y, 30, 30, 3, 3, "F");
    doc.setFontSize(13); doc.setTextColor(...wh); doc.setFont("helvetica", "bold");
    doc.text(p.n, M + 7, y + 20);

    // Title + duration
    doc.setFontSize(13); doc.setTextColor(...navy); doc.setFont("helvetica", "bold");
    doc.text(p.name, M + 42, y + 13);
    doc.setFontSize(8); doc.setTextColor(...cyan); doc.setFont("helvetica", "bold");
    doc.text(p.dur, W - M, y + 13, { align: "right" });

    // Description
    y += 30;
    doc.setFontSize(8.5); doc.setTextColor(...body); doc.setFont("helvetica", "normal");
    const dl = doc.splitTextToSize(p.desc, CW - 6);
    doc.text(dl, M + 6, y);
    y += dl.length * 11 + 4;

    // Connector
    if (i < phases.length - 1) { doc.setDrawColor(...rule); doc.setLineWidth(0.4); doc.line(M + 15, y, M + 15, y + 10); y += 14; }
  });

  y += 8;
  note("Phase durations are based on typical engagements of comparable scope. Actual timelines will be validated and refined during the Envision and Dive Deep & Align phases.");
  hdr();

  // ═══ PAGE 6: APPROACH OPTIONS ══════════════════════════════
  np();
  title("Modernization Approach Options", "Three proven strategies tailored to your business objectives");

  const approaches = [
    { name: "Next-Gen Re-Platforming", fit: "Organizations seeking cloud benefits while preserving the legacy code base", desc: "A customized lift-and-shift with minimal changes to underlying architecture. Preserves legacy code and enables it to run on efficient cloud VMs with access to cloud-native capabilities.", time: "3 - 9 months per application" },
    { name: "Code Refactoring", fit: "Organizations pursuing a methodical, tool-assisted modernization focused on cloud-native features", desc: "Automated transformation of legacy source code to a modern tech stack using industry-leading refactoring tools. Maximizes cloud-native service adoption while managing risk through tooling.", time: "6 months - 2 years per application" },
    { name: "Application Re-Imagine", fit: "Organizations ready for a green-field approach to redesign their architectural landscape", desc: "Full re-architecture to next-generation microservices using cutting-edge AI accelerators. Builds a future-proof, cloud-native system with modern DevOps delivery.", time: "1 - 2 years per application" },
  ];

  approaches.forEach((a, i) => {
    ck(100);
    doc.setFillColor(i === 0 ? 248 : i === 1 ? 245 : 242, i === 0 ? 250 : i === 1 ? 248 : 245, 255);
    doc.roundedRect(M, y, CW, 88, 4, 4, "F");
    doc.setDrawColor(...navy); doc.setLineWidth(0.8); doc.line(M, y, M, y + 88);

    doc.setFontSize(12); doc.setTextColor(...navy); doc.setFont("helvetica", "bold");
    doc.text(`${i + 1}.  ${a.name}`, M + 14, y + 18);

    doc.setFontSize(8); doc.setTextColor(...cyan); doc.setFont("helvetica", "bold");
    doc.text(`Typical timeline: ${a.time}`, W - M - 8, y + 18, { align: "right" });

    doc.setFontSize(8.5); doc.setTextColor(...body); doc.setFont("helvetica", "normal");
    const dl = doc.splitTextToSize(a.desc, CW - 32);
    doc.text(dl, M + 14, y + 35);

    doc.setFontSize(8); doc.setTextColor(...muted); doc.setFont("helvetica", "italic");
    doc.text(`Best suited for: ${a.fit}`, M + 14, y + 35 + dl.length * 11 + 6);

    y += 98;
  });

  y += 4;
  note("The recommended approach will be determined during the Dive Deep & Align phase based on application complexity, business criticality, and organizational readiness.");
  hdr();

  // ═══ PAGE 7: INPUTS + CONTACTS + NEXT STEPS ═══════════════
  np();
  title("Assessment Inputs", "Parameters provided for this preliminary analysis");

  doc.autoTable({
    startY: y, margin: { left: M, right: M },
    head: [["Parameter", "Value"]],
    body: [
      ["Industry", inp.industry.charAt(0).toUpperCase() + inp.industry.slice(1)],
      ["MIPS Capacity", `${inp.mipsCount.toLocaleString()} MIPS`],
      ["Annual Infrastructure Cost", fmt(inp.annualMIPSCost)],
      ["Annual Software Licensing", fmt(inp.swLicensing)],
      ["Mainframe Staff (FTEs)", `${inp.fteFCount}`],
      ["Average Salary (Fully Loaded)", fmt(inp.avgSalary)],
      ["Application Count", `${inp.appCount}`],
      ["Complexity Distribution", `Low ${inp.complexityMix.low}%  /  Medium ${inp.complexityMix.medium}%  /  High ${inp.complexityMix.high}%`],
      ["Target Timeline", `${inp.timelineYears} years`],
    ],
    headStyles: { fillColor: navy, textColor: wh, fontStyle: "bold", fontSize: 8.5, cellPadding: 9 },
    bodyStyles: { fontSize: 9, textColor: body, cellPadding: 8, lineColor: rule, lineWidth: 0.3 },
    columnStyles: { 0: { fontStyle: "bold", cellWidth: 200 } },
    alternateRowStyles: { fillColor: [252, 253, 255] },
  });
  y = doc.lastAutoTable.finalY + 28;

  // Next Steps
  ck(120);
  doc.setFontSize(16); doc.setTextColor(...navy); doc.setFont("helvetica", "bold"); doc.text("Recommended Next Steps", M, y); y += 22;

  ["Schedule a complimentary Envision workshop with TEKsystems mainframe modernization experts to validate these estimates and define your modernization vision.",
   "Initiate the Dive Deep & Align phase for comprehensive portfolio assessment, application rationalization, and detailed cost-benefit analysis.",
   "Receive a formal TEKsystems proposal with refined investment ranges, phased delivery roadmap, team construct, and Statement of Work.",
   "Begin the Enable phase to build your modernization foundation  -  target environment, CI/CD pipelines, QA frameworks, and architectural runway."
  ].forEach((s, i) => {
    ck(32);
    doc.setFillColor(...navy); doc.roundedRect(M, y - 4, 20, 20, 2, 2, "F");
    doc.setFontSize(10); doc.setTextColor(...wh); doc.setFont("helvetica", "bold"); doc.text(`${i + 1}`, M + 6, y + 9);
    doc.setFontSize(9); doc.setTextColor(...body); doc.setFont("helvetica", "normal");
    const sl = doc.splitTextToSize(s, CW - 36);
    doc.text(sl, M + 30, y + 5);
    y += Math.max(sl.length * 12 + 8, 26);
  });

  // Contacts
  y += 12; ck(70);
  doc.setDrawColor(...rule); doc.setLineWidth(0.4); doc.line(M, y, W - M, y); y += 18;
  doc.setFontSize(10); doc.setTextColor(...navy); doc.setFont("helvetica", "bold"); doc.text("Your TEKsystems Contacts", M, y); y += 18;

  CONFIG.contacts.forEach((c) => {
    doc.setFontSize(9); doc.setTextColor(30, 40, 60); doc.setFont("helvetica", "bold"); doc.text(c.name, M, y);
    doc.setFont("helvetica", "normal"); doc.setTextColor(...body);
    doc.text(` -   ${c.title}  |  ${c.email}`, M + doc.getTextWidth(c.name) + 8, y);
    y += 16;
  });

  y += 12;
  note("This report is confidential and prepared solely for the named recipient. Redistribution without authorization from TEKsystems Global Services LLC is prohibited.");
  hdr();

  return doc;
}

// ─── UI COMPONENTS ───────────────────────────────────────────────
function AnimCounter({ value, suffix = "", duration = 1200 }) {
  const [d, setD] = useState(0); const ref = useRef(null);
  useEffect(() => { const t0 = performance.now(); const tick = (now) => { const p = Math.min((now - t0) / duration, 1); setD(Math.round((1 - Math.pow(1 - p, 3)) * value)); if (p < 1) ref.current = requestAnimationFrame(tick); }; ref.current = requestAnimationFrame(tick); return () => cancelAnimationFrame(ref.current); }, [value, duration]);
  return <span>{d}{suffix}</span>;
}

function Slider({ value, onChange, min, max, step, label, format, helpText }) {
  const pct = ((value - min) / (max - min)) * 100;
  return (<div style={{ marginBottom: 28 }}><div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10, alignItems: "baseline" }}><label style={{ color: B.textMuted, fontSize: 14, fontWeight: 500 }}>{label}</label><span style={{ color: B.accent, fontSize: 18, fontWeight: 700, fontFamily: "'JetBrains Mono', monospace" }}>{format ? format(value) : value}</span></div><div style={{ position: "relative", height: 36, display: "flex", alignItems: "center" }}><div style={{ position: "absolute", width: "100%", height: 6, background: B.border, borderRadius: 3 }} /><div style={{ position: "absolute", width: `${pct}%`, height: 6, background: B.gradient, borderRadius: 3 }} /><input type="range" min={min} max={max} step={step} value={value} onChange={e => onChange(Number(e.target.value))} style={{ position: "absolute", width: "100%", height: 36, opacity: 0, cursor: "pointer", zIndex: 2 }} /><div style={{ position: "absolute", left: `${pct}%`, transform: "translateX(-50%)", width: 20, height: 20, borderRadius: "50%", background: B.accent, boxShadow: `0 0 12px ${B.accentGlow}`, pointerEvents: "none" }} /></div>{helpText && <p style={{ color: B.textDim, fontSize: 12, marginTop: 6 }}>{helpText}</p>}</div>);
}

function PillSelect({ options, value, onChange, label }) {
  return (<div style={{ marginBottom: 28 }}><label style={{ color: B.textMuted, fontSize: 14, fontWeight: 500, display: "block", marginBottom: 10 }}>{label}</label><div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>{options.map(o => (<button key={o.value} type="button" onClick={() => onChange(o.value)} style={{ padding: "10px 20px", borderRadius: 24, border: `1.5px solid ${value === o.value ? B.accent : B.border}`, background: value === o.value ? B.accentSoft : "transparent", color: value === o.value ? B.accent : B.textMuted, cursor: "pointer", fontSize: 13, fontWeight: 600, fontFamily: "'DM Sans', sans-serif" }}>{o.icon && <span style={{ marginRight: 6 }}>{o.icon}</span>}{o.label}</button>))}</div></div>);
}

function ComplexitySplit({ value, onChange }) {
  const handle = (k, nv) => { const cl = Math.max(0, Math.min(100, nv)); const oth = Object.keys(value).filter(x => x !== k); const rem = 100 - cl; const oldO = oth.reduce((s, x) => s + value[x], 0); const nx = { ...value, [k]: cl }; if (oldO > 0) oth.forEach(x => { nx[x] = Math.round((value[x] / oldO) * rem); }); else oth.forEach((x, i) => { nx[x] = i === 0 ? rem : 0; }); const t = Object.values(nx).reduce((s, v) => s + v, 0); if (t !== 100) nx[oth[oth.length - 1]] += 100 - t; onChange(nx); };
  const colors = { low: "#00B140", medium: "#F2A900", high: "#E4002B" }, labels = { low: "Low", medium: "Medium", high: "High" };
  return (<div style={{ marginBottom: 28 }}><label style={{ color: B.textMuted, fontSize: 14, fontWeight: 500, display: "block", marginBottom: 12 }}>Application Complexity Distribution</label><div style={{ display: "flex", height: 10, borderRadius: 5, overflow: "hidden", marginBottom: 16 }}>{Object.entries(value).map(([k, v]) => (<div key={k} style={{ width: `${v}%`, background: colors[k], transition: "width 0.3s", minWidth: v > 0 ? 3 : 0 }} />))}</div><div style={{ display: "flex", gap: 16 }}>{Object.entries(value).map(([k, v]) => (<div key={k} style={{ flex: 1 }}><div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}><div style={{ width: 8, height: 8, borderRadius: "50%", background: colors[k] }} /><span style={{ color: B.textMuted, fontSize: 12 }}>{labels[k]}</span></div><input type="number" value={v} min={0} max={100} onChange={e => handle(k, parseInt(e.target.value) || 0)} style={{ ...inputStyle, padding: "8px 10px", textAlign: "center", fontSize: 14, fontFamily: "'JetBrains Mono', monospace" }} /></div>))}</div><p style={{ color: B.textDim, fontSize: 12, marginTop: 6 }}>Must total 100%</p></div>);
}

function Dots({ current, total }) { return (<div style={{ display: "flex", gap: 8, justifyContent: "center", marginBottom: 32 }}>{Array.from({ length: total }).map((_, i) => (<div key={i} style={{ width: i === current ? 28 : 8, height: 8, borderRadius: 4, background: i <= current ? B.accent : B.border, transition: "all 0.3s", boxShadow: i === current ? `0 0 8px ${B.accentGlow}` : "none" }} />))}</div>); }
function Caveat({ children }) { return (<div style={{ display: "flex", gap: 8, alignItems: "flex-start", padding: "10px 14px", marginTop: 12, background: "rgba(242,169,0,0.06)", border: "1px solid rgba(242,169,0,0.15)", borderRadius: 8, fontSize: 11, color: B.warning, lineHeight: 1.5 }}><span style={{ flexShrink: 0 }}>{"\u26A0"}</span><span>{children}</span></div>); }

// ─── RESULTS VIEW ────────────────────────────────────────────────
function ResultsView({ results: r, timelineYears, resultsRevealed, formSubmitted, formSending, contactName, contactEmail, contactOrg, contactRole, contactNotes, setContactName, setContactEmail, setContactOrg, setContactRole, setContactNotes, onSubmitForm, onDownload, onBack }) {
  const sv = [{ l: "Infrastructure", v: r.bk.infra, c: B.primary }, { l: "Licensing", v: r.bk.lic, c: B.accent }, { l: "Labor", v: r.bk.labor, c: B.success }, { l: "Facilities", v: r.bk.fac, c: B.warning }, { l: "Operational", v: r.bk.ops, c: "#8b5cf6" }];
  const ts = sv.reduce((s, i) => s + i.v, 0);
  const ok = contactName && contactEmail && contactOrg && !formSending;

  return (<div style={{ animation: "fadeIn 0.6s ease" }}>
    <div style={{ textAlign: "center", padding: "40px 24px 24px", background: `radial-gradient(ellipse at center, rgba(0,51,160,0.1) 0%, transparent 70%)` }}>
      <div style={{ fontSize: 13, color: B.textDim, letterSpacing: 3, textTransform: "uppercase", marginBottom: 16 }}>Estimated Return on Investment</div>
      <div style={{ fontSize: 72, fontWeight: 800, background: B.gradient, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", lineHeight: 1, fontFamily: "'JetBrains Mono', monospace" }}><AnimCounter value={r.rL} suffix="%" /> {"-"} <AnimCounter value={r.rH} suffix="%" /></div>
      <div style={{ color: B.textMuted, fontSize: 14, marginTop: 12 }}>Projected annual cost reduction over {timelineYears} years</div>
      <Caveat>Indicative range based on industry benchmarks. Not a guarantee of savings.</Caveat>
    </div>

    <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12, padding: "20px 24px" }}>
      {[{ l: "5-Year Savings", v: fR(r.f5L, r.f5H), c: B.success }, { l: "Break-Even", v: `${r.beL}-${r.beH} mo`, c: B.accent }, { l: "Agility", v: `${r.ag}/10`, c: "#8b5cf6" }].map((m, i) => (
        <div key={i} style={{ background: B.surface, border: `1px solid ${B.border}`, borderRadius: 12, padding: 16, textAlign: "center" }}><div style={{ fontSize: 10, color: B.textDim, textTransform: "uppercase", letterSpacing: 1, marginBottom: 8 }}>{m.l}</div><div style={{ fontSize: 17, fontWeight: 700, color: m.c, fontFamily: "'JetBrains Mono', monospace" }}>{m.v}</div></div>
      ))}
    </div>

    <div style={{ padding: "0 24px", marginBottom: 16 }}>
      <div style={{ background: `linear-gradient(135deg, ${B.accentSoft}, rgba(0,51,160,0.08))`, border: `1px solid ${B.border}`, borderRadius: 12, padding: 20, textAlign: "center" }}>
        <div style={{ fontSize: 11, color: B.textDim, textTransform: "uppercase", letterSpacing: 2, marginBottom: 8 }}>TEKsystems Estimated Investment</div>
        <div style={{ fontSize: 28, fontWeight: 800, color: B.accent, fontFamily: "'JetBrains Mono', monospace" }}>{fR(r.mL, r.mH)}</div>
        <div style={{ fontSize: 11, color: B.textDim, marginTop: 6 }}>Professional services, tooling, and governance</div>
      </div>
      <Caveat>Preliminary range. Final pricing requires a scoping engagement and formal SOW.</Caveat>
    </div>

    <div style={{ padding: "0 24px", marginBottom: 20, position: "relative" }}>
      <div style={{ fontSize: 13, color: B.textDim, letterSpacing: 2, textTransform: "uppercase", marginBottom: 16 }}>Annual Savings Breakdown</div>
      <div style={{ filter: resultsRevealed ? "none" : "blur(6px)", transition: "filter 0.6s", pointerEvents: resultsRevealed ? "auto" : "none" }}>
        {sv.map((item, i) => (<div key={i} style={{ marginBottom: 12 }}><div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}><span style={{ fontSize: 13, color: B.textMuted }}>{item.l}</span><span style={{ fontSize: 13, color: B.text, fontFamily: "'JetBrains Mono', monospace" }}>{fmt(item.v)}</span></div><div style={{ height: 6, background: B.border, borderRadius: 3, overflow: "hidden" }}><div style={{ width: `${(item.v / ts) * 100}%`, height: "100%", background: item.c, borderRadius: 3, transition: "width 1s" }} /></div></div>))}
      </div>
      {!resultsRevealed && (<div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(11,17,32,0.4)", borderRadius: 12 }}><div style={{ background: B.surface, border: `1px solid ${B.border}`, borderRadius: 12, padding: "16px 24px", textAlign: "center" }}><span style={{ fontSize: 20 }}>{"\uD83D\uDD12"}</span><div style={{ color: B.text, fontSize: 13, fontWeight: 600, marginTop: 4 }}>Submit details to unlock</div></div></div>)}
    </div>

    <div style={{ padding: "0 24px 32px" }}>
      {!formSubmitted ? (
        <div style={{ background: `linear-gradient(135deg, ${B.accentSoft}, rgba(0,51,160,0.06))`, border: `1px solid ${B.border}`, borderRadius: 16, padding: 28 }}>
          <div style={{ textAlign: "center", marginBottom: 24 }}><div style={{ fontSize: 18, fontWeight: 700, color: B.text, marginBottom: 6 }}>Unlock Your Full ROI Report</div><div style={{ fontSize: 13, color: B.textMuted }}>Receive a detailed executive PDF with TEKsystems methodology, savings breakdown, and next steps</div></div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <input placeholder="Full Name *" value={contactName} onChange={e => setContactName(e.target.value)} style={{ ...inputStyle, fontSize: 13 }} />
            <input placeholder="Work Email *" type="email" value={contactEmail} onChange={e => setContactEmail(e.target.value)} style={{ ...inputStyle, fontSize: 13 }} />
            <input placeholder="Organization *" value={contactOrg} onChange={e => setContactOrg(e.target.value)} style={{ ...inputStyle, fontSize: 13 }} />
            <input placeholder="Role / Title" value={contactRole} onChange={e => setContactRole(e.target.value)} style={{ ...inputStyle, fontSize: 13 }} />
          </div>
          <textarea placeholder="Anything specific you'd like us to address? (optional)" value={contactNotes} onChange={e => setContactNotes(e.target.value)} rows={2} style={{ ...inputStyle, fontSize: 13, marginTop: 12, resize: "vertical" }} />
          <button type="button" onClick={onSubmitForm} disabled={!ok} style={{ width: "100%", marginTop: 16, padding: 14, background: ok ? B.gradient : B.border, color: ok ? "#fff" : B.textDim, border: "none", borderRadius: 10, fontSize: 15, fontWeight: 700, cursor: ok ? "pointer" : "not-allowed", fontFamily: "'DM Sans', sans-serif" }}>{formSending ? "Submitting..." : "Submit & Unlock Report \u2192"}</button>
        </div>
      ) : (
        <div style={{ textAlign: "center", background: `linear-gradient(135deg, rgba(0,177,64,0.08), rgba(0,163,224,0.06))`, border: `1px solid rgba(0,177,64,0.2)`, borderRadius: 16, padding: 28 }}>
          <div style={{ fontSize: 28, marginBottom: 8 }}>{"\u2713"}</div>
          <div style={{ fontSize: 18, fontWeight: 700, color: B.success, marginBottom: 6 }}>Report Unlocked</div>
          <div style={{ fontSize: 13, color: B.textMuted, marginBottom: 20 }}>Our team will reach out within 24 hours to discuss your modernization journey.</div>
          <button type="button" onClick={onDownload} style={{ padding: "14px 32px", background: B.gradientSuccess, color: "#fff", border: "none", borderRadius: 10, fontSize: 15, fontWeight: 700, cursor: "pointer", fontFamily: "'DM Sans', sans-serif", boxShadow: `0 4px 16px ${B.successGlow}` }}>{"\u2193"} Download Full ROI Report (PDF)</button>
          <Caveat>All figures are estimates subject to expert review and formal scoping by TEKsystems.</Caveat>
        </div>
      )}
    </div>
    <div style={{ textAlign: "center", paddingBottom: 24 }}><button type="button" onClick={onBack} style={{ background: "none", border: "none", color: B.textDim, cursor: "pointer", fontSize: 13, fontFamily: "'DM Sans', sans-serif" }}>{"\u2190"} Adjust Inputs</button></div>
  </div>);
}

// ─── MAIN APP ────────────────────────────────────────────────────
export default function App() {
  const [step, setStep] = useState(0);
  const [anim, setAnim] = useState(false);
  const [showRes, setShowRes] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [industry, setIndustry] = useState("banking");
  const [mipsCount, setMipsCount] = useState(5000);
  const [annualMIPSCost, setAnnualMIPSCost] = useState(8000000);
  const [swLicensing, setSwLicensing] = useState(2000000);
  const [fteFCount, setFteFCount] = useState(40);
  const [avgSalary, setAvgSalary] = useState(120000);
  const [appCount, setAppCount] = useState(80);
  const [complexityMix, setComplexityMix] = useState({ low: 30, medium: 45, high: 25 });
  const [timelineYears, setTimelineYears] = useState(3);
  const [cName, setCName] = useState(""); const [cEmail, setCEmail] = useState(""); const [cOrg, setCOrg] = useState(""); const [cRole, setCRole] = useState(""); const [cNotes, setCNotes] = useState("");

  const inp = useMemo(() => ({ annualMIPSCost, mipsCount, swLicensing, fteFCount, avgSalary, appCount, complexityMix, timelineYears, industry }), [annualMIPSCost, mipsCount, swLicensing, fteFCount, avgSalary, appCount, complexityMix, timelineYears, industry]);
  const results = useMemo(() => showRes ? calcROI(inp) : null, [showRes, inp]);

  const goNext = useCallback(() => { setAnim(true); setTimeout(() => { if (step < 3) setStep(s => s + 1); else setShowRes(true); setAnim(false); }, 300); }, [step]);
  const goBack = useCallback(() => { setAnim(true); setTimeout(() => { if (showRes) setShowRes(false); else setStep(s => Math.max(0, s - 1)); setAnim(false); }, 300); }, [showRes]);

  const handleSubmit = useCallback(async () => {
    if (!cName || !cEmail || !cOrg || !results) return;
    setSending(true);
    await sendLead({ name: cName, email: cEmail, org: cOrg, role: cRole, notes: cNotes }, inp, results);
    setSending(false); setSubmitted(true); setTimeout(() => setRevealed(true), 600);
  }, [cName, cEmail, cOrg, cRole, cNotes, inp, results]);

  const handleDL = useCallback(() => {
    if (!results) return;
    try {
      const pdfDoc = genPDF(inp, results, { name: cName, email: cEmail, org: cOrg, role: cRole });
      pdfDoc.save(`TEKsystems_ROI_Report_${new Date().toISOString().split("T")[0]}.pdf`);
    } catch (err) {
      console.error("PDF generation error:", err);
      alert("PDF Error: " + (err.message || err));
    }
  }, [results, inp, cName, cEmail, cOrg, cRole]);

  const wizSteps = [
    { title: "Your Environment", sub: "Tell us about your mainframe landscape", icon: "\u2B21", content: (<><PillSelect label="Industry Vertical" value={industry} onChange={setIndustry} options={[{ value: "banking", label: "Banking", icon: "\uD83C\uDFE6" }, { value: "insurance", label: "Insurance", icon: "\uD83D\uDEE1" }, { value: "healthcare", label: "Healthcare", icon: "\uD83C\uDFE5" }, { value: "government", label: "Government", icon: "\uD83C\uDFDB" }, { value: "retail", label: "Retail", icon: "\uD83D\uDED2" }, { value: "manufacturing", label: "Manufacturing", icon: "\uD83C\uDFED" }, { value: "other", label: "Other", icon: "\uD83D\uDD37" }]} /><Slider label="MIPS Capacity" value={mipsCount} onChange={setMipsCount} min={500} max={50000} step={500} format={v => v.toLocaleString() + " MIPS"} helpText="Total installed MIPS or MSU equivalent" /><Slider label="Annual Mainframe Infrastructure Cost" value={annualMIPSCost} onChange={setAnnualMIPSCost} min={500000} max={50000000} step={250000} format={fmt} helpText="Hardware, MIPS charges, and data center costs" /></>) },
    { title: "Software & People", sub: "Your licensing and team investment", icon: "\u25C8", content: (<><Slider label="Annual Software Licensing" value={swLicensing} onChange={setSwLicensing} min={100000} max={20000000} step={100000} format={fmt} helpText="DB2, CICS, IMS, MQ, ISV tools, etc." /><Slider label="Mainframe Staff (FTEs)" value={fteFCount} onChange={setFteFCount} min={5} max={200} step={1} format={v => v + " people"} helpText="Developers, operators, DBAs, sys admins" /><Slider label="Average Fully-Loaded Salary" value={avgSalary} onChange={setAvgSalary} min={60000} max={250000} step={5000} format={fmt} helpText="Including benefits, training, overhead" /></>) },
    { title: "Application Portfolio", sub: "Size and shape of your workloads", icon: "\u25C7", content: (<><Slider label="Number of Applications" value={appCount} onChange={setAppCount} min={5} max={500} step={5} format={v => v + " apps"} helpText="Distinct applications or logical workloads" /><ComplexitySplit value={complexityMix} onChange={setComplexityMix} /></>) },
    { title: "Modernization Timeline", sub: "Your transformation horizon", icon: "\u25C6", content: (<><PillSelect label="Target Completion" value={timelineYears} onChange={setTimelineYears} options={[{ value: 2, label: "2 Years  -  Aggressive" }, { value: 3, label: "3 Years  -  Standard" }, { value: 4, label: "4 Years  -  Conservative" }, { value: 5, label: "5 Years  -  Phased" }]} /><div style={{ background: `linear-gradient(135deg, ${B.accentSoft}, rgba(0,51,160,0.08))`, border: `1px solid ${B.border}`, borderRadius: 12, padding: 20, marginTop: 12 }}><div style={{ fontSize: 13, color: B.textMuted, lineHeight: 1.7 }}><strong style={{ color: B.text }}>What happens next?</strong><br />We'll calculate your estimated ROI range based on industry benchmarks and the TEKsystems modernization methodology across your {timelineYears}-year transformation window.</div></div><Caveat>All estimates are preliminary and subject to validation through a TEKsystems expert-led Envision workshop.</Caveat></>) },
  ];

  return (
    <div style={{ fontFamily: "'DM Sans', sans-serif", background: B.bg, color: B.text, minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center" }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600;700&display=swap');@keyframes fadeIn{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}input:focus,textarea:focus{border-color:${B.borderFocus}!important;box-shadow:0 0 0 3px ${B.accentGlow}!important}input[type=number]::-webkit-inner-spin-button{opacity:1}*{box-sizing:border-box}`}</style>
      <div style={{ width: "100%", maxWidth: 640 }}>
        <div style={{ textAlign: "center", padding: "32px 24px 20px", borderBottom: `1px solid ${B.border}` }}>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 13, fontWeight: 700, color: B.accent, letterSpacing: 2, textTransform: "uppercase", marginBottom: 8 }}><span style={{ fontSize: 10 }}>{"\u25C6"}</span>{CONFIG.companyName}</div>
          <h1 style={{ fontSize: 24, fontWeight: 800, margin: "0 0 4px", lineHeight: 1.2, color: B.text }}>Mainframe Modernization<br /><span style={{ background: B.gradient, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>ROI Calculator</span></h1>
          <p style={{ color: B.textDim, fontSize: 13, margin: 0 }}>Estimate your savings in under 2 minutes</p>
        </div>

        {!showRes ? (
          <div style={{ padding: "24px 24px 16px", animation: anim ? "none" : "fadeIn 0.4s ease" }}>
            <Dots current={step} total={4} />
            <div style={{ marginBottom: 8 }}><span style={{ fontSize: 22, marginRight: 8 }}>{wizSteps[step].icon}</span><span style={{ fontSize: 18, fontWeight: 700 }}>{wizSteps[step].title}</span></div>
            <p style={{ color: B.textMuted, fontSize: 13, marginBottom: 28, marginTop: 4 }}>{wizSteps[step].sub}</p>
            {wizSteps[step].content}
            <div style={{ display: "flex", gap: 12, marginTop: 32 }}>
              {step > 0 && <button type="button" onClick={goBack} style={{ flex: 1, padding: 14, background: "transparent", border: `1px solid ${B.border}`, borderRadius: 10, color: B.textMuted, fontSize: 14, fontWeight: 600, cursor: "pointer", fontFamily: "'DM Sans', sans-serif" }}>{"\u2190"} Back</button>}
              <button type="button" onClick={goNext} style={{ flex: 2, padding: 14, background: B.gradient, border: "none", borderRadius: 10, color: "#fff", fontSize: 15, fontWeight: 700, cursor: "pointer", fontFamily: "'DM Sans', sans-serif", boxShadow: `0 4px 16px ${B.accentGlow}` }}>{step === 3 ? "Calculate My ROI \u2192" : "Continue \u2192"}</button>
            </div>
          </div>
        ) : results && (
          <ResultsView results={results} timelineYears={timelineYears} resultsRevealed={revealed} formSubmitted={submitted} formSending={sending} contactName={cName} contactEmail={cEmail} contactOrg={cOrg} contactRole={cRole} contactNotes={cNotes} setContactName={setCName} setContactEmail={setCEmail} setContactOrg={setCOrg} setContactRole={setCRole} setContactNotes={setCNotes} onSubmitForm={handleSubmit} onDownload={handleDL} onBack={goBack} />
        )}

        <div style={{ textAlign: "center", padding: "16px 24px 24px", borderTop: `1px solid ${B.border}` }}>
          <div style={{ fontSize: 11, color: B.textDim }}>Powered by <strong style={{ color: B.textMuted }}>{CONFIG.companyName}</strong> {" - "} {CONFIG.tagline}</div>
          <div style={{ fontSize: 10, color: B.textDim, marginTop: 4 }}>{"\u00A9"} {new Date().getFullYear()} {CONFIG.companyName}. All estimates are indicative and subject to expert review.</div>
        </div>
      </div>
    </div>
  );
}
