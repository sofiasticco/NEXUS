
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { getAll } from "@/lib/nexusDB";

/* =========================================================
   TYPES
========================================================= */

type Customer = {
  id: number;
  name: string;
  email?: string;
  phone?: string;
  venue?: string;
  visits?: number;
  points?: number;
  tier?: "Bronze" | "Silver" | "Gold" | "VIP";
  status?: "Active" | "Inactive";
  totalSpend?: number;
  registeredAt?: string;
  lastVisit?: string;
};

type Sale = {
  id: number;
  venue: string;
  category?: string;
  concept?: string;
  date: string;
  quantity?: number;
  unitPrice?: number;
  total: number;
  paymentMethod?: string;
  customerId?: number | null;
  customerName?: string;
};

type NightEvent = {
  id: number;
  name: string;
  venue: string;
  date: string;
  time?: string;
  category?: string;
  capacity?: number;
  status: "Upcoming" | "Completed" | "Cancelled";
  attendeeIds?: number[];
};

type VenueData = {
  name: string;
  revenue: number;
  transactions: number;
  target: number;
};

/* =========================================================
   CONSTANTS
========================================================= */

const VENUES = [
  "LA FLACA",
  "TROPIC",
  "AURA",
  "NEXT LEVEL",
  "FOREST",
  "GOOD",
];

const VENUE_TARGETS: Record<string, number> = {
  "LA FLACA": 22000,
  TROPIC: 28000,
  AURA: 25000,
  "NEXT LEVEL": 42000,
  FOREST: 38000,
  GOOD: 30000,
};

const GROUP_TARGET = 185000;

const MONTHS = [
  "JAN", "FEB", "MAR", "APR",
  "MAY", "JUN", "JUL", "AUG",
  "SEP", "OCT", "NOV", "DEC",
];

/* =========================================================
   HELPERS
========================================================= */

function getLocalDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat("es-ES", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  }).format(value || 0);
}

function formatShortDate(value: string): string {
  if (!value) return "—";

  const parts = value.slice(0, 10).split("-");

  if (parts.length !== 3) return value;

  return `${parts[2]}/${parts[1]}`;
}

function getLastDays(
  numberOfDays: number,
  endDate: string
): string[] {
  if (!endDate) return [];

  const [year, month, day] = endDate.split("-").map(Number);

  if (!year || !month || !day) return [];

  const referenceDate = new Date(year, month - 1, day, 12);
  const days: string[] = [];

  for (let i = numberOfDays - 1; i >= 0; i--) {
    const date = new Date(referenceDate);
    date.setDate(referenceDate.getDate() - i);
    days.push(getLocalDate(date));
  }

  return days;
}

function getVenueInitials(venue: string): string {
  return venue
    .split(" ")
    .map((word) => word[0])
    .join("")
    .slice(0, 2);
}

function getEventDateParts(value: string) {
  const [year, month, day] = (value || "")
    .slice(0, 10)
    .split("-")
    .map(Number);

  return {
    day: day || 0,
    month: month || 0,
    year: year || 0,
    monthLabel: MONTHS[(month || 0) - 1] || "",
  };
}

/* =========================================================
   ANIMATED COUNTER
========================================================= */

function AnimatedCounter({
  value,
  enabled,
  currency = false,
}: {
  value: number;
  enabled: boolean;
  currency?: boolean;
}) {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    if (!enabled) {
      setDisplayValue(value);
      return;
    }

    let startTime: number | null = null;
    let animationFrame = 0;

    const duration = 1100;

    const animate = (timestamp: number) => {
      if (startTime === null) startTime = timestamp;

      const progress = Math.min(
        (timestamp - startTime) / duration,
        1
      );

      const eased = 1 - Math.pow(1 - progress, 4);

      setDisplayValue(value * eased);

      if (progress < 1) {
        animationFrame = requestAnimationFrame(animate);
      }
    };

    animationFrame = requestAnimationFrame(animate);

    return () => cancelAnimationFrame(animationFrame);
  }, [value, enabled]);

  if (currency) {
    return (
      <>
        {new Intl.NumberFormat("es-ES", {
          style: "currency",
          currency: "EUR",
          maximumFractionDigits: 0,
        }).format(displayValue)}
      </>
    );
  }

  return (
    <>
      {Math.round(displayValue).toLocaleString("es-ES")}
    </>
  );
}

