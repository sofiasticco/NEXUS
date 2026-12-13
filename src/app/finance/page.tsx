
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  getAll,
  putOne,
  removeOne,
} from "@/lib/nexusDB";

/* =====================================================
   TYPES
===================================================== */

type Sale = {
  id: number;
  venue: string;
  date: string;
  total: number;
  category?: string;
};

type FinanceRecord = {
  id: number;
  venue: string;
  date?: string;
  period?: string;
  category?: string;
  concept?: string;
  amount?: number;
  supplier?: string;
  supplierId?: number;
  invoiceNumber?: string;
  dueDate?: string;
  status?: string;
  employee?: string;
  role?: string;
  hours?: number;
  hourlyRate?: number;
  eventName?: string;
  eventId?: number;
  quantity?: number;
  unitCost?: number;
  product?: string;
  productId?: number;
  reason?: string;
  notes?: string;
  isDemo?: boolean;
  source?: string;
  [key: string]: string | number | boolean | undefined;
};

type StoreName =
  | "expenses"
  | "budgets"
  | "invoices"
  | "staffCosts"
  | "eventCosts"
  | "purchases"
  | "stockLosses";

type Section = StoreName | "overview";

type Field = {
  name: string;
  label: string;
  type?: string;
  required?: boolean;
  options?: string[];
};

const VENUES = [
  "LA FLACA",
  "TROPIC",
  "AURA",
  "NEXT LEVEL",
  "FOREST",
  "GOOD",
];

const CATEGORIES = [
  "Rent",
  "Utilities",
  "Marketing",
  "Staff",
  "Security",
  "Cleaning",
  "Maintenance",
  "Supplies",
  "Entertainment",
  "Insurance",
  "Other",
];

const PIE_COLORS = [
  "#c9a96e",
  "#8d7751",
  "#a7a18d",
  "#6e8290",
  "#b87962",
  "#6e8d78",
  "#9c83a8",
  "#c0a45a",
  "#71808e",
  "#a47b61",
];

const FINANCE_STORES: StoreName[] = [
  "expenses",
  "budgets",
  "invoices",
  "staffCosts",
  "eventCosts",
  "purchases",
  "stockLosses",
];

const DEMO_SEED_KEY = "nexus-finance-demo-seeded-v1";

const SECTIONS: {
  id: Section;
  label: string;
  description: string;
}[] = [
  { id: "overview", label: "Overview", description: "Financial performance" },
  { id: "expenses", label: "Expenses", description: "General operating expenses" },
  { id: "budgets", label: "Budgets", description: "Budget planning and control" },
  { id: "invoices", label: "Invoices", description: "Supplier invoices and payments" },
  { id: "staffCosts", label: "Staff Costs", description: "Personnel costs" },
  { id: "eventCosts", label: "Event Costs", description: "Event profitability" },
  { id: "purchases", label: "Purchases", description: "Purchases and suppliers" },
  { id: "stockLosses", label: "Stock Losses", description: "Waste, breakage and losses" },
];

const FIELDS: Record<StoreName, Field[]> = {
  expenses: [
    { name: "date", label: "Date", type: "date", required: true },
    { name: "category", label: "Category", options: CATEGORIES, required: true },
    { name: "concept", label: "Description", required: true },
    { name: "amount", label: "Amount (€)", type: "number", required: true },
    { name: "supplier", label: "Supplier" },
    { name: "status", label: "Payment status", options: ["Paid", "Pending"] },
    { name: "notes", label: "Notes" },
  ],
  budgets: [
    { name: "period", label: "Period (YYYY-MM)", required: true },
    { name: "category", label: "Category", options: CATEGORIES, required: true },
    { name: "amount", label: "Budget (€)", type: "number", required: true },
  ],
  invoices: [
    { name: "supplier", label: "Supplier", required: true },
    { name: "invoiceNumber", label: "Invoice number", required: true },
    { name: "date", label: "Issue date", type: "date", required: true },
    { name: "dueDate", label: "Due date", type: "date", required: true },
    { name: "amount", label: "Amount (€)", type: "number", required: true },
    { name: "status", label: "Status", options: ["Pending", "Paid", "Overdue"], required: true },
    { name: "concept", label: "Description" },
  ],
  staffCosts: [
    { name: "date", label: "Date", type: "date", required: true },
    { name: "period", label: "Period (YYYY-MM)" },
    { name: "employee", label: "Employee" },
    { name: "role", label: "Position" },
    { name: "hours", label: "Hours", type: "number" },
    { name: "hourlyRate", label: "Hourly rate (€)", type: "number" },
    { name: "amount", label: "Total cost (€)", type: "number", required: true },
  ],
  eventCosts: [
    { name: "date", label: "Date", type: "date", required: true },
    { name: "eventName", label: "Event name", required: true },
    {
      name: "category",
      label: "Category",
      options: ["Artist", "Production", "Marketing", "Decoration", "Security", "Other"],
    },
    { name: "concept", label: "Description" },
    { name: "amount", label: "Cost (€)", type: "number", required: true },
  ],
  purchases: [
    { name: "date", label: "Purchase date", type: "date", required: true },
    { name: "supplier", label: "Supplier", required: true },
    {
      name: "category",
      label: "Category",
      options: ["Drinks", "Food", "Supplies", "Equipment", "Other"],
    },
    { name: "concept", label: "Product / Description", required: true },
    { name: "quantity", label: "Quantity", type: "number", required: true },
    { name: "unitCost", label: "Unit cost (€)", type: "number", required: true },
    { name: "amount", label: "Total (€)", type: "number", required: true },
    { name: "status", label: "Status", options: ["Ordered", "Received", "Paid", "Pending"] },
  ],
  stockLosses: [
    { name: "date", label: "Date", type: "date", required: true },
    { name: "product", label: "Product", required: true },
    {
      name: "category",
      label: "Category",
      options: ["Breakage", "Waste", "Theft", "Expired", "Other"],
    },
    { name: "quantity", label: "Quantity", type: "number", required: true },
    { name: "unitCost", label: "Unit cost (€)", type: "number", required: true },
    { name: "amount", label: "Total loss (€)", type: "number", required: true },
    { name: "reason", label: "Reason" },
  ],
};

const TITLES: Record<StoreName, string> = {
  expenses: "New expense",
  budgets: "New budget",
  invoices: "New invoice",
  staffCosts: "New staff cost",
  eventCosts: "New event cost",
  purchases: "New purchase",
  stockLosses: "New stock loss",
};

const STORE_LABELS: Record<StoreName, string> = {
  expenses: "Expenses",
  budgets: "Budgets",
  invoices: "Invoices",
  staffCosts: "Staff costs",
  eventCosts: "Event costs",
  purchases: "Purchases",
  stockLosses: "Stock losses",
};

/* =====================================================
   HELPERS
===================================================== */

function today() {
  const date = new Date();
  const offset = date.getTimezoneOffset();

  return new Date(date.getTime() - offset * 60000)
    .toISOString()
    .slice(0, 10);
}

function currentPeriod() {
  return today().slice(0, 7);
}

function createRecordId() {
  return Date.now();
}

function money(value: number) {
  return new Intl.NumberFormat("es-ES", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  }).format(value || 0);
}

function numberValue(value: unknown) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function recordCost(record: FinanceRecord) {
  return numberValue(record.amount);
}

function isInPeriod(date: string | undefined, period: string) {
  return Boolean(date && date.startsWith(period));
}

function getEffectiveInvoiceStatus(invoice: FinanceRecord) {
  if (invoice.status === "Paid") return "Paid";

  if (
    invoice.dueDate &&
    invoice.dueDate < today() &&
    invoice.status !== "Paid"
  ) {
    return "Overdue";
  }

  return invoice.status || "Pending";
}

function dateDaysAgo(days: number) {
  const date = new Date();
  date.setDate(date.getDate() - days);

  const offset = date.getTimezoneOffset();

  return new Date(date.getTime() - offset * 60000)
    .toISOString()
    .slice(0, 10);
}

function monthDays() {
  const [year, month] = currentPeriod().split("-").map(Number);
  return new Date(year, month, 0).getDate();
}

/* =====================================================
   DEMO DATA
===================================================== */

