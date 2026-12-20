/* ==========================================================================
   RenewIQ — Client Onboarding, Health & Renewal Tracker
   Vanilla JavaScript SPA with localStorage persistence & Chart.js telemetry
   ========================================================================== */

(() => {
  "use strict";

  // ------------------------------------------------------------------------
  // Constants & Storage Keys
  // ------------------------------------------------------------------------
  const STORAGE_KEYS = {
    CLIENTS: "renewiq_clients_v3",
    ISSUES: "renewiq_issues_v3",
    THEME: "renewiq_theme_v1"
  };

  const ONBOARDING_STEP_NAMES = [
    "Contract signed",
    "Kickoff call",
    "Data import",
    "Training",
    "Go-live",
    "30-day check-in"
  ];

  const PIPELINE_STAGES = [
    "90+ days",
    "60 days",
    "30 days",
    "Negotiation",
    "Renewed",
    "Churned"
  ];

  const SLA_HOURS = {
    P1: 4,
    P2: 24,
    P3: 72
  };

  // ------------------------------------------------------------------------
  // Application State
  // ------------------------------------------------------------------------
  const state = {
    clients: [],
    issues: [],
    activeTab: "dashboard",
    filters: {
      search: "",
      owner: "all",
      plan: "all",
      health: "all",
      onboardingStatus: "all",
      issuePriority: "all",
      issueTeam: "all",
      issueStatus: "all"
    },
    sort: {
      key: "healthScore",
      dir: "asc"
    },
    charts: {
      healthDist: null,
      renewalsMonth: null,
      ticketsPriority: null
    },
    draggedClientId: null
  };

  // ------------------------------------------------------------------------
  // Date & Formatting Utilities
  // ------------------------------------------------------------------------
  function startOfToday() {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }

  function addDaysISO(offsetDays) {
    const d = startOfToday();
    d.setDate(d.getDate() + offsetDays);
    return d.toISOString().slice(0, 10);
  }

  function hoursAgoISO(hoursAgo) {
    return new Date(Date.now() - hoursAgo * 3600 * 1000).toISOString();
  }

  function daysBetweenToday(isoDate) {
    const today = startOfToday();
    const target = new Date(isoDate + "T00:00:00");
    return Math.round((target - today) / (1000 * 60 * 60 * 24));
  }

  function formatCurrency(amount) {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0
    }).format(amount || 0);
  }

  function formatShortDate(isoDate) {
    if (!isoDate) return "—";
    const d = new Date(isoDate.length === 10 ? isoDate + "T00:00:00" : isoDate);
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  }

  function formatDuration(ms) {
    const absMs = Math.abs(ms);
    const totalMinutes = Math.floor(absMs / 60000);
    const days = Math.floor(totalMinutes / (60 * 24));
    const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
    const mins = totalMinutes % 60;
    if (days > 0) return `${days}d ${hours}h`;
    if (hours > 0) return `${hours}h ${mins}m`;
    return `${mins}m`;
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function createOnboardingSteps(completedCount, startOffsetDays) {
    // Typical milestone cadence: 0d, +4d, +10d, +16d, +22d, +30d
    const dayOffsets = [0, 4, 10, 16, 22, 30];
    return ONBOARDING_STEP_NAMES.map((name, idx) => ({
      id: `step-${idx + 1}`,
      name,
      completed: idx < completedCount,
      dueDate: addDaysISO(startOffsetDays + dayOffsets[idx])
    }));
  }

  // ------------------------------------------------------------------------
  // 25 Realistic Fictional US Client Accounts & Demo Support Issues
  // ------------------------------------------------------------------------
  function buildDemoData() {
    const demoClients = [
      {
        id: "cli-01",
        company: "Northstar Freight Systems",
        location: "Chicago, IL",
        contact: "Marcus Reynolds",
        email: "mreynolds@northstarfreight.com",
        plan: "Enterprise",
        mrr: 14500,
        renewalDate: addDaysISO(22),
        owner: "Maya Lin",
        stage: "Negotiation",
        lastLoginDaysAgo: 2,
        onboardingSteps: createOnboardingSteps(6, -120)
      },
      {
        id: "cli-02",
        company: "BlueRidge Health Analytics",
        location: "Raleigh, NC",
        contact: "Dr. Claire Benton",
        email: "cbenton@blueridgehealth.io",
        plan: "Enterprise",
        mrr: 18200,
        renewalDate: addDaysISO(18),
        owner: "Jordan Patel",
        stage: "30 days",
        lastLoginDaysAgo: 19,
        onboardingSteps: createOnboardingSteps(4, -35)
      },
      {
        id: "cli-03",
        company: "Cascade Retail Ops",
        location: "Seattle, WA",
        contact: "Devon Takahashi",
        email: "dtakahashi@cascaderetail.com",
        plan: "Growth",
        mrr: 5400,
        renewalDate: addDaysISO(44),
        owner: "Maya Lin",
        stage: "60 days",
        lastLoginDaysAgo: 1,
        onboardingSteps: createOnboardingSteps(6, -95)
      },
      {
        id: "cli-04",
        company: "LoneStar Energy Grid",
        location: "Houston, TX",
        contact: "Travis Callahan",
        email: "tcallahan@lonestargrid.com",
        plan: "Enterprise",
        mrr: 21000,
        renewalDate: addDaysISO(112),
        owner: "Hannah Brooks",
        stage: "90+ days",
        lastLoginDaysAgo: 3,
        onboardingSteps: createOnboardingSteps(5, -24)
      },
      {
        id: "cli-05",
        company: "Harborview FinTech",
        location: "Boston, MA",
        contact: "Elena Rostova",
        email: "erostova@harborviewfin.com",
        plan: "Enterprise",
        mrr: 16800,
        renewalDate: addDaysISO(27),
        owner: "Jordan Patel",
        stage: "30 days",
        lastLoginDaysAgo: 11,
        onboardingSteps: createOnboardingSteps(6, -150)
      },
      {
        id: "cli-06",
        company: "Prairieline AgTech",
        location: "Des Moines, IA",
        contact: "Caleb Whitaker",
        email: "cwhitaker@prairielineag.com",
        plan: "Growth",
        mrr: 4200,
        renewalDate: addDaysISO(74),
        owner: "Liam O'Connor",
        stage: "60 days",
        lastLoginDaysAgo: 28,
        onboardingSteps: createOnboardingSteps(3, -28)
      },
      {
        id: "cli-07",
        company: "Summit Ridge Logistics",
        location: "Denver, CO",
        contact: "Rachel Vance",
        email: "rvance@summitridge.co",
        plan: "Growth",
        mrr: 6100,
        renewalDate: addDaysISO(135),
        owner: "Sofia Ramirez",
        stage: "90+ days",
        lastLoginDaysAgo: 2,
        onboardingSteps: createOnboardingSteps(4, -14)
      },
      {
        id: "cli-08",
        company: "Peachtree Cloud Payroll",
        location: "Atlanta, GA",
        contact: "Simone Washington",
        email: "swashington@peachtreepay.com",
        plan: "Starter",
        mrr: 1850,
        renewalDate: addDaysISO(52),
        owner: "Liam O'Connor",
        stage: "60 days",
        lastLoginDaysAgo: 5,
        onboardingSteps: createOnboardingSteps(6, -80)
      },
      {
        id: "cli-09",
        company: "Redwood BioLabs",
        location: "San Diego, CA",
        contact: "Dr. Kevin Morales",
        email: "kmorales@redwoodbiolabs.com",
        plan: "Enterprise",
        mrr: 15900,
        renewalDate: addDaysISO(88),
        owner: "Hannah Brooks",
        stage: "90+ days",
        lastLoginDaysAgo: 1,
        onboardingSteps: createOnboardingSteps(6, -110)
      },
      {
        id: "cli-10",
        company: "Great Lakes Manufacturing",
        location: "Detroit, MI",
        contact: "Arthur Kowalski",
        email: "akowalski@greatlakesmfg.com",
        plan: "Growth",
        mrr: 4950,
        renewalDate: addDaysISO(15),
        owner: "Sofia Ramirez",
        stage: "Negotiation",
        lastLoginDaysAgo: 24,
        onboardingSteps: createOnboardingSteps(2, -30)
      },
      {
        id: "cli-11",
        company: "Sunbelt Solar Supply",
        location: "Phoenix, AZ",
        contact: "Natalie Estrada",
        email: "nestrada@sunbeltsolar.us",
        plan: "Growth",
        mrr: 5800,
        renewalDate: addDaysISO(160),
        owner: "Maya Lin",
        stage: "Renewed",
        lastLoginDaysAgo: 2,
        onboardingSteps: createOnboardingSteps(6, -210)
      },
      {
        id: "cli-12",
        company: "Chesapeake Marine Ops",
        location: "Baltimore, MD",
        contact: "Gregory Shaw",
        email: "gshaw@chesapeakemarine.com",
        plan: "Starter",
        mrr: 1600,
        renewalDate: addDaysISO(-6),
        owner: "Liam O'Connor",
        stage: "Churned",
        lastLoginDaysAgo: 54,
        onboardingSteps: createOnboardingSteps(3, -180)
      },
      {
        id: "cli-13",
        company: "Wasatch Security SaaS",
        location: "Salt Lake City, UT",
        contact: "Brianna Jensen",
        email: "bjensen@wasatchsec.io",
        plan: "Enterprise",
        mrr: 12400,
        renewalDate: addDaysISO(63),
        owner: "Jordan Patel",
        stage: "60 days",
        lastLoginDaysAgo: 4,
        onboardingSteps: createOnboardingSteps(6, -90)
      },
      {
        id: "cli-14",
        company: "Twin Cities MedTech",
        location: "Minneapolis, MN",
        contact: "Owen Lindqvist",
        email: "olindqvist@twincitiesmed.com",
        plan: "Growth",
        mrr: 6750,
        renewalDate: addDaysISO(36),
        owner: "Hannah Brooks",
        stage: "30 days",
        lastLoginDaysAgo: 9,
        onboardingSteps: createOnboardingSteps(5, -36)
      },
      {
        id: "cli-15",
        company: "Heartland InsureTech",
        location: "Columbus, OH",
        contact: "Patricia Mercer",
        email: "pmercer@heartlandinsure.com",
        plan: "Enterprise",
        mrr: 13900,
        renewalDate: addDaysISO(128),
        owner: "Maya Lin",
        stage: "90+ days",
        lastLoginDaysAgo: 3,
        onboardingSteps: createOnboardingSteps(6, -140)
      },
      {
        id: "cli-16",
        company: "Cumberland Fleet Co",
        location: "Nashville, TN",
        contact: "Derek Hollingsworth",
        email: "dhollingsworth@cumberlandfleet.com",
        plan: "Starter",
        mrr: 2100,
        renewalDate: addDaysISO(25),
        owner: "Sofia Ramirez",
        stage: "30 days",
        lastLoginDaysAgo: 17,
        onboardingSteps: createOnboardingSteps(4, -29)
      },
      {
        id: "cli-17",
        company: "Keystone Robotics",
        location: "Pittsburgh, PA",
        contact: "Hannah Park",
        email: "hpark@keystonerobotics.ai",
        plan: "Enterprise",
        mrr: 19500,
        renewalDate: addDaysISO(172),
        owner: "Jordan Patel",
        stage: "Renewed",
        lastLoginDaysAgo: 1,
        onboardingSteps: createOnboardingSteps(6, -240)
      },
      {
        id: "cli-18",
        company: "Bayou Maritime Logistics",
        location: "New Orleans, LA",
        contact: "Andre Thibodeaux",
        email: "athibodeaux@bayoumaritime.com",
        plan: "Growth",
        mrr: 4600,
        renewalDate: addDaysISO(98),
        owner: "Liam O'Connor",
        stage: "90+ days",
        lastLoginDaysAgo: 6,
        onboardingSteps: createOnboardingSteps(5, -20)
      },
      {
        id: "cli-19",
        company: "Piedmont Property Tech",
        location: "Charlotte, NC",
        contact: "Lauren Gallagher",
        email: "lgallagher@piedmontprop.com",
        plan: "Growth",
        mrr: 5250,
        renewalDate: addDaysISO(57),
        owner: "Hannah Brooks",
        stage: "60 days",
        lastLoginDaysAgo: 2,
        onboardingSteps: createOnboardingSteps(6, -75)
      },
      {
        id: "cli-20",
        company: "Willamette Craft Foods",
        location: "Portland, OR",
        contact: "Samir Kulkarni",
        email: "skulkarni@willamettefoods.com",
        plan: "Starter",
        mrr: 1950,
        renewalDate: addDaysISO(140),
        owner: "Sofia Ramirez",
        stage: "90+ days",
        lastLoginDaysAgo: 12,
        onboardingSteps: createOnboardingSteps(3, -15)
      },
      {
        id: "cli-21",
        company: "MileHigh Aerospace",
        location: "Boulder, CO",
        contact: "Col. Victor Reyes",
        email: "vreyes@milehighaero.com",
        plan: "Enterprise",
        mrr: 22500,
        renewalDate: addDaysISO(29),
        owner: "Maya Lin",
        stage: "Negotiation",
        lastLoginDaysAgo: 2,
        onboardingSteps: createOnboardingSteps(6, -160)
      },
      {
        id: "cli-22",
        company: "Alamo Digital Commerce",
        location: "Austin, TX",
        contact: "Tessa Nguyen",
        email: "tnguyen@alamocommerce.io",
        plan: "Growth",
        mrr: 6400,
        renewalDate: addDaysISO(155),
        owner: "Jordan Patel",
        stage: "Renewed",
        lastLoginDaysAgo: 3,
        onboardingSteps: createOnboardingSteps(6, -195)
      },
      {
        id: "cli-23",
        company: "Gateway Diagnostics",
        location: "St. Louis, MO",
        contact: "Dr. Miriam Gold",
        email: "mgold@gatewaydiag.org",
        plan: "Growth",
        mrr: 5100,
        renewalDate: addDaysISO(12),
        owner: "Hannah Brooks",
        stage: "30 days",
        lastLoginDaysAgo: 32,
        onboardingSteps: createOnboardingSteps(3, -42)
      },
      {
        id: "cli-24",
        company: "SilverState Hospitality",
        location: "Las Vegas, NV",
        contact: "Carlos Delgado",
        email: "cdelgado@silverstatehosp.com",
        plan: "Starter",
        mrr: 2300,
        renewalDate: addDaysISO(81),
        owner: "Liam O'Connor",
        stage: "90+ days",
        lastLoginDaysAgo: 7,
        onboardingSteps: createOnboardingSteps(6, -65)
      },
      {
        id: "cli-25",
        company: "Hudson Valley BioMed",
        location: "Albany, NY",
        contact: "Evelyn Cho",
        email: "echo@hudsonbiomed.com",
        plan: "Enterprise",
        mrr: 14800,
        renewalDate: addDaysISO(104),
        owner: "Sofia Ramirez",
        stage: "90+ days",
        lastLoginDaysAgo: 1,
        onboardingSteps: createOnboardingSteps(6, -100)
      }
    ];

    const demoIssues = [
      {
        id: "TKT-1041",
        clientId: "cli-02",
        title: "HL7 patient batch webhook throwing 502 on production tenant",
        priority: "P1",
        team: "Product",
        owner: "Jordan Patel",
        status: "In Progress",
        createdAt: hoursAgoISO(6.5) // Overdue 4h SLA
      },
      {
        id: "TKT-1042",
        clientId: "cli-10",
        title: "CSV historical ERP import timing out at 80% rows",
        priority: "P1",
        team: "Support",
        owner: "Sofia Ramirez",
        status: "Open",
        createdAt: hoursAgoISO(5.2) // Overdue 4h SLA
      },
      {
        id: "TKT-1043",
        clientId: "cli-23",
        title: "SSO SAML certificate rotation blocked by legacy metadata URL",
        priority: "P1",
        team: "Support",
        owner: "Hannah Brooks",
        status: "Open",
        createdAt: hoursAgoISO(2.1) // Within 4h SLA
      },
      {
        id: "TKT-1044",
        clientId: "cli-05",
        title: "Annual true-up invoice seat count discrepancy",
        priority: "P2",
        team: "Billing",
        owner: "Jordan Patel",
        status: "Open",
        createdAt: hoursAgoISO(29) // Overdue 24h SLA
      },
      {
        id: "TKT-1045",
        clientId: "cli-06",
        title: "Field team mobile offline sync failing on Android 14",
        priority: "P2",
        team: "Product",
        owner: "Liam O'Connor",
        status: "In Progress",
        createdAt: hoursAgoISO(14) // Within 24h SLA
      },
      {
        id: "TKT-1046",
        clientId: "cli-16",
        title: "Role permissions export missing regional dispatcher tags",
        priority: "P2",
        team: "Support",
        owner: "Sofia Ramirez",
        status: "Waiting on Client",
        createdAt: hoursAgoISO(31) // Overdue 24h SLA
      },
      {
        id: "TKT-1047",
        clientId: "cli-01",
        title: "Custom PO reference required on multi-year renewal quote",
        priority: "P3",
        team: "Billing",
        owner: "Maya Lin",
        status: "In Progress",
        createdAt: hoursAgoISO(18)
      },
      {
        id: "TKT-1048",
        clientId: "cli-14",
        title: "Add HIPAA BAA addendum countersignature copy to portal",
        priority: "P3",
        team: "Billing",
        owner: "Hannah Brooks",
        status: "Open",
        createdAt: hoursAgoISO(40)
      },
      {
        id: "TKT-1049",
        clientId: "cli-04",
        title: "API rate limit burst increase requested for Q1 telemetry sync",
        priority: "P3",
        team: "Product",
        owner: "Hannah Brooks",
        status: "Open",
        createdAt: hoursAgoISO(78) // Overdue 72h SLA
      },
      {
        id: "TKT-1050",
        clientId: "cli-03",
        title: "Okta SCIM deprovisioning verified for store managers",
        priority: "P2",
        team: "Support",
        owner: "Maya Lin",
        status: "Resolved",
        createdAt: hoursAgoISO(50)
      }
    ];

    return { demoClients, demoIssues };
  }

  // ------------------------------------------------------------------------
  // Persistence Helpers
  // ------------------------------------------------------------------------
  function loadState() {
    try {
      const savedClients = localStorage.getItem(STORAGE_KEYS.CLIENTS);
      const savedIssues = localStorage.getItem(STORAGE_KEYS.ISSUES);
      if (savedClients && savedIssues) {
        state.clients = JSON.parse(savedClients);
        state.issues = JSON.parse(savedIssues);
      } else {
        const { demoClients, demoIssues } = buildDemoData();
        state.clients = demoClients;
        state.issues = demoIssues;
        saveState();
      }
    } catch {
      const { demoClients, demoIssues } = buildDemoData();
      state.clients = demoClients;
      state.issues = demoIssues;
    }

    const savedTheme = localStorage.getItem(STORAGE_KEYS.THEME) || "light";
    applyTheme(savedTheme, false);
  }

  function saveState() {
    localStorage.setItem(STORAGE_KEYS.CLIENTS, JSON.stringify(state.clients));
    localStorage.setItem(STORAGE_KEYS.ISSUES, JSON.stringify(state.issues));
  }

  // ------------------------------------------------------------------------
  // Domain Calculations: Onboarding, SLA, and Health Score (0-100)
  // ------------------------------------------------------------------------
  function getOnboardingMetrics(client) {
    const steps = client.onboardingSteps || [];
    const total = steps.length || 6;
    const completed = steps.filter((s) => s.completed).length;
    const pct = Math.round((completed / total) * 100);
    const todayStr = addDaysISO(0);
    const overdueSteps = steps.filter((s) => !s.completed && s.dueDate < todayStr);
    return {
      completed,
      total,
      pct,
      overdueSteps,
      hasOverdue: overdueSteps.length > 0
    };
  }

  function getIssueSlaInfo(issue) {
    const slaHours = SLA_HOURS[issue.priority] || 24;
    const createdMs = new Date(issue.createdAt).getTime();
    const deadlineMs = createdMs + slaHours * 3600 * 1000;
    const remainingMs = deadlineMs - Date.now();
    const isResolved = issue.status === "Resolved";
    const isOverdue = !isResolved && remainingMs < 0;
    return {
      slaHours,
      remainingMs,
      isResolved,
      isOverdue
    };
  }

  /**
   * Health Score (0-100) calculated from 4 weighted pillars:
   * 1) Login Activity (0-35 pts): <=3d: 35, 4-7d: 28, 8-14d: 18, 15-29d: 8, >=30d: 0
   * 2) Onboarding Progress (0-25 pts): (pct/100)*25, minus 5 if any step overdue
   * 3) Open Ticket Stability (0-25 pts): starts at 25; -12 per P1, -6 per P2, -2 per P3, -5 if SLA overdue
   * 4) Days to Renewal Buffer (0-15 pts): Renewed: 15, >90d: 15, 61-90d: 12, 31-60d: 8, <=30d: 4, Churned: 0
   */
  function calculateHealth(client) {
    const daysLogin = Number(client.lastLoginDaysAgo ?? 0);
    let loginPts = 0;
    if (daysLogin <= 3) loginPts = 35;
    else if (daysLogin <= 7) loginPts = 28;
    else if (daysLogin <= 14) loginPts = 18;
    else if (daysLogin <= 29) loginPts = 8;

    const ob = getOnboardingMetrics(client);
    let onboardingPts = Math.round((ob.pct / 100) * 25);
    if (ob.hasOverdue) onboardingPts = Math.max(0, onboardingPts - 5);

    const openIssues = state.issues.filter(
      (t) => t.clientId === client.id && t.status !== "Resolved"
    );
    let ticketPts = 25;
    let p1Count = 0;
    let p2Count = 0;
    let p3Count = 0;
    let hasSlaBreach = false;

    for (const issue of openIssues) {
      if (issue.priority === "P1") {
        ticketPts -= 12;
        p1Count++;
      } else if (issue.priority === "P2") {
        ticketPts -= 6;
        p2Count++;
      } else {
        ticketPts -= 2;
        p3Count++;
      }
      if (getIssueSlaInfo(issue).isOverdue) hasSlaBreach = true;
    }
    if (hasSlaBreach) ticketPts -= 5;
    ticketPts = Math.max(0, ticketPts);

    const daysToRenewal = daysBetweenToday(client.renewalDate);
    let renewalPts = 4;
    if (client.stage === "Churned") renewalPts = 0;
    else if (client.stage === "Renewed" || daysToRenewal > 90) renewalPts = 15;
    else if (daysToRenewal > 60) renewalPts = 12;
    else if (daysToRenewal > 30) renewalPts = 8;

    let score = Math.max(0, Math.min(100, loginPts + onboardingPts + ticketPts + renewalPts));
    if (client.stage === "Churned") {
      score = Math.min(score, 15);
    }

    let band = "green";
    let label = "Healthy";
    if (score < 50) {
      band = "red";
      label = "At Risk";
    } else if (score < 75) {
      band = "amber";
      label = "Watch";
    }

    // Build clear, specific reason string
    const riskFactors = [];
    if (client.stage === "Churned") riskFactors.push("Account churned");
    if (daysLogin >= 15) riskFactors.push(`Low login activity (${daysLogin}d ago)`);
    else if (daysLogin >= 8) riskFactors.push(`Moderate login gap (${daysLogin}d ago)`);

    if (p1Count > 0) riskFactors.push(`${p1Count} open P1 ticket${p1Count > 1 ? "s" : ""}`);
    if (p2Count > 0) riskFactors.push(`${p2Count} open P2 ticket${p2Count > 1 ? "s" : ""}`);
    if (hasSlaBreach) riskFactors.push("SLA overdue");
    if (ob.hasOverdue) riskFactors.push(`${ob.overdueSteps.length} overdue onboarding step${ob.overdueSteps.length > 1 ? "s" : ""}`);
    if (daysToRenewal <= 30 && client.stage !== "Renewed" && client.stage !== "Churned") {
      riskFactors.push(`Renewal in ${daysToRenewal}d`);
    }

    const reason =
      riskFactors.length > 0
        ? riskFactors.join(" · ")
        : `Active usage (${daysLogin}d ago), onboarding ${ob.pct}%, no critical issues`;

    return {
      score,
      band,
      label,
      reason,
      daysToRenewal,
      onboardingPct: ob.pct,
      hasOverdueOnboarding: ob.hasOverdue,
      openTicketCount: openIssues.length,
      hasSlaBreach
    };
  }

  // ------------------------------------------------------------------------
  // Filtering & Sorting
  // ------------------------------------------------------------------------
  function getEnrichedClients() {
    return state.clients.map((client) => ({
      ...client,
      health: calculateHealth(client),
      onboarding: getOnboardingMetrics(client)
    }));
  }

  function getFilteredClients() {
    const q = state.filters.search.trim().toLowerCase();
    return getEnrichedClients().filter((c) => {
      if (q) {
        const hay = `${c.company} ${c.contact} ${c.owner} ${c.location} ${c.plan}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (state.filters.owner !== "all" && c.owner !== state.filters.owner) return false;
      if (state.filters.plan !== "all" && c.plan !== state.filters.plan) return false;
      if (state.filters.health !== "all" && c.health.band !== state.filters.health) return false;
      return true;
    });
  }

  function populateOwnerFilter() {
    const select = document.getElementById("filterOwner");
    const current = state.filters.owner;
    const owners = [...new Set(state.clients.map((c) => c.owner))].sort();
    select.innerHTML = `<option value="all">All Owners</option>` +
      owners.map((o) => `<option value="${escapeHtml(o)}">${escapeHtml(o)}</option>`).join("");
    select.value = owners.includes(current) ? current : "all";
    state.filters.owner = select.value;
  }

  function updateFilterSummary(filteredCount, totalCount) {
    document.getElementById("filterResultCount").textContent =
      `Showing ${filteredCount} of ${totalCount} accounts`;
    const hasFilter =
      state.filters.search.trim() !== "" ||
      state.filters.owner !== "all" ||
      state.filters.plan !== "all" ||
      state.filters.health !== "all";
    document.getElementById("clearFiltersBtn").classList.toggle("hidden", !hasFilter);
  }

  // ------------------------------------------------------------------------
  // Rendering: Master Render Coordinator
  // ------------------------------------------------------------------------
  function renderAll() {
    populateOwnerFilter();
    const filtered = getFilteredClients();
    updateFilterSummary(filtered.length, state.clients.length);
    updateOpenTicketsBadge();

    renderDashboard(filtered);
    renderOnboarding(filtered);
    renderHealthTable(filtered);
    renderPipeline(filtered);
    renderIssuesTable(filtered);
    renderAiClientOptions();
    renderAiSnapshot();
  }

  function updateOpenTicketsBadge() {
    const openCount = state.issues.filter((i) => i.status !== "Resolved").length;
    document.getElementById("openTicketsBadge").textContent = openCount;
  }

  // ------------------------------------------------------------------------
  // 1. Dashboard & Chart.js
  // ------------------------------------------------------------------------
  function renderDashboard(clients) {
    const active = clients.filter((c) => c.stage !== "Churned");
    const churnedCount = clients.length - active.length;
    const totalMrr = active.reduce((sum, c) => sum + Number(c.mrr || 0), 0);
    const totalArr = totalMrr * 12;

    const r30 = active.filter((c) => c.stage !== "Renewed" && c.health.daysToRenewal <= 30 && c.health.daysToRenewal >= -30);
    const r60 = active.filter((c) => c.stage !== "Renewed" && c.health.daysToRenewal <= 60 && c.health.daysToRenewal >= -30);
    const r90 = active.filter((c) => c.stage !== "Renewed" && c.health.daysToRenewal <= 90 && c.health.daysToRenewal >= -30);
    const mrrDue90 = r90.reduce((sum, c) => sum + Number(c.mrr || 0), 0);

    const atRisk = active.filter((c) => c.health.band === "red");
    const atRiskMrr = atRisk.reduce((sum, c) => sum + Number(c.mrr || 0), 0);

    const avgOnboarding = clients.length
      ? Math.round(clients.reduce((sum, c) => sum + c.onboarding.pct, 0) / clients.length)
      : 0;
    const overdueOnboardingCount = clients.filter((c) => c.onboarding.hasOverdue).length;

    const clientIdSet = new Set(clients.map((c) => c.id));
    const openIssues = state.issues.filter(
      (i) => clientIdSet.has(i.clientId) && i.status !== "Resolved"
    );
    const overdueSlaCount = openIssues.filter((i) => getIssueSlaInfo(i).isOverdue).length;

    document.getElementById("arrSummaryPill").textContent = `Active ARR: ${formatCurrency(totalArr)}`;
    document.getElementById("kpiTotalAccounts").textContent = clients.length;
    document.getElementById("kpiTotalAccountsSub").textContent = `${active.length} active · ${churnedCount} churned`;

    const namesEl = document.getElementById("kpiAccountNames");
    const isFiltered = clients.length !== state.clients.length;
    if ((isFiltered || clients.length <= 4) && clients.length > 0) {
      const preview = clients.slice(0, 3).map((c) => c.company);
      const suffix = clients.length > 3 ? ` +${clients.length - 3} more` : "";
      namesEl.textContent = preview.join(" · ") + suffix;
      namesEl.classList.remove("hidden");
    } else {
      namesEl.textContent = "";
      namesEl.classList.add("hidden");
    }

    document.getElementById("kpiMrr").textContent = formatCurrency(totalMrr);
    document.getElementById("kpiMrrSub").textContent = `Avg ${formatCurrency(active.length ? totalMrr / active.length : 0)} / active account`;

    document.getElementById("kpiRenewals").textContent = `${r30.length} / ${r60.length} / ${r90.length}`;
    document.getElementById("kpiRenewalsSub").textContent = `${formatCurrency(mrrDue90)} MRR due within 90d`;

    document.getElementById("kpiAtRisk").textContent = atRisk.length;
    document.getElementById("kpiAtRiskSub").textContent = `${formatCurrency(atRiskMrr)} MRR at risk`;

    document.getElementById("kpiOnboarding").textContent = `${avgOnboarding}%`;
    document.getElementById("kpiOnboardingSub").textContent = `${overdueOnboardingCount} account${overdueOnboardingCount === 1 ? "" : "s"} with overdue step`;

    document.getElementById("kpiOpenTickets").textContent = openIssues.length;
    document.getElementById("kpiOpenTicketsSub").textContent = `${overdueSlaCount} SLA overdue`;

    renderDashboardCharts(clients, openIssues);
    renderAttentionQueue(active);
    renderDashboardAccounts(clients);
  }

  function renderDashboardAccounts(clients) {
    const titleEl = document.getElementById("dashboardAccountsTitle");
    const subEl = document.getElementById("dashboardAccountsSubtitle");
    const listEl = document.getElementById("dashboardAccountsList");

    titleEl.textContent = `Matching Accounts (${clients.length})`;
    subEl.textContent =
      clients.length === state.clients.length
        ? `Showing all ${clients.length} accounts in your portfolio`
        : `Showing ${clients.length} of ${state.clients.length} accounts matching active filters`;

    if (clients.length === 0) {
      listEl.innerHTML = `<div class="empty-state"><h3>No accounts match</h3><p>Adjust or clear your filters to view client accounts.</p></div>`;
      return;
    }

    listEl.innerHTML = clients
      .map((c) => {
        const badgeClass =
          c.health.band === "green"
            ? "badge-green"
            : c.health.band === "amber"
            ? "badge-amber"
            : "badge-red";
        return `
          <div class="account-mini-card">
            <div class="account-mini-top">
              <div>
                <div class="account-mini-name">${escapeHtml(c.company)}</div>
                <div class="account-mini-meta">${escapeHtml(c.contact)} · ${escapeHtml(c.location)}</div>
              </div>
              <span class="badge ${badgeClass}">${c.health.score} · ${c.health.label}</span>
            </div>
            <div class="account-mini-meta">
              <span class="badge badge-plan">${escapeHtml(c.plan)}</span>
              · ${formatCurrency(c.mrr)}/mo · CSM: ${escapeHtml(c.owner)}
            </div>
            <div class="account-mini-footer">
              <span>Renewal: ${formatShortDate(c.renewalDate)} (${c.stage})</span>
              <button type="button" class="btn btn-text btn-sm" data-ai-client="${escapeHtml(c.id)}">Draft AI →</button>
            </div>
          </div>
        `;
      })
      .join("");
  }

  function renderAttentionQueue(activeClients) {
    const container = document.getElementById("attentionQueueList");
    const flagged = activeClients
      .filter((c) => c.health.band === "red" || c.onboarding.hasOverdue || (c.health.daysToRenewal <= 30 && c.stage !== "Renewed"))
      .sort((a, b) => a.health.score - b.health.score)
      .slice(0, 6);

    if (flagged.length === 0) {
      container.innerHTML = `<div class="empty-state"><h3>All clear</h3><p>No active accounts require urgent intervention under current filters.</p></div>`;
      return;
    }

    container.innerHTML = flagged
      .map((c) => {
        const badgeClass = c.health.band === "red" ? "badge-red" : "badge-amber";
        const itemClass = c.health.band === "red" ? "" : "warn";
        return `
          <div class="attention-item ${itemClass}">
            <div class="attention-top">
              <span class="attention-company">${escapeHtml(c.company)}</span>
              <span class="badge ${badgeClass}">${c.health.score} · ${c.health.label}</span>
            </div>
            <div class="attention-reason">${escapeHtml(c.health.reason)}</div>
            <div class="attention-meta">
              <span>${escapeHtml(c.owner)} · ${formatCurrency(c.mrr)}/mo</span>
              <button type="button" class="btn btn-text btn-sm" data-ai-client="${escapeHtml(c.id)}">Draft Outreach →</button>
            </div>
          </div>
        `;
      })
      .join("");
  }

  function renderDashboardCharts(clients, openIssues) {
    if (typeof window.Chart === "undefined") return;

    const isDark = document.documentElement.getAttribute("data-theme") === "dark";
    const textColor = isDark ? "#cbd5e1" : "#475569";
    const gridColor = isDark ? "rgba(148, 163, 184, 0.14)" : "rgba(15, 23, 42, 0.08)";

    // 1. Health Distribution Doughnut
    const greenCount = clients.filter((c) => c.health.band === "green").length;
    const amberCount = clients.filter((c) => c.health.band === "amber").length;
    const redCount = clients.filter((c) => c.health.band === "red").length;

    if (state.charts.healthDist) state.charts.healthDist.destroy();
    const ctx1 = document.getElementById("chartHealthDist");
    state.charts.healthDist = new Chart(ctx1, {
      type: "doughnut",
      data: {
        labels: ["Healthy (75–100)", "Watch (50–74)", "At Risk (0–49)"],
        datasets: [
          {
            data: [greenCount, amberCount, redCount],
            backgroundColor: ["#10b981", "#f59e0b", "#ef4444"],
            borderColor: isDark ? "#111c30" : "#ffffff",
            borderWidth: 3
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: "66%",
        plugins: {
          legend: {
            position: "bottom",
            labels: { color: textColor, boxWidth: 12, padding: 14, font: { family: "Inter", size: 12 } }
          }
        }
      }
    });

    // 2. Renewals by Month (Next 6 Months)
    const months = [];
    const baseDate = startOfToday();
    baseDate.setDate(1);
    for (let i = 0; i < 6; i++) {
      const m = new Date(baseDate.getFullYear(), baseDate.getMonth() + i, 1);
      const key = `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, "0")}`;
      const label = m.toLocaleDateString("en-US", { month: "short", year: "2-digit" });
      months.push({ key, label, count: 0, mrr: 0 });
    }

    clients
      .filter((c) => c.stage !== "Churned" && c.stage !== "Renewed")
      .forEach((c) => {
        const ym = (c.renewalDate || "").slice(0, 7);
        const bucket = months.find((m) => m.key === ym);
        if (bucket) {
          bucket.count += 1;
          bucket.mrr += Number(c.mrr || 0);
        }
      });

    if (state.charts.renewalsMonth) state.charts.renewalsMonth.destroy();
    const ctx2 = document.getElementById("chartRenewalsMonth");
    state.charts.renewalsMonth = new Chart(ctx2, {
      type: "bar",
      data: {
        labels: months.map((m) => m.label),
        datasets: [
          {
            label: "Renewing Accounts",
            data: months.map((m) => m.count),
            backgroundColor: "#0d9488",
            borderRadius: 6
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              afterLabel: (ctx) => {
                const m = months[ctx.dataIndex];
                return `MRR Due: ${formatCurrency(m.mrr)}`;
              }
            }
          }
        },
        scales: {
          x: { grid: { display: false }, ticks: { color: textColor } },
          y: {
            beginAtZero: true,
            ticks: { stepSize: 1, precision: 0, color: textColor },
            grid: { color: gridColor }
          }
        }
      }
    });

    // 3. Open Tickets by Priority
    const p1 = openIssues.filter((i) => i.priority === "P1").length;
    const p2 = openIssues.filter((i) => i.priority === "P2").length;
    const p3 = openIssues.filter((i) => i.priority === "P3").length;

    if (state.charts.ticketsPriority) state.charts.ticketsPriority.destroy();
    const ctx3 = document.getElementById("chartTicketsPriority");
    state.charts.ticketsPriority = new Chart(ctx3, {
      type: "bar",
      data: {
        labels: ["P1 (4h SLA)", "P2 (24h SLA)", "P3 (72h SLA)"],
        datasets: [
          {
            label: "Open Tickets",
            data: [p1, p2, p3],
            backgroundColor: ["#ef4444", "#f59e0b", "#1e3a6d"],
            borderRadius: 6
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { display: false }, ticks: { color: textColor } },
          y: {
            beginAtZero: true,
            ticks: { stepSize: 1, precision: 0, color: textColor },
            grid: { color: gridColor }
          }
        }
      }
    });
  }

  // ------------------------------------------------------------------------
  // 2. Onboarding Tracker
  // ------------------------------------------------------------------------
  function renderOnboarding(clients) {
    const grid = document.getElementById("onboardingGrid");
    const statusFilter = state.filters.onboardingStatus;
    const todayStr = addDaysISO(0);

    const list = clients.filter((c) => {
      if (statusFilter === "overdue") return c.onboarding.hasOverdue;
      if (statusFilter === "in_progress") return c.onboarding.pct < 100;
      if (statusFilter === "completed") return c.onboarding.pct === 100;
      return true;
    });

    if (list.length === 0) {
      grid.innerHTML = `
        <div class="card empty-state" style="grid-column: 1 / -1;">
          <h3>No matching onboarding accounts</h3>
          <p>Try adjusting your search, owner, or onboarding status filter.</p>
        </div>`;
      return;
    }

    grid.innerHTML = list
      .map((c) => {
        const ob = c.onboarding;
        const badgeHtml = ob.hasOverdue
          ? `<span class="badge badge-red">Overdue Step (${ob.overdueSteps.length})</span>`
          : ob.pct === 100
          ? `<span class="badge badge-green">Completed</span>`
          : `<span class="badge badge-amber">In Progress</span>`;

        const stepsHtml = c.onboardingSteps
          .map((step, idx) => {
            const isOverdue = !step.completed && step.dueDate < todayStr;
            return `
              <li class="check-item ${isOverdue ? "step-overdue" : ""}">
                <label class="check-label ${step.completed ? "done" : ""}">
                  <input
                    type="checkbox"
                    data-toggle-step="${escapeHtml(c.id)}"
                    data-step-idx="${idx}"
                    ${step.completed ? "checked" : ""}
                  />
                  <span>${escapeHtml(step.name)}</span>
                </label>
                <span class="step-due">${isOverdue ? "Overdue · " : ""}${formatShortDate(step.dueDate)}</span>
              </li>`;
          })
          .join("");

        return `
          <article class="onboarding-card ${ob.hasOverdue ? "has-overdue" : ""}">
            <div class="onboarding-head">
              <div>
                <h2 class="onboarding-company">${escapeHtml(c.company)}</h2>
                <div class="onboarding-meta">${escapeHtml(c.plan)} · CSM: ${escapeHtml(c.owner)} · ${escapeHtml(c.location)}</div>
              </div>
              ${badgeHtml}
            </div>
            <div class="progress-row">
              <div class="progress-track" aria-label="Onboarding completion ${ob.pct}%">
                <div class="progress-fill ${ob.hasOverdue ? "overdue" : ""}" style="width: ${ob.pct}%"></div>
              </div>
              <span class="progress-pct">${ob.pct}%</span>
            </div>
            <ul class="checklist">${stepsHtml}</ul>
          </article>
        `;
      })
      .join("");
  }

  // ------------------------------------------------------------------------
  // 3. Client Health Table (Sortable & Filterable)
  // ------------------------------------------------------------------------
  function renderHealthTable(clients) {
    const tbody = document.getElementById("healthTableBody");
    const emptyState = document.getElementById("healthEmptyState");

    const sorted = [...clients].sort((a, b) => {
      const { key, dir } = state.sort;
      const mult = dir === "asc" ? 1 : -1;
      let va, vb;
      if (key === "healthScore") {
        va = a.health.score;
        vb = b.health.score;
      } else if (key === "onboardingPct") {
        va = a.onboarding.pct;
        vb = b.onboarding.pct;
      } else if (key === "daysToRenewal") {
        va = a.health.daysToRenewal;
        vb = b.health.daysToRenewal;
      } else if (key === "mrr" || key === "lastLoginDaysAgo") {
        va = Number(a[key]);
        vb = Number(b[key]);
      } else {
        va = String(a[key] || "").toLowerCase();
        vb = String(b[key] || "").toLowerCase();
      }
      if (va < vb) return -1 * mult;
      if (va > vb) return 1 * mult;
      return 0;
    });

    // Update sort indicators
    document.querySelectorAll("#healthTable .sort-btn").forEach((btn) => {
      const ind = btn.querySelector(".sort-ind");
      if (btn.dataset.sort === state.sort.key) {
        ind.textContent = state.sort.dir === "asc" ? "▲" : "▼";
      } else {
        ind.textContent = "";
      }
    });

    if (sorted.length === 0) {
      tbody.innerHTML = "";
      emptyState.classList.remove("hidden");
      emptyState.innerHTML = `<h3>No client accounts match your filters</h3><p>Adjust your search or add a new US client account to begin tracking.</p>`;
      return;
    }

    emptyState.classList.add("hidden");
    tbody.innerHTML = sorted
      .map((c) => {
        const badgeClass =
          c.health.band === "green"
            ? "badge-green"
            : c.health.band === "amber"
            ? "badge-amber"
            : "badge-red";

        const renewalText =
          c.stage === "Renewed"
            ? "Renewed"
            : c.stage === "Churned"
            ? "Churned"
            : c.health.daysToRenewal >= 0
            ? `${c.health.daysToRenewal}d (${formatShortDate(c.renewalDate)})`
            : `${Math.abs(c.health.daysToRenewal)}d past due`;

        return `
          <tr>
            <td>
              <div class="cell-primary">${escapeHtml(c.company)}</div>
              <div class="cell-sub">${escapeHtml(c.contact)} · <span class="badge badge-plan">${escapeHtml(c.plan)}</span></div>
            </td>
            <td>${escapeHtml(c.owner)}</td>
            <td class="cell-primary">${formatCurrency(c.mrr)}</td>
            <td>
              <span class="score-pill ${badgeClass}">
                <span>${c.health.score}</span>
                <span>${c.health.label}</span>
              </span>
            </td>
            <td>${c.lastLoginDaysAgo === 0 ? "Today" : `${c.lastLoginDaysAgo}d ago`}</td>
            <td>${c.onboarding.pct}%${c.onboarding.hasOverdue ? ` <span class="badge badge-red">Overdue</span>` : ""}</td>
            <td>${escapeHtml(renewalText)}</td>
            <td><div class="reason-text">${escapeHtml(c.health.reason)}</div></td>
            <td class="text-right">
              <div class="row-actions">
                <button type="button" class="btn btn-icon" title="Draft AI message" data-ai-client="${escapeHtml(c.id)}" aria-label="Draft AI message for ${escapeHtml(c.company)}">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
                </button>
                <button type="button" class="btn btn-icon" title="Edit client" data-edit-client="${escapeHtml(c.id)}" aria-label="Edit ${escapeHtml(c.company)}">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                </button>
                <button type="button" class="btn btn-danger-ghost" title="Delete client" data-delete-client="${escapeHtml(c.id)}" aria-label="Delete ${escapeHtml(c.company)}">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                </button>
              </div>
            </td>
          </tr>
        `;
      })
      .join("");
  }

  // ------------------------------------------------------------------------
  // 4. Renewal Pipeline (Drag & Drop Kanban)
  // ------------------------------------------------------------------------
  function renderPipeline(clients) {
    const board = document.getElementById("kanbanBoard");
    const activeMrr = clients
      .filter((c) => c.stage !== "Churned")
      .reduce((sum, c) => sum + Number(c.mrr || 0), 0);
    document.getElementById("pipelineTotalMrr").textContent = `Pipeline MRR: ${formatCurrency(activeMrr)}`;

    board.innerHTML = PIPELINE_STAGES.map((stage) => {
      const stageClients = clients.filter((c) => c.stage === stage);
      const stageMrr = stageClients.reduce((sum, c) => sum + Number(c.mrr || 0), 0);

      const cardsHtml = stageClients.length
        ? stageClients
            .map((c) => {
              const badgeClass =
                c.health.band === "green"
                  ? "badge-green"
                  : c.health.band === "amber"
                  ? "badge-amber"
                  : "badge-red";
              const stageOptions = PIPELINE_STAGES.map(
                (opt) => `<option value="${escapeHtml(opt)}" ${opt === c.stage ? "selected" : ""}>${escapeHtml(opt)}</option>`
              ).join("");

              return `
                <article class="kanban-card" draggable="true" data-client-id="${escapeHtml(c.id)}">
                  <div class="kanban-card-title">${escapeHtml(c.company)}</div>
                  <div class="kanban-card-meta">
                    <span>${formatCurrency(c.mrr)}/mo</span>
                    <span>${formatShortDate(c.renewalDate)}</span>
                  </div>
                  <div class="kanban-card-meta">
                    <span>${escapeHtml(c.owner)}</span>
                    <span>${escapeHtml(c.plan)}</span>
                  </div>
                  <div class="kanban-card-footer">
                    <span class="badge ${badgeClass}">${c.health.score}</span>
                    <select class="kanban-stage-select" data-stage-select="${escapeHtml(c.id)}" aria-label="Move ${escapeHtml(c.company)} stage">
                      ${stageOptions}
                    </select>
                  </div>
                </article>
              `;
            })
            .join("")
        : `<div class="kanban-empty">Drop account here</div>`;

      return `
        <div class="kanban-col" data-stage="${escapeHtml(stage)}">
          <div class="kanban-col-header">
            <div class="kanban-col-top">
              <span class="kanban-col-title">${escapeHtml(stage)}</span>
              <span class="kanban-col-count">${stageClients.length}</span>
            </div>
            <div class="kanban-col-mrr">${formatCurrency(stageMrr)} MRR</div>
          </div>
          <div class="kanban-cards">${cardsHtml}</div>
        </div>
      `;
    }).join("");

    attachKanbanDragEvents();
  }

  function attachKanbanDragEvents() {
    document.querySelectorAll(".kanban-card").forEach((card) => {
      card.addEventListener("dragstart", (e) => {
        state.draggedClientId = card.dataset.clientId;
        card.classList.add("dragging");
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", card.dataset.clientId);
      });
      card.addEventListener("dragend", () => {
        card.classList.remove("dragging");
        state.draggedClientId = null;
        document.querySelectorAll(".kanban-col").forEach((col) => col.classList.remove("drag-over"));
      });
    });

    document.querySelectorAll(".kanban-col").forEach((col) => {
      col.addEventListener("dragover", (e) => {
        e.preventDefault();
        col.classList.add("drag-over");
      });
      col.addEventListener("dragleave", () => {
        col.classList.remove("drag-over");
      });
      col.addEventListener("drop", (e) => {
        e.preventDefault();
        col.classList.remove("drag-over");
        const clientId = state.draggedClientId || e.dataTransfer.getData("text/plain");
        const targetStage = col.dataset.stage;
        if (clientId && targetStage) {
          moveClientStage(clientId, targetStage);
        }
      });
    });
  }

  function moveClientStage(clientId, newStage) {
    const client = state.clients.find((c) => c.id === clientId);
    if (!client || client.stage === newStage) return;
    client.stage = newStage;
    saveState();
    renderAll();
    showToast(`${client.company} moved to "${newStage}"`);
  }

  // ------------------------------------------------------------------------
  // 5. Issue Tracker & Live SLA Timer
  // ------------------------------------------------------------------------
  function renderIssuesTable(filteredClients) {
    const tbody = document.getElementById("issuesTableBody");
    const emptyState = document.getElementById("issuesEmptyState");

    const clientMap = new Map(state.clients.map((c) => [c.id, c]));
    const filteredIds = new Set(filteredClients.map((c) => c.id));
    const hasGlobalFilter =
      state.filters.search.trim() !== "" ||
      state.filters.owner !== "all" ||
      state.filters.plan !== "all" ||
      state.filters.health !== "all";

    const filteredIssues = state.issues
      .filter((issue) => {
        if (hasGlobalFilter && !filteredIds.has(issue.clientId)) return false;
        if (state.filters.issuePriority !== "all" && issue.priority !== state.filters.issuePriority) return false;
        if (state.filters.issueTeam !== "all" && issue.team !== state.filters.issueTeam) return false;
        if (state.filters.issueStatus !== "all" && issue.status !== state.filters.issueStatus) return false;
        return true;
      })
      .sort((a, b) => {
        // Open overdue first, then priority
        const sa = getIssueSlaInfo(a);
        const sb = getIssueSlaInfo(b);
        if (sa.isResolved !== sb.isResolved) return sa.isResolved ? 1 : -1;
        if (sa.isOverdue !== sb.isOverdue) return sa.isOverdue ? -1 : 1;
        return new Date(b.createdAt) - new Date(a.createdAt);
      });

    if (filteredIssues.length === 0) {
      tbody.innerHTML = "";
      emptyState.classList.remove("hidden");
      emptyState.innerHTML = `<h3>No issues found</h3><p>All clear under these filters, or click "Log Issue" to create a new ticket.</p>`;
      return;
    }

    emptyState.classList.add("hidden");
    tbody.innerHTML = filteredIssues
      .map((issue) => {
        const client = clientMap.get(issue.clientId);
        const sla = getIssueSlaInfo(issue);
        const prioBadge =
          issue.priority === "P1"
            ? "badge-red"
            : issue.priority === "P2"
            ? "badge-amber"
            : "badge-neutral";

        let slaHtml = "";
        if (sla.isResolved) {
          slaHtml = `<span class="badge badge-green">Met / Resolved</span>`;
        } else if (sla.isOverdue) {
          slaHtml = `<span class="badge badge-red">OVERDUE +${formatDuration(sla.remainingMs)}</span>`;
        } else {
          slaHtml = `<span class="badge badge-amber">${formatDuration(sla.remainingMs)} left</span>`;
        }

        const statusBadge =
          issue.status === "Resolved"
            ? "badge-green"
            : issue.status === "Open"
            ? "badge-red"
            : "badge-amber";

        return `
          <tr class="${sla.isOverdue ? "row-sla-overdue" : ""}">
            <td>
              <div class="cell-primary">${escapeHtml(issue.title)}</div>
              <div class="cell-sub">${escapeHtml(issue.id)} · ${escapeHtml(client ? client.company : "Deleted Account")}</div>
            </td>
            <td><span class="badge ${prioBadge}">${escapeHtml(issue.priority)}</span></td>
            <td><span class="badge badge-plan">${escapeHtml(issue.team)}</span></td>
            <td>${escapeHtml(issue.owner)}</td>
            <td><span class="badge ${statusBadge}">${escapeHtml(issue.status)}</span></td>
            <td>${formatShortDate(issue.createdAt)}</td>
            <td>${slaHtml}</td>
            <td class="text-right">
              <div class="row-actions">
                ${
                  issue.status !== "Resolved"
                    ? `<button type="button" class="btn btn-secondary btn-sm" data-resolve-issue="${escapeHtml(issue.id)}">Resolve</button>`
                    : ""
                }
                <button type="button" class="btn btn-icon" title="Edit issue" data-edit-issue="${escapeHtml(issue.id)}" aria-label="Edit issue ${escapeHtml(issue.id)}">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                </button>
                <button type="button" class="btn btn-danger-ghost" title="Delete issue" data-delete-issue="${escapeHtml(issue.id)}" aria-label="Delete issue ${escapeHtml(issue.id)}">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                </button>
              </div>
            </td>
          </tr>
        `;
      })
      .join("");
  }

  // ------------------------------------------------------------------------
  // 6. AI Assistant (Smart Template Engine — No API Key Required)
  // ------------------------------------------------------------------------
  function renderAiClientOptions() {
    const select = document.getElementById("aiClientSelect");
    const current = select.value;
    const sorted = [...state.clients].sort((a, b) => a.company.localeCompare(b.company));
    select.innerHTML = sorted
      .map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.company)} (${escapeHtml(c.plan)})</option>`)
      .join("");

    if (sorted.some((c) => c.id === current)) {
      select.value = current;
    } else if (sorted.length > 0) {
      select.value = sorted[0].id;
    }
  }

  function renderAiSnapshot() {
    const select = document.getElementById("aiClientSelect");
    const box = document.getElementById("aiClientSnapshot");
    const client = state.clients.find((c) => c.id === select.value);

    if (!client) {
      box.innerHTML = `<div class="ai-snapshot-label">No client accounts available. Add a client first.</div>`;
      return;
    }

    const health = calculateHealth(client);
    const ob = getOnboardingMetrics(client);
    const openTickets = state.issues.filter((i) => i.clientId === client.id && i.status !== "Resolved");

    box.innerHTML = `
      <div class="ai-snapshot-row"><span class="ai-snapshot-label">Contact</span><span class="ai-snapshot-val">${escapeHtml(client.contact)}</span></div>
      <div class="ai-snapshot-row"><span class="ai-snapshot-label">Health Score</span><span class="ai-snapshot-val">${health.score}/100 (${health.label})</span></div>
      <div class="ai-snapshot-row"><span class="ai-snapshot-label">MRR / Plan</span><span class="ai-snapshot-val">${formatCurrency(client.mrr)}/mo · ${escapeHtml(client.plan)}</span></div>
      <div class="ai-snapshot-row"><span class="ai-snapshot-label">Onboarding</span><span class="ai-snapshot-val">${ob.pct}%${ob.hasOverdue ? ` (${ob.overdueSteps.length} overdue)` : ""}</span></div>
      <div class="ai-snapshot-row"><span class="ai-snapshot-label">Open Issues</span><span class="ai-snapshot-val">${openTickets.length} active</span></div>
      <div class="ai-snapshot-row"><span class="ai-snapshot-label">Renewal</span><span class="ai-snapshot-val">${formatShortDate(client.renewalDate)} (${health.daysToRenewal}d)</span></div>
    `;
  }

  function generateAiDraft() {
    const clientId = document.getElementById("aiClientSelect").value;
    const type = document.getElementById("aiTemplateType").value;
    const tone = document.getElementById("aiToneSelect").value;
    const customNotes = document.getElementById("aiCustomNotes").value.trim();

    const client = state.clients.find((c) => c.id === clientId);
    if (!client) {
      showToast("Please add or select a client first.", true);
      return;
    }

    const health = calculateHealth(client);
    const ob = getOnboardingMetrics(client);
    const openIssues = state.issues.filter((i) => i.clientId === client.id && i.status !== "Resolved");
    const overdueSteps = ob.overdueSteps.map((s) => s.name);
    const firstName = (client.contact || "there").split(" ")[0];
    const arr = formatCurrency(client.mrr * 12);

    const toneGreeting =
      tone === "executive"
        ? `Hi ${firstName},`
        : tone === "urgent"
        ? `Hi ${firstName} — following up promptly on a few priority items for ${client.company},`
        : `Hi ${firstName}, I hope your week is going well!`;

    const issueSummaryLine =
      openIssues.length > 0
        ? `We are actively tracking ${openIssues.length} open request(s) on our side (${openIssues
            .map((i) => `${i.id}: ${i.title} [${i.priority}]`)
            .join("; ")}), and our ${openIssues[0].team} team is prioritized on resolution.`
        : `All support and implementation requests for ${client.company} are currently clear with zero open blockers.`;

    const onboardingLine =
      ob.pct === 100
        ? `Your team has completed 100% of onboarding milestones.`
        : overdueSteps.length > 0
        ? `Your onboarding is at ${ob.pct}% completion, with ${overdueSteps.join(", ")} ready for us to wrap up together.`
        : `Your onboarding is progressing at ${ob.pct}% completion.`;

    const customBlock = customNotes ? `\nAdditional note: ${customNotes}\n` : "";

    let subject = "";
    let body = "";

    if (type === "followup") {
      subject =
        health.band === "red"
          ? `Action Plan & Check-in: ${client.company} + RenewIQ`
          : `${client.company} Success Check-in & Next Steps`;

      body = `${toneGreeting}

I wanted to share a quick pulse check on ${client.company}'s ${client.plan} workspace and align on next steps for your team in ${client.location}.

Current Snapshot:
• Onboarding Progress: ${onboardingLine}
• Adoption & Usage: Last platform activity logged ${client.lastLoginDaysAgo === 0 ? "today" : `${client.lastLoginDaysAgo} day(s) ago`}.
• Support Status: ${issueSummaryLine}
${customBlock}
Recommended Next Step:
${
  overdueSteps.length > 0
    ? `Let's schedule a focused 25-minute working session this week to complete "${overdueSteps[0]}" so your team gets full value ahead of your ${formatShortDate(client.renewalDate)} milestone.`
    : health.band === "red"
    ? `I'd love to book a 30-minute alignment call with you and our technical lead this week to clear any friction and review your team's adoption goals.`
    : `Let's connect for a brief 20-minute sync next week to review upcoming workflows and share best practices tailored to ${client.company}.`
}

Would Tuesday or Thursday afternoon work for a quick call?

Best regards,
${client.owner}
Customer Success Manager · RenewIQ`;
    } else if (type === "qbr") {
      subject = `Executive QBR Summary — ${client.company} (${client.plan} Plan)`;

      body = `EXECUTIVE QUARTERLY BUSINESS REVIEW (QBR)
Account: ${client.company} (${client.location})
Executive Sponsor / Contact: ${client.contact}
CSM Owner: ${client.owner}
Plan & Investment: ${client.plan} (${formatCurrency(client.mrr)}/mo · ${arr} ARR)
Renewal Date: ${formatShortDate(client.renewalDate)} (${health.daysToRenewal} days remaining)

1. ACCOUNT HEALTH & ENGAGEMENT (${health.score}/100 — ${health.label})
• Health Drivers: ${health.reason}
• Platform Engagement: Most recent active user session was ${client.lastLoginDaysAgo} day(s) ago.
• Onboarding Velocity: ${ob.completed} of ${ob.total} milestones completed (${ob.pct}%).

2. SUPPORT & OPERATIONAL RELIABILITY
• ${issueSummaryLine}

3. STRATEGIC PRIORITIES FOR NEXT QUARTER
• ${overdueSteps.length > 0 ? `Complete remaining onboarding milestones (${overdueSteps.join(", ")}).` : "Expand department-level adoption and automated reporting workflows."}
• ${health.daysToRenewal <= 60 ? `Finalize ${client.plan} renewal terms prior to ${formatShortDate(client.renewalDate)}.` : "Benchmark ROI metrics ahead of the upcoming renewal cycle."}
${customNotes ? `• ${customNotes}` : ""}

Prepared by ${client.owner} · RenewIQ Customer Success`;
    } else {
      // Renewal Reminder
      subject = `${client.company} Renewal Preview — ${formatShortDate(client.renewalDate)} (${client.plan})`;

      body = `${toneGreeting}

As we look ahead to ${client.company}'s upcoming ${client.plan} renewal on ${formatShortDate(client.renewalDate)} (${health.daysToRenewal} days away), I wanted to share a brief summary so there are no surprises for your procurement or leadership team.

Renewal Summary:
• Current Plan: ${client.plan} (${formatCurrency(client.mrr)}/mo · ${arr}/yr)
• Current Renewal Stage: ${client.stage}
• Account Health & Readiness: ${health.score}/100 (${health.label}) — ${onboardingLine}
• Open Items: ${issueSummaryLine}
${customBlock}
Next Steps:
1. Confirm if your seat count or tier needs any adjustments for the upcoming term.
2. Let me know if your billing team needs an updated order form, W-9, or PO reference.
3. Let's hold 20 minutes next week to finalize paperwork smoothly before ${formatShortDate(client.renewalDate)}.

Thank you for partnering with us—please reply with your preferred time or any questions!

Warm regards,
${client.owner}
Customer Success Manager · RenewIQ`;
    }

    document.getElementById("aiSubjectOutput").value = subject;
    document.getElementById("aiBodyOutput").value = body;
    document.getElementById("aiDraftMeta").textContent =
      `Generated ${type.toUpperCase()} draft for ${client.company} · ${new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`;
    document.getElementById("copyAiDraftBtn").disabled = false;
    showToast(`Drafted ${type} message for ${client.company}`);
  }

  // ------------------------------------------------------------------------
  // Modals: Client & Issue CRUD with Validation
  // ------------------------------------------------------------------------
  function clearFormErrors(formEl) {
    formEl.querySelectorAll(".field-error").forEach((el) => (el.textContent = ""));
    formEl.querySelectorAll(".invalid").forEach((el) => el.classList.remove("invalid"));
  }

  function setFieldError(inputId, errId, message) {
    const input = document.getElementById(inputId);
    const err = document.getElementById(errId);
    if (input) input.classList.add("invalid");
    if (err) err.textContent = message;
  }

  function openClientModal(clientId = null) {
    const form = document.getElementById("clientForm");
    clearFormErrors(form);
    form.reset();

    if (clientId) {
      const c = state.clients.find((x) => x.id === clientId);
      if (!c) return;
      document.getElementById("clientModalTitle").textContent = "Edit Client Account";
      document.getElementById("clientIdField").value = c.id;
      document.getElementById("clientCompany").value = c.company;
      document.getElementById("clientLocation").value = c.location;
      document.getElementById("clientContact").value = c.contact;
      document.getElementById("clientEmail").value = c.email;
      document.getElementById("clientPlan").value = c.plan;
      document.getElementById("clientMrr").value = c.mrr;
      document.getElementById("clientRenewalDate").value = c.renewalDate;
      document.getElementById("clientOwner").value = c.owner;
      document.getElementById("clientStage").value = c.stage;
      document.getElementById("clientLastLogin").value = c.lastLoginDaysAgo;
    } else {
      document.getElementById("clientModalTitle").textContent = "Add Client Account";
      document.getElementById("clientIdField").value = "";
      document.getElementById("clientRenewalDate").value = addDaysISO(95);
      document.getElementById("clientLastLogin").value = 1;
    }

    document.getElementById("clientModalBackdrop").classList.remove("hidden");
    document.getElementById("clientCompany").focus();
  }

  function handleClientSubmit(e) {
    e.preventDefault();
    const form = e.target;
    clearFormErrors(form);

    const id = document.getElementById("clientIdField").value.trim();
    const company = document.getElementById("clientCompany").value.trim();
    const location = document.getElementById("clientLocation").value.trim();
    const contact = document.getElementById("clientContact").value.trim();
    const email = document.getElementById("clientEmail").value.trim();
    const plan = document.getElementById("clientPlan").value;
    const mrr = Number(document.getElementById("clientMrr").value);
    const renewalDate = document.getElementById("clientRenewalDate").value;
    const owner = document.getElementById("clientOwner").value.trim();
    const stage = document.getElementById("clientStage").value;
    const lastLoginDaysAgo = Number(document.getElementById("clientLastLogin").value);

    let valid = true;
    if (company.length < 2) {
      setFieldError("clientCompany", "errCompany", "Enter a company name (min 2 chars).");
      valid = false;
    }
    if (location.length < 2) {
      setFieldError("clientLocation", "errLocation", "Enter US city and state.");
      valid = false;
    }
    if (contact.length < 2) {
      setFieldError("clientContact", "errContact", "Enter primary contact name.");
      valid = false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setFieldError("clientEmail", "errEmail", "Enter a valid work email address.");
      valid = false;
    }
    if (!Number.isFinite(mrr) || mrr < 100) {
      setFieldError("clientMrr", "errMrr", "MRR must be at least $100.");
      valid = false;
    }
    if (!renewalDate) {
      setFieldError("clientRenewalDate", "errRenewalDate", "Select a renewal date.");
      valid = false;
    }
    if (owner.length < 2) {
      setFieldError("clientOwner", "errOwner", "Enter a CSM owner name.");
      valid = false;
    }
    if (!Number.isFinite(lastLoginDaysAgo) || lastLoginDaysAgo < 0 || lastLoginDaysAgo > 365) {
      setFieldError("clientLastLogin", "errLastLogin", "Enter days between 0 and 365.");
      valid = false;
    }

    if (!valid) return;

    if (id) {
      const existing = state.clients.find((c) => c.id === id);
      if (existing) {
        Object.assign(existing, {
          company,
          location,
          contact,
          email,
          plan,
          mrr,
          renewalDate,
          owner,
          stage,
          lastLoginDaysAgo
        });
        showToast(`Updated ${company}`);
      }
    } else {
      const newClient = {
        id: `cli-${Date.now()}`,
        company,
        location,
        contact,
        email,
        plan,
        mrr,
        renewalDate,
        owner,
        stage,
        lastLoginDaysAgo,
        onboardingSteps: createOnboardingSteps(1, 0)
      };
      state.clients.unshift(newClient);
      showToast(`Added ${company}`);
    }

    saveState();
    closeModal("clientModalBackdrop");
    renderAll();
  }

  function deleteClient(clientId) {
    const c = state.clients.find((x) => x.id === clientId);
    if (!c) return;
    if (!window.confirm(`Delete "${c.company}" and its associated tickets?`)) return;
    state.clients = state.clients.filter((x) => x.id !== clientId);
    state.issues = state.issues.filter((i) => i.clientId !== clientId);
    saveState();
    renderAll();
    showToast(`Removed ${c.company}`);
  }

  function openIssueModal(issueId = null) {
    const form = document.getElementById("issueForm");
    clearFormErrors(form);
    form.reset();

    const clientSelect = document.getElementById("issueClientId");
    const sortedClients = [...state.clients].sort((a, b) => a.company.localeCompare(b.company));
    clientSelect.innerHTML = sortedClients
      .map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.company)}</option>`)
      .join("");

    if (issueId) {
      const issue = state.issues.find((i) => i.id === issueId);
      if (!issue) return;
      document.getElementById("issueModalTitle").textContent = `Edit ${issue.id}`;
      document.getElementById("issueIdField").value = issue.id;
      clientSelect.value = issue.clientId;
      document.getElementById("issueTitle").value = issue.title;
      document.getElementById("issuePriority").value = issue.priority;
      document.getElementById("issueTeam").value = issue.team;
      document.getElementById("issueOwner").value = issue.owner;
      document.getElementById("issueStatus").value = issue.status;
    } else {
      document.getElementById("issueModalTitle").textContent = "Log Client Issue";
      document.getElementById("issueIdField").value = "";
      if (sortedClients.length > 0) {
        document.getElementById("issueOwner").value = sortedClients[0].owner;
      }
    }

    document.getElementById("issueModalBackdrop").classList.remove("hidden");
    document.getElementById("issueTitle").focus();
  }

  function handleIssueSubmit(e) {
    e.preventDefault();
    const form = e.target;
    clearFormErrors(form);

    const id = document.getElementById("issueIdField").value.trim();
    const clientId = document.getElementById("issueClientId").value;
    const title = document.getElementById("issueTitle").value.trim();
    const priority = document.getElementById("issuePriority").value;
    const team = document.getElementById("issueTeam").value;
    const owner = document.getElementById("issueOwner").value.trim();
    const status = document.getElementById("issueStatus").value;

    let valid = true;
    if (!clientId) {
      setFieldError("issueClientId", "errIssueClient", "Select a client account.");
      valid = false;
    }
    if (title.length < 4) {
      setFieldError("issueTitle", "errIssueTitle", "Provide a short summary (min 4 chars).");
      valid = false;
    }
    if (owner.length < 2) {
      setFieldError("issueOwner", "errIssueOwner", "Enter an issue owner.");
      valid = false;
    }
    if (!valid) return;

    if (id) {
      const existing = state.issues.find((i) => i.id === id);
      if (existing) {
        Object.assign(existing, { clientId, title, priority, team, owner, status });
        showToast(`Updated ${id}`);
      }
    } else {
      const nextNum = 1051 + state.issues.length;
      const newIssue = {
        id: `TKT-${nextNum}`,
        clientId,
        title,
        priority,
        team,
        owner,
        status,
        createdAt: new Date().toISOString()
      };
      state.issues.unshift(newIssue);
      showToast(`Logged ${newIssue.id} (${priority})`);
    }

    saveState();
    closeModal("issueModalBackdrop");
    renderAll();
  }

  function closeModal(backdropId) {
    document.getElementById(backdropId).classList.add("hidden");
  }

  // ------------------------------------------------------------------------
  // CSV Export & Theme & Demo Reset
  // ------------------------------------------------------------------------
  function csvCell(val) {
    const str = String(val ?? "");
    return `"${str.replace(/"/g, '""')}"`;
  }

  function exportCsv() {
    const clients = getFilteredClients();
    if (clients.length === 0) {
      showToast("No accounts available to export.", true);
      return;
    }

    const headers = [
      "Company",
      "Location",
      "Contact",
      "Email",
      "Plan",
      "MRR (USD)",
      "Renewal Date",
      "Renewal Stage",
      "CSM Owner",
      "Health Score",
      "Health Status",
      "Onboarding %",
      "Open Tickets",
      "Health Reason"
    ];

    const rows = clients.map((c) => [
      c.company,
      c.location,
      c.contact,
      c.email,
      c.plan,
      c.mrr,
      c.renewalDate,
      c.stage,
      c.owner,
      c.health.score,
      c.health.label,
      `${c.onboarding.pct}%`,
      c.health.openTicketCount,
      c.health.reason
    ]);

    const csvContent =
      [headers.map(csvCell).join(","), ...rows.map((r) => r.map(csvCell).join(","))].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `renewiq-clients-${addDaysISO(0)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast(`Exported ${clients.length} accounts to CSV`);
  }

  function exportPdf() {
    const clients = getFilteredClients();
    if (clients.length === 0) {
      showToast("No accounts available to export.", true);
      return;
    }

    const active = clients.filter((c) => c.stage !== "Churned");
    const totalMrr = active.reduce((sum, c) => sum + Number(c.mrr || 0), 0);
    const avgHealth = Math.round(clients.reduce((sum, c) => sum + c.health.score, 0) / clients.length);
    const todayStr = addDaysISO(0);

    // Fallback to clean printable window if jsPDF CDN is unavailable offline
    if (!window.jspdf || !window.jspdf.jsPDF) {
      const rowsHtml = clients
        .map(
          (c) => `
            <tr>
              <td>${escapeHtml(c.company)}</td>
              <td>${escapeHtml(c.contact)}</td>
              <td>${escapeHtml(c.plan)}</td>
              <td>${formatCurrency(c.mrr)}</td>
              <td>${formatShortDate(c.renewalDate)}</td>
              <td>${escapeHtml(c.stage)}</td>
              <td>${escapeHtml(c.owner)}</td>
              <td>${c.health.score} (${escapeHtml(c.health.label)})</td>
              <td>${c.onboarding.pct}%</td>
            </tr>`
        )
        .join("");

      const win = window.open("", "_blank");
      if (!win) {
        showToast("Allow pop-ups to print/save PDF.", true);
        return;
      }
      win.document.write(`
        <!doctype html>
        <html><head><title>RenewIQ Portfolio Report</title>
        <style>
          body { font-family: Inter, Arial, sans-serif; padding: 24px; color: #0f172a; }
          h1 { margin: 0 0 4px; font-size: 20px; color: #0b1b36; }
          p { margin: 0 0 16px; color: #475569; font-size: 12px; }
          table { width: 100%; border-collapse: collapse; font-size: 11px; }
          th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; }
          th { background: #0b1b36; color: #ffffff; }
        </style></head><body>
          <h1>RenewIQ — Client Health &amp; Renewal Report</h1>
          <p>Generated ${todayStr} · ${clients.length} Accounts · Active MRR: ${formatCurrency(totalMrr)} · Avg Health: ${avgHealth}/100 · Demo data is fictional.</p>
          <table><thead><tr><th>Company</th><th>Contact</th><th>Plan</th><th>MRR</th><th>Renewal</th><th>Stage</th><th>CSM</th><th>Health</th><th>Onboarding</th></tr></thead><tbody>${rowsHtml}</tbody></table>
        </body></html>`);
      win.document.close();
      win.focus();
      win.print();
      return;
    }

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();

    // Executive Navy Header Banner
    doc.setFillColor(11, 27, 54);
    doc.rect(0, 0, pageWidth, 64, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.text("RenewIQ — Client Onboarding, Health & Renewal Report", 28, 28);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(203, 213, 225);
    doc.text(
      `Generated: ${todayStr}   |   Accounts: ${clients.length}   |   Active MRR: ${formatCurrency(totalMrr)}   |   Avg Health: ${avgHealth}/100`,
      28,
      47
    );

    const headers = [[
      "Company",
      "Location",
      "Contact",
      "Plan",
      "MRR",
      "Renewal",
      "Stage",
      "CSM Owner",
      "Health",
      "Onboarding",
      "Health Driver / Reason"
    ]];

    const body = clients.map((c) => [
      c.company,
      c.location,
      c.contact,
      c.plan,
      formatCurrency(c.mrr),
      formatShortDate(c.renewalDate),
      c.stage,
      c.owner,
      `${c.health.score} (${c.health.label})`,
      `${c.onboarding.pct}%`,
      c.health.reason
    ]);

    doc.autoTable({
      head: headers,
      body,
      startY: 78,
      margin: { left: 28, right: 28, bottom: 34 },
      styles: {
        font: "helvetica",
        fontSize: 8,
        cellPadding: 5,
        textColor: [15, 23, 42],
        lineColor: [226, 232, 240],
        lineWidth: 0.5,
        valign: "middle"
      },
      headStyles: {
        fillColor: [13, 148, 136],
        textColor: [255, 255, 255],
        fontStyle: "bold",
        fontSize: 8
      },
      alternateRowStyles: {
        fillColor: [248, 250, 253]
      },
      columnStyles: {
        0: { cellWidth: 96, fontStyle: "bold" },
        4: { halign: "right", cellWidth: 48 },
        8: { cellWidth: 66, fontStyle: "bold" },
        9: { halign: "center", cellWidth: 50 },
        10: { cellWidth: 140 }
      },
      didParseCell: (data) => {
        if (data.section === "body" && data.column.index === 8) {
          const val = String(data.cell.raw || "");
          if (val.includes("Healthy")) {
            data.cell.styles.textColor = [6, 95, 70];
            data.cell.styles.fillColor = [209, 250, 229];
          } else if (val.includes("Watch")) {
            data.cell.styles.textColor = [146, 64, 14];
            data.cell.styles.fillColor = [254, 243, 199];
          } else {
            data.cell.styles.textColor = [153, 27, 27];
            data.cell.styles.fillColor = [254, 226, 226];
          }
        }
      },
      didDrawPage: (data) => {
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text("RenewIQ · Demo data is fictional.", 28, pageHeight - 16);
        doc.text(`Page ${data.pageNumber}`, pageWidth - 60, pageHeight - 16);
      }
    });

    doc.save(`renewiq-portfolio-${todayStr}.pdf`);
    showToast(`Exported ${clients.length} accounts to PDF`);
  }

  function applyTheme(theme, rerender = true) {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem(STORAGE_KEYS.THEME, theme);
    document.getElementById("themeIconSun").classList.toggle("hidden", theme === "light");
    document.getElementById("themeIconMoon").classList.toggle("hidden", theme === "dark");
    if (rerender) {
      renderDashboard(getFilteredClients());
    }
  }

  function resetDemoData() {
    if (!window.confirm("Reset all clients, onboarding progress, and tickets back to the 25 fictional US demo accounts?")) {
      return;
    }
    const { demoClients, demoIssues } = buildDemoData();
    state.clients = demoClients;
    state.issues = demoIssues;
    saveState();
    renderAll();
    showToast("Demo data restored (25 US accounts)");
  }

  // ------------------------------------------------------------------------
  // Toast Helper
  // ------------------------------------------------------------------------
  function showToast(message, isError = false) {
    const container = document.getElementById("toastContainer");
    const toast = document.createElement("div");
    toast.className = `toast ${isError ? "toast-error" : ""}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3200);
  }

  // ------------------------------------------------------------------------
  // Tab Navigation
  // ------------------------------------------------------------------------
  function switchTab(tabName) {
    state.activeTab = tabName;
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      const isActive = btn.dataset.tab === tabName;
      btn.classList.toggle("active", isActive);
      btn.setAttribute("aria-selected", String(isActive));
    });
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("active", panel.id === `panel-${tabName}`);
    });
    if (tabName === "dashboard") {
      renderDashboard(getFilteredClients());
    }
  }

  // ------------------------------------------------------------------------
  // Event Binding
  // ------------------------------------------------------------------------
  function bindEvents() {
    // Tab switching
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });

    // Global search & portfolio filters
    document.getElementById("globalSearch").addEventListener("input", (e) => {
      state.filters.search = e.target.value;
      renderAll();
    });
    document.getElementById("filterOwner").addEventListener("change", (e) => {
      state.filters.owner = e.target.value;
      renderAll();
    });
    document.getElementById("filterPlan").addEventListener("change", (e) => {
      state.filters.plan = e.target.value;
      renderAll();
    });
    document.getElementById("filterHealth").addEventListener("change", (e) => {
      state.filters.health = e.target.value;
      renderAll();
    });
    document.getElementById("clearFiltersBtn").addEventListener("click", () => {
      state.filters.search = "";
      state.filters.owner = "all";
      state.filters.plan = "all";
      state.filters.health = "all";
      document.getElementById("globalSearch").value = "";
      document.getElementById("filterOwner").value = "all";
      document.getElementById("filterPlan").value = "all";
      document.getElementById("filterHealth").value = "all";
      renderAll();
    });

    // Sub-view filters
    document.getElementById("onboardingFilterStatus").addEventListener("change", (e) => {
      state.filters.onboardingStatus = e.target.value;
      renderOnboarding(getFilteredClients());
    });
    document.getElementById("issueFilterPriority").addEventListener("change", (e) => {
      state.filters.issuePriority = e.target.value;
      renderIssuesTable(getFilteredClients());
    });
    document.getElementById("issueFilterTeam").addEventListener("change", (e) => {
      state.filters.issueTeam = e.target.value;
      renderIssuesTable(getFilteredClients());
    });
    document.getElementById("issueFilterStatus").addEventListener("change", (e) => {
      state.filters.issueStatus = e.target.value;
      renderIssuesTable(getFilteredClients());
    });

    // Topbar actions
    document.getElementById("addClientBtn")?.addEventListener("click", () => openClientModal());
    document.getElementById("addIssueBtn")?.addEventListener("click", () => openIssueModal());
    document.getElementById("exportCsvBtn")?.addEventListener("click", exportCsv);
    document.getElementById("exportPdfBtn")?.addEventListener("click", exportPdf);
    document.getElementById("resetDemoBtn")?.addEventListener("click", resetDemoData);
    document.getElementById("themeToggleBtn")?.addEventListener("click", () => {
      const current = document.documentElement.getAttribute("data-theme") || "light";
      applyTheme(current === "light" ? "dark" : "light");
    });

    // Forms & Modal closes
    document.getElementById("clientForm").addEventListener("submit", handleClientSubmit);
    document.getElementById("issueForm").addEventListener("submit", handleIssueSubmit);
    document.querySelectorAll("[data-close-modal]").forEach((btn) => {
      btn.addEventListener("click", () => closeModal(btn.dataset.closeModal));
    });
    document.querySelectorAll(".modal-backdrop").forEach((backdrop) => {
      backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop) backdrop.classList.add("hidden");
      });
    });

    // Health table sorting
    document.querySelectorAll("#healthTable .sort-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.dataset.sort;
        if (state.sort.key === key) {
          state.sort.dir = state.sort.dir === "asc" ? "desc" : "asc";
        } else {
          state.sort.key = key;
          state.sort.dir = key === "company" || key === "owner" ? "asc" : "desc";
        }
        renderHealthTable(getFilteredClients());
      });
    });

    // AI Assistant controls
    document.getElementById("aiClientSelect").addEventListener("change", renderAiSnapshot);
    document.getElementById("aiForm").addEventListener("submit", (e) => {
      e.preventDefault();
      generateAiDraft();
    });
    document.getElementById("copyAiDraftBtn").addEventListener("click", async () => {
      const subject = document.getElementById("aiSubjectOutput").value;
      const body = document.getElementById("aiBodyOutput").value;
      if (!body.trim()) return;
      const fullText = subject ? `Subject: ${subject}\n\n${body}` : body;
      try {
        await navigator.clipboard.writeText(fullText);
        showToast("Copied draft to clipboard");
      } catch {
        showToast("Copy failed — select and copy manually.", true);
      }
    });

    // Delegated click & change events across dynamic views
    document.getElementById("mainContent").addEventListener("click", (e) => {
      const gotoBtn = e.target.closest("[data-goto-tab]");
      if (gotoBtn) {
        switchTab(gotoBtn.dataset.gotoTab);
        return;
      }

      const aiBtn = e.target.closest("[data-ai-client]");
      if (aiBtn) {
        const clientId = aiBtn.dataset.aiClient;
        document.getElementById("aiClientSelect").value = clientId;
        renderAiSnapshot();
        switchTab("ai");
        generateAiDraft();
        return;
      }

      const editClientBtn = e.target.closest("[data-edit-client]");
      if (editClientBtn) {
        openClientModal(editClientBtn.dataset.editClient);
        return;
      }

      const delClientBtn = e.target.closest("[data-delete-client]");
      if (delClientBtn) {
        deleteClient(delClientBtn.dataset.deleteClient);
        return;
      }

      const resolveIssueBtn = e.target.closest("[data-resolve-issue]");
      if (resolveIssueBtn) {
        const issue = state.issues.find((i) => i.id === resolveIssueBtn.dataset.resolveIssue);
        if (issue) {
          issue.status = "Resolved";
          saveState();
          renderAll();
          showToast(`${issue.id} marked Resolved`);
        }
        return;
      }

      const editIssueBtn = e.target.closest("[data-edit-issue]");
      if (editIssueBtn) {
        openIssueModal(editIssueBtn.dataset.editIssue);
        return;
      }

      const delIssueBtn = e.target.closest("[data-delete-issue]");
      if (delIssueBtn) {
        const id = delIssueBtn.dataset.deleteIssue;
        if (window.confirm(`Delete ticket ${id}?`)) {
          state.issues = state.issues.filter((i) => i.id !== id);
          saveState();
          renderAll();
          showToast(`Deleted ${id}`);
        }
      }
    });

    document.getElementById("mainContent").addEventListener("change", (e) => {
      const stepInput = e.target.closest("[data-toggle-step]");
      if (stepInput) {
        const client = state.clients.find((c) => c.id === stepInput.dataset.toggleStep);
        const idx = Number(stepInput.dataset.stepIdx);
        if (client && client.onboardingSteps[idx]) {
          client.onboardingSteps[idx].completed = stepInput.checked;
          saveState();
          renderAll();
        }
        return;
      }

      const stageSelect = e.target.closest("[data-stage-select]");
      if (stageSelect) {
        moveClientStage(stageSelect.dataset.stageSelect, stageSelect.value);
      }
    });

    // Escape key closes open modals
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeModal("clientModalBackdrop");
        closeModal("issueModalBackdrop");
      }
    });
  }

  // ------------------------------------------------------------------------
  // Initialization
  // ------------------------------------------------------------------------
  document.addEventListener("DOMContentLoaded", () => {
    loadState();
    bindEvents();
    renderAll();

    // Refresh live SLA countdowns every 60 seconds
    setInterval(() => {
      if (state.activeTab === "issues") {
        renderIssuesTable(getFilteredClients());
      }
    }, 60000);
  });
})();