/* =========================================================
   DASHBOARD
========================================================= */

export default function DashboardPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [events, setEvents] = useState<NightEvent[]>([]);

  const [today, setToday] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const [selectedVenue, setSelectedVenue] = useState("ALL");
  const [animationsReady, setAnimationsReady] = useState(false);

  /* =======================================================
     LOAD DATABASE
  ======================================================= */

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      try {
        const [
          customerData,
          salesData,
          eventData,
        ] = await Promise.all([
          getAll<Customer>("customers"),
          getAll<Sale>("sales"),
          getAll<NightEvent>("events"),
        ]);

        if (!active) return;

        setCustomers(customerData);
        setSales(salesData);
        setEvents(eventData);

        setToday(getLocalDate(new Date()));
        setLoadError(false);
      } catch (error) {
        console.error(
          "Error loading NEXUS dashboard:",
          error
        );

        if (active) {
          setLoadError(true);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadDashboard();

    return () => {
      active = false;
    };
  }, []);

  /* =======================================================
     ACTIVATE ANIMATIONS
  ======================================================= */

  useEffect(() => {
    if (loading) return;

    const frame = requestAnimationFrame(() => {
      setAnimationsReady(true);
    });

    return () => cancelAnimationFrame(frame);
  }, [loading]);

  /* =======================================================
     LAST 30 DAYS
  ======================================================= */

  const last30Days = useMemo(() => {
    if (!today) return [];

    const [year, month, day] = today.split("-").map(Number);

    const startDate = new Date(year, month - 1, day, 12);
    startDate.setDate(startDate.getDate() - 29);

    const start = getLocalDate(startDate);

    return sales.filter((sale) => {
      const saleDate = (sale.date || "").slice(0, 10);

      return saleDate >= start && saleDate <= today;
    });
  }, [sales, today]);

  const filteredSales = useMemo(() => {
    if (selectedVenue === "ALL") return last30Days;

    return last30Days.filter(
      (sale) => sale.venue === selectedVenue
    );
  }, [last30Days, selectedVenue]);

  /* =======================================================
     CUSTOMERS
  ======================================================= */

  const filteredCustomers = useMemo(() => {
    if (selectedVenue === "ALL") return customers;

    return customers.filter(
      (customer) => customer.venue === selectedVenue
    );
  }, [customers, selectedVenue]);

  const activeCustomers = filteredCustomers.filter(
    (customer) => customer.status === "Active"
  ).length;

  const vipCustomers = filteredCustomers.filter(
    (customer) => customer.tier === "VIP"
  ).length;

  /* =======================================================
     KPIS
  ======================================================= */

  const totalRevenue = useMemo(
    () =>
      filteredSales.reduce(
        (sum, sale) => sum + (Number(sale.total) || 0),
        0
      ),
    [filteredSales]
  );

  const totalTransactions = filteredSales.length;

  const averageTicket =
    totalTransactions > 0
      ? totalRevenue / totalTransactions
      : 0;

  const referenceTarget =
    selectedVenue === "ALL"
      ? GROUP_TARGET
      : VENUE_TARGETS[selectedVenue] || 0;

  const targetProgress =
    referenceTarget > 0
      ? (totalRevenue / referenceTarget) * 100
      : 0;

  const targetProgressBar = Math.min(targetProgress, 100);

  /* =======================================================
     DAILY REVENUE
  ======================================================= */

  const dailyRevenue = useMemo(() => {
    if (!today) return [];

    const days = getLastDays(7, today);

    return days.map((date) => {
      const revenue = filteredSales
        .filter(
          (sale) => (sale.date || "").slice(0, 10) === date
        )
        .reduce(
          (sum, sale) => sum + (Number(sale.total) || 0),
          0
        );

      return {
        date,
        label: formatShortDate(date),
        revenue,
      };
    });
  }, [filteredSales, today]);

  const maxDailyRevenue = Math.max(
    ...dailyRevenue.map((day) => day.revenue),
    1
  );

  /* =======================================================
     VENUE PERFORMANCE
     Always shows all six venues.
  ======================================================= */

  const venuePerformance: VenueData[] = useMemo(() => {
    return VENUES.map((venue) => {
      const venueSales = last30Days.filter(
        (sale) => sale.venue === venue
      );

      return {
        name: venue,
        revenue: venueSales.reduce(
          (sum, sale) => sum + (Number(sale.total) || 0),
          0
        ),
        transactions: venueSales.length,
        target: VENUE_TARGETS[venue] || 0,
      };
    }).sort((a, b) => b.revenue - a.revenue);
  }, [last30Days]);

  /* =======================================================
     EVENTS
  ======================================================= */

  const upcomingEvents = useMemo(() => {
    if (!today) return [];

    return events
      .filter((event) => {
        const isUpcoming =
          event.status === "Upcoming" &&
          (event.date || "").slice(0, 10) >= today;

        const matchesVenue =
          selectedVenue === "ALL" ||
          event.venue === selectedVenue;

        return isUpcoming && matchesVenue;
      })
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 4);
  }, [events, today, selectedVenue]);

  /* =======================================================
     RECENT SALES
  ======================================================= */

  const recentSales = useMemo(() => {
    return [...filteredSales]
      .sort((a, b) => {
        const dateComparison = b.date.localeCompare(a.date);

        if (dateComparison !== 0) return dateComparison;

        return b.id - a.id;
      })
      .slice(0, 6);
  }, [filteredSales]);

  /* =======================================================
     FORMATTED DATE
  ======================================================= */

  const formattedToday = today
    ? `${today.split("-")[2]}/${today.split("-")[1]}/${today.split("-")[0]}`
    : "—";

  /* =======================================================
     RENDER
  ======================================================= */

  return (
    <div className="nexus-dashboard">
      <style jsx>{`
        .nexus-dashboard {
          width: 100%;
          min-width: 0;
          max-width: 1800px;
          margin: 0 auto;
          padding: 31px 36px 45px;
          box-sizing: border-box;
          color: var(--foreground);
          animation: dashboardEnter 450ms ease both;
        }

        /* HEADER */

        .topbar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 20px;
          margin-bottom: 32px;
        }

        .breadcrumb {
          color: var(--text-muted);
          font-size: 10px;
          letter-spacing: 1.5px;
          text-transform: uppercase;
        }

        .page-heading {
          margin-top: 8px;
          font-size: 28px;
          font-weight: 600;
          letter-spacing: -0.8px;
        }

        .page-description {
          margin-top: 6px;
          color: var(--text-secondary);
          font-size: 12px;
        }

        .topbar-right {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .date-chip,
        .venue-select {
          min-height: 38px;
          padding: 10px 13px;
          border: 1px solid var(--border);
          border-radius: 8px;
          background: var(--surface);
          color: var(--text-secondary);
          font-size: 11px;
          white-space: nowrap;
          transition: border-color 200ms ease;
        }

        .venue-select {
          color: var(--foreground);
          outline: none;
          cursor: pointer;
        }

        .venue-select:hover,
        .venue-select:focus {
          border-color: var(--gold);
        }

        /* SECTION HEADINGS */

        .section-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          margin-bottom: 15px;
        }

        .section-title {
          font-size: 13px;
          font-weight: 600;
          letter-spacing: 0.2px;
        }

        .section-note {
          color: var(--text-muted);
          font-size: 10px;
        }

        /* KPI CARDS */

        .kpi-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 14px;
          margin-bottom: 27px;
        }

        .kpi-card {
          position: relative;
          min-width: 0;
          min-height: 130px;
          padding: 19px;
          overflow: hidden;
          box-sizing: border-box;
          border: 1px solid var(--border);
          border-radius: 12px;
          background: var(--surface);
          opacity: 0;
          animation: fadeUp 600ms cubic-bezier(.2,.8,.2,1) both;
          transition:
            transform 250ms ease,
            border-color 250ms ease,
            box-shadow 250ms ease;
        }

        .kpi-card::after {
          content: "";
          position: absolute;
          top: 0;
          left: -100%;
          width: 60%;
          height: 1px;
          background: linear-gradient(
            90deg,
            transparent,
            var(--gold-light),
            transparent
          );
          transition: left 650ms ease;
        }

        .kpi-card:hover::after {
          left: 120%;
        }

        .kpi-card:hover {
          transform: translateY(-4px);
          border-color: var(--border-gold);
          box-shadow: var(--shadow-md);
        }

        .kpi-card:nth-child(1) { animation-delay: 60ms; }
        .kpi-card:nth-child(2) { animation-delay: 130ms; }
        .kpi-card:nth-child(3) { animation-delay: 200ms; }
        .kpi-card:nth-child(4) { animation-delay: 270ms; }

        .kpi-top {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
        }

        .kpi-label {
          color: var(--text-secondary);
          font-size: 10px;
          letter-spacing: 0.7px;
          text-transform: uppercase;
        }

        .kpi-icon {
          display: flex;
          justify-content: center;
          align-items: center;
          flex-shrink: 0;
          width: 30px;
          height: 30px;
          border-radius: 8px;
          background: var(--gold-soft);
          color: var(--gold);
          font-size: 15px;
          transition: all 220ms ease;
        }

        .kpi-card:hover .kpi-icon {
          transform: rotate(-8deg) scale(1.08);
          background: var(--gold);
          color: #17140e;
        }

        .kpi-value {
          margin-top: 14px;
          font-size: 25px;
          font-weight: 600;
          letter-spacing: -0.8px;
          font-variant-numeric: tabular-nums;
        }

        .kpi-foot {
          margin-top: 5px;
          color: var(--text-muted);
          font-size: 10px;
        }

        /* DASHBOARD GRIDS */

        .dashboard-grid {
          display: grid;
          grid-template-columns: minmax(0, 1.55fr) minmax(280px, .85fr);
          gap: 16px;
          margin-bottom: 17px;
        }

        .lower-grid {
          display: grid;
          grid-template-columns: minmax(0, 1.25fr) minmax(280px, .75fr);
          gap: 16px;
        }

        .panel {
          min-width: 0;
          padding: 20px;
          box-sizing: border-box;
          border: 1px solid var(--border);
          border-radius: 12px;
          background: var(--surface);
          opacity: 0;
          animation: fadeUp 650ms cubic-bezier(.2,.8,.2,1) both;
          transition:
            border-color 250ms ease,
            box-shadow 250ms ease;
        }

        .dashboard-grid .panel:nth-child(1) {
          animation-delay: 180ms;
        }

        .dashboard-grid .panel:nth-child(2) {
          animation-delay: 260ms;
        }

        .lower-grid .panel:nth-child(1) {
          animation-delay: 330ms;
        }

        .lower-grid .panel:nth-child(2) {
          animation-delay: 410ms;
        }

        .panel:hover {
          border-color: var(--border-gold);
          box-shadow: var(--shadow-sm);
        }

        /* REVENUE CHART */

        .revenue-total {
          margin-top: 4px;
          font-size: 23px;
          font-weight: 600;
          letter-spacing: -0.6px;
        }

        .chart {
          display: flex;
          align-items: flex-end;
          gap: 13px;
          height: 190px;
          padding: 20px 2px 0;
        }

        .chart-column {
          display: flex;
          flex: 1;
          flex-direction: column;
          align-items: center;
          justify-content: flex-end;
          gap: 9px;
          min-width: 0;
          height: 100%;
        }

        .chart-bar-area {
          display: flex;
          align-items: flex-end;
          justify-content: center;
          width: 100%;
          height: 145px;
        }

        .chart-bar {
          width: min(37px, 72%);
          min-height: 3px;
          border-radius: 5px 5px 2px 2px;
          background: linear-gradient(
            180deg,
            var(--gold-light),
            var(--gold-dark)
          );
          transform-origin: bottom;
          transform: scaleY(0);
          transition: filter 250ms ease;
        }

        .chart-bar.visible {
          animation: barGrow 900ms cubic-bezier(.2,.8,.2,1) both;
        }

        .chart-column:nth-child(1) .chart-bar { animation-delay: 100ms; }
        .chart-column:nth-child(2) .chart-bar { animation-delay: 170ms; }
        .chart-column:nth-child(3) .chart-bar { animation-delay: 240ms; }
        .chart-column:nth-child(4) .chart-bar { animation-delay: 310ms; }
        .chart-column:nth-child(5) .chart-bar { animation-delay: 380ms; }
        .chart-column:nth-child(6) .chart-bar { animation-delay: 450ms; }
        .chart-column:nth-child(7) .chart-bar { animation-delay: 520ms; }

        .chart-bar:hover {
          filter: brightness(1.25);
        }

        .chart-label {
          color: var(--text-muted);
          font-size: 9px;
        }

        .chart-empty {
          display: flex;
          align-items: center;
          justify-content: center;
          height: 145px;
          color: var(--text-muted);
          font-size: 11px;
          text-align: center;
        }

        /* TARGET */

        .target-block {
          margin-top: 22px;
          padding-top: 17px;
          border-top: 1px solid var(--border);
        }

        .target-top {
          display: flex;
          justify-content: space-between;
          gap: 12px;
          color: var(--text-secondary);
          font-size: 10px;
        }

        .target-percent {
          color: var(--gold);
          font-weight: 700;
        }

        .progress-track {
          height: 6px;
          margin-top: 10px;
          overflow: hidden;
          border-radius: 20px;
          background: var(--background-secondary);
        }

        .progress-fill {
          height: 100%;
          border-radius: 20px;
          background: linear-gradient(
            90deg,
            var(--gold-dark),
            var(--gold-light)
          );
          transition: width 1000ms cubic-bezier(.2,.8,.2,1);
        }

        /* VENUE PERFORMANCE */

        .venue-list {
          display: flex;
          flex-direction: column;
          gap: 16px;
          margin-top: 19px;
        }

        .venue-row {
          display: grid;
          grid-template-columns: 34px minmax(0, 1fr) auto;
          align-items: center;
          gap: 10px;
          transition: transform 220ms ease;
        }

        .venue-row:hover {
          transform: translateX(4px);
        }

        .venue-avatar {
          display: flex;
          justify-content: center;
          align-items: center;
          width: 32px;
          height: 32px;
          border-radius: 8px;
          background: var(--gold-soft);
          color: var(--gold);
          font-size: 10px;
          font-weight: 700;
          transition: all 220ms ease;
        }

        .venue-row:hover .venue-avatar {
          transform: scale(1.08);
          background: var(--gold);
          color: #17140e;
        }

        .venue-name {
          font-size: 10px;
          font-weight: 600;
        }

        .venue-meta {
          margin-top: 4px;
          color: var(--text-muted);
          font-size: 9px;
        }

        .venue-revenue {
          font-size: 11px;
          font-weight: 600;
          text-align: right;
          white-space: nowrap;
        }

        .venue-progress {
          height: 3px;
          margin-top: 7px;
          overflow: hidden;
          border-radius: 10px;
          background: var(--background-secondary);
        }

        .venue-progress-fill {
          height: 100%;
          border-radius: 10px;
          background: var(--gold);
          transition: width 1000ms cubic-bezier(.2,.8,.2,1);
        }

        /* SALES TABLE */

        .table-wrap {
          width: 100%;
          margin-top: 14px;
          overflow-x: auto;
        }

        .sales-table {
          width: 100%;
          border-collapse: collapse;
          text-align: left;
          white-space: nowrap;
        }

        .sales-table th {
          padding: 11px 9px;
          border-bottom: 1px solid var(--border);
          color: var(--text-muted);
          font-size: 9px;
          font-weight: 600;
          letter-spacing: .8px;
          text-transform: uppercase;
        }

        .sales-table td {
          padding: 13px 9px;
          border-bottom: 1px solid var(--border);
          color: var(--text-secondary);
          font-size: 10px;
          transition: color 180ms ease;
        }

        .sales-table tr:last-child td {
          border-bottom: none;
        }

        .sales-table tbody tr {
          transition: background 180ms ease;
        }

        .sales-table tbody tr:hover {
          background: var(--surface-hover);
        }

        .sales-table tbody tr:hover td {
          color: var(--foreground);
        }

        .sale-concept {
          color: var(--foreground) !important;
          font-weight: 600;
        }

        .sale-amount {
          color: var(--gold) !important;
          font-weight: 700;
        }

        /* EVENTS */

        .event-list {
          display: flex;
          flex-direction: column;
          gap: 13px;
          margin-top: 15px;
        }

        .event-item {
          display: flex;
          align-items: center;
          gap: 12px;
          padding-bottom: 13px;
          border-bottom: 1px solid var(--border);
          transition: transform 220ms ease;
        }

        .event-item:hover {
          transform: translateX(4px);
        }

        .event-item:last-child {
          padding-bottom: 0;
          border-bottom: none;
        }

        .event-date {
          display: flex;
          flex-shrink: 0;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          width: 42px;
          height: 45px;
          border: 1px solid var(--border-gold);
          border-radius: 8px;
          background: var(--gold-soft);
          color: var(--gold);
          font-size: 15px;
          font-weight: 700;
          transition: all 220ms ease;
        }

        .event-item:hover .event-date {
          background: var(--gold);
          color: #17140e;
          transform: scale(1.05);
        }

        .event-month {
          margin-top: 2px;
          font-size: 8px;
          letter-spacing: 1px;
        }

        .event-name {
          color: var(--foreground);
          font-size: 10px;
          font-weight: 600;
        }

        .event-meta {
          margin-top: 5px;
          color: var(--text-muted);
          font-size: 9px;
        }

        /* STATES */

        .empty-state {
          padding: 26px 10px;
          color: var(--text-muted);
          font-size: 11px;
          text-align: center;
        }

        .loading-state {
          display: flex;
          justify-content: center;
          align-items: center;
          min-height: 300px;
          color: var(--text-secondary);
          font-size: 12px;
        }

        .error-state {
          padding: 30px 20px;
          border: 1px solid var(--danger-soft);
          border-radius: 10px;
          background: var(--surface);
          color: var(--danger);
          font-size: 12px;
          text-align: center;
        }

        .footer-note {
          margin-top: 22px;
          color: var(--text-muted);
          font-size: 9px;
          text-align: right;
          letter-spacing: .5px;
        }

        .text-link {
          color: var(--gold);
          font-size: 10px;
          text-decoration: none;
          transition: opacity 180ms ease;
        }

        .text-link:hover {
          opacity: .7;
        }

        /* ANIMATIONS */

        @keyframes dashboardEnter {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @keyframes fadeUp {
          from {
            opacity: 0;
            transform: translateY(15px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes barGrow {
          from {
            transform: scaleY(.03);
            opacity: .3;
          }
          to {
            transform: scaleY(1);
            opacity: 1;
          }
        }

        /* RESPONSIVE */

        @media (max-width: 1150px) {
          .nexus-dashboard {
            padding: 26px 22px 38px;
          }

          .kpi-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 850px) {
          .nexus-dashboard {
            padding: 24px 17px 35px;
          }

          .dashboard-grid,
          .lower-grid {
            grid-template-columns: 1fr;
          }
        }

        @media (max-width: 650px) {
          .topbar {
            align-items: flex-start;
            flex-direction: column;
          }

          .topbar-right {
            width: 100%;
            flex-wrap: wrap;
          }

          .kpi-grid {
            gap: 10px;
          }

          .kpi-card {
            min-height: 115px;
            padding: 14px;
          }

          .kpi-value {
            font-size: 21px;
          }

          .page-heading {
            font-size: 23px;
          }

          .panel {
            padding: 15px;
          }

          .chart {
            gap: 7px;
          }
        }

        @media (max-width: 390px) {
          .kpi-grid {
            grid-template-columns: 1fr;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .nexus-dashboard *,
          .nexus-dashboard *::before,
          .nexus-dashboard *::after {
            animation-duration: .01ms !important;
            animation-iteration-count: 1 !important;
            transition-duration: .01ms !important;
            scroll-behavior: auto !important;
          }
        }
      `}</style>

      {/* HEADER */}

      <header className="topbar">
        <div>
          <div className="breadcrumb">
            NEXUS / OVERVIEW
          </div>

          <h1 className="page-heading">
            Dashboard
          </h1>

          <p className="page-description">
            Group performance and nightlife business overview.
          </p>
        </div>

        <div className="topbar-right">
          <select
            className="venue-select"
            value={selectedVenue}
            onChange={(event) =>
              setSelectedVenue(event.target.value)
            }
            aria-label="Filtrar por discoteca"
          >
            <option value="ALL">All venues</option>

            {VENUES.map((venue) => (
              <option key={venue} value={venue}>
                {venue}
              </option>
            ))}
          </select>

          <div className="date-chip">
            {formattedToday}
          </div>
        </div>
      </header>

      {loading ? (
        <div className="loading-state">
          Loading NEXUS data...
        </div>
      ) : loadError ? (
        <div className="error-state">
          Unable to load dashboard data. Check the local database
          connection and refresh the page.
        </div>
      ) : (
        <>
          {/* KPI CARDS */}

          <div className="section-heading">
            <h2 className="section-title">
              Performance overview
            </h2>

            <span className="section-note">
              Last 30 days
            </span>
          </div>

          <div className="kpi-grid">
            <div className="kpi-card">
              <div className="kpi-top">
                <span className="kpi-label">
                  Total revenue
                </span>
                <span className="kpi-icon">€</span>
              </div>

              <div className="kpi-value">
                <AnimatedCounter
                  value={totalRevenue}
                  enabled={animationsReady}
                  currency
                />
              </div>

              <div className="kpi-foot">
                Revenue generated in the selected period
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-top">
                <span className="kpi-label">
                  Transactions
                </span>
                <span className="kpi-icon">↗</span>
              </div>

              <div className="kpi-value">
                <AnimatedCounter
                  value={totalTransactions}
                  enabled={animationsReady}
                />
              </div>

              <div className="kpi-foot">
                Recorded sales transactions
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-top">
                <span className="kpi-label">
                  Average ticket
                </span>
                <span className="kpi-icon">◈</span>
              </div>

              <div className="kpi-value">
                <AnimatedCounter
                  value={averageTicket}
                  enabled={animationsReady}
                  currency
                />
              </div>

              <div className="kpi-foot">
                Average revenue per transaction
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-top">
                <span className="kpi-label">
                  Active customers
                </span>
                <span className="kpi-icon">♙</span>
              </div>

              <div className="kpi-value">
                <AnimatedCounter
                  value={activeCustomers}
                  enabled={animationsReady}
                />
              </div>

              <div className="kpi-foot">
                {vipCustomers.toLocaleString("es-ES")} VIP customers
                {selectedVenue !== "ALL" ? " at this venue" : " in the database"}
              </div>
            </div>
          </div>

          {/* REVENUE AND VENUES */}

          <div className="dashboard-grid">
            <section className="panel">
              <div className="section-heading">
                <div>
                  <h2 className="section-title">
                    Revenue evolution
                  </h2>

                  <p
                    className="section-note"
                    style={{ marginTop: 5 }}
                  >
                    Daily revenue · Last 7 days
                  </p>
                </div>

                <span className="kpi-icon">↗</span>
              </div>

              <div className="revenue-total">
                {formatCurrency(totalRevenue)}
              </div>

              <div className="section-note">
                Total revenue · Last 30 days
              </div>

              {/* CHART: ALWAYS SHOW SEVEN COLUMNS */}

              <div className="chart">
                {dailyRevenue.map((day) => {
                  const height =
                    day.revenue > 0
                      ? Math.max(
                          (day.revenue / maxDailyRevenue) * 100,
                          5
                        )
                      : 0;

                  return (
                    <div
                      className="chart-column"
                      key={day.date}
                    >
                      <div className="chart-bar-area">
                        <div
                          className={`chart-bar ${
                            animationsReady ? "visible" : ""
                          }`}
                          style={{ height: `${height}%` }}
                          title={`${day.label}: ${formatCurrency(day.revenue)}`}
                        />
                      </div>

                      <span className="chart-label">
                        {day.label}
                      </span>
                    </div>
                  );
                })}
              </div>

              {!dailyRevenue.some((day) => day.revenue > 0) && (
                <p
                  className="section-note"
                  style={{ marginTop: 8 }}
                >
                  No sales recorded during the last 7 days.
                </p>
              )}

              <div className="target-block">
                <div className="target-top">
                  <span>
                    Reference target
                  </span>

                  <span className="target-percent">
                    {targetProgress.toFixed(1)}%
                  </span>
                </div>

                <div className="progress-track">
                  <div
                    className="progress-fill"
                    style={{
                      width: animationsReady
                        ? `${targetProgressBar}%`
                        : "0%",
                    }}
                  />
                </div>

                <div
                  className="target-top"
                  style={{ marginTop: 8 }}
                >
                  <span>
                    {formatCurrency(totalRevenue)} achieved
                  </span>

                  <span>
                    Reference: {formatCurrency(referenceTarget)}
                  </span>
                </div>

                <p
                  className="section-note"
                  style={{ marginTop: 9 }}
                >
                  Indicative comparison with the monthly target,
                  using the rolling 30-day revenue period.
                </p>
              </div>
            </section>

            <section className="panel">
              <div className="section-heading">
                <div>
                  <h2 className="section-title">
                    Venue performance
                  </h2>

                  <p
                    className="section-note"
                    style={{ marginTop: 5 }}
                  >
                    All six nightclubs · Last 30 days
                  </p>
                </div>

                <span className="kpi-icon">◇</span>
              </div>

              <div className="venue-list">
                {venuePerformance.map((venue) => {
                  const progress =
                    venue.target > 0
                      ? Math.min(
                          (venue.revenue / venue.target) * 100,
                          100
                        )
                      : 0;

                  return (
                    <div
                      className="venue-row"
                      key={venue.name}
                    >
                      <div className="venue-avatar">
                        {getVenueInitials(venue.name)}
                      </div>

                      <div>
                        <div className="venue-name">
                          {venue.name}
                        </div>

                        <div className="venue-meta">
                          {venue.transactions.toLocaleString("es-ES")} transactions
                        </div>

                        <div className="venue-progress">
                          <div
                            className="venue-progress-fill"
                            style={{
                              width: animationsReady
                                ? `${progress}%`
                                : "0%",
                            }}
                          />
                        </div>
                      </div>

                      <div className="venue-revenue">
                        {formatCurrency(venue.revenue)}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {/* RECENT SALES AND EVENTS */}

          <div className="lower-grid">
            <section className="panel">
              <div className="section-heading">
                <div>
                  <h2 className="section-title">
                    Recent transactions
                  </h2>

                  <p
                    className="section-note"
                    style={{ marginTop: 5 }}
                  >
                    Latest sales recorded in NEXUS
                  </p>
                </div>

                <Link href="/sales" className="text-link">
                  View all →
                </Link>
              </div>

              {recentSales.length > 0 ? (
                <div className="table-wrap">
                  <table className="sales-table">
                    <thead>
                      <tr>
                        <th>Concept</th>
                        <th>Venue</th>
                        <th>Date</th>
                        <th>Customer</th>
                        <th>Amount</th>
                      </tr>
                    </thead>

                    <tbody>
                      {recentSales.map((sale) => (
                        <tr key={sale.id}>
                          <td className="sale-concept">
                            {sale.concept || sale.category || "Sale"}
                          </td>

                          <td>{sale.venue}</td>

                          <td>
                            {formatShortDate(sale.date)}
                          </td>

                          <td>
                            {sale.customerName || "Walk-in"}
                          </td>

                          <td className="sale-amount">
                            {formatCurrency(Number(sale.total) || 0)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="empty-state">
                  No transactions found for this period.
                </div>
              )}
            </section>

            <section className="panel">
              <div className="section-heading">
                <div>
                  <h2 className="section-title">
                    Upcoming events
                  </h2>

                  <p
                    className="section-note"
                    style={{ marginTop: 5 }}
                  >
                    Next events across the group
                  </p>
                </div>

                <Link href="/events" className="text-link">
                  View all →
                </Link>
              </div>

              {upcomingEvents.length > 0 ? (
                <div className="event-list">
                  {upcomingEvents.map((event) => {
                    const dateParts = getEventDateParts(event.date);

                    return (
                      <div
                        className="event-item"
                        key={event.id}
                      >
                        <div className="event-date">
                          {String(dateParts.day).padStart(2, "0")}

                          <span className="event-month">
                            {dateParts.monthLabel}
                          </span>
                        </div>

                        <div style={{ minWidth: 0 }}>
                          <div className="event-name">
                            {event.name}
                          </div>

                          <div className="event-meta">
                            {event.venue}
                            {event.time ? ` · ${event.time}` : ""}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="empty-state">
                  No upcoming events scheduled.
                </div>
              )}
            </section>
          </div>

          <div className="footer-note">
            NEXUS NIGHTLIFE MANAGEMENT SYSTEM · DATA FROM LOCAL DATABASE
          </div>
        </>
      )}
    </div>
  );
}