async function seedDemoFinanceIfEmpty() {
  if (typeof window === "undefined") return false;

  if (window.localStorage.getItem(DEMO_SEED_KEY) === "1") {
    return false;
  }

  const existing = await Promise.all(
    FINANCE_STORES.map((store) => getAll<FinanceRecord>(store))
  );

  // Never mix generated demo records with existing financial records.
  if (existing.some((records) => records.length > 0)) {
    return false;
  }

  const period = currentPeriod();
  const entries: { store: StoreName; record: FinanceRecord }[] = [];

  let id = 800000;

  const baseRent = [1900, 2200, 1750, 2900, 2600, 2100];
  const baseStaff = [6800, 7500, 6200, 9800, 8900, 7600];
  const basePurchases = [2800, 3400, 2600, 4200, 3900, 3100];

  function add(
    store: StoreName,
    record: {
      venue: string;
      [key: string]: string | number | boolean | undefined;
    }
  ) {
    entries.push({
      store,
      record: {
        ...record,
        id: id++,
        isDemo: true,
        source: "demo",
      },
    });
  }

  VENUES.forEach((venue, index) => {
    const rent = baseRent[index];
    const staff = baseStaff[index];
    const purchasesAmount = basePurchases[index];

    // General expenses
    add("expenses", {
      venue,
      date: dateDaysAgo(25),
      period,
      category: "Rent",
      concept: "Monthly venue rent",
      amount: rent,
      supplier: "Property management",
      status: "Paid",
    });

    add("expenses", {
      venue,
      date: dateDaysAgo(17),
      period,
      category: "Utilities",
      concept: "Electricity and water",
      amount: 360 + index * 45,
      supplier: "Utilities provider",
      status: "Paid",
    });

    add("expenses", {
      venue,
      date: dateDaysAgo(12),
      period,
      category: "Security",
      concept: "Security services",
      amount: 420 + index * 55,
      supplier: "Security services",
      status: "Paid",
    });

    add("expenses", {
      venue,
      date: dateDaysAgo(8),
      period,
      category: "Marketing",
      concept: "Digital campaigns",
      amount: 250 + index * 65,
      supplier: "Marketing supplier",
      status: "Paid",
    });

    add("expenses", {
      venue,
      date: dateDaysAgo(4),
      period,
      category: "Cleaning",
      concept: "Cleaning services",
      amount: 180 + index * 25,
      supplier: "Cleaning services",
      status: "Pending",
    });

    // Staff costs
    [21, 14, 7, 2].forEach((days, shiftIndex) => {
      add("staffCosts", {
        venue,
        date: dateDaysAgo(days),
        period,
        employee: `Demo team ${shiftIndex + 1}`,
        role: "Operations staff",
        hours: 32 + index * 2,
        hourlyRate: 12 + (index % 3),
        amount: Math.round(staff / 4),
      });
    });

    // Event costs
    add("eventCosts", {
      venue,
      date: dateDaysAgo(10),
      period,
      eventName: "Weekend Session",
      category: "Production",
      concept: "Event production and technical equipment",
      amount: 320 + index * 90,
    });

    add("eventCosts", {
      venue,
      date: dateDaysAgo(3),
      period,
      eventName: "Special Night",
      category: "Artist",
      concept: "Artist and entertainment fees",
      amount: 450 + index * 100,
    });

    // Purchases
    [18, 6].forEach((days, purchaseIndex) => {
      add("purchases", {
        venue,
        date: dateDaysAgo(days),
        period,
        supplier: purchaseIndex === 0 ? "Beverage distributor" : "Wholesale supplier",
        category: "Drinks",
        concept: purchaseIndex === 0 ? "Beverage stock replenishment" : "Weekly stock order",
        quantity: 1,
        unitCost: purchasesAmount / 2,
        amount: purchasesAmount / 2,
        status: "Received",
      });
    });

    // Stock losses
    add("stockLosses", {
      venue,
      date: dateDaysAgo(9),
      period,
      product: "Beverage stock",
      category: "Breakage",
      quantity: 4 + index,
      unitCost: 8,
      amount: (4 + index) * 8,
      reason: "Damaged stock",
    });

    add("stockLosses", {
      venue,
      date: dateDaysAgo(2),
      period,
      product: "Beverage stock",
      category: "Waste",
      quantity: 3 + index,
      unitCost: 6,
      amount: (3 + index) * 6,
      reason: "Operational waste",
    });

    // Budgets
    const budgetValues: [string, number][] = [
      ["Rent", rent * 1.05],
      ["Utilities", (360 + index * 45) * 1.2],
      ["Staff", staff * 1.1],
      ["Marketing", (250 + index * 65) * 1.2],
      ["Security", (420 + index * 55) * 1.1],
      ["Entertainment", 1200 + index * 100],
      ["Supplies", purchasesAmount * 1.15],
      ["Other", 500],
    ];

    budgetValues.forEach(([category, amount]) => {
      add("budgets", {
        venue,
        period,
        category,
        amount,
      });
    });

    // Invoices are tracked separately and are not included in operating costs.
    add("invoices", {
      venue,
      supplier: "Beverage distributor",
      invoiceNumber: `DEMO-${index + 1}-001`,
      date: dateDaysAgo(6),
      dueDate: dateDaysAgo(-8),
      amount: 650 + index * 95,
      status: "Pending",
      concept: "Monthly beverage supply",
    });
  });

  for (const entry of entries) {
    await putOne(entry.store, entry.record);
  }

  window.localStorage.setItem(DEMO_SEED_KEY, "1");

  return true;
}

/* =====================================================
   PAGE
===================================================== */

