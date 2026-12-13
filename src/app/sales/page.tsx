
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  getAll,
  putOne,
  removeOne,
  replaceAll,
} from "@/lib/nexusDB";

type Tier = "Bronze" | "Silver" | "Gold" | "VIP";

type Customer = {
  id: number;
  name: string;
  email: string;
  phone: string;
  venue: string;
  visits: number;
  points: number;
  tier: Tier;
  status: "Active" | "Inactive";
  birthDate: string;
  registeredAt: string;
  lastVisit: string;
  favoriteMusic: string;
  preferredArea: string;
  eventsAttended: number;
  totalSpend: number;
  marketingConsent: boolean;
};

type Sale = {
  id: number;
  venue: string;
  category: string;
  concept: string;
  date: string;
  quantity: number;
  unitPrice: number;
  total: number;
  paymentMethod: string;
  customerId: number | null;
  customerName: string;
};

const venues = [
  "LA FLACA",
  "TROPIC",
  "AURA",
  "NEXT LEVEL",
  "FOREST",
  "GOOD",
];

const categories = ["Drinks", "Tickets", "VIP Tables", "Food", "Other"];
const paymentMethods = ["Card", "Cash", "Online", "Other"];

const monthlyTargets = [
  { venue: "LA FLACA", target: 22000, count: 400 },
  { venue: "TROPIC", target: 28000, count: 450 },
  { venue: "AURA", target: 25000, count: 420 },
  { venue: "NEXT LEVEL", target: 42000, count: 430 },
  { venue: "FOREST", target: 38000, count: 400 },
  { venue: "GOOD", target: 30000, count: 430 },
];

const emptyForm = {
  venue: "AURA",
  category: "Drinks",
  concept: "",
  date: "",
  quantity: "1",
  unitPrice: "",
  paymentMethod: "Card",
  customerId: "",
};

function localDate() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getTier(points: number): Tier {
  if (points >= 1800) return "VIP";
  if (points >= 1100) return "Gold";
  if (points >= 550) return "Silver";
  return "Bronze";
}

function formatMoney(value: number) {
  return new Intl.NumberFormat("es-ES", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 2,
  }).format(value);
}