export default function FinancePage() {
  const [activeSection, setActiveSection] =
    useState<Section>("overview");

  const [selectedVenue, setSelectedVenue] = useState("All venues");
  const [selectedPeriod, setSelectedPeriod] = useState("");

  const [sales, setSales] = useState<Sale[]>([]);
  const [expenses, setExpenses] = useState<FinanceRecord[]>([]);
  const [budgets, setBudgets] = useState<FinanceRecord[]>([]);
  const [invoices, setInvoices] = useState<FinanceRecord[]>([]);
  const [staffCosts, setStaffCosts] = useState<FinanceRecord[]>([]);
  const [eventCosts, setEventCosts] = useState<FinanceRecord[]>([]);
  const [purchases, setPurchases] = useState<FinanceRecord[]>([]);
  const [stockLosses, setStockLosses] = useState<FinanceRecord[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] =
    useState<FinanceRecord | null>(null);

  const [formData, setFormData] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [demoNotice, setDemoNotice] = useState(false);

  const dataByStore: Record<StoreName, FinanceRecord[]> = {
    expenses,
    budgets,
    invoices,
    staffCosts,
    eventCosts,
    purchases,
    stockLosses,
  };

  const setters: Record<
    StoreName,
    (records: FinanceRecord[]) => void
  > = {
    expenses: setExpenses,
    budgets: setBudgets,
    invoices: setInvoices,
    staffCosts: setStaffCosts,
    eventCosts: setEventCosts,
    purchases: setPurchases,
    stockLosses: setStockLosses,
  };

  const loadData = useCallback(async () => {
    try {
      const seeded = await seedDemoFinanceIfEmpty();
      setLoading(true);
      setError("");

      const [
        loadedSales,
        loadedExpenses,
        loadedBudgets,
        loadedInvoices,
        loadedStaff,
        loadedEventCosts,
        loadedPurchases,
        loadedLosses,
      ] = await Promise.all([
        getAll<Sale>("sales"),
        getAll<FinanceRecord>("expenses"),
        getAll<FinanceRecord>("budgets"),
        getAll<FinanceRecord>("invoices"),
        getAll<FinanceRecord>("staffCosts"),
        getAll<FinanceRecord>("eventCosts"),
        getAll<FinanceRecord>("purchases"),
        getAll<FinanceRecord>("stockLosses"),
      ]);

      setSales(loadedSales || []);
      setExpenses(loadedExpenses || []);
      setBudgets(loadedBudgets || []);
      setInvoices(loadedInvoices || []);
      setStaffCosts(loadedStaff || []);
      setEventCosts(loadedEventCosts || []);
      setPurchases(loadedPurchases || []);
      setStockLosses(loadedLosses || []);
      setDemoNotice(
        (loadedExpenses || []).some((item) => item.isDemo) ||
        (loadedBudgets || []).some((item) => item.isDemo) ||
        (loadedInvoices || []).some((item) => item.isDemo) ||
        (loadedStaff || []).some((item) => item.isDemo) ||
        (loadedEventCosts || []).some((item) => item.isDemo) ||
        (loadedPurchases || []).some((item) => item.isDemo) ||
        (loadedLosses || []).some((item) => item.isDemo)
      );

      if (seeded) {
        setError("");
      }
    } catch (err) {
      console.error("Finance loading error:", err);
      setError("Unable to load financial data. Please refresh the page.");
    } finally {
      setSelectedPeriod((period) => period || currentPeriod());
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(loadData);
  }, [loadData]);

  /* =====================================================
     FILTERED DATA
  ===================================================== */

  const filterVenue = useCallback(
    (records: FinanceRecord[]) =>
      selectedVenue === "All venues"
        ? records
        : records.filter((record) => record.venue === selectedVenue),
    [selectedVenue]
  );

  const periodSales = useMemo(
    () =>
      sales.filter(
        (sale) =>
          isInPeriod(sale.date, selectedPeriod) &&
          (selectedVenue === "All venues" || sale.venue === selectedVenue)
      ),
    [sales, selectedPeriod, selectedVenue]
  );

  const periodExpenses = useMemo(
    () =>
      filterVenue(expenses).filter((record) =>
        isInPeriod(record.date, selectedPeriod)
      ),
    [expenses, filterVenue, selectedPeriod]
  );

  const periodStaff = useMemo(
    () =>
      filterVenue(staffCosts).filter((record) =>
        isInPeriod(
          record.date || `${record.period || ""}-01`,
          selectedPeriod
        )
      ),
    [staffCosts, filterVenue, selectedPeriod]
  );

  const periodEventCosts = useMemo(
    () =>
      filterVenue(eventCosts).filter((record) =>
        isInPeriod(record.date, selectedPeriod)
      ),
    [eventCosts, filterVenue, selectedPeriod]
  );

  const periodPurchases = useMemo(
    () =>
      filterVenue(purchases).filter((record) =>
        isInPeriod(record.date, selectedPeriod)
      ),
    [purchases, filterVenue, selectedPeriod]
  );

  const periodLosses = useMemo(
    () =>
      filterVenue(stockLosses).filter((record) =>
        isInPeriod(record.date, selectedPeriod)
      ),
    [stockLosses, filterVenue, selectedPeriod]
  );

  const periodBudgets = useMemo(
    () =>
      filterVenue(budgets).filter(
        (record) => record.period === selectedPeriod
      ),
    [budgets, filterVenue, selectedPeriod]
  );

  const periodInvoices = useMemo(
    () =>
      filterVenue(invoices).filter(
        (record) =>
          isInPeriod(record.date, selectedPeriod) ||
          isInPeriod(record.dueDate, selectedPeriod)
      ),
    [invoices, filterVenue, selectedPeriod]
  );

  /* =====================================================
     FINANCIAL CALCULATIONS
  ===================================================== */

  const revenue = periodSales.reduce(
    (sum, sale) => sum + numberValue(sale.total),
    0
  );

  const expenseTotal = periodExpenses.reduce(
    (sum, record) => sum + recordCost(record),
    0
  );

  const staffTotal = periodStaff.reduce(
    (sum, record) => sum + recordCost(record),
    0
  );

  const eventTotal = periodEventCosts.reduce(
    (sum, record) => sum + recordCost(record),
    0
  );

  const purchaseTotal = periodPurchases.reduce(
    (sum, record) => sum + recordCost(record),
    0
  );

  const lossTotal = periodLosses.reduce(
    (sum, record) => sum + recordCost(record),
    0
  );

  const totalExpenses =
    expenseTotal +
    staffTotal +
    eventTotal +
    purchaseTotal +
    lossTotal;

  const profit = revenue - totalExpenses;
  const margin = revenue > 0 ? (profit / revenue) * 100 : 0;

  const pendingInvoices = periodInvoices.filter(
    (invoice) => getEffectiveInvoiceStatus(invoice) !== "Paid"
  );

  const pendingInvoiceTotal = pendingInvoices.reduce(
    (sum, invoice) => sum + recordCost(invoice),
    0
  );

  /* =====================================================
     CATEGORY BREAKDOWN
  ===================================================== */

  const categoryBreakdown = useMemo(() => {
    const grouped = new Map<string, number>();

    const add = (category: string, amount: number) => {
      grouped.set(category, (grouped.get(category) || 0) + amount);
    };

    periodExpenses.forEach((record) =>
      add(record.category || "Other", recordCost(record))
    );

    periodStaff.forEach((record) =>
      add("Staff", recordCost(record))
    );

    periodEventCosts.forEach((record) =>
      add(record.category || "Entertainment", recordCost(record))
    );

    periodPurchases.forEach((record) =>
      add(record.category || "Supplies", recordCost(record))
    );

    periodLosses.forEach((record) =>
      add("Stock losses", recordCost(record))
    );

    return Array.from(grouped.entries())
      .map(([label, amount]) => ({ label, amount }))
      .filter((item) => item.amount > 0)
      .sort((a, b) => b.amount - a.amount);
  }, [
    periodExpenses,
    periodStaff,
    periodEventCosts,
    periodPurchases,
    periodLosses,
  ]);

  const pieTotal = categoryBreakdown.reduce(
    (sum, item) => sum + item.amount,
    0
  );

  const pieGradient = useMemo(() => {
    if (!pieTotal) return "conic-gradient(var(--surface-elevated) 0% 100%)";

    let position = 0;

    const segments = categoryBreakdown.map((item, index) => {
      const start = position;
      position += (item.amount / pieTotal) * 100;

      return `${PIE_COLORS[index % PIE_COLORS.length]} ${start}% ${position}%`;
    });

    return `conic-gradient(${segments.join(", ")})`;
  }, [categoryBreakdown, pieTotal]);

  /* =====================================================
     VENUE PROFITABILITY
  ===================================================== */

  const venueProfitability = useMemo(() => {
    const venues =
      selectedVenue === "All venues" ? VENUES : [selectedVenue];

    return venues.map((venue) => {
      const venueRevenue = periodSales
        .filter((sale) => sale.venue === venue)
        .reduce((sum, sale) => sum + numberValue(sale.total), 0);

      const sources = [
        ...periodExpenses,
        ...periodStaff,
        ...periodEventCosts,
        ...periodPurchases,
        ...periodLosses,
      ];

      const venueCosts = sources
        .filter((record) => record.venue === venue)
        .reduce((sum, record) => sum + recordCost(record), 0);

      return {
        venue,
        revenue: venueRevenue,
        costs: venueCosts,
        profit: venueRevenue - venueCosts,
        margin:
          venueRevenue > 0
            ? ((venueRevenue - venueCosts) / venueRevenue) * 100
            : 0,
      };
    });
  }, [
    selectedVenue,
    periodSales,
    periodExpenses,
    periodStaff,
    periodEventCosts,
    periodPurchases,
    periodLosses,
  ]);

  const maxVenueValue = Math.max(
    ...venueProfitability.map((item) =>
      Math.max(item.revenue, item.costs)
    ),
    1
  );

  /* =====================================================
     DAILY REVENUE VS COSTS CHART
  ===================================================== */

  const dailyChart = useMemo(() => {
    if (!selectedPeriod) return [];

    const [year, month] = selectedPeriod.split("-").map(Number);
    const days = new Date(year, month, 0).getDate();

    const dailyCosts = [
      ...periodExpenses,
      ...periodStaff,
      ...periodEventCosts,
      ...periodPurchases,
      ...periodLosses,
    ];

    return Array.from({ length: days }, (_, index) => {
      const day = String(index + 1).padStart(2, "0");
      const date = `${selectedPeriod}-${day}`;

      const dayRevenue = periodSales
        .filter((sale) => sale.date === date)
        .reduce((sum, sale) => sum + numberValue(sale.total), 0);

      const dayCosts = dailyCosts
        .filter((record) => record.date === date)
        .reduce((sum, record) => sum + recordCost(record), 0);

      return {
        day: index + 1,
        revenue: dayRevenue,
        costs: dayCosts,
      };
    });
  }, [
    selectedPeriod,
    periodSales,
    periodExpenses,
    periodStaff,
    periodEventCosts,
    periodPurchases,
    periodLosses,
  ]);

  const chartMax = Math.max(
    ...dailyChart.map((item) => Math.max(item.revenue, item.costs)),
    1
  );

  const chartWidth = 720;
  const chartHeight = 220;
  const chartPadding = 20;

  const makeChartPath = (key: "revenue" | "costs") => {
    if (!dailyChart.length) return "";

    const usableWidth = chartWidth - chartPadding * 2;
    const usableHeight = chartHeight - chartPadding * 2;

    return dailyChart
      .map((item, index) => {
        const x =
          chartPadding +
          (index / Math.max(dailyChart.length - 1, 1)) * usableWidth;

        const y =
          chartHeight -
          chartPadding -
          (item[key] / chartMax) * usableHeight;

        return `${index === 0 ? "M" : "L"} ${x} ${y}`;
      })
      .join(" ");
  };

  /* =====================================================
     BUDGET CONTROL
  ===================================================== */

  const budgetRows = useMemo(() => {
    const grouped = new Map<
      string,
      { category: string; budget: number; actual: number }
    >();

    periodBudgets.forEach((budget) => {
      const category = budget.category || "Other";
      const current = grouped.get(category) || {
        category,
        budget: 0,
        actual: 0,
      };

      current.budget += recordCost(budget);
      grouped.set(category, current);
    });

    const actualSources = [
      ...periodExpenses,
      ...periodStaff,
      ...periodEventCosts,
      ...periodPurchases,
      ...periodLosses,
    ];

    actualSources.forEach((record) => {
      const category =
        record.category ||
        (periodStaff.includes(record) ? "Staff" : "Other");

      const current = grouped.get(category) || {
        category,
        budget: 0,
        actual: 0,
      };

      current.actual += recordCost(record);
      grouped.set(category, current);
    });

    return Array.from(grouped.values()).sort(
      (a, b) => b.actual - a.actual
    );
  }, [
    periodBudgets,
    periodExpenses,
    periodStaff,
    periodEventCosts,
    periodPurchases,
    periodLosses,
  ]);

  /* =====================================================
     RECENT ACTIVITY
  ===================================================== */

  const recentActivity = useMemo(() => {
    return [
      ...periodExpenses.map((item) => ({
        ...item,
        type: "Expense",
        store: "expenses" as StoreName,
      })),
      ...periodStaff.map((item) => ({
        ...item,
        type: "Staff",
        store: "staffCosts" as StoreName,
      })),
      ...periodEventCosts.map((item) => ({
        ...item,
        type: "Event",
        store: "eventCosts" as StoreName,
      })),
      ...periodPurchases.map((item) => ({
        ...item,
        type: "Purchase",
        store: "purchases" as StoreName,
      })),
      ...periodLosses.map((item) => ({
        ...item,
        type: "Stock loss",
        store: "stockLosses" as StoreName,
      })),
    ]
      .sort((a, b) => (b.date || "").localeCompare(a.date || ""))
      .slice(0, 8);
  }, [
    periodExpenses,
    periodStaff,
    periodEventCosts,
    periodPurchases,
    periodLosses,
  ]);

  /* =====================================================
     DEMO DATA MANAGEMENT
  ===================================================== */

  async function removeDemoData() {
    const confirmed = window.confirm(
      "This will permanently delete only the generated demo financial records. Your own records will not be affected. Continue?"
    );

    if (!confirmed) return;

    try {
      for (const store of FINANCE_STORES) {
        const records = await getAll<FinanceRecord>(store);

        for (const record of records) {
          if (record.isDemo === true) {
            await removeOne(store, record.id);
          }
        }
      }

      await loadData();
      setDemoNotice(false);
    } catch (err) {
      console.error("Demo data deletion error:", err);
      setError("Unable to remove demo data.");
    }
  }

  /* =====================================================
     FORM HANDLING
  ===================================================== */

  function openCreateModal(store: StoreName) {
    setEditingRecord(null);

    const defaults: Record<string, string> = {
      venue: selectedVenue === "All venues" ? VENUES[0] : selectedVenue,
      date: today(),
      period: selectedPeriod || currentPeriod(),
      status: store === "invoices" ? "Pending" : "Paid",
      category: "Other",
    };

    setFormData(defaults);
    setActiveSection(store);
    setModalOpen(true);
  }

  function openEditModal(store: StoreName, record: FinanceRecord) {
    setEditingRecord({ ...record, __store: store });

    const values: Record<string, string> = {};

    Object.entries(record).forEach(([key, value]) => {
      if (
        value !== undefined &&
        value !== null &&
        typeof value !== "boolean"
      ) {
        values[key] = String(value);
      }
    });

    setFormData(values);
    setActiveSection(store);
    setModalOpen(true);
  }

  function updateField(name: string, value: string) {
    setFormData((current) => {
      const next = { ...current, [name]: value };

      if (name === "quantity" || name === "unitCost") {
        const quantity =
          name === "quantity"
            ? numberValue(value)
            : numberValue(current.quantity);

        const unitCost =
          name === "unitCost"
            ? numberValue(value)
            : numberValue(current.unitCost);

        next.amount = String(quantity * unitCost);
      }

      return next;
    });
  }

  async function saveRecord(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (activeSection === "overview" || saving) return;

    const store = activeSection as StoreName;
    const fields = FIELDS[store];

    for (const field of fields) {
      if (field.required && !formData[field.name]?.trim()) {
        setError(`Please complete: ${field.label}`);
        return;
      }
    }

    const amount = numberValue(formData.amount);

    if (
      fields.some((field) => field.name === "amount") &&
      amount < 0
    ) {
      setError("The amount cannot be negative.");
      return;
    }

    const numericFields = [
      "amount",
      "quantity",
      "unitCost",
      "hours",
      "hourlyRate",
    ];

    const record: FinanceRecord = {
      ...(editingRecord || {}),
      id: editingRecord?.id || createRecordId(),
      venue: formData.venue || VENUES[0],
      isDemo: false,
      source: "manual",
    };

    delete record.__store;

    Object.entries(formData).forEach(([key, value]) => {
      if (numericFields.includes(key)) {
        record[key] = numberValue(value);
      } else {
        record[key] = value;
      }
    });

    if (
      store === "invoices" &&
      record.status !== "Paid" &&
      record.dueDate &&
      record.dueDate < today()
    ) {
      record.status = "Overdue";
    }

    setSaving(true);
    setError("");

    try {
      await putOne(store, record);

      setters[store](
        editingRecord
          ? dataByStore[store].map((item) =>
              item.id === record.id ? record : item
            )
          : [...dataByStore[store], record]
      );

      setModalOpen(false);
      setEditingRecord(null);
      setFormData({});
      setDemoNotice(
        FINANCE_STORES.some((name) =>
          dataByStore[name].some(
            (item) => item.isDemo && item.id !== record.id
          )
        )
      );
    } catch (err) {
      console.error("Finance save error:", err);
      setError("Unable to save this record.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteRecord(store: StoreName, id: number) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this record?"
    );

    if (!confirmed) return;

    try {
      await removeOne(store, id);

      const updated = dataByStore[store].filter(
        (item) => item.id !== id
      );

      setters[store](updated);

      if (updated.every((item) => !item.isDemo)) {
        setDemoNotice(
          FINANCE_STORES.some((name) =>
            name === store
              ? false
              : dataByStore[name].some((item) => item.isDemo)
          )
        );
      }
    } catch (err) {
      console.error("Finance delete error:", err);
      setError("Unable to delete this record.");
    }
  }

  /* =====================================================
     CURRENT SECTION DATA
  ===================================================== */

  const currentStore =
    activeSection !== "overview"
      ? (activeSection as StoreName)
      : null;

  const sectionRecords = currentStore
    ? filterVenue(dataByStore[currentStore])
    : [];

  const visibleRecords = currentStore
    ? currentStore === "budgets"
      ? sectionRecords.filter(
          (record) => record.period === selectedPeriod
        )
      : currentStore === "invoices"
        ? sectionRecords.filter(
            (record) =>
              isInPeriod(record.date, selectedPeriod) ||
              isInPeriod(record.dueDate, selectedPeriod)
          )
        : sectionRecords.filter((record) =>
            isInPeriod(
              record.date ||
                (record.period ? `${record.period}-01` : ""),
              selectedPeriod
            )
          )
    : [];

  /* =====================================================
     RENDER
  ===================================================== */

  return (
    <div className="nexus-dashboard finance-page">
      <div className="finance-header">
        <div>
          <div className="finance-eyebrow">
            NEXUS MANAGEMENT SYSTEM / FINANCE
          </div>
          <h1>Finance & Expenses</h1>
          <p>
            Financial control, operational costs and venue profitability.
          </p>
        </div>

        <div className="finance-header-controls">
          <select
            value={selectedVenue}
            onChange={(event) => setSelectedVenue(event.target.value)}
          >
            <option>All venues</option>
            {VENUES.map((venue) => (
              <option key={venue}>{venue}</option>
            ))}
          </select>

          <input
            type="month"
            value={selectedPeriod}
            onChange={(event) => setSelectedPeriod(event.target.value)}
          />
        </div>
      </div>

      {error && (
        <div className="finance-alert">
          {error}
          <button onClick={() => setError("")}>×</button>
        </div>
      )}

      {demoNotice && (
        <div className="finance-demo-banner">
          <div>
            <span className="finance-demo-dot" />
            <div>
              <strong>Demo financial data</strong>
              <p>
                Generated sample records are being used to demonstrate the
                dashboard. They are not real accounting figures.
              </p>
            </div>
          </div>
          <button onClick={removeDemoData}>Remove demo data</button>
        </div>
      )}

      <div className="finance-layout">
        <aside className="finance-menu">
          <div className="finance-menu-label">FINANCIAL MANAGEMENT</div>

          {SECTIONS.map((section) => (
            <button
              key={section.id}
              className={
                activeSection === section.id
                  ? "finance-menu-item active"
                  : "finance-menu-item"
              }
              onClick={() => setActiveSection(section.id)}
            >
              <span>{section.label}</span>
              {activeSection === section.id && <i />}
            </button>
          ))}

          <div className="finance-menu-footer">
            <span className="finance-status-dot" />
            Local database connected
          </div>
        </aside>

        <main className="finance-content">
          {loading ? (
            <div className="finance-loading">
              <div className="finance-spinner" />
              Loading financial data...
            </div>
          ) : activeSection === "overview" ? (
            <>
              <div className="finance-section-heading">
                <div>
                  <span className="finance-kicker">FINANCIAL OVERVIEW</span>
                  <h2>Performance overview</h2>
                  <p>
                    Your financial position for {selectedPeriod}.
                  </p>
                </div>

                <button
                  className="finance-primary-button"
                  onClick={() => openCreateModal("expenses")}
                >
                  + Add expense
                </button>
              </div>

              <div className="finance-kpis">
                <Kpi
                  label="Total revenue"
                  value={money(revenue)}
                  detail={`${periodSales.length} recorded sales`}
                  icon="↗"
                  index={0}
                />
                <Kpi
                  label="Total expenses"
                  value={money(totalExpenses)}
                  detail="Registered operating costs"
                  icon="↘"
                  index={1}
                />
                <Kpi
                  label="Operating profit"
                  value={money(profit)}
                  detail="Revenue minus registered costs"
                  icon="◈"
                  negative={profit < 0}
                  index={2}
                />
                <Kpi
                  label="Profit margin"
                  value={`${margin.toFixed(1)}%`}
                  detail="Operating profit / revenue"
                  icon="%"
                  negative={margin < 0}
                  index={3}
                />
              </div>

              {/* REVENUE VS COSTS CHART */}
              <section className="finance-panel finance-chart-panel">
                <div className="finance-panel-heading">
                  <div>
                    <span className="finance-kicker">FINANCIAL EVOLUTION</span>
                    <h3>Revenue vs expenses</h3>
                    <p>Daily comparison throughout the selected month.</p>
                  </div>
                  <span className="finance-chart-period">{selectedPeriod}</span>
                </div>

                <div className="finance-chart-legend">
                  <span><i className="legend-revenue" /> Revenue</span>
                  <span><i className="legend-costs" /> Expenses</span>
                </div>

                <div className="finance-line-chart">
                  <svg
                    viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                    role="img"
                    aria-label="Daily revenue and expenses chart"
                    preserveAspectRatio="none"
                  >
                    {[0, 1, 2, 3, 4].map((line) => {
                      const y =
                        chartPadding +
                        (line / 4) * (chartHeight - chartPadding * 2);

                      return (
                        <g key={line}>
                          <line
                            x1={chartPadding}
                            y1={y}
                            x2={chartWidth - chartPadding}
                            y2={y}
                            className="chart-grid-line"
                          />
                        </g>
                      );
                    })}

                    <path
                      d={makeChartPath("revenue")}
                      className="chart-line-revenue"
                    />
                    <path
                      d={makeChartPath("costs")}
                      className="chart-line-costs"
                    />
                  </svg>
                </div>

                <div className="finance-chart-axis">
                  <span>01</span>
                  <span>08</span>
                  <span>15</span>
                  <span>22</span>
                  <span>{monthDays()}</span>
                </div>

                <div className="finance-chart-totals">
                  <div>
                    <span>Monthly revenue</span>
                    <strong>{money(revenue)}</strong>
                  </div>
                  <div>
                    <span>Monthly expenses</span>
                    <strong>{money(totalExpenses)}</strong>
                  </div>
                  <div>
                    <span>Operating result</span>
                    <strong className={profit < 0 ? "negative-value" : "positive-value"}>
                      {money(profit)}
                    </strong>
                  </div>
                </div>
              </section>

              {/* CATEGORY PIE + INVOICES */}
              <div className="finance-main-grid">
                <section className="finance-panel">
                  <div className="finance-panel-heading">
                    <div>
                      <span className="finance-kicker">COST STRUCTURE</span>
                      <h3>Expenses by category</h3>
                    </div>
                    <span className="finance-panel-period">
                      {selectedPeriod}
                    </span>
                  </div>

                  {categoryBreakdown.length > 0 ? (
                    <div className="finance-pie-layout">
                      <div
                        className="finance-pie"
                        style={{ background: pieGradient }}
                      >
                        <div className="finance-pie-center">
                          <strong>{money(pieTotal)}</strong>
                          <span>Total costs</span>
                        </div>
                      </div>

                      <div className="finance-pie-legend">
                        {categoryBreakdown.map((item, index) => (
                          <div className="finance-pie-legend-item" key={item.label}>
                            <span
                              className="finance-pie-dot"
                              style={{
                                background: PIE_COLORS[index % PIE_COLORS.length],
                              }}
                            />
                            <span className="finance-pie-name">{item.label}</span>
                            <strong>{money(item.amount)}</strong>
                            <small>
                              {pieTotal > 0
                                ? `${((item.amount / pieTotal) * 100).toFixed(0)}%`
                                : "0%"}
                            </small>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <Empty text="No costs registered for this period." />
                  )}

                  <div className="finance-breakdown-total">
                    <span>Total operating costs</span>
                    <strong>{money(totalExpenses)}</strong>
                  </div>
                </section>

                <section className="finance-panel">
                  <div className="finance-panel-heading">
                    <div>
                      <span className="finance-kicker">PAYABLES</span>
                      <h3>Pending invoices</h3>
                    </div>
                    <button
                      className="finance-text-button"
                      onClick={() => setActiveSection("invoices")}
                    >
                      View all →
                    </button>
                  </div>

                  <div className="finance-invoice-summary">
                    <strong>{money(pendingInvoiceTotal)}</strong>
                    <span>Outstanding invoice amount</span>
                  </div>

                  <div className="finance-invoice-list">
                    {pendingInvoices.slice(0, 4).map((invoice) => (
                      <div className="finance-invoice-row" key={invoice.id}>
                        <div>
                          <strong>{invoice.supplier || "Supplier"}</strong>
                          <span>Due {invoice.dueDate || "Date not set"}</span>
                        </div>
                        <div className="finance-invoice-right">
                          <strong>{money(recordCost(invoice))}</strong>
                          <Status value={getEffectiveInvoiceStatus(invoice)} />
                        </div>
                      </div>
                    ))}

                    {pendingInvoices.length === 0 && (
                      <Empty text="No pending invoices for this period." />
                    )}
                  </div>
                </section>
              </div>

              {/* VENUE PROFITABILITY */}
              <section className="finance-panel finance-venue-panel">
                <div className="finance-panel-heading">
                  <div>
                    <span className="finance-kicker">VENUE PERFORMANCE</span>
                    <h3>Profitability by venue</h3>
                    <p>Revenue compared with registered operating costs.</p>
                  </div>
                </div>

                <div className="finance-venue-bars">
                  {venueProfitability.map((venue, index) => (
                    <div className="finance-venue-bar-row" key={venue.venue}>
                      <div className="finance-venue-bar-title">
                        <strong>{venue.venue}</strong>
                        <span className={venue.profit < 0 ? "negative-value" : "positive-value"}>
                          {money(venue.profit)}
                        </span>
                      </div>

                      <div className="finance-comparison-track">
                        <div
                          className="finance-comparison-revenue"
                          style={{
                            width: `${(venue.revenue / maxVenueValue) * 100}%`,
                            animationDelay: `${index * 70}ms`,
                          }}
                        />
                        <div
                          className="finance-comparison-costs"
                          style={{
                            width: `${(venue.costs / maxVenueValue) * 100}%`,
                            animationDelay: `${index * 70}ms`,
                          }}
                        />
                      </div>

                      <div className="finance-venue-bar-details">
                        <span>Revenue: {money(venue.revenue)}</span>
                        <span>Costs: {money(venue.costs)}</span>
                        <span>Margin: {venue.margin.toFixed(1)}%</span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="finance-chart-legend finance-venue-legend">
                  <span><i className="legend-revenue" /> Revenue</span>
                  <span><i className="legend-costs" /> Expenses</span>
                </div>
              </section>

              {/* BUDGET + ACTIVITY */}
              <div className="finance-main-grid">
                <section className="finance-panel">
                  <div className="finance-panel-heading">
                    <div>
                      <span className="finance-kicker">BUDGET CONTROL</span>
                      <h3>Budget vs actual</h3>
                    </div>
                    <button
                      className="finance-text-button"
                      onClick={() => setActiveSection("budgets")}
                    >
                      Manage →
                    </button>
                  </div>

                  {budgetRows.length > 0 ? (
                    <div className="finance-budget-list">
                      {budgetRows.map((row) => {
                        const percentage =
                          row.budget > 0
                            ? (row.actual / row.budget) * 100
                            : 0;

                        return (
                          <div className="finance-budget-row" key={row.category}>
                            <div className="finance-breakdown-top">
                              <strong>{row.category}</strong>
                              <span>
                                {money(row.actual)} / {money(row.budget)}
                              </span>
                            </div>

                            <div className="finance-bar-track">
                              <div
                                className={
                                  percentage > 100
                                    ? "finance-bar-fill over"
                                    : "finance-bar-fill"
                                }
                                style={{
                                  width: `${Math.min(percentage, 100)}%`,
                                }}
                              />
                            </div>

                            <small>
                              {row.budget > 0
                                ? `${percentage.toFixed(0)}% of budget used`
                                : "No budget defined"}
                            </small>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <Empty text="No budgets registered for this period." />
                  )}
                </section>

                <section className="finance-panel">
                  <div className="finance-panel-heading">
                    <div>
                      <span className="finance-kicker">RECENT ACTIVITY</span>
                      <h3>Latest costs</h3>
                    </div>
                  </div>

                  <div className="finance-activity-list">
                    {recentActivity.map((record) => (
                      <div
                        className="finance-activity-row"
                        key={`${record.store}-${record.id}`}
                      >
                        <div className="finance-activity-icon">
                          {record.type === "Expense"
                            ? "€"
                            : record.type === "Staff"
                              ? "U"
                              : record.type === "Event"
                                ? "✦"
                                : record.type === "Purchase"
                                  ? "P"
                                  : "!"}
                        </div>

                        <div className="finance-activity-info">
                          <strong>
                            {record.concept ||
                              record.eventName ||
                              record.product ||
                              record.employee ||
                              record.type}
                          </strong>
                          <span>
                            {record.venue} · {record.date}
                          </span>
                        </div>

                        <strong>{money(recordCost(record))}</strong>
                      </div>
                    ))}

                    {recentActivity.length === 0 && (
                      <Empty text="No costs registered yet." />
                    )}
                  </div>
                </section>
              </div>

              <div className="finance-disclaimer">
                <span>ⓘ</span>
                Financial estimates are based on recorded sales and costs.
                Invoices are tracked separately and are not added again to
                expenses. These figures do not yet include VAT, taxes,
                depreciation or other accounting adjustments.
              </div>
            </>
          ) : currentStore ? (
            <>
              <div className="finance-section-heading">
                <div>
                  <span className="finance-kicker">FINANCIAL MANAGEMENT</span>
                  <h2>{STORE_LABELS[currentStore]}</h2>
                  <p>
                    {SECTIONS.find((item) => item.id === currentStore)?.description}
                  </p>
                </div>

                <button
                  className="finance-primary-button"
                  onClick={() => openCreateModal(currentStore)}
                >
                  + Add {STORE_LABELS[currentStore].toLowerCase().replace(/s$/, "")}
                </button>
              </div>

              <section className="finance-panel finance-record-panel">
                <div className="finance-record-summary">
                  <div>
                    <span>RECORDS</span>
                    <strong>{visibleRecords.length}</strong>
                  </div>

                  {currentStore !== "budgets" && (
                    <div>
                      <span>TOTAL AMOUNT</span>
                      <strong>
                        {money(
                          visibleRecords.reduce(
                            (sum, record) => sum + recordCost(record),
                            0
                          )
                        )}
                      </strong>
                    </div>
                  )}
                </div>

                <div className="finance-table-wrap">
                  <table className="finance-table">
                    <thead>
                      <tr>
                        <th>Date / Period</th>
                        <th>Venue</th>
                        <th>Description</th>
                        <th>Category / Supplier</th>
                        <th>Amount</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>

                    <tbody>
                      {visibleRecords.map((record) => (
                        <tr key={record.id}>
                          <td>
                            {record.date ||
                              record.period ||
                              record.dueDate ||
                              "—"}
                          </td>
                          <td>{record.venue}</td>
                          <td>
                            <strong>
                              {record.concept ||
                                record.eventName ||
                                record.product ||
                                record.invoiceNumber ||
                                record.employee ||
                                "—"}
                            </strong>
                            {record.isDemo && (
                              <small className="finance-demo-label">DEMO</small>
                            )}
                            {record.supplier && (
                              <small className="finance-cell-subtitle">
                                {record.supplier}
                              </small>
                            )}
                          </td>
                          <td>
                            {record.category ||
                              record.role ||
                              record.reason ||
                              record.supplier ||
                              "—"}
                          </td>
                          <td>
                            <strong>{money(recordCost(record))}</strong>
                          </td>
                          <td>
                            {record.status ? (
                              <Status
                                value={
                                  currentStore === "invoices"
                                    ? getEffectiveInvoiceStatus(record)
                                    : record.status
                                }
                              />
                            ) : (
                              "—"
                            )}
                          </td>
                          <td>
                            <div className="finance-actions">
                              <button
                                title="Edit"
                                onClick={() =>
                                  openEditModal(currentStore, record)
                                }
                              >
                                Edit
                              </button>
                              <button
                                className="delete"
                                title="Delete"
                                onClick={() =>
                                  deleteRecord(currentStore, record.id)
                                }
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  {visibleRecords.length === 0 && (
                    <Empty text="No records found for the selected period and venue." />
                  )}
                </div>
              </section>
            </>
          ) : null}
        </main>
      </div>

      {/* MODAL */}
      {modalOpen && currentStore && (
        <div
          className="finance-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setModalOpen(false);
            }
          }}
        >
          <form className="finance-modal" onSubmit={saveRecord}>
            <div className="finance-modal-header">
              <div>
                <span className="finance-kicker">FINANCIAL MANAGEMENT</span>
                <h2>
                  {editingRecord ? "Edit record" : TITLES[currentStore]}
                </h2>
              </div>

              <button
                type="button"
                className="finance-modal-close"
                onClick={() => setModalOpen(false)}
              >
                ×
              </button>
            </div>

            <div className="finance-form-grid">
              <label className="finance-field full">
                <span>Venue</span>
                <select
                  value={formData.venue || VENUES[0]}
                  onChange={(event) =>
                    updateField("venue", event.target.value)
                  }
                >
                  {VENUES.map((venue) => (
                    <option key={venue}>{venue}</option>
                  ))}
                </select>
              </label>

              {FIELDS[currentStore].map((field) => (
                <label
                  className={`finance-field ${
                    ["concept", "notes", "reason"].includes(field.name)
                      ? "full"
                      : ""
                  }`}
                  key={field.name}
                >
                  <span>{field.label}</span>

                  {field.options ? (
                    <select
                      required={field.required}
                      value={
                        formData[field.name] ||
                        (field.name === "status"
                          ? currentStore === "invoices"
                            ? "Pending"
                            : "Paid"
                          : "")
                      }
                      onChange={(event) =>
                        updateField(field.name, event.target.value)
                      }
                    >
                      <option value="">Select...</option>
                      {field.options.map((option) => (
                        <option key={option}>{option}</option>
                      ))}
                    </select>
                  ) : field.type === "date" ? (
                    <input
                      type="date"
                      required={field.required}
                      value={formData[field.name] || ""}
                      onChange={(event) =>
                        updateField(field.name, event.target.value)
                      }
                    />
                  ) : (
                    <input
                      type={field.type || "text"}
                      required={field.required}
                      min={field.type === "number" ? "0" : undefined}
                      step={field.type === "number" ? "0.01" : undefined}
                      value={formData[field.name] || ""}
                      onChange={(event) =>
                        updateField(field.name, event.target.value)
                      }
                    />
                  )}
                </label>
              ))}
            </div>

            <div className="finance-modal-footer">
              <button
                type="button"
                className="finance-secondary-button"
                onClick={() => setModalOpen(false)}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="finance-primary-button"
                disabled={saving}
              >
                {saving
                  ? "Saving..."
                  : editingRecord
                    ? "Save changes"
                    : "Save record"}
              </button>
            </div>
          </form>
        </div>
      )}

      <style jsx>{`
        .finance-page {
          padding: 38px 42px 55px;
          color: var(--text-primary);
          animation: financeFadeIn 450ms ease both;
        }

        .finance-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          gap: 25px;
          margin-bottom: 32px;
        }

        .finance-eyebrow,
        .finance-kicker,
        .finance-menu-label {
          color: var(--gold);
          font-size: 9px;
          font-weight: 700;
          letter-spacing: 0.16em;
        }

        .finance-header h1 {
          margin: 10px 0 7px;
          font-family: Georgia, serif;
          font-size: clamp(29px, 3vw, 39px);
          font-weight: 500;
          letter-spacing: -0.035em;
        }

        .finance-header p,
        .finance-section-heading p,
        .finance-panel-heading p {
          margin: 0;
          color: var(--text-secondary);
          font-size: 12px;
        }

        .finance-header-controls {
          display: flex;
          gap: 10px;
        }

        .finance-header-controls select,
        .finance-header-controls input {
          min-height: 39px;
          padding: 0 12px;
          border: 1px solid var(--border);
          border-radius: 9px;
          background: var(--surface);
          color: var(--text-primary);
          font: inherit;
          font-size: 11px;
          outline: none;
        }

        .finance-demo-banner {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          margin-bottom: 18px;
          padding: 14px 17px;
          border: 1px solid var(--border-gold);
          border-radius: 11px;
          background: var(--gold-soft);
          animation: financeSlideIn 400ms ease both;
        }

        .finance-demo-banner > div {
          display: flex;
          align-items: flex-start;
          gap: 11px;
        }

        .finance-demo-dot {
          width: 8px;
          height: 8px;
          flex: 0 0 auto;
          margin-top: 4px;
          border-radius: 50%;
          background: var(--gold);
          box-shadow: 0 0 10px var(--gold-glow);
        }

        .finance-demo-banner strong {
          color: var(--text-primary);
          font-size: 10px;
        }

        .finance-demo-banner p {
          margin: 4px 0 0;
          color: var(--text-secondary);
          font-size: 9px;
          line-height: 1.5;
        }

        .finance-demo-banner button {
          padding: 7px 10px;
          border: 1px solid var(--border-gold);
          border-radius: 7px;
          background: transparent;
          color: var(--gold);
          font-size: 9px;
          cursor: pointer;
          white-space: nowrap;
        }

        .finance-layout {
          display: grid;
          grid-template-columns: 190px minmax(0, 1fr);
          gap: 22px;
          align-items: start;
        }

        .finance-menu {
          position: sticky;
          top: 24px;
          padding: 17px 10px 13px;
          border: 1px solid var(--border);
          border-radius: 14px;
          background: var(--background-secondary);
        }

        .finance-menu-label {
          padding: 4px 9px 14px;
          font-size: 8px;
        }

        .finance-menu-item {
          width: 100%;
          min-height: 39px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          padding: 0 10px;
          border: 0;
          border-radius: 8px;
          background: transparent;
          color: var(--text-secondary);
          text-align: left;
          font: inherit;
          font-size: 11px;
          cursor: pointer;
          transition: 180ms ease;
        }

        .finance-menu-item:hover {
          background: var(--surface-hover);
          color: var(--text-primary);
        }

        .finance-menu-item.active {
          background: var(--gold-soft);
          color: var(--gold-light);
        }

        .finance-menu-item i {
          width: 5px;
          height: 5px;
          border-radius: 50%;
          background: var(--gold);
          box-shadow: 0 0 8px var(--gold-glow);
        }

        .finance-menu-footer {
          display: flex;
          align-items: center;
          gap: 7px;
          margin: 17px 5px 0;
          padding: 13px 4px 2px;
          border-top: 1px solid var(--border);
          color: var(--text-muted);
          font-size: 8px;
        }

        .finance-status-dot {
          width: 6px;
          height: 6px;
          flex: 0 0 auto;
          border-radius: 50%;
          background: var(--success);
        }

        .finance-content {
          min-width: 0;
          display: flex;
          flex-direction: column;
          gap: 19px;
        }

        .finance-section-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 15px;
          margin-bottom: 2px;
        }

        .finance-section-heading h2 {
          margin: 7px 0 6px;
          font-family: Georgia, serif;
          font-size: 25px;
          font-weight: 500;
        }

        .finance-primary-button,
        .finance-secondary-button {
          min-height: 39px;
          padding: 0 16px;
          border: 1px solid var(--border-gold);
          border-radius: 9px;
          background: var(--gold);
          color: #17130b;
          font-size: 10px;
          font-weight: 700;
          cursor: pointer;
          transition: 180ms ease;
          white-space: nowrap;
        }

        .finance-primary-button:hover {
          transform: translateY(-1px);
          box-shadow: 0 5px 17px var(--gold-glow);
        }

        .finance-primary-button:disabled {
          opacity: 0.55;
          cursor: wait;
        }

        .finance-secondary-button {
          border-color: var(--border);
          background: var(--surface);
          color: var(--text-secondary);
        }

        .finance-kpis {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 12px;
        }

        .finance-kpi {
          min-width: 0;
          position: relative;
          padding: 19px 18px 17px;
          border: 1px solid var(--border);
          border-radius: 13px;
          background: var(--background-secondary);
          overflow: hidden;
          transition: border-color 200ms ease, transform 200ms ease;
          animation: financeCardIn 500ms ease both;
        }

        .finance-kpi:hover {
          border-color: var(--border-gold);
          transform: translateY(-3px);
        }

        .finance-kpi-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
        }

        .finance-kpi-label {
          color: var(--text-secondary);
          font-size: 10px;
        }

        .finance-kpi-icon {
          width: 27px;
          height: 27px;
          display: grid;
          place-items: center;
          border: 1px solid var(--border);
          border-radius: 8px;
          color: var(--gold);
          font-family: Georgia, serif;
          font-size: 15px;
        }

        .finance-kpi-value {
          display: block;
          margin: 17px 0 7px;
          font-family: Georgia, serif;
          font-size: clamp(20px, 2vw, 28px);
          font-weight: 500;
          letter-spacing: -0.04em;
          overflow-wrap: anywhere;
        }

        .finance-kpi-detail {
          color: var(--text-muted);
          font-size: 9px;
        }

        .finance-main-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 14px;
        }

        .finance-panel {
          min-width: 0;
          padding: 20px;
          border: 1px solid var(--border);
          border-radius: 13px;
          background: var(--background-secondary);
          animation: financeCardIn 500ms ease both;
        }

        .finance-panel-heading {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 12px;
          margin-bottom: 21px;
        }

        .finance-panel-heading h3 {
          margin: 6px 0 0;
          font-family: Georgia, serif;
          font-size: 18px;
          font-weight: 500;
        }

        .finance-panel-heading p {
          margin-top: 5px;
          font-size: 10px;
        }

        .finance-panel-period,
        .finance-chart-period {
          color: var(--text-muted);
          font-size: 9px;
        }

        /* CHART */
        .finance-chart-panel {
          padding-bottom: 16px;
        }

        .finance-chart-legend {
          display: flex;
          gap: 17px;
          margin: -7px 0 13px;
        }

        .finance-chart-legend span {
          display: flex;
          align-items: center;
          gap: 6px;
          color: var(--text-secondary);
          font-size: 9px;
        }

        .finance-chart-legend i {
          width: 17px;
          height: 3px;
          display: inline-block;
          border-radius: 4px;
        }

        .legend-revenue {
          background: var(--gold);
        }

        .legend-costs {
          background: #8195a2;
        }

        .finance-line-chart {
          width: 100%;
          height: 220px;
        }

        .finance-line-chart svg {
          width: 100%;
          height: 100%;
          overflow: visible;
        }

        .chart-grid-line {
          stroke: var(--border);
          stroke-width: 1;
          stroke-dasharray: 3 5;
        }

        .chart-line-revenue,
        .chart-line-costs {
          fill: none;
          stroke-width: 3;
          stroke-linecap: round;
          stroke-linejoin: round;
          stroke-dasharray: 1800;
          stroke-dashoffset: 1800;
          animation: financeDrawLine 1.6s ease forwards;
        }

        .chart-line-revenue {
          stroke: var(--gold);
        }

        .chart-line-costs {
          stroke: #8195a2;
          animation-delay: 180ms;
        }

        .finance-chart-axis {
          display: flex;
          justify-content: space-between;
          padding: 0 2%;
          color: var(--text-muted);
          font-size: 8px;
        }

        .finance-chart-totals {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 12px;
          margin-top: 18px;
          padding-top: 15px;
          border-top: 1px solid var(--border);
        }

        .finance-chart-totals div {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .finance-chart-totals span {
          color: var(--text-muted);
          font-size: 8px;
        }

        .finance-chart-totals strong {
          font-family: Georgia, serif;
          font-size: 16px;
          font-weight: 500;
        }

        /* PIE */
        .finance-pie-layout {
          display: grid;
          grid-template-columns: minmax(115px, 0.8fr) minmax(0, 1.2fr);
          align-items: center;
          gap: 20px;
        }

        .finance-pie {
          width: min(100%, 175px);
          aspect-ratio: 1;
          display: grid;
          place-items: center;
          margin: auto;
          border-radius: 50%;
          animation: financePieIn 800ms ease both;
          box-shadow: 0 0 25px rgba(0, 0, 0, 0.1);
        }

        .finance-pie-center {
          width: 62%;
          height: 62%;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          border-radius: 50%;
          background: var(--background-secondary);
        }

        .finance-pie-center strong {
          max-width: 100%;
          font-family: Georgia, serif;
          font-size: clamp(13px, 1.4vw, 19px);
          font-weight: 500;
          overflow-wrap: anywhere;
        }

        .finance-pie-center span {
          margin-top: 4px;
          color: var(--text-muted);
          font-size: 8px;
        }

        .finance-pie-legend {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .finance-pie-legend-item {
          display: grid;
          grid-template-columns: 8px minmax(0, 1fr) auto auto;
          align-items: center;
          gap: 7px;
          font-size: 9px;
        }

        .finance-pie-dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
        }

        .finance-pie-name {
          color: var(--text-secondary);
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .finance-pie-legend-item strong {
          color: var(--text-primary);
          font-size: 9px;
          font-weight: 600;
        }

        .finance-pie-legend-item small {
          color: var(--text-muted);
          font-size: 8px;
        }

        .finance-breakdown-total {
          display: flex;
          justify-content: space-between;
          margin-top: 22px;
          padding-top: 14px;
          border-top: 1px solid var(--border);
          font-size: 10px;
        }

        /* INVOICES */
        .finance-invoice-summary {
          display: flex;
          flex-direction: column;
          gap: 5px;
          padding: 13px 15px;
          border: 1px solid var(--border-gold);
          border-radius: 10px;
          background: var(--gold-soft);
        }

        .finance-invoice-summary strong {
          font-family: Georgia, serif;
          font-size: 25px;
          font-weight: 500;
        }

        .finance-invoice-summary span {
          color: var(--text-secondary);
          font-size: 9px;
        }

        .finance-invoice-list,
        .finance-activity-list {
          display: flex;
          flex-direction: column;
        }

        .finance-invoice-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
          padding: 12px 0;
          border-bottom: 1px solid var(--border);
        }

        .finance-invoice-row:last-child {
          border-bottom: 0;
        }

        .finance-invoice-row > div:first-child,
        .finance-invoice-right {
          display: flex;
          flex-direction: column;
          gap: 5px;
        }

        .finance-invoice-row strong {
          font-size: 10px;
        }

        .finance-invoice-row span {
          color: var(--text-muted);
          font-size: 9px;
        }

        .finance-invoice-right {
          align-items: flex-end;
        }

        .finance-status {
          width: fit-content;
          padding: 4px 7px;
          border: 1px solid var(--border);
          border-radius: 5px;
          color: var(--text-secondary);
          font-size: 8px;
          white-space: nowrap;
        }

        .finance-status.paid {
          border-color: rgba(75, 160, 115, 0.3);
          color: var(--success);
        }

        .finance-status.overdue {
          border-color: rgba(195, 106, 83, 0.35);
          color: #d28b78;
        }

        .finance-status.pending {
          border-color: var(--border-gold);
          color: var(--gold);
        }

        .finance-text-button {
          padding: 4px 0;
          border: 0;
          background: transparent;
          color: var(--gold);
          font-size: 10px;
          cursor: pointer;
        }

        /* VENUE COMPARISON */
        .finance-venue-panel {
          padding-bottom: 20px;
        }

        .finance-venue-bars {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }

        .finance-venue-bar-title {
          display: flex;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 8px;
          font-size: 10px;
        }

        .finance-venue-bar-title strong {
          color: var(--text-primary);
        }

        .finance-comparison-track {
          position: relative;
          height: 10px;
          border-radius: 10px;
          background: var(--surface-elevated);
          overflow: hidden;
        }

        .finance-comparison-revenue,
        .finance-comparison-costs {
          position: absolute;
          top: 0;
          left: 0;
          height: 50%;
          border-radius: 10px;
          animation: financeBarIn 850ms ease both;
        }

        .finance-comparison-revenue {
          top: 0;
          background: var(--gold);
        }

        .finance-comparison-costs {
          top: 5px;
          height: 5px;
          background: #8195a2;
        }

        .finance-venue-bar-details {
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
          margin-top: 7px;
          color: var(--text-muted);
          font-size: 8px;
        }

        .finance-venue-legend {
          margin: 19px 0 0;
          padding-top: 13px;
          border-top: 1px solid var(--border);
        }

        /* BUDGET */
        .finance-budget-list {
          display: flex;
          flex-direction: column;
          gap: 18px;
        }

        .finance-breakdown-top {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          margin-bottom: 8px;
          color: var(--text-secondary);
          font-size: 10px;
        }

        .finance-breakdown-top strong {
          color: var(--text-primary);
          font-size: 10px;
          font-weight: 600;
        }

        .finance-bar-track {
          height: 5px;
          border-radius: 10px;
          background: var(--surface-elevated);
          overflow: hidden;
        }

        .finance-bar-fill {
          height: 100%;
          border-radius: inherit;
          background: var(--gold-gradient);
          transition: width 650ms cubic-bezier(.2,.8,.2,1);
        }

        .finance-bar-fill.over {
          background: #c36a53;
        }

        .finance-budget-row small {
          display: block;
          margin-top: 6px;
          color: var(--text-muted);
          font-size: 8px;
        }

        /* ACTIVITY */
        .finance-activity-row {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 10px 0;
          border-bottom: 1px solid var(--border);
        }

        .finance-activity-row:last-child {
          border-bottom: 0;
        }

        .finance-activity-icon {
          width: 30px;
          height: 30px;
          flex: 0 0 auto;
          display: grid;
          place-items: center;
          border: 1px solid var(--border);
          border-radius: 9px;
          color: var(--gold);
          font-family: Georgia, serif;
          font-size: 12px;
        }

        .finance-activity-info {
          min-width: 0;
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .finance-activity-info strong {
          overflow: hidden;
          color: var(--text-primary);
          font-size: 9px;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .finance-activity-info span {
          color: var(--text-muted);
          font-size: 8px;
        }

        .finance-activity-row > strong {
          color: var(--text-primary);
          font-size: 9px;
        }

        .finance-disclaimer {
          display: flex;
          align-items: flex-start;
          gap: 9px;
          padding: 12px 14px;
          border: 1px solid var(--border);
          border-radius: 9px;
          color: var(--text-muted);
          font-size: 9px;
          line-height: 1.6;
        }

        .finance-disclaimer span {
          color: var(--gold);
        }

        /* TABLES */
        .finance-record-panel {
          padding: 0;
          overflow: hidden;
        }

        .finance-record-summary {
          display: flex;
          gap: 40px;
          padding: 19px 20px;
          border-bottom: 1px solid var(--border);
        }

        .finance-record-summary div {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .finance-record-summary span {
          color: var(--text-muted);
          font-size: 8px;
          letter-spacing: 0.1em;
        }

        .finance-record-summary strong {
          font-family: Georgia, serif;
          font-size: 21px;
          font-weight: 500;
        }

        .finance-table-wrap {
          width: 100%;
          overflow-x: auto;
        }

        .finance-table {
          width: 100%;
          border-collapse: collapse;
          text-align: left;
          white-space: nowrap;
        }

        .finance-table th {
          padding: 11px 12px;
          border-bottom: 1px solid var(--border);
          color: var(--text-muted);
          font-size: 8px;
          font-weight: 700;
          letter-spacing: 0.09em;
          text-transform: uppercase;
        }

        .finance-table td {
          padding: 14px 12px;
          border-bottom: 1px solid var(--border);
          color: var(--text-secondary);
          font-size: 10px;
        }

        .finance-table tbody tr:last-child td {
          border-bottom: 0;
        }

        .finance-table tbody tr {
          transition: background 160ms ease;
        }

        .finance-table tbody tr:hover {
          background: var(--surface-hover);
        }

        .finance-table td strong {
          color: var(--text-primary);
          font-weight: 600;
        }

        .finance-record-panel .finance-table {
          min-width: 760px;
        }

        .finance-cell-subtitle {
          display: block;
          margin-top: 4px;
          color: var(--text-muted);
          font-size: 8px;
        }

        .finance-demo-label {
          display: inline-block;
          margin-left: 7px;
          color: var(--gold);
          font-size: 7px;
          letter-spacing: 0.08em;
        }

        .positive-value {
          color: var(--success) !important;
        }

        .negative-value {
          color: #d28b78 !important;
        }

        .finance-actions {
          display: flex;
          gap: 7px;
        }

        .finance-actions button {
          padding: 5px 7px;
          border: 1px solid var(--border);
          border-radius: 5px;
          background: var(--surface);
          color: var(--text-secondary);
          font-size: 8px;
          cursor: pointer;
        }

        .finance-actions button:hover {
          border-color: var(--border-gold);
          color: var(--gold);
        }

        .finance-actions button.delete:hover {
          border-color: rgba(195, 106, 83, 0.5);
          color: #d28b78;
        }

        .finance-empty {
          padding: 24px 12px;
          color: var(--text-muted);
          text-align: center;
          font-size: 10px;
        }

        .finance-loading {
          min-height: 300px;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
          color: var(--text-secondary);
          font-size: 11px;
        }

        .finance-spinner {
          width: 19px;
          height: 19px;
          border: 2px solid var(--border);
          border-top-color: var(--gold);
          border-radius: 50%;
          animation: financeSpin 700ms linear infinite;
        }

        .finance-alert {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 15px;
          padding: 12px 15px;
          border: 1px solid rgba(195, 106, 83, 0.4);
          border-radius: 8px;
          color: #d28b78;
          font-size: 10px;
        }

        .finance-alert button {
          border: 0;
          background: transparent;
          color: inherit;
          font-size: 17px;
          cursor: pointer;
        }

        /* MODAL */
        .finance-modal-overlay {
          position: fixed;
          z-index: 300;
          inset: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
          background: rgba(0, 0, 0, 0.68);
          backdrop-filter: blur(7px);
          animation: financeFadeIn 180ms ease both;
        }

        .finance-modal {
          width: min(570px, 100%);
          max-height: 90vh;
          overflow-y: auto;
          padding: 25px;
          border: 1px solid var(--border-gold);
          border-radius: 15px;
          background: var(--background-secondary);
          box-shadow: var(--shadow-md);
          animation: financeModalIn 220ms ease both;
        }

        .finance-modal-header {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 22px;
        }

        .finance-modal-header h2 {
          margin: 7px 0 0;
          font-family: Georgia, serif;
          font-size: 24px;
          font-weight: 500;
        }

        .finance-modal-close {
          width: 31px;
          height: 31px;
          border: 1px solid var(--border);
          border-radius: 8px;
          background: var(--surface);
          color: var(--text-secondary);
          font-size: 20px;
          cursor: pointer;
        }

        .finance-form-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 14px;
        }

        .finance-field {
          min-width: 0;
          display: flex;
          flex-direction: column;
          gap: 7px;
        }

        .finance-field.full {
          grid-column: 1 / -1;
        }

        .finance-field > span {
          color: var(--text-secondary);
          font-size: 9px;
          font-weight: 600;
        }

        .finance-field input,
        .finance-field select {
          width: 100%;
          min-height: 39px;
          padding: 0 11px;
          border: 1px solid var(--border);
          border-radius: 8px;
          background: var(--surface);
          color: var(--text-primary);
          font: inherit;
          font-size: 10px;
          outline: none;
        }

        .finance-field input:focus,
        .finance-field select:focus {
          border-color: var(--border-gold);
        }

        .finance-modal-footer {
          display: flex;
          justify-content: flex-end;
          gap: 9px;
          margin-top: 24px;
          padding-top: 17px;
          border-top: 1px solid var(--border);
        }

        @keyframes financeFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @keyframes financeSlideIn {
          from { opacity: 0; transform: translateY(-5px); }
          to { opacity: 1; transform: translateY(0); }
        }

        @keyframes financeCardIn {
          from { opacity: 0; transform: translateY(9px); }
          to { opacity: 1; transform: translateY(0); }
        }

        @keyframes financeModalIn {
          from { opacity: 0; transform: translateY(9px) scale(0.99); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }

        @keyframes financeSpin {
          to { transform: rotate(360deg); }
        }

        @keyframes financePieIn {
          from { opacity: 0; transform: scale(0.85) rotate(-20deg); }
          to { opacity: 1; transform: scale(1) rotate(0); }
        }

        @keyframes financeDrawLine {
          to { stroke-dashoffset: 0; }
        }

        @keyframes financeBarIn {
          from { width: 0; }
        }

        @media (max-width: 1100px) {
          .finance-page {
            padding: 28px 24px 45px;
          }

          .finance-layout {
            grid-template-columns: 165px minmax(0, 1fr);
            gap: 14px;
          }

          .finance-kpis {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 760px) {
          .finance-page {
            padding: 22px 15px 35px;
          }

          .finance-header {
            align-items: flex-start;
            flex-direction: column;
          }

          .finance-header-controls {
            width: 100%;
          }

          .finance-header-controls select,
          .finance-header-controls input {
            flex: 1;
            min-width: 0;
          }

          .finance-layout {
            grid-template-columns: minmax(0, 1fr);
          }

          .finance-menu {
            position: static;
            display: flex;
            gap: 5px;
            overflow-x: auto;
            padding: 10px;
          }

          .finance-menu-label,
          .finance-menu-footer {
            display: none;
          }

          .finance-menu-item {
            width: auto;
            min-width: max-content;
            min-height: 34px;
          }

          .finance-main-grid {
            grid-template-columns: minmax(0, 1fr);
          }

          .finance-section-heading {
            align-items: flex-start;
          }

          .finance-section-heading h2 {
            font-size: 22px;
          }
        }

        @media (max-width: 520px) {
          .finance-demo-banner {
            align-items: flex-start;
            flex-direction: column;
          }

          .finance-kpis {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 8px;
          }

          .finance-kpi {
            padding: 13px;
          }

          .finance-kpi-value {
            font-size: 20px;
          }

          .finance-kpi-detail {
            font-size: 8px;
          }

          .finance-panel {
            padding: 15px;
          }

          .finance-section-heading {
            flex-direction: column;
          }

          .finance-pie-layout {
            grid-template-columns: minmax(0, 1fr);
          }

          .finance-pie {
            width: 155px;
          }

          .finance-chart-totals {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .finance-form-grid {
            grid-template-columns: minmax(0, 1fr);
          }

          .finance-field.full {
            grid-column: auto;
          }

          .finance-modal {
            padding: 19px;
          }

          .finance-venue-bar-details {
            gap: 7px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .finance-page,
          .finance-page *,
          .finance-modal-overlay,
          .finance-modal-overlay * {
            animation: none !important;
            transition: none !important;
          }
        }
      `}</style>
    </div>
  );
}

/* =====================================================
   SMALL COMPONENTS
===================================================== */

function Kpi({
  label,
  value,
  detail,
  icon,
  negative = false,
  index = 0,
}: {
  label: string;
  value: string;
  detail: string;
  icon: string;
  negative?: boolean;
  index?: number;
}) {
  return (
    <div
      className="finance-kpi"
      style={{ animationDelay: `${index * 75}ms` }}
    >
      <div className="finance-kpi-top">
        <span className="finance-kpi-label">{label}</span>
        <span className="finance-kpi-icon">{icon}</span>
      </div>

      <strong
        className={`finance-kpi-value ${
          negative ? "negative-value" : ""
        }`}
      >
        {value}
      </strong>

      <span className="finance-kpi-detail">{detail}</span>
    </div>
  );
}

function Status({ value }: { value: string }) {
  const normalized = value.toLowerCase();

  return (
    <span className={`finance-status ${normalized}`}>
      {value}
    </span>
  );
}

function Empty({ text }: { text: string }) {
  return <div className="finance-empty">{text}</div>;
}