function formatDate(value: string) {
  if (!value) return "—";
  const parts = value.split("-");
  if (parts.length !== 3) return value;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function createRealisticSales(endDate: string): Sale[] {
  let seed = 20261125;

  function random() {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  }

  function randomInt(min: number, max: number) {
    return Math.floor(random() * (max - min + 1)) + min;
  }

  function roundMoney(value: number) {
    return Math.round(value * 100) / 100;
  }

  const end = new Date(`${endDate}T12:00:00`);
  const allSales: Sale[] = [];

  monthlyTargets.forEach((target, venueIndex) => {
    const rawSales: Sale[] = [];

    for (let i = 0; i < target.count; i++) {
      const probability = random();

      let category = "Drinks";
      let concept = "Drinks order";
      let quantity = randomInt(1, 3);
      let unitPrice = randomInt(9, 15);

      const isPremiumVenue =
        target.venue === "NEXT LEVEL" || target.venue === "FOREST";

      if (probability < (isPremiumVenue ? 0.20 : 0.09)) {
        category = "VIP Tables";
        concept = [
          "VIP Table - Standard",
          "VIP Table - Premium",
          "Bottle Service Package",
          "Premium Table Reservation",
        ][randomInt(0, 3)];
        quantity = 1;
        unitPrice = randomInt(220, 550);
      } else if (probability < 0.37) {
        category = "Tickets";
        concept = [
          "General Admission",
          "Advance Ticket",
          "VIP Admission",
          "Weekend Entry",
        ][randomInt(0, 3)];
        quantity = randomInt(1, 4);
        unitPrice = randomInt(14, 24);
      } else if (probability < 0.87) {
        category = "Drinks";
        concept = [
          "Drinks order",
          "Cocktail order",
          "Premium Drinks Package",
          "Bottle Service",
          "Bar Consumption",
        ][randomInt(0, 4)];
        quantity = randomInt(1, 4);
        unitPrice = randomInt(8, 16);
      } else if (probability < 0.96) {
        category = "Food";
        concept = [
          "Food order",
          "Snacks package",
          "Late Night Food",
        ][randomInt(0, 2)];
        quantity = randomInt(1, 3);
        unitPrice = randomInt(8, 17);
      } else {
        category = "Other";
        concept = [
          "Coat Check",
          "Event Merchandise",
          "Special Service",
        ][randomInt(0, 2)];
        quantity = randomInt(1, 2);
        unitPrice = randomInt(5, 20);
      }

      const saleDate = new Date(end);
      saleDate.setDate(end.getDate() - randomInt(0, 29));

      const dateString = [
        saleDate.getFullYear(),
        String(saleDate.getMonth() + 1).padStart(2, "0"),
        String(saleDate.getDate()).padStart(2, "0"),
      ].join("-");

      rawSales.push({
        id: 100000 + venueIndex * 10000 + i,
        venue: target.venue,
        category,
        concept,
        date: dateString,
        quantity,
        unitPrice,
        total: quantity * unitPrice,
        paymentMethod: ["Card", "Card", "Cash", "Online"][randomInt(0, 3)],
        customerId: null,
        customerName: "Walk-in customer",
      });
    }

    const rawTotal = rawSales.reduce((sum, sale) => sum + sale.total, 0);
    const factor = target.target / rawTotal;

    const adjustedSales = rawSales.map((sale) => {
      const newUnitPrice = roundMoney(sale.unitPrice * factor);
      return {
        ...sale,
        unitPrice: newUnitPrice,
        total: roundMoney(newUnitPrice * sale.quantity),
      };
    });

    const adjustedTotal = adjustedSales.reduce(
      (sum, sale) => sum + sale.total,
      0
    );

    const difference = roundMoney(target.target - adjustedTotal);
    const lastSale = adjustedSales[adjustedSales.length - 1];

    if (lastSale) {
      lastSale.total = roundMoney(lastSale.total + difference);
      lastSale.unitPrice = roundMoney(lastSale.total / lastSale.quantity);
    }

    allSales.push(...adjustedSales);
  });

  return allSales.sort(
    (a, b) => b.date.localeCompare(a.date) || b.id - a.id
  );
}

export default function SalesPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [today, setToday] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({ ...emptyForm });

  const [search, setSearch] = useState("");
  const [venueFilter, setVenueFilter] = useState("All venues");
  const [categoryFilter, setCategoryFilter] = useState("All categories");
  const [paymentFilter, setPaymentFilter] = useState("All methods");

  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      try {
        const currentDate = localDate();
        setToday(currentDate);

        const [savedCustomers, savedSales] = await Promise.all([
          getAll<Customer>("customers"),
          getAll<Sale>("sales"),
        ]);

        let finalSales = savedSales;

        const isOldDemo =
          savedSales.length === 5 &&
          savedSales.every((sale) => [1, 2, 3, 4, 5].includes(sale.id));

        if (savedSales.length === 0 || isOldDemo) {
          finalSales = createRealisticSales(currentDate);
          await replaceAll<Sale>("sales", finalSales);
        }

        if (!cancelled) {
          setCustomers(savedCustomers);
          setSales(finalSales);
          setLoaded(true);
        }
      } catch (error) {
        console.error("Error loading NEXUS POS data:", error);
        if (!cancelled) {
          setLoadError(
            "No se han podido cargar los datos del POS. Comprueba la conexión con IndexedDB."
          );
          setLoaded(true);
        }
      }
    }

    loadData();

    return () => {
      cancelled = true;
    };
  }, []);

  const totalRevenue = useMemo(
    () => sales.reduce((sum, sale) => sum + sale.total, 0),
    [sales]
  );

  const transactions = sales.length;
  const averageTicket = transactions > 0 ? totalRevenue / transactions : 0;

  const todayRevenue = useMemo(
    () =>
      sales
        .filter((sale) => sale.date === today)
        .reduce((sum, sale) => sum + sale.total, 0),
    [sales, today]
  );

  const revenueByVenue = useMemo(
    () =>
      venues.map((venue) => {
        const venueSales = sales.filter((sale) => sale.venue === venue);
        const revenue = venueSales.reduce((sum, sale) => sum + sale.total, 0);
        const target =
          monthlyTargets.find((item) => item.venue === venue)?.target ?? 0;

        return {
          venue,
          revenue,
          transactions: venueSales.length,
          target,
          progress: target > 0 ? (revenue / target) * 100 : 0,
        };
      }),
    [sales]
  );

  const bestVenue = useMemo(
    () =>
      [...revenueByVenue].sort((a, b) => b.revenue - a.revenue)[0],
    [revenueByVenue]
  );

  const categorySummary = useMemo(
    () =>
      categories.map((category) => {
        const categorySales = sales.filter(
          (sale) => sale.category === category
        );
        return {
          category,
          revenue: categorySales.reduce((sum, sale) => sum + sale.total, 0),
          count: categorySales.length,
        };
      }),
    [sales]
  );

  const maxCategoryRevenue = Math.max(
    ...categorySummary.map((item) => item.revenue),
    1
  );

  const filteredSales = useMemo(() => {
    const searchText = search.toLowerCase().trim();

    return sales
      .filter((sale) => {
        const matchesSearch =
          sale.concept.toLowerCase().includes(searchText) ||
          sale.customerName.toLowerCase().includes(searchText) ||
          sale.venue.toLowerCase().includes(searchText) ||
          sale.id.toString().includes(searchText);

        const matchesVenue =
          venueFilter === "All venues" || sale.venue === venueFilter;
        const matchesCategory =
          categoryFilter === "All categories" ||
          sale.category === categoryFilter;
        const matchesPayment =
          paymentFilter === "All methods" ||
          sale.paymentMethod === paymentFilter;

        return (
          matchesSearch &&
          matchesVenue &&
          matchesCategory &&
          matchesPayment
        );
      })
      .sort(
        (a, b) => b.date.localeCompare(a.date) || b.id - a.id
      );
  }, [sales, search, venueFilter, categoryFilter, paymentFilter]);

  const filteredRevenue = useMemo(
    () => filteredSales.reduce((sum, sale) => sum + sale.total, 0),
    [filteredSales]
  );

  function openNewSaleForm() {
    setFormData({
      ...emptyForm,
      date: localDate(),
    });
    setShowForm(true);
  }

  function updateForm(field: string, value: string) {
    setFormData((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  async function createSale() {
    if (saving) return;

    const quantity = Number(formData.quantity);
    const unitPrice = Number(formData.unitPrice);

    if (!formData.concept.trim()) {
      alert("Introduce un concepto para la venta.");
      return;
    }

    if (!formData.date) {
      alert("Selecciona una fecha.");
      return;
    }

    if (
      !Number.isFinite(quantity) ||
      !Number.isFinite(unitPrice) ||
      quantity <= 0 ||
      unitPrice < 0
    ) {
      alert("Introduce una cantidad y un precio válidos.");
      return;
    }

    const total = Math.round(quantity * unitPrice * 100) / 100;

    const selectedCustomer = formData.customerId
      ? customers.find(
          (customer) => customer.id === Number(formData.customerId)
        )
      : undefined;

    if (formData.customerId && !selectedCustomer) {
      alert("No se ha encontrado el cliente seleccionado.");
      return;
    }

    const newSale: Sale = {
      id: Date.now(),
      venue: formData.venue,
      category: formData.category,
      concept: formData.concept.trim(),
      date: formData.date,
      quantity,
      unitPrice,
      total,
      paymentMethod: formData.paymentMethod,
      customerId: selectedCustomer?.id ?? null,
      customerName: selectedCustomer?.name ?? "Walk-in customer",
    };

    setSaving(true);

    try {
      let updatedCustomer: Customer | null = null;

      if (selectedCustomer) {
        const newSpend = (selectedCustomer.totalSpend || 0) + total;
        const newPoints =
          (selectedCustomer.points || 0) + Math.floor(total);

        updatedCustomer = {
          ...selectedCustomer,
          totalSpend: newSpend,
          points: newPoints,
          tier: getTier(newPoints),
        };
      }

      await putOne<Sale>("sales", newSale);

      if (updatedCustomer) {
        await putOne<Customer>("customers", updatedCustomer);
      }

      setSales((previous) =>
        [newSale, ...previous].sort(
          (a, b) => b.date.localeCompare(a.date) || b.id - a.id
        )
      );

      if (updatedCustomer) {
        setCustomers((previous) =>
          previous.map((customer) =>
            customer.id === updatedCustomer!.id
              ? updatedCustomer!
              : customer
          )
        );
      }

      setFormData({ ...emptyForm, date: localDate() });
      setShowForm(false);
    } catch (error) {
      console.error("Error saving NEXUS sale:", error);

      try {
        const [latestSales, latestCustomers] = await Promise.all([
          getAll<Sale>("sales"),
          getAll<Customer>("customers"),
        ]);
        setSales(latestSales);
        setCustomers(latestCustomers);
      } catch (reloadError) {
        console.error("Error reloading POS data:", reloadError);
      }

      alert(
        "No se ha podido completar el guardado. Se han actualizado los datos visibles para evitar mostrar información desincronizada."
      );
    } finally {
      setSaving(false);
    }
  }

  async function deleteSale(sale: Sale) {
    if (saving) return;

    const confirmed = window.confirm(
      `¿Quieres eliminar la venta "${sale.concept}"?`
    );

    if (!confirmed) return;

    setSaving(true);

    try {
      const associatedCustomer =
        sale.customerId !== null
          ? customers.find((customer) => customer.id === sale.customerId)
          : undefined;

      let updatedCustomer: Customer | null = null;

      if (associatedCustomer) {
        const newSpend = Math.max(
          0,
          (associatedCustomer.totalSpend || 0) - sale.total
        );

        const newPoints = Math.max(
          0,
          (associatedCustomer.points || 0) - Math.floor(sale.total)
        );

        updatedCustomer = {
          ...associatedCustomer,
          totalSpend: newSpend,
          points: newPoints,
          tier: getTier(newPoints),
        };
      }

      if (updatedCustomer) {
        await putOne<Customer>("customers", updatedCustomer);
      }

      await removeOne("sales", sale.id);

      setSales((previous) =>
        previous.filter((item) => item.id !== sale.id)
      );

      if (updatedCustomer) {
        setCustomers((previous) =>
          previous.map((customer) =>
            customer.id === updatedCustomer!.id
              ? updatedCustomer!
              : customer
          )
        );
      }
    } catch (error) {
      console.error("Error deleting NEXUS sale:", error);

      try {
        const [latestSales, latestCustomers] = await Promise.all([
          getAll<Sale>("sales"),
          getAll<Customer>("customers"),
        ]);
        setSales(latestSales);
        setCustomers(latestCustomers);
      } catch (reloadError) {
        console.error("Error reloading POS data:", reloadError);
      }

      alert(
        "No se ha podido completar la eliminación. Se han actualizado los datos visibles."
      );
    } finally {
      setSaving(false);
    }
  }

  const estimatedTotal =
    (Number(formData.quantity) || 0) *
    (Number(formData.unitPrice) || 0);

  if (!loaded) {
    return (
      <div className="sales-page sales-loading">
        <div className="loading-orbit" />
        <p>Loading NEXUS POS...</p>
        <style jsx>{`
          .sales-loading {
            min-height: 70vh;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 18px;
            color: var(--gold);
            letter-spacing: 2px;
            font-size: 12px;
          }
          .loading-orbit {
            width: 38px;
            height: 38px;
            border: 2px solid var(--border);
            border-top-color: var(--gold);
            border-radius: 50%;
            animation: spin 0.8s linear infinite;
          }
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  return (
    <div className="sales-page">
      <div className="sales-container">
        <div className="sales-topbar">
          <a href="/" className="back-link">
            <span>←</span> Dashboard
          </a>

          <div className="topbar-right">
            <span className="live-indicator">
              <i />
              POS SYSTEM
            </span>
            <button className="primary-button" onClick={openNewSaleForm}>
              <span className="button-plus">＋</span>
              Register sale
            </button>
          </div>
        </div>

        <header className="sales-header reveal">
          <div className="eyebrow">
            <span className="eyebrow-line" />
            NEXUS NIGHTLIFE MANAGEMENT SYSTEM
          </div>
          <div className="header-content">
            <div>
              <h1>POS <span>&</span> Sales</h1>
              <p>
                Revenue intelligence, transaction control and venue
                performance in one place.
              </p>
            </div>
            <div className="header-date">
              <span className="header-date-label">CURRENT DATE</span>
              <strong>{today ? formatDate(today) : "—"}</strong>
            </div>
          </div>
        </header>

        {loadError && (
          <div className="error-banner">
            <span>!</span>
            {loadError}
          </div>
        )}

        <section className="kpi-grid">
          <article className="kpi-card reveal" style={{ animationDelay: "0.04s" }}>
            <div className="kpi-top">
              <span className="kpi-label">Total revenue</span>
              <span className="kpi-icon">€</span>
            </div>
            <strong className="kpi-value">{formatMoney(totalRevenue)}</strong>
            <div className="kpi-foot">
              <span className="kpi-dot" />
              All recorded sales
            </div>
            <div className="kpi-decoration" />
          </article>

          <article className="kpi-card reveal" style={{ animationDelay: "0.10s" }}>
            <div className="kpi-top">
              <span className="kpi-label">Transactions</span>
              <span className="kpi-icon">↗</span>
            </div>
            <strong className="kpi-value">
              {transactions.toLocaleString("es-ES")}
            </strong>
            <div className="kpi-foot">
              <span className="kpi-dot" />
              Registered transactions
            </div>
            <div className="kpi-decoration" />
          </article>

          <article className="kpi-card reveal" style={{ animationDelay: "0.16s" }}>
            <div className="kpi-top">
              <span className="kpi-label">Average ticket</span>
              <span className="kpi-icon">◈</span>
            </div>
            <strong className="kpi-value">{formatMoney(averageTicket)}</strong>
            <div className="kpi-foot">
              <span className="kpi-dot" />
              Revenue per transaction
            </div>
            <div className="kpi-decoration" />
          </article>

          <article className="kpi-card highlight-card reveal" style={{ animationDelay: "0.22s" }}>
            <div className="kpi-top">
              <span className="kpi-label">Today's revenue</span>
              <span className="kpi-icon">✦</span>
            </div>
            <strong className="kpi-value">{formatMoney(todayRevenue)}</strong>
            <div className="kpi-foot">
              <span className="kpi-dot" />
              {today ? formatDate(today) : "Today's sales"}
            </div>
            <div className="kpi-decoration" />
          </article>
        </section>

        <section className="insight-strip reveal" style={{ animationDelay: "0.25s" }}>
          <div className="insight-mark">✦</div>
          <div className="insight-copy">
            <span className="insight-label">TOP PERFORMING VENUE</span>
            <strong>{bestVenue?.venue ?? "—"}</strong>
            <span className="insight-description">
              {bestVenue
                ? `${formatMoney(bestVenue.revenue)} in recorded revenue`
                : "No sales recorded yet"}
            </span>
          </div>
          <div className="insight-side">
            <span>NETWORK REVENUE</span>
            <strong>{formatMoney(totalRevenue)}</strong>
          </div>
        </section>

        <section className="section-block reveal" style={{ animationDelay: "0.30s" }}>
          <div className="section-heading">
            <div>
              <span className="section-kicker">NETWORK OVERVIEW</span>
              <h2>Revenue by venue</h2>
              <p>Compare sales performance across all six locations.</p>
            </div>
            <span className="section-meta">6 VENUES</span>
          </div>

          <div className="venue-grid">
            {revenueByVenue.map((item, index) => {
              const progress = Math.min(item.progress, 100);

              return (
                <article
                  className="venue-card"
                  key={item.venue}
                  style={{ animationDelay: `${0.05 * index}s` }}
                >
                  <div className="venue-card-top">
                    <span className="venue-index">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="venue-status">
                      <i />
                      TRACKED
                    </span>
                  </div>
                  <h3>{item.venue}</h3>
                  <strong className="venue-revenue">
                    {formatMoney(item.revenue)}
                  </strong>
                  <div className="venue-transactions">
                    {item.transactions.toLocaleString("es-ES")} transactions
                  </div>
                  <div className="progress-heading">
                    <span>Monthly target reference</span>
                    <strong>{Math.round(item.progress)}%</strong>
                  </div>
                  <div
                    className="progress-track"
                    role="progressbar"
                    aria-label={`${item.venue} target progress`}
                    aria-valuenow={Math.round(item.progress)}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <div
                      className="progress-fill"
                      style={{
                        width: `${progress}%`,
                        animationDelay: `${0.15 + index * 0.08}s`,
                      }}
                    />
                  </div>
                  <div className="target-caption">
                    Target: {formatMoney(item.target)}
                  </div>
                </article>
              );
            })}
          </div>
          <p className="target-disclaimer">
            * El porcentaje compara las ventas registradas con el objetivo
            mensual de referencia configurado para cada local.
          </p>
        </section>

        <section className="analytics-grid">
          <article className="section-block category-panel reveal" style={{ animationDelay: "0.35s" }}>
            <div className="section-heading compact-heading">
              <div>
                <span className="section-kicker">SALES MIX</span>
                <h2>Revenue by category</h2>
                <p>How revenue is distributed across products and services.</p>
              </div>
            </div>

            <div className="category-list">
              {categorySummary
                .sort((a, b) => b.revenue - a.revenue)
                .map((item, index) => (
                  <div className="category-row" key={item.category}>
                    <div className="category-info">
                      <span className={`category-symbol symbol-${item.category.toLowerCase().replace(" ", "-")}`}>
                        {["◈", "↗", "✦", "◇", "＋"][categories.indexOf(item.category)]}
                      </span>
                      <div>
                        <strong>{item.category}</strong>
                        <span>{item.count.toLocaleString("es-ES")} transactions</span>
                      </div>
                    </div>
                    <div className="category-numbers">
                      <strong>{formatMoney(item.revenue)}</strong>
                      <span>
                        {totalRevenue > 0
                          ? `${((item.revenue / totalRevenue) * 100).toFixed(1)}%`
                          : "0%"}
                      </span>
                    </div>
                    <div className="category-track">
                      <div
                        className="category-fill"
                        style={{
                          width: `${(item.revenue / maxCategoryRevenue) * 100}%`,
                          animationDelay: `${0.15 + index * 0.1}s`,
                        }}
                      />
                    </div>
                  </div>
                ))}
            </div>
          </article>

          <article className="section-block summary-panel reveal" style={{ animationDelay: "0.42s" }}>
            <div className="section-heading compact-heading">
              <div>
                <span className="section-kicker">TRANSACTION INSIGHT</span>
                <h2>Sales snapshot</h2>
                <p>A quick view of your POS activity.</p>
              </div>
            </div>

            <div className="snapshot-list">
              <div className="snapshot-item">
                <span className="snapshot-icon">▤</span>
                <div>
                  <span>Total transactions</span>
                  <strong>{transactions.toLocaleString("es-ES")}</strong>
                </div>
              </div>
              <div className="snapshot-item">
                <span className="snapshot-icon">€</span>
                <div>
                  <span>Average transaction</span>
                  <strong>{formatMoney(averageTicket)}</strong>
                </div>
              </div>
              <div className="snapshot-item">
                <span className="snapshot-icon">⌖</span>
                <div>
                  <span>Active venues</span>
                  <strong>
                    {revenueByVenue.filter((item) => item.transactions > 0).length}
                    <small> / 6</small>
                  </strong>
                </div>
              </div>
            </div>

            <div className="snapshot-note">
              <span className="snapshot-note-icon">✧</span>
              <p>
                Every sale associated with a CRM customer updates their
                spending total and loyalty points automatically.
              </p>
            </div>
          </article>
        </section>

        <section className="section-block transactions-panel reveal" style={{ animationDelay: "0.48s" }}>
          <div className="section-heading transactions-heading">
            <div>
              <span className="section-kicker">POS MANAGEMENT</span>
              <h2>Transactions</h2>
              <p>Search, review and manage all recorded sales.</p>
            </div>
            <div className="results-pill">
              <strong>{filteredSales.length.toLocaleString("es-ES")}</strong>
              <span>RESULTS</span>
            </div>
          </div>

          <div className="filter-toolbar">
            <div className="search-wrap">
              <span>⌕</span>
              <input
                placeholder="Search concept, customer, venue or ID..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
              {search && (
                <button
                  className="clear-search"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                >
                  ×
                </button>
              )}
            </div>

            <select
              value={venueFilter}
              onChange={(event) => setVenueFilter(event.target.value)}
            >
              <option value="All venues">All venues</option>
              {venues.map((venue) => (
                <option key={venue} value={venue}>{venue}</option>
              ))}
            </select>

            <select
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
            >
              <option value="All categories">All categories</option>
              {categories.map((category) => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>

            <select
              value={paymentFilter}
              onChange={(event) => setPaymentFilter(event.target.value)}
            >
              <option value="All methods">All methods</option>
              {paymentMethods.map((method) => (
                <option key={method} value={method}>{method}</option>
              ))}
            </select>
          </div>

          <div className="table-summary">
            <span>
              Showing <strong>{filteredSales.length.toLocaleString("es-ES")}</strong> transactions
            </span>
            <span>
              Filtered revenue <strong>{formatMoney(filteredRevenue)}</strong>
            </span>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Transaction</th>
                  <th>Date</th>
                  <th>Venue</th>
                  <th>Concept</th>
                  <th>Category</th>
                  <th>Customer</th>
                  <th>Payment</th>
                  <th>Qty.</th>
                  <th>Total</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredSales.slice(0, 300).map((sale, index) => (
                  <tr
                    key={sale.id}
                    className="transaction-row"
                    style={{ animationDelay: `${Math.min(index * 0.012, 0.35)}s` }}
                  >
                    <td>
                      <span className="transaction-id">#{sale.id}</span>
                    </td>
                    <td>{formatDate(sale.date)}</td>
                    <td><span className="venue-tag">{sale.venue}</span></td>
                    <td className="concept-cell">{sale.concept}</td>
                    <td><span className="category-tag">{sale.category}</span></td>
                    <td>{sale.customerName}</td>
                    <td>{sale.paymentMethod}</td>
                    <td>{sale.quantity}</td>
                    <td className="amount-cell">{formatMoney(sale.total)}</td>
                    <td>
                      <button
                        className="delete-button"
                        disabled={saving}
                        onClick={() => deleteSale(sale)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}

                {filteredSales.length === 0 && (
                  <tr>
                    <td colSpan={10}>
                      <div className="empty-state">
                        <span>⌕</span>
                        <strong>No transactions found</strong>
                        <p>Try changing your filters or register a new sale.</p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {filteredSales.length > 300 && (
            <p className="table-limit">
              Se muestran las 300 transacciones más recientes del resultado.
              Ajusta los filtros para localizar ventas concretas.
            </p>
          )}
        </section>

        <footer className="sales-footer">
          <span>NEXUS NIGHTLIFE MANAGEMENT SYSTEM</span>
          <span>POS & SALES <i /> FINANCIAL OVERVIEW</span>
        </footer>
      </div>

      {showForm && (
        <div
          className="modal-overlay"
          onClick={(event) => {
            if (event.target === event.currentTarget && !saving) {
              setShowForm(false);
            }
          }}
        >
          <div className="sale-modal">
            <div className="modal-topline" />
            <div className="modal-header">
              <div>
                <span className="section-kicker">POS MANAGEMENT</span>
                <h2>Register new sale</h2>
                <p>Add a transaction to your venue records.</p>
              </div>
              <button
                className="modal-close"
                onClick={() => setShowForm(false)}
                disabled={saving}
                aria-label="Close modal"
              >
                ×
              </button>
            </div>

            <div className="modal-form">
              <label>
                <span>Venue <b>*</b></span>
                <select
                  value={formData.venue}
                  onChange={(event) => updateForm("venue", event.target.value)}
                >
                  {venues.map((venue) => (
                    <option key={venue} value={venue}>{venue}</option>
                  ))}
                </select>
              </label>

              <label>
                <span>Category <b>*</b></span>
                <select
                  value={formData.category}
                  onChange={(event) => updateForm("category", event.target.value)}
                >
                  {categories.map((category) => (
                    <option key={category} value={category}>{category}</option>
                  ))}
                </select>
              </label>

              <label className="full-field">
                <span>Concept <b>*</b></span>
                <input
                  placeholder="e.g. Premium bottle service"
                  value={formData.concept}
                  onChange={(event) => updateForm("concept", event.target.value)}
                />
              </label>

              <label>
                <span>Date <b>*</b></span>
                <input
                  type="date"
                  value={formData.date}
                  onChange={(event) => updateForm("date", event.target.value)}
                />
              </label>

              <label>
                <span>Payment method</span>
                <select
                  value={formData.paymentMethod}
                  onChange={(event) => updateForm("paymentMethod", event.target.value)}
                >
                  {paymentMethods.map((method) => (
                    <option key={method} value={method}>{method}</option>
                  ))}
                </select>
              </label>

              <label>
                <span>Quantity <b>*</b></span>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={formData.quantity}
                  onChange={(event) => updateForm("quantity", event.target.value)}
                />
              </label>

              <label>
                <span>Unit price (€) <b>*</b></span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                  value={formData.unitPrice}
                  onChange={(event) => updateForm("unitPrice", event.target.value)}
                />
              </label>

              <label className="full-field">
                <span>Associate CRM customer <small>OPTIONAL</small></span>
                <select
                  value={formData.customerId}
                  onChange={(event) => updateForm("customerId", event.target.value)}
                >
                  <option value="">Walk-in customer / No customer</option>
                  {customers.map((customer) => (
                    <option key={customer.id} value={customer.id}>
                      {customer.name} — {customer.venue}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="modal-total">
              <div>
                <span>ESTIMATED TOTAL</span>
                <small>{formData.quantity || 0} × {formatMoney(Number(formData.unitPrice) || 0)}</small>
              </div>
              <strong>{formatMoney(estimatedTotal)}</strong>
            </div>

            <div className="loyalty-explainer">
              <span>✧</span>
              <p>
                If you associate this sale with a CRM customer, their total
                spending and loyalty points will be updated automatically
                (1 point per euro spent).
              </p>
            </div>

            <div className="modal-actions">
              <button
                className="cancel-button"
                onClick={() => setShowForm(false)}
                disabled={saving}
              >
                Cancel
              </button>
              <button
                className="primary-button save-button"
                onClick={createSale}
                disabled={saving}
              >
                {saving ? "Saving..." : "Save transaction"}
                {!saving && <span>↗</span>}
              </button>
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        .sales-page {
          min-height: 100vh;
          width: 100%;
          padding: 30px clamp(18px, 3vw, 42px) 20px;
          color: var(--foreground);
          background:
            radial-gradient(ellipse at 85% 0%, var(--gold-soft), transparent 32%),
            var(--background);
          overflow: hidden;
        }

        .sales-container {
          width: 100%;
          max-width: 1600px;
          margin: 0 auto;
        }

        .sales-topbar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 18px;
          margin-bottom: 38px;
          animation: fadeDown 0.55s ease both;
        }

        .back-link {
          display: inline-flex;
          align-items: center;
          gap: 9px;
          color: var(--text-secondary);
          text-decoration: none;
          font-size: 12px;
          transition: color 0.2s ease, transform 0.2s ease;
        }

        .back-link:hover {
          color: var(--gold);
          transform: translateX(-3px);
        }

        .back-link span {
          color: var(--gold);
          font-size: 17px;
        }

        .topbar-right {
          display: flex;
          align-items: center;
          gap: 20px;
        }

        .live-indicator {
          display: flex;
          align-items: center;
          gap: 8px;
          color: var(--text-muted);
          font-size: 9px;
          letter-spacing: 1.5px;
          font-weight: 700;
        }

        .live-indicator i,
        .venue-status i {
          width: 6px;
          height: 6px;
          display: inline-block;
          border-radius: 50%;
          background: var(--success);
          box-shadow: 0 0 9px var(--success);
          animation: pulse 2s infinite;
        }

        .primary-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          border: 1px solid var(--gold);
          border-radius: 7px;
          padding: 12px 17px;
          color: var(--background);
          background: var(--gold);
          font-size: 11px;
          font-weight: 800;
          letter-spacing: 0.3px;
          cursor: pointer;
          transition: transform 0.25s ease, box-shadow 0.25s ease, background 0.25s ease;
        }

        .primary-button:hover:not(:disabled) {
          transform: translateY(-3px);
          box-shadow: 0 8px 25px var(--gold-soft);
          background: var(--gold-light);
        }

        .primary-button:disabled {
          opacity: 0.55;
          cursor: not-allowed;
        }

        .button-plus {
          font-size: 17px;
          line-height: 10px;
        }

        .sales-header {
          margin-bottom: 30px;
        }

        .eyebrow,
        .section-kicker {
          display: flex;
          align-items: center;
          gap: 10px;
          color: var(--gold);
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 2.5px;
        }

        .eyebrow-line {
          width: 25px;
          height: 1px;
          background: var(--gold);
        }

        .header-content {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          gap: 20px;
          margin-top: 12px;
        }

        .header-content h1 {
          margin: 0;
          font-size: clamp(34px, 4vw, 48px);
          font-weight: 750;
          letter-spacing: -2.5px;
          line-height: 1.08;
        }

        .header-content h1 span {
          color: var(--gold);
          font-weight: 400;
        }

        .header-content p {
          margin: 12px 0 0;
          color: var(--text-secondary);
          font-size: 13px;
          line-height: 1.6;
        }

        .header-date {
          min-width: 125px;
          padding: 13px 16px;
          border-left: 1px solid var(--border-gold);
          background: linear-gradient(90deg, var(--gold-soft), transparent);
        }

        .header-date-label {
          display: block;
          margin-bottom: 6px;
          color: var(--text-muted);
          font-size: 8px;
          letter-spacing: 1.6px;
        }

        .header-date strong {
          color: var(--gold-light);
          font-size: 16px;
          letter-spacing: 0.5px;
        }

        .error-banner {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 13px 16px;
          margin-bottom: 20px;
          border: 1px solid rgba(217, 121, 112, 0.35);
          border-radius: 8px;
          color: #d97970;
          background: rgba(217, 121, 112, 0.07);
          font-size: 12px;
        }

        .error-banner span {
          display: grid;
          place-items: center;
          width: 20px;
          height: 20px;
          border: 1px solid currentColor;
          border-radius: 50%;
          font-weight: 800;
        }

        .kpi-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 14px;
          margin-bottom: 17px;
        }

        .kpi-card {
          position: relative;
          isolation: isolate;
          overflow: hidden;
          min-width: 0;
          padding: 21px 21px 19px;
          border: 1px solid var(--border);
          border-radius: 11px;
          background: linear-gradient(145deg, var(--surface), var(--background-secondary));
          transition: transform 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease;
        }

        .kpi-card:hover {
          transform: translateY(-5px);
          border-color: var(--border-gold);
          box-shadow: 0 12px 35px rgba(0, 0, 0, 0.12);
        }

        .highlight-card {
          border-color: var(--border-gold);
          background: linear-gradient(140deg, var(--surface), var(--gold-soft));
        }

        .kpi-top {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
          margin-bottom: 17px;
        }

        .kpi-label {
          color: var(--text-secondary);
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 1.5px;
          text-transform: uppercase;
        }

        .kpi-icon {
          display: grid;
          place-items: center;
          width: 29px;
          height: 29px;
          border: 1px solid var(--border-gold);
          border-radius: 8px;
          color: var(--gold);
          background: var(--gold-soft);
          font-size: 15px;
        }

        .kpi-value {
          display: block;
          overflow-wrap: anywhere;
          color: var(--gold-light);
          font-size: clamp(21px, 2vw, 29px);
          font-weight: 750;
          letter-spacing: -1px;
          font-variant-numeric: tabular-nums;
        }

        .kpi-foot {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-top: 11px;
          color: var(--text-muted);
          font-size: 10px;
        }

        .kpi-dot {
          width: 5px;
          height: 5px;
          border-radius: 50%;
          background: var(--gold);
        }

        .kpi-decoration {
          position: absolute;
          z-index: -1;
          right: -30px;
          bottom: -60px;
          width: 125px;
          height: 125px;
          border: 1px solid var(--border-gold);
          border-radius: 50%;
          opacity: 0.35;
          transition: transform 0.5s ease;
        }

        .kpi-card:hover .kpi-decoration {
          transform: scale(1.35);
        }

        .insight-strip {
          display: flex;
          align-items: center;
          gap: 16px;
          padding: 16px 20px;
          margin-bottom: 30px;
          border: 1px solid var(--border-gold);
          border-radius: 10px;
          background: linear-gradient(100deg, var(--gold-soft), var(--surface) 55%);
        }

        .insight-mark {
          display: grid;
          place-items: center;
          width: 38px;
          height: 38px;
          flex: 0 0 38px;
          border: 1px solid var(--border-gold);
          border-radius: 10px;
          color: var(--gold);
          background: var(--surface);
          font-size: 18px;
          animation: slowFloat 4s ease-in-out infinite;
        }

        .insight-copy {
          display: flex;
          flex-direction: column;
          gap: 3px;
        }

        .insight-label {
          color: var(--text-muted);
          font-size: 8px;
          letter-spacing: 1.5px;
          font-weight: 800;
        }

        .insight-copy strong {
          color: var(--gold-light);
          font-size: 14px;
        }

        .insight-description {
          color: var(--text-secondary);
          font-size: 10px;
        }

        .insight-side {
          display: flex;
          flex-direction: column;
          gap: 4px;
          align-items: flex-end;
          margin-left: auto;
        }

        .insight-side span {
          color: var(--text-muted);
          font-size: 8px;
          letter-spacing: 1.4px;
        }

        .insight-side strong {
          color: var(--foreground);
          font-size: 15px;
        }

        .section-block {
          min-width: 0;
          padding: 23px;
          margin-bottom: 20px;
          border: 1px solid var(--border);
          border-radius: 12px;
          background: var(--surface);
          box-shadow: 0 8px 30px rgba(0, 0, 0, 0.035);
        }

        .section-heading {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          gap: 15px;
          margin-bottom: 22px;
        }

        .section-heading h2 {
          margin: 7px 0 5px;
          color: var(--foreground);
          font-size: 19px;
          font-weight: 700;
          letter-spacing: -0.5px;
        }

        .section-heading p {
          margin: 0;
          color: var(--text-muted);
          font-size: 11px;
          line-height: 1.5;
        }

        .section-meta {
          padding: 7px 10px;
          border: 1px solid var(--border);
          border-radius: 5px;
          color: var(--text-muted);
          font-size: 8px;
          letter-spacing: 1px;
        }

        .venue-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 12px;
        }

        .venue-card {
          min-width: 0;
          padding: 16px;
          border: 1px solid var(--border);
          border-radius: 9px;
          background: var(--background-secondary);
          animation: cardRise 0.55s ease both;
          transition: transform 0.25s ease, border-color 0.25s ease, background 0.25s ease;
        }

        .venue-card:hover {
          transform: translateY(-4px);
          border-color: var(--border-gold);
          background: var(--surface-hover);
        }

        .venue-card-top {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 13px;
        }

        .venue-index {
          color: var(--text-muted);
          font-size: 9px;
          letter-spacing: 1px;
        }

        .venue-status {
          display: flex;
          align-items: center;
          gap: 6px;
          color: var(--text-muted);
          font-size: 7px;
          letter-spacing: 1px;
        }

        .venue-status i {
          width: 5px;
          height: 5px;
        }

        .venue-card h3 {
          margin: 0 0 9px;
          color: var(--gold);
          font-size: 11px;
          letter-spacing: 1.2px;
        }

        .venue-revenue {
          display: block;
          color: var(--foreground);
          font-size: clamp(17px, 1.8vw, 22px);
          font-weight: 750;
          letter-spacing: -0.7px;
          overflow-wrap: anywhere;
        }

        .venue-transactions {
          margin-top: 5px;
          color: var(--text-muted);
          font-size: 9px;
        }

        .progress-heading {
          display: flex;
          justify-content: space-between;
          gap: 8px;
          margin-top: 19px;
          margin-bottom: 7px;
          color: var(--text-muted);
          font-size: 8px;
        }

        .progress-heading strong {
          color: var(--gold-light);
          font-size: 9px;
        }

        .progress-track,
        .category-track {
          height: 5px;
          overflow: hidden;
          border-radius: 10px;
          background: var(--border);
        }

        .progress-fill,
        .category-fill {
          height: 100%;
          border-radius: inherit;
          background: linear-gradient(90deg, var(--gold), var(--gold-light));
          box-shadow: 0 0 10px var(--gold-soft);
          animation: barGrow 1.1s cubic-bezier(.2,.7,.2,1) both;
        }

        .target-caption {
          margin-top: 7px;
          color: var(--text-muted);
          font-size: 8px;
        }

        .target-disclaimer {
          margin: 14px 0 0;
          color: var(--text-muted);
          font-size: 9px;
          line-height: 1.5;
        }

        .analytics-grid {
          display: grid;
          grid-template-columns: minmax(0, 1.35fr) minmax(280px, 0.85fr);
          gap: 18px;
          align-items: stretch;
        }

        .analytics-grid .section-block {
          margin-bottom: 20px;
        }

        .compact-heading {
          align-items: flex-start;
          margin-bottom: 24px;
        }

        .category-list {
          display: flex;
          flex-direction: column;
          gap: 21px;
        }

        .category-row {
          display: grid;
          grid-template-columns: minmax(130px, 1fr) minmax(100px, auto);
          gap: 10px 15px;
          align-items: center;
        }

        .category-info {
          display: flex;
          align-items: center;
          gap: 10px;
          min-width: 0;
        }

        .category-symbol {
          display: grid;
          place-items: center;
          width: 30px;
          height: 30px;
          flex: 0 0 30px;
          border: 1px solid var(--border-gold);
          border-radius: 8px;
          color: var(--gold);
          background: var(--gold-soft);
        }

        .category-info div {
          display: flex;
          flex-direction: column;
          gap: 3px;
          min-width: 0;
        }

        .category-info strong {
          color: var(--foreground);
          font-size: 11px;
        }

        .category-info span:not(.category-symbol) {
          color: var(--text-muted);
          font-size: 9px;
        }

        .category-numbers {
          display: flex;
          align-items: center;
          gap: 10px;
          justify-content: flex-end;
        }

        .category-numbers strong {
          color: var(--foreground);
          font-size: 11px;
        }

        .category-numbers span {
          min-width: 42px;
          color: var(--gold);
          font-size: 9px;
          text-align: right;
        }

        .category-track {
          grid-column: 1 / -1;
          height: 4px;
        }

        .snapshot-list {
          display: flex;
          flex-direction: column;
          gap: 0;
        }

        .snapshot-item {
          display: flex;
          align-items: center;
          gap: 13px;
          padding: 15px 0;
          border-bottom: 1px solid var(--border);
        }

        .snapshot-icon {
          display: grid;
          place-items: center;
          width: 34px;
          height: 34px;
          flex: 0 0 34px;
          border: 1px solid var(--border);
          border-radius: 9px;
          color: var(--gold);
          background: var(--background-secondary);
          font-size: 15px;
        }

        .snapshot-item div {
          display: flex;
          flex-direction: column;
          gap: 5px;
        }

        .snapshot-item div span {
          color: var(--text-muted);
          font-size: 9px;
        }

        .snapshot-item strong {
          color: var(--foreground);
          font-size: 16px;
        }

        .snapshot-item small {
          color: var(--text-muted);
          font-size: 10px;
        }

        .snapshot-note {
          display: flex;
          gap: 10px;
          padding: 12px;
          margin-top: 17px;
          border: 1px solid var(--border-gold);
          border-radius: 8px;
          background: var(--gold-soft);
        }

        .snapshot-note-icon {
          color: var(--gold);
          font-size: 16px;
        }

        .snapshot-note p {
          margin: 0;
          color: var(--text-secondary);
          font-size: 9px;
          line-height: 1.6;
        }

        .transactions-panel {
          padding-bottom: 12px;
        }

        .transactions-heading {
          align-items: center;
        }

        .results-pill {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 8px 11px;
          border: 1px solid var(--border-gold);
          border-radius: 6px;
          background: var(--gold-soft);
        }

        .results-pill strong {
          color: var(--gold-light);
          font-size: 13px;
        }

        .results-pill span {
          color: var(--text-muted);
          font-size: 7px;
          letter-spacing: 1px;
        }

        .filter-toolbar {
          display: grid;
          grid-template-columns: minmax(220px, 1fr) repeat(3, minmax(135px, 175px));
          gap: 9px;
          margin-bottom: 15px;
        }

        .search-wrap {
          display: flex;
          align-items: center;
          gap: 9px;
          min-width: 0;
          padding: 0 11px;
          border: 1px solid var(--border);
          border-radius: 7px;
          background: var(--background-secondary);
          transition: border-color 0.2s ease, box-shadow 0.2s ease;
        }

        .search-wrap:focus-within {
          border-color: var(--border-gold);
          box-shadow: 0 0 0 3px var(--gold-soft);
        }

        .search-wrap > span {
          color: var(--gold);
          font-size: 20px;
        }

        .search-wrap input {
          width: 100%;
          min-width: 0;
          padding: 11px 0;
          border: 0;
          outline: 0;
          color: var(--foreground);
          background: transparent;
          font: inherit;
          font-size: 10px;
        }

        .search-wrap input::placeholder {
          color: var(--text-muted);
        }

        .clear-search {
          border: 0;
          color: var(--text-muted);
          background: transparent;
          font-size: 18px;
          cursor: pointer;
        }

        .filter-toolbar select,
        .modal-form input,
        .modal-form select {
          width: 100%;
          min-width: 0;
          padding: 11px 10px;
          border: 1px solid var(--border);
          border-radius: 7px;
          outline: none;
          color: var(--foreground);
          background: var(--background-secondary);
          font: inherit;
          font-size: 10px;
          color-scheme: dark;
          transition: border-color 0.2s ease, box-shadow 0.2s ease;
        }

        :global([data-theme="light"]) .filter-toolbar select,
        :global([data-theme="light"]) .modal-form input,
        :global([data-theme="light"]) .modal-form select {
          color-scheme: light;
        }

        .filter-toolbar select:focus,
        .modal-form input:focus,
        .modal-form select:focus {
          border-color: var(--border-gold);
          box-shadow: 0 0 0 3px var(--gold-soft);
        }

        .table-summary {
          display: flex;
          justify-content: space-between;
          gap: 12px;
          padding: 10px 1px;
          color: var(--text-muted);
          font-size: 9px;
        }

        .table-summary strong {
          color: var(--gold-light);
          font-weight: 700;
        }

        .table-wrap {
          width: 100%;
          overflow-x: auto;
          border: 1px solid var(--border);
          border-radius: 8px;
        }

        table {
          width: 100%;
          min-width: 1050px;
          border-collapse: collapse;
          text-align: left;
        }

        thead {
          background: var(--background-secondary);
        }

        th {
          padding: 13px 12px;
          border-bottom: 1px solid var(--border);
          color: var(--text-muted);
          font-size: 8px;
          font-weight: 800;
          letter-spacing: 1px;
          text-transform: uppercase;
          white-space: nowrap;
        }

        td {
          padding: 12px;
          border-bottom: 1px solid var(--border);
          color: var(--text-secondary);
          font-size: 10px;
          white-space: nowrap;
        }

        tbody tr:last-child td {
          border-bottom: 0;
        }

        .transaction-row {
          animation: rowReveal 0.35s ease both;
          transition: background 0.2s ease;
        }

        .transaction-row:hover {
          background: var(--surface-hover);
        }

        .transaction-id {
          color: var(--text-muted);
          font-variant-numeric: tabular-nums;
        }

        .venue-tag {
          color: var(--gold);
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 0.4px;
        }

        .concept-cell {
          color: var(--foreground);
          font-weight: 600;
        }

        .category-tag {
          display: inline-block;
          padding: 5px 7px;
          border: 1px solid var(--border);
          border-radius: 4px;
          color: var(--text-secondary);
          background: var(--background-secondary);
          font-size: 8px;
        }

        .amount-cell {
          color: var(--gold-light);
          font-weight: 800;
          font-variant-numeric: tabular-nums;
        }

        .delete-button {
          padding: 6px 9px;
          border: 1px solid rgba(217, 121, 112, 0.3);
          border-radius: 5px;
          color: #d97970;
          background: transparent;
          font-size: 9px;
          cursor: pointer;
          transition: background 0.2s ease, border-color 0.2s ease;
        }

        .delete-button:hover:not(:disabled) {
          border-color: #d97970;
          background: rgba(217, 121, 112, 0.09);
        }

        .delete-button:disabled {
          opacity: 0.45;
          cursor: not-allowed;
        }

        .empty-state {
          display: flex;
          flex-direction: column;
          align-items: center;
          padding: 45px 15px;
          color: var(--text-muted);
          text-align: center;
        }

        .empty-state > span {
          color: var(--gold);
          font-size: 30px;
        }

        .empty-state strong {
          margin-top: 10px;
          color: var(--foreground);
          font-size: 13px;
        }

        .empty-state p {
          margin: 7px 0 0;
          font-size: 10px;
        }

        .table-limit {
          margin: 12px 0 0;
          color: var(--text-muted);
          font-size: 9px;
        }

        .sales-footer {
          display: flex;
          justify-content: space-between;
          gap: 15px;
          padding: 15px 2px 10px;
          color: var(--text-muted);
          font-size: 8px;
          letter-spacing: 1.3px;
        }

        .sales-footer span:last-child {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .sales-footer i {
          width: 4px;
          height: 4px;
          border-radius: 50%;
          background: var(--gold);
        }

        /* MODAL */

        .modal-overlay {
          position: fixed;
          z-index: 200;
          inset: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
          overflow-y: auto;
          background: rgba(0, 0, 0, 0.76);
          backdrop-filter: blur(8px);
          animation: overlayIn 0.22s ease both;
        }

        .sale-modal {
          position: relative;
          width: 100%;
          max-width: 610px;
          max-height: 92vh;
          overflow-y: auto;
          padding: 27px;
          border: 1px solid var(--border-gold);
          border-radius: 14px;
          color: var(--foreground);
          background: var(--surface);
          box-shadow: 0 25px 90px rgba(0, 0, 0, 0.4);
          animation: modalIn 0.38s cubic-bezier(.2,.8,.2,1) both;
        }

        .modal-topline {
          position: absolute;
          top: 0;
          left: 12%;
          width: 76%;
          height: 2px;
          background: linear-gradient(90deg, transparent, var(--gold), transparent);
        }

        .modal-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 15px;
          margin-bottom: 23px;
        }

        .modal-header h2 {
          margin: 8px 0 5px;
          font-size: 23px;
          letter-spacing: -0.7px;
        }

        .modal-header p {
          margin: 0;
          color: var(--text-muted);
          font-size: 10px;
        }

        .modal-close {
          display: grid;
          place-items: center;
          width: 32px;
          height: 32px;
          border: 1px solid var(--border);
          border-radius: 7px;
          color: var(--text-secondary);
          background: transparent;
          font-size: 20px;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .modal-close:hover {
          border-color: var(--border-gold);
          color: var(--gold);
          transform: rotate(90deg);
        }

        .modal-form {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 15px;
        }

        .modal-form label {
          display: flex;
          flex-direction: column;
          gap: 7px;
          min-width: 0;
        }

        .modal-form label > span {
          color: var(--text-secondary);
          font-size: 9px;
          font-weight: 700;
          letter-spacing: 0.5px;
        }

        .modal-form label > span b {
          color: var(--gold);
        }

        .modal-form label > span small {
          margin-left: 5px;
          color: var(--text-muted);
          font-size: 7px;
          letter-spacing: 1px;
        }

        .modal-form input,
        .modal-form select {
          padding: 12px;
          font-size: 11px;
        }

        .full-field {
          grid-column: 1 / -1;
        }

        .modal-total {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 15px;
          padding: 16px;
          margin-top: 21px;
          border: 1px solid var(--border-gold);
          border-radius: 9px;
          background: linear-gradient(100deg, var(--gold-soft), var(--background-secondary));
        }

        .modal-total div {
          display: flex;
          flex-direction: column;
          gap: 5px;
        }

        .modal-total div span {
          color: var(--text-secondary);
          font-size: 8px;
          font-weight: 800;
          letter-spacing: 1.5px;
        }

        .modal-total div small {
          color: var(--text-muted);
          font-size: 9px;
        }

        .modal-total > strong {
          color: var(--gold-light);
          font-size: 23px;
          font-variant-numeric: tabular-nums;
        }

        .loyalty-explainer {
          display: flex;
          align-items: flex-start;
          gap: 9px;
          margin-top: 13px;
        }

        .loyalty-explainer > span {
          color: var(--gold);
          font-size: 15px;
        }

        .loyalty-explainer p {
          margin: 0;
          color: var(--text-muted);
          font-size: 9px;
          line-height: 1.6;
        }

        .modal-actions {
          display: flex;
          justify-content: flex-end;
          gap: 9px;
          margin-top: 23px;
        }

        .cancel-button {
          padding: 11px 15px;
          border: 1px solid var(--border);
          border-radius: 7px;
          color: var(--text-secondary);
          background: transparent;
          font-size: 10px;
          cursor: pointer;
          transition: border-color 0.2s ease;
        }

        .cancel-button:hover {
          border-color: var(--border-gold);
        }

        .save-button {
          min-width: 165px;
        }

        .save-button span {
          font-size: 14px;
        }

        /* ANIMATIONS */

        .reveal {
          animation: fadeUp 0.65s cubic-bezier(.2,.7,.2,1) both;
        }

        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(18px); }
          to { opacity: 1; transform: translateY(0); }
        }

        @keyframes fadeDown {
          from { opacity: 0; transform: translateY(-10px); }
          to { opacity: 1; transform: translateY(0); }
        }

        @keyframes cardRise {
          from { opacity: 0; transform: translateY(15px) scale(0.985); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }

        @keyframes rowReveal {
          from { opacity: 0; transform: translateX(-7px); }
          to { opacity: 1; transform: translateX(0); }
        }

        @keyframes barGrow {
          from { width: 0; }
        }

        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.45; }
        }

        @keyframes slowFloat {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-4px); }
        }

        @keyframes overlayIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @keyframes modalIn {
          from { opacity: 0; transform: translateY(18px) scale(0.98); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }

        /* RESPONSIVE */

        @media (max-width: 1100px) {
          .kpi-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .filter-toolbar {
            grid-template-columns: repeat(3, minmax(0, 1fr));
          }

          .search-wrap {
            grid-column: 1 / -1;
          }

          .analytics-grid {
            grid-template-columns: 1fr;
          }
        }

        @media (max-width: 760px) {
          .sales-page {
            padding: 22px 15px 15px;
          }

          .sales-topbar {
            margin-bottom: 28px;
          }

          .live-indicator {
            display: none;
          }

          .header-content {
            align-items: flex-start;
          }

          .header-date {
            display: none;
          }

          .venue-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .section-block {
            padding: 17px;
          }

          .filter-toolbar {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .search-wrap {
            grid-column: 1 / -1;
          }

          .sales-footer {
            flex-direction: column;
          }
        }

        @media (max-width: 480px) {
          .sales-topbar {
            align-items: flex-start;
          }

          .topbar-right {
            gap: 0;
          }

          .primary-button {
            padding: 11px 12px;
            font-size: 9px;
          }

          .kpi-grid {
            gap: 9px;
          }

          .kpi-card {
            padding: 14px;
          }

          .kpi-label {
            font-size: 8px;
            letter-spacing: 1px;
          }

          .kpi-value {
            font-size: 20px;
          }

          .kpi-foot {
            font-size: 8px;
          }

          .insight-strip {
            padding: 13px;
          }

          .insight-side {
            display: none;
          }

          .venue-grid {
            grid-template-columns: 1fr;
          }

          .venue-card {
            padding: 15px;
          }

          .filter-toolbar {
            grid-template-columns: 1fr;
          }

          .search-wrap {
            grid-column: auto;
          }

          .transactions-heading {
            align-items: flex-start;
          }

          .results-pill {
            padding: 7px;
          }

          .category-row {
            grid-template-columns: minmax(0, 1fr) auto;
            gap: 9px;
          }

          .category-numbers {
            flex-direction: column;
            align-items: flex-end;
            gap: 3px;
          }

          .modal-overlay {
            align-items: flex-start;
            padding: 12px;
          }

          .sale-modal {
            padding: 20px 16px;
            margin: auto 0;
          }

          .modal-form {
            grid-template-columns: 1fr;
          }

          .full-field {
            grid-column: auto;
          }

          .modal-total > strong {
            font-size: 19px;
          }

          .modal-actions {
            flex-direction: column-reverse;
          }

          .modal-actions button {
            width: 100%;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          *,
          *::before,
          *::after {
            scroll-behavior: auto !important;
            animation-duration: 0.01ms !important;
            animation-iteration-count: 1 !important;
            transition-duration: 0.01ms !important;
          }
        }
      `}</style>
    </div>
  );
}
