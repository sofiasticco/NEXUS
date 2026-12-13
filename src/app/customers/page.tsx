
"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import type { CSSProperties } from "react";
import {
  getAll,
  putOne,
  removeOne,
  replaceAll,
} from "@/lib/nexusDB";

/* =========================================================
   TYPES
========================================================= */

type Tier = "Bronze" | "Silver" | "Gold" | "VIP";
type Status = "Active" | "Inactive";

type RedeemedReward = {
  id?: string;
  rewardId?: string;
  name: string;
  points: number;
  redeemedAt: string;
};

type Customer = {
  id: number;
  name: string;
  email: string;
  phone: string;
  venue: string;
  visits: number;
  points: number;
  tier: Tier;
  status: Status;
  birthDate: string;
  registeredAt: string;
  lastVisit: string;
  favoriteMusic: string;
  preferredArea: string;
  eventsAttended: number;
  totalSpend: number;
  marketingConsent: boolean;
  redeemedRewards?: RedeemedReward[];
};

/* =========================================================
   CONFIGURATION
========================================================= */

const venues = [
  "LA FLACA",
  "TROPIC",
  "AURA",
  "NEXT LEVEL",
  "FOREST",
  "GOOD",
];

const firstNames = [
  "Lucía", "Hugo", "Carla", "Mateo", "Valeria", "Daniel", "Paula",
  "Alejandro", "Claudia", "Lucas", "Sofía", "Pablo", "Marta", "Diego",
  "Alba", "Adrián", "Julia", "Mario", "Irene", "Álvaro", "Emma",
  "Marcos", "Nora", "Gabriel", "Aitana", "Javier", "Candela", "Samuel",
  "Vega", "Nicolás", "Elena", "Bruno", "Inés", "David", "Celia",
  "Manuel", "Ariadna", "Iván", "Lara", "Sergio",
];

const lastNames = [
  "Martín", "Sánchez", "Fernández", "López", "Gómez", "Ruiz",
  "Díaz", "Romero", "Torres", "Navarro", "Molina", "Castro",
  "Ortiz", "Rubio", "Jiménez", "Serrano", "Ortega", "Delgado",
  "Medina", "Vega", "Santos", "León", "Cabrera", "Reyes",
  "Flores", "Márquez", "Iglesias", "Prieto", "Campos", "Herrera",
  "Vidal", "Cortés", "Fuentes", "Peña", "Rojas", "Gil",
  "Cruz", "Pascual", "Méndez", "Blanco",
];

const musicStyles = [
  "Commercial",
  "Reggaeton",
  "House",
  "Techno",
  "Urban",
  "Pop",
  "Latin",
  "Electronic",
];

const areas = [
  "VIP",
  "Dancefloor",
  "Bar",
  "Terrace",
  "Private Room",
];

const loyaltyRewards = [
  {
    id: "member-welcome",
    name: "Member Welcome",
    description: "Welcome reward for NEXUS members.",
    points: 100,
    tier: "Bronze",
  },
  {
    id: "priority-access",
    name: "Priority Access",
    description: "Priority access to selected NEXUS events.",
    points: 550,
    tier: "Silver",
  },
  {
    id: "exclusive-experience",
    name: "Exclusive Experience",
    description: "Access to exclusive NEXUS experiences.",
    points: 1100,
    tier: "Gold",
  },
  {
    id: "nexus-vip-experience",
    name: "NEXUS VIP Experience",
    description: "Premium VIP experience across NEXUS venues.",
    points: 1800,
    tier: "VIP",
  },
];

const STORAGE_KEY = "nexus-customers-v1";
const TARGET_CUSTOMERS = 15000;
const PAGE_SIZE = 50;

/* =========================================================
   THEME
========================================================= */

const gold = "var(--gold, #C6A45B)";
const champagne = "var(--gold-light, #E2C783)";
const background = "var(--background, #101010)";
const surface = "var(--surface, #1B1B1B)";
const surfaceLight = "var(--surface-hover, #222222)";
const border = "var(--border, #35332E)";
const foreground = "var(--foreground, #F2EEE5)";
const muted = "var(--text-secondary, #A7A39A)";
const green = "#75B798";
const red = "#D98282";

const inputStyle: CSSProperties = {
  width: "100%",
  padding: "11px 12px",
  borderRadius: 8,
  border: `1px solid ${border}`,
  background: "var(--background-secondary, #171717)",
  color: foreground,
  fontSize: 13,
  outline: "none",
  boxSizing: "border-box",
};

const buttonStyle: CSSProperties = {
  padding: "10px 15px",
  borderRadius: 8,
  border: `1px solid ${gold}`,
  background: gold,
  color: "#111111",
  fontSize: 12,
  fontWeight: 700,
  cursor: "pointer",
};

const secondaryButtonStyle: CSSProperties = {
  padding: "9px 13px",
  borderRadius: 8,
  border: `1px solid ${border}`,
  background: "transparent",
  color: champagne,
  fontSize: 12,
  cursor: "pointer",
};

const emptyCustomer: Omit<Customer, "id"> = {
  name: "",
  email: "",
  phone: "",
  venue: venues[0],
  visits: 0,
  points: 0,
  tier: "Bronze",
  status: "Active",
  birthDate: "",
  registeredAt: "",
  lastVisit: "",
  favoriteMusic: "Commercial",
  preferredArea: "Dancefloor",
  eventsAttended: 0,
  totalSpend: 0,
  marketingConsent: true,
  redeemedRewards: [],
};

/* =========================================================
   HELPERS
========================================================= */

function dateFromDaysAgo(days: number) {
  const date = new Date(Date.UTC(2026, 10, 25 - days));
  return date.toISOString().slice(0, 10);
}

function getToday() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatDate(value?: string) {
  if (!value) return "Not recorded";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not recorded";

  return date.toLocaleDateString("en-GB");
}

function getTier(points: number): Tier {
  if (points >= 1800) return "VIP";
  if (points >= 1100) return "Gold";
  if (points >= 550) return "Silver";
  return "Bronze";
}

function getTierColor(tier: Tier) {
  if (tier === "VIP") return champagne;
  if (tier === "Gold") return "#D6B45F";
  if (tier === "Silver") return "#B8C0C8";
  return "#C58A58";
}

function normalizeCustomer(customer: Customer): Customer {
  return {
    ...customer,
    points: Number(customer.points) || 0,
    visits: Number(customer.visits) || 0,
    totalSpend: Number(customer.totalSpend) || 0,
    eventsAttended: Number(customer.eventsAttended) || 0,
    redeemedRewards: Array.isArray(customer.redeemedRewards)
      ? customer.redeemedRewards.map((reward) => ({
          ...reward,
          name: String(reward.name || "Reward"),
          points: Number(reward.points) || 0,
          redeemedAt: String(reward.redeemedAt || ""),
        }))
      : [],
  };
}

function createInitialCustomers(): Customer[] {
  return Array.from({ length: TARGET_CUSTOMERS }, (_, index) => {
    const id = index + 1;

    const name =
      `${firstNames[index % firstNames.length]} ` +
      `${lastNames[Math.floor(index / firstNames.length) % lastNames.length]}`;

    const venuePosition = index % 100;
    let venue: string;

    if (venuePosition < 20) venue = "LA FLACA";
    else if (venuePosition < 38) venue = "TROPIC";
    else if (venuePosition < 55) venue = "AURA";
    else if (venuePosition < 72) venue = "NEXT LEVEL";
    else if (venuePosition < 87) venue = "FOREST";
    else venue = "GOOD";

    const visits = 1 + ((index * 17) % 24);
    const averageSpend = 28 + ((index * 13) % 28);
    const totalSpend = visits * averageSpend;

    const eventsAttended = Math.min(
      visits,
      Math.floor(visits / 3) + (index % 3)
    );

    const points = Math.floor(totalSpend) + eventsAttended * 50;
    const tier = getTier(points);

    const active = index % 100 < 78;

    const lastVisitDays = active
      ? (index * 7) % 60
      : 60 + ((index * 11) % 240);

    const registrationDays = 30 + ((index * 19) % 1700);

    const birthYear = 1985 + (index % 21);
    const birthMonth = String((index % 12) + 1).padStart(2, "0");
    const birthDay = String((index % 27) + 1).padStart(2, "0");

    const phoneNumber = String(
      600000000 + ((index * 7919) % 399999999)
    );

    return {
      id,
      name,
      email: `customer${String(id).padStart(5, "0")}@nexus-demo.com`,
      phone: `+34 ${phoneNumber}`,
      venue,
      visits,
      points,
      tier,
      status: active ? "Active" : "Inactive",
      birthDate: `${birthYear}-${birthMonth}-${birthDay}`,
      registeredAt: dateFromDaysAgo(registrationDays),
      lastVisit: dateFromDaysAgo(lastVisitDays),
      favoriteMusic: musicStyles[index % musicStyles.length],
      preferredArea: areas[(index * 3) % areas.length],
      eventsAttended,
      totalSpend,
      marketingConsent: index % 5 !== 0,
      redeemedRewards: [],
    };
  });
}

function mergeSavedCustomers(
  generated: Customer[],
  saved: Customer[]
): Customer[] {
  const customerMap = new Map<number, Customer>();

  generated.forEach((customer) => {
    customerMap.set(customer.id, customer);
  });

  saved.forEach((customer) => {
    if (
      customer &&
      typeof customer.id === "number" &&
      customer.id > 0 &&
      typeof customer.name === "string"
    ) {
      customerMap.set(
        customer.id,
        normalizeCustomer(customer)
      );
    }
  });

  return Array.from(customerMap.values()).sort(
    (a, b) => a.id - b.id
  );
}

/* =========================================================
   STAT CARD
========================================================= */

function StatCard({
  label,
  value,
  detail,
  index,
}: {
  label: string;
  value: string;
  detail: string;
  index: number;
}) {
  return (
    <div
      className="customers-stat"
      style={{
        background: surface,
        border: `1px solid ${border}`,
        borderRadius: 12,
        padding: 19,
        minWidth: 0,
        animationDelay: `${0.08 + index * 0.07}s`,
      }}
    >
      <div style={{ color: muted, fontSize: 11, marginBottom: 12 }}>
        {label}
      </div>

      <div
        style={{
          color: champagne,
          fontSize: 27,
          fontWeight: 600,
          letterSpacing: -0.7,
        }}
      >
        {value}
      </div>

      <div style={{ color: muted, fontSize: 10, marginTop: 8 }}>
        {detail}
      </div>
    </div>
  );
}

/* =========================================================
   ANIMATIONS
========================================================= */

const animationStyles = `
  @keyframes nexusPageEnter {
    from {
      opacity: 0;
      transform: translateY(18px);
      filter: blur(5px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
      filter: blur(0);
    }
  }

  @keyframes nexusFadeUp {
    from {
      opacity: 0;
      transform: translateY(16px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  @keyframes nexusModalEnter {
    from {
      opacity: 0;
      transform: translateY(22px) scale(.97);
    }
    to {
      opacity: 1;
      transform: translateY(0) scale(1);
    }
  }

  @keyframes nexusBarEnter {
    from { width: 0; }
  }

  .customers-page {
    animation: nexusPageEnter .75s cubic-bezier(.22,1,.36,1) both;
  }

  .customers-header {
    animation: nexusFadeUp .65s ease both;
  }

  .customers-stat {
    animation: nexusFadeUp .65s cubic-bezier(.22,1,.36,1) both;
    transition:
      transform .3s ease,
      border-color .3s ease,
      box-shadow .3s ease,
      background .3s ease;
  }

  .customers-stat:hover {
    transform: translateY(-5px);
    border-color: var(--border-gold) !important;
    box-shadow: 0 12px 32px rgba(198,164,91,.09);
    background: var(--surface-elevated) !important;
  }

  .customers-section {
    animation: nexusFadeUp .7s cubic-bezier(.22,1,.36,1) both;
    transition: border-color .3s ease, box-shadow .3s ease;
  }

  .customers-venue {
    transition:
      transform .28s ease,
      border-color .28s ease,
      box-shadow .28s ease,
      background .28s ease;
  }

  .customers-venue:hover {
    transform: translateY(-4px);
    border-color: var(--border-gold) !important;
    box-shadow: 0 10px 24px rgba(198,164,91,.08);
  }

  .customers-venue-bar {
    animation: nexusBarEnter 1s cubic-bezier(.22,1,.36,1) both;
  }

  .customers-action {
    transition:
      transform .2s ease,
      border-color .2s ease,
      background .2s ease,
      box-shadow .2s ease;
  }

  .customers-action:hover:not(:disabled) {
    transform: translateY(-2px);
    border-color: var(--gold) !important;
    box-shadow: 0 5px 16px rgba(198,164,91,.12);
  }

  .customers-action:active:not(:disabled) {
    transform: scale(.97);
  }

  .customers-table tbody tr {
    animation: nexusFadeUp .4s ease both;
    transition: background .2s ease;
  }

  .customers-table tbody tr:hover {
    background: var(--surface-hover) !important;
  }

  .customers-input {
    transition:
      border-color .2s ease,
      box-shadow .2s ease,
      background .2s ease;
  }

  .customers-input:focus {
    border-color: var(--gold) !important;
    box-shadow: 0 0 0 3px rgba(198,164,91,.1);
  }

  .customers-modal-overlay {
    animation: nexusFadeUp .2s ease both;
    backdrop-filter: blur(8px);
  }

  .customers-modal {
    animation: nexusModalEnter .35s cubic-bezier(.22,1,.36,1) both;
  }

  @media (prefers-reduced-motion: reduce) {
    .customers-page,
    .customers-header,
    .customers-stat,
    .customers-section,
    .customers-table tbody tr,
    .customers-modal,
    .customers-modal-overlay {
      animation: none !important;
    }

    .customers-stat,
    .customers-venue,
    .customers-action,
    .customers-input {
      transition: none !important;
    }
  }
`;

/* =========================================================
   MAIN PAGE
========================================================= */

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [customersLoaded, setCustomersLoaded] = useState(false);
  const [storageWarning, setStorageWarning] = useState(false);
  const [saving, setSaving] = useState(false);
  const [mounted, setMounted] = useState(false);

  const [search, setSearch] = useState("");
  const [venueFilter, setVenueFilter] = useState("All venues");
  const [tierFilter, setTierFilter] = useState("All tiers");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [currentPage, setCurrentPage] = useState(1);

  const [showForm, setShowForm] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [formData, setFormData] = useState<Omit<Customer, "id">>(emptyCustomer);

  useEffect(() => {
    setMounted(true);
  }, []);

  /* =======================================================
     LOAD CUSTOMERS
  ======================================================= */

  useEffect(() => {
    let cancelled = false;

    async function loadCustomers() {
      try {
        const indexedCustomers = await getAll<Customer>("customers");

        let legacyCustomers: Customer[] = [];

        try {
          const saved = localStorage.getItem(STORAGE_KEY);
          const parsed = saved ? JSON.parse(saved) : [];

          if (Array.isArray(parsed)) {
            legacyCustomers = parsed;
          }
        } catch (error) {
          console.warn("Could not read legacy customer data:", error);
        }

        let loadedCustomers: Customer[];

        if (
          indexedCustomers.length >= TARGET_CUSTOMERS &&
          legacyCustomers.length === 0
        ) {
          loadedCustomers = indexedCustomers.map(normalizeCustomer);
        } else {
          const generated = createInitialCustomers();

          loadedCustomers = mergeSavedCustomers(generated, [
            ...indexedCustomers,
            ...legacyCustomers,
          ]);

          await replaceAll("customers", loadedCustomers);
        }

        if (!cancelled) {
          setCustomers(loadedCustomers);
          setStorageWarning(false);
        }
      } catch (error) {
        console.error("Could not load IndexedDB customers:", error);

        if (!cancelled) {
          setStorageWarning(true);
          setCustomers([]);
        }
      } finally {
        if (!cancelled) {
          setCustomersLoaded(true);
        }
      }
    }

    loadCustomers();

    return () => {
      cancelled = true;
    };
  }, []);

  /* =======================================================
     FILTERS AND PAGINATION
  ======================================================= */

  const filteredCustomers = useMemo(() => {
    const normalizedSearch = search.toLowerCase().trim();

    return customers.filter((customer) => {
      const matchesSearch =
        (customer.name || "").toLowerCase().includes(normalizedSearch) ||
        (customer.email || "").toLowerCase().includes(normalizedSearch) ||
        (customer.phone || "").toLowerCase().includes(normalizedSearch);

      const matchesVenue =
        venueFilter === "All venues" || customer.venue === venueFilter;

      const matchesTier =
        tierFilter === "All tiers" || customer.tier === tierFilter;

      const matchesStatus =
        statusFilter === "All statuses" || customer.status === statusFilter;

      return (
        matchesSearch &&
        matchesVenue &&
        matchesTier &&
        matchesStatus
      );
    });
  }, [customers, search, venueFilter, tierFilter, statusFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredCustomers.length / PAGE_SIZE)
  );

  const safeCurrentPage = Math.min(currentPage, totalPages);

  const visibleCustomers = useMemo(() => {
    const start = (safeCurrentPage - 1) * PAGE_SIZE;
    return filteredCustomers.slice(start, start + PAGE_SIZE);
  }, [filteredCustomers, safeCurrentPage]);

  const activeCustomers = useMemo(
    () => customers.filter((customer) => customer.status === "Active").length,
    [customers]
  );

  const totalRevenue = useMemo(
    () =>
      customers.reduce(
        (sum, customer) => sum + (Number(customer.totalSpend) || 0),
        0
      ),
    [customers]
  );

  const averageVisits =
    customers.length > 0
      ? customers.reduce(
          (sum, customer) => sum + (Number(customer.visits) || 0),
          0
        ) / customers.length
      : 0;

  const vipCustomers = useMemo(
    () => customers.filter((customer) => customer.tier === "VIP").length,
    [customers]
  );

  const averageSpend =
    customers.length > 0 ? totalRevenue / customers.length : 0;

  /* =======================================================
     CUSTOMER FORM
  ======================================================= */

  function openNewCustomer() {
    setEditingCustomer(null);

    setFormData({
      ...emptyCustomer,
      registeredAt: getToday(),
      redeemedRewards: [],
    });

    setShowForm(true);
  }

  function openEditCustomer(customer: Customer) {
    setEditingCustomer(customer);

    const { id, ...customerData } = customer;

    setFormData({
      ...emptyCustomer,
      ...customerData,
      points: Number(customer.points) || 0,
      visits: Number(customer.visits) || 0,
      totalSpend: Number(customer.totalSpend) || 0,
      eventsAttended: Number(customer.eventsAttended) || 0,
      redeemedRewards: customer.redeemedRewards || [],
    });

    setSelectedCustomer(null);
    setShowForm(true);
  }

  function updateForm<K extends keyof Omit<Customer, "id">>(
    field: K,
    value: Omit<Customer, "id">[K]
  ) {
    setFormData((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  async function handleSaveCustomer() {
    if (!formData.name.trim() || !formData.email.trim()) {
      alert("Please enter at least the customer's name and email.");
      return;
    }

    setSaving(true);

    try {
      if (editingCustomer) {
        const updatedCustomer: Customer = {
          ...formData,
          id: editingCustomer.id,
          redeemedRewards:
            formData.redeemedRewards || editingCustomer.redeemedRewards || [],
        };

        await putOne("customers", updatedCustomer);

        setCustomers((previous) =>
          previous.map((customer) =>
            customer.id === editingCustomer.id
              ? updatedCustomer
              : customer
          )
        );
      } else {
        const nextId =
          customers.reduce(
            (max, customer) => Math.max(max, customer.id),
            0
          ) + 1;

        const newCustomer: Customer = {
          ...formData,
          id: nextId,
          redeemedRewards: formData.redeemedRewards || [],
        };

        await putOne("customers", newCustomer);

        setCustomers((previous) => [newCustomer, ...previous]);
      }

      setShowForm(false);
      setEditingCustomer(null);
      setStorageWarning(false);
    } catch (error) {
      console.error("Could not save customer:", error);
      setStorageWarning(true);
      alert("The customer could not be saved. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  /* =======================================================
     DELETE CUSTOMER
  ======================================================= */

  async function handleDeleteCustomer(customer: Customer) {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${customer.name}?`
    );

    if (!confirmed) return;

    try {
      await removeOne("customers", customer.id);

      setCustomers((previous) =>
        previous.filter((item) => item.id !== customer.id)
      );

      setSelectedCustomer(null);
      setStorageWarning(false);
    } catch (error) {
      console.error("Could not delete customer:", error);
      setStorageWarning(true);
      alert("The customer could not be deleted. Please try again.");
    }
  }

  function resetFilters() {
    setSearch("");
    setVenueFilter("All venues");
    setTierFilter("All tiers");
    setStatusFilter("All statuses");
    setCurrentPage(1);
  }

  /* =======================================================
     MODAL STYLES
  ======================================================= */

  const fieldLabel: CSSProperties = {
    display: "block",
    color: muted,
    fontSize: 11,
    marginBottom: 7,
  };

  const modalOverlay: CSSProperties = {
    position: "fixed",
    inset: 0,
    zIndex: 99999,
    background: "rgba(0,0,0,0.72)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: 18,
    overflowY: "auto",
  };

  const modalStyle: CSSProperties = {
    width: "100%",
    maxWidth: 720,
    maxHeight: "90vh",
    overflowY: "auto",
    background: "var(--surface, #1B1B1B)",
    color: foreground,
    border: `1px solid ${border}`,
    borderRadius: 14,
    padding: 25,
    boxShadow: "0 20px 80px rgba(0,0,0,0.55)",
    position: "relative",
    zIndex: 100000,
  };

  /* =======================================================
     LOADING
  ======================================================= */

  if (!customersLoaded) {
    return (
      <div
        style={{
          minHeight: "100vh",
          background,
          color: champagne,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "Arial, Helvetica, sans-serif",
        }}
      >
        <div className="customers-loading">
          <div className="customers-loading-spinner" />
          Loading NEXUS customer database...

          <style jsx>{`
            .customers-loading {
              display: flex;
              flex-direction: column;
              align-items: center;
              gap: 16px;
              font-size: 12px;
              letter-spacing: .5px;
            }

            .customers-loading-spinner {
              width: 30px;
              height: 30px;
              border: 2px solid var(--border);
              border-top-color: var(--gold);
              border-radius: 50%;
              animation: customersSpin .8s linear infinite;
            }

            @keyframes customersSpin {
              to { transform: rotate(360deg); }
            }
          `}</style>
        </div>
      </div>
    );
  }

  /* =======================================================
     MAIN RENDER
  ======================================================= */

  return (
    <>
      <div
        className="customers-page"
        style={{
          minHeight: "100vh",
          background,
          color: foreground,
          padding: "28px 4%",
          fontFamily: "Arial, Helvetica, sans-serif",
        }}
      >
        <div style={{ width: "100%", maxWidth: 1500, margin: "0 auto" }}>
          <a
            href="/"
            className="customers-action"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 9,
              color: champagne,
              fontSize: 12,
              fontWeight: 600,
              textDecoration: "none",
              padding: "9px 13px",
              border: `1px solid ${border}`,
              borderRadius: 8,
              marginBottom: 25,
              background: surface,
            }}
          >
            <span style={{ fontSize: 16 }}>←</span>
            Back to Dashboard
          </a>

          {/* HEADER */}

          <div
            className="customers-header"
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 18,
              marginBottom: 30,
            }}
          >
            <div>
              <div
                style={{
                  color: gold,
                  fontSize: 10,
                  letterSpacing: 3,
                  marginBottom: 9,
                  fontWeight: 700,
                }}
              >
                NEXUS NIGHTLIFE MANAGEMENT SYSTEM
              </div>

              <h1
                style={{
                  fontSize: 30,
                  fontWeight: 600,
                  margin: 0,
                  letterSpacing: -0.8,
                }}
              >
                Customer <span style={{ color: champagne }}>CRM</span>
              </h1>

              <p style={{ color: muted, fontSize: 13, marginTop: 9 }}>
                Centralized customer database across all NEXUS venues.
              </p>
            </div>

            <button
              className="customers-action"
              style={buttonStyle}
              onClick={openNewCustomer}
            >
              + Add customer
            </button>
          </div>

          {/* STORAGE WARNING */}

          {storageWarning && (
            <div
              style={{
                padding: 14,
                border: "1px solid #9A7040",
                background: "var(--surface-hover, #302719)",
                color: champagne,
                borderRadius: 9,
                fontSize: 12,
                marginBottom: 20,
              }}
            >
              IndexedDB could not be accessed. Your changes may not persist.
              Please check your browser storage permissions.
            </div>
          )}

          {/* STATISTICS */}

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
              gap: 14,
              marginBottom: 28,
            }}
          >
            <StatCard
              index={0}
              label="TOTAL CUSTOMERS"
              value={customers.length.toLocaleString("en-US")}
              detail="Registered across the group"
            />

            <StatCard
              index={1}
              label="ACTIVE CUSTOMERS"
              value={activeCustomers.toLocaleString("en-US")}
              detail={`${((activeCustomers / Math.max(customers.length, 1)) * 100).toFixed(1)}% of database`}
            />

            <StatCard
              index={2}
              label="VIP CUSTOMERS"
              value={vipCustomers.toLocaleString("en-US")}
              detail="Highest loyalty tier"
            />

            <StatCard
              index={3}
              label="AVERAGE VISITS"
              value={averageVisits.toFixed(1)}
              detail="Lifetime visits per customer"
            />

            <StatCard
              index={4}
              label="CUSTOMER SPENDING"
              value={`€${totalRevenue.toLocaleString("en-US", {
                maximumFractionDigits: 0,
              })}`}
              detail="Combined recorded lifetime spend"
            />

            <StatCard
              index={5}
              label="AVERAGE SPEND"
              value={`€${averageSpend.toFixed(0)}`}
              detail="Recorded spend per customer"
            />
          </div>

          {/* VENUE OVERVIEW */}

          <section
            className="customers-section"
            style={{
              background: surface,
              border: `1px solid ${border}`,
              borderRadius: 12,
              padding: 20,
              marginBottom: 25,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 12,
                flexWrap: "wrap",
                marginBottom: 18,
              }}
            >
              <div>
                <h2 style={{ fontSize: 15, margin: 0, fontWeight: 600 }}>
                  Venue overview
                </h2>

                <p style={{ color: muted, fontSize: 11, margin: "6px 0 0" }}>
                  Customer distribution across the six NEXUS venues
                </p>
              </div>

              <span style={{ color: gold, fontSize: 10, letterSpacing: 1.5 }}>
                6 VENUES
              </span>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
                gap: 12,
              }}
            >
              {venues.map((venue, index) => {
                const venueCustomers = customers.filter(
                  (customer) => customer.venue === venue
                );

                const count = venueCustomers.length;

                const percentage =
                  customers.length > 0
                    ? (count / customers.length) * 100
                    : 0;

                const venueSpend = venueCustomers.reduce(
                  (sum, customer) =>
                    sum + (Number(customer.totalSpend) || 0),
                  0
                );

                return (
                  <button
                    key={venue}
                    className="customers-venue"
                    onClick={() => {
                      setVenueFilter(
                        venueFilter === venue ? "All venues" : venue
                      );
                      setCurrentPage(1);
                    }}
                    style={{
                      textAlign: "left",
                      background:
                        venueFilter === venue
                          ? "var(--surface-hover, #30291B)"
                          : surfaceLight,
                      border: `1px solid ${
                        venueFilter === venue ? gold : border
                      }`,
                      borderRadius: 9,
                      padding: 13,
                      cursor: "pointer",
                      color: foreground,
                      animationDelay: `${0.15 + index * 0.06}s`,
                    }}
                  >
                    <div
                      style={{
                        fontSize: 10,
                        letterSpacing: 1,
                        color: champagne,
                        fontWeight: 700,
                      }}
                    >
                      {venue}
                    </div>

                    <div
                      style={{
                        fontSize: 22,
                        marginTop: 9,
                        fontWeight: 600,
                      }}
                    >
                      {count.toLocaleString("en-US")}
                    </div>

                    <div
                      style={{
                        height: 4,
                        background: border,
                        borderRadius: 5,
                        marginTop: 10,
                        overflow: "hidden",
                      }}
                    >
                      <div
                        className="customers-venue-bar"
                        style={{
                          height: "100%",
                          width: `${percentage}%`,
                          background: gold,
                          borderRadius: 5,
                        }}
                      />
                    </div>

                    <div style={{ color: muted, fontSize: 10, marginTop: 6 }}>
                      {percentage.toFixed(1)}% of database
                    </div>

                    <div style={{ color: muted, fontSize: 10, marginTop: 5 }}>
                      €{(venueSpend / 1000).toFixed(0)}k lifetime spend
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* CUSTOMER DATABASE */}

          <section
            className="customers-section"
            style={{
              background: surface,
              border: `1px solid ${border}`,
              borderRadius: 12,
              padding: 20,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 12,
                marginBottom: 18,
              }}
            >
              <div>
                <h2 style={{ fontSize: 15, margin: 0, fontWeight: 600 }}>
                  Customer database
                </h2>

                <p style={{ color: muted, fontSize: 11, margin: "6px 0 0" }}>
                  Search and manage customer profiles across the group
                </p>
              </div>

              <div style={{ color: muted, fontSize: 11 }}>
                Showing{" "}
                <span style={{ color: champagne, fontWeight: 700 }}>
                  {filteredCustomers.length.toLocaleString("en-US")}
                </span>{" "}
                of {customers.length.toLocaleString("en-US")} customers
              </div>
            </div>

            {/* FILTERS */}

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
                gap: 10,
                marginBottom: 12,
              }}
            >
              <input
                className="customers-input"
                style={inputStyle}
                placeholder="Search name, email or phone..."
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setCurrentPage(1);
                }}
              />

              <select
                className="customers-input"
                style={inputStyle}
                value={venueFilter}
                onChange={(event) => {
                  setVenueFilter(event.target.value);
                  setCurrentPage(1);
                }}
              >
                <option value="All venues">All venues</option>

                {venues.map((venue) => (
                  <option key={venue} value={venue}>
                    {venue}
                  </option>
                ))}
              </select>

              <select
                className="customers-input"
                style={inputStyle}
                value={tierFilter}
                onChange={(event) => {
                  setTierFilter(event.target.value);
                  setCurrentPage(1);
                }}
              >
                <option value="All tiers">All tiers</option>
                <option value="Bronze">Bronze</option>
                <option value="Silver">Silver</option>
                <option value="Gold">Gold</option>
                <option value="VIP">VIP</option>
              </select>

              <select
                className="customers-input"
                style={inputStyle}
                value={statusFilter}
                onChange={(event) => {
                  setStatusFilter(event.target.value);
                  setCurrentPage(1);
                }}
              >
                <option value="All statuses">All statuses</option>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>

            <div style={{ marginBottom: 17 }}>
              <button
                className="customers-action"
                style={{ ...secondaryButtonStyle, fontSize: 10 }}
                onClick={resetFilters}
              >
                Reset filters
              </button>
            </div>

            {/* TABLE */}

            <div style={{ overflowX: "auto" }}>
              <table
                className="customers-table"
                style={{
                  width: "100%",
                  minWidth: 850,
                  borderCollapse: "collapse",
                  fontSize: 12,
                }}
              >
                <thead>
                  <tr style={{ borderBottom: `1px solid ${border}` }}>
                    {[
                      "CUSTOMER",
                      "VENUE",
                      "VISITS",
                      "POINTS",
                      "TIER",
                      "STATUS",
                      "TOTAL SPEND",
                      "ACTIONS",
                    ].map((heading) => (
                      <th
                        key={heading}
                        style={{
                          color: muted,
                          fontSize: 9,
                          letterSpacing: 1,
                          fontWeight: 600,
                          textAlign: "left",
                          padding: "12px 10px",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {visibleCustomers.map((customer, index) => (
                    <tr
                      key={customer.id}
                      style={{
                        borderBottom: `1px solid ${border}`,
                        animationDelay: `${Math.min(index * 0.012, 0.35)}s`,
                      }}
                    >
                      <td style={{ padding: "13px 10px" }}>
                        <div style={{ color: foreground, fontWeight: 600 }}>
                          {customer.name}
                        </div>

                        <div
                          style={{
                            color: muted,
                            fontSize: 10,
                            marginTop: 4,
                          }}
                        >
                          {customer.email}
                        </div>
                      </td>

                      <td
                        style={{
                          padding: "13px 10px",
                          color: champagne,
                          fontSize: 10,
                          fontWeight: 600,
                          whiteSpace: "nowrap",
                        }}
                      >
                        {customer.venue}
                      </td>

                      <td style={{ padding: "13px 10px" }}>
                        {customer.visits}
                      </td>

                      <td style={{ padding: "13px 10px" }}>
                        {(Number(customer.points) || 0).toLocaleString("en-US")}
                      </td>

                      <td style={{ padding: "13px 10px" }}>
                        <span
                          style={{
                            color: getTierColor(customer.tier),
                            fontSize: 10,
                            fontWeight: 700,
                          }}
                        >
                          {customer.tier}
                        </span>
                      </td>

                      <td style={{ padding: "13px 10px" }}>
                        <span
                          style={{
                            color:
                              customer.status === "Active" ? green : muted,
                            fontSize: 10,
                          }}
                        >
                          ● {customer.status}
                        </span>
                      </td>

                      <td style={{ padding: "13px 10px", whiteSpace: "nowrap" }}>
                        €{(Number(customer.totalSpend) || 0).toLocaleString("en-US")}
                      </td>

                      <td style={{ padding: "13px 10px" }}>
                        <div style={{ display: "flex", gap: 6 }}>
                          <button
                            title="View customer"
                            className="customers-action"
                            style={secondaryButtonStyle}
                            onClick={() => setSelectedCustomer(customer)}
                          >
                            View
                          </button>

                          <button
                            title="Edit customer"
                            className="customers-action"
                            style={secondaryButtonStyle}
                            onClick={() => openEditCustomer(customer)}
                          >
                            Edit
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}

                  {visibleCustomers.length === 0 && (
                    <tr>
                      <td
                        colSpan={8}
                        style={{
                          padding: 35,
                          textAlign: "center",
                          color: muted,
                        }}
                      >
                        No customers match your search or filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* PAGINATION */}

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 12,
                marginTop: 20,
              }}
            >
              <span style={{ color: muted, fontSize: 11 }}>
                Page {safeCurrentPage} of {totalPages} · {PAGE_SIZE} profiles per page
              </span>

              <div style={{ display: "flex", gap: 8 }}>
                <button
                  className="customers-action"
                  style={{
                    ...secondaryButtonStyle,
                    opacity: safeCurrentPage === 1 ? 0.4 : 1,
                  }}
                  disabled={safeCurrentPage === 1}
                  onClick={() =>
                    setCurrentPage((page) => Math.max(1, page - 1))
                  }
                >
                  ← Previous
                </button>

                <button
                  className="customers-action"
                  style={{
                    ...secondaryButtonStyle,
                    opacity: safeCurrentPage === totalPages ? 0.4 : 1,
                  }}
                  disabled={safeCurrentPage === totalPages}
                  onClick={() =>
                    setCurrentPage((page) =>
                      Math.min(totalPages, page + 1)
                    )
                  }
                >
                  Next →
                </button>
              </div>
            </div>
          </section>

          {/* FOOTER */}

          <div
            style={{
              textAlign: "center",
              color: "var(--text-muted, #77736B)",
              fontSize: 10,
              marginTop: 25,
              paddingBottom: 15,
            }}
          >
            NEXUS NIGHTLIFE MANAGEMENT SYSTEM · CUSTOMER RELATIONSHIP MANAGEMENT
          </div>
        </div>
      </div>

      {/* =====================================================
          ADD / EDIT CUSTOMER MODAL
      ===================================================== */}

      {showForm &&
        mounted &&
        createPortal(
          <div
            className="customers-modal-overlay"
            style={modalOverlay}
            onClick={(event) => {
              if (event.target === event.currentTarget && !saving) {
                setShowForm(false);
                setEditingCustomer(null);
              }
            }}
          >
            <div className="customers-modal" style={modalStyle}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 22,
                }}
              >
                <div>
                  <div
                    style={{
                      color: gold,
                      fontSize: 9,
                      letterSpacing: 2,
                      marginBottom: 7,
                    }}
                  >
                    NEXUS CUSTOMER MANAGEMENT
                  </div>

                  <h2 style={{ fontSize: 20, margin: 0 }}>
                    {editingCustomer ? "Edit customer" : "Add new customer"}
                  </h2>
                </div>

                <button
                  className="customers-action"
                  style={secondaryButtonStyle}
                  onClick={() => {
                    setShowForm(false);
                    setEditingCustomer(null);
                  }}
                >
                  ✕
                </button>
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                  gap: 15,
                }}
              >
                <label>
                  <span style={fieldLabel}>Full name *</span>
                  <input
                    className="customers-input"
                    style={inputStyle}
                    value={formData.name}
                    onChange={(event) =>
                      updateForm("name", event.target.value)
                    }
                    placeholder="Customer name"
                  />
                </label>

                <label>
                  <span style={fieldLabel}>Email *</span>
                  <input
                    className="customers-input"
                    style={inputStyle}
                    type="email"
                    value={formData.email}
                    onChange={(event) =>
                      updateForm("email", event.target.value)
                    }
                    placeholder="customer@email.com"
                  />
                </label>

                <label>
                  <span style={fieldLabel}>Phone</span>
                  <input
                    className="customers-input"
                    style={inputStyle}
                    value={formData.phone}
                    onChange={(event) =>
                      updateForm("phone", event.target.value)
                    }
                    placeholder="+34 600 000 000"
                  />
                </label>

                <label>
                  <span style={fieldLabel}>Venue</span>
                  <select
                    className="customers-input"
                    style={inputStyle}
                    value={formData.venue}
                    onChange={(event) =>
                      updateForm("venue", event.target.value)
                    }
                  >
                    {venues.map((venue) => (
                      <option key={venue} value={venue}>
                        {venue}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  <span style={fieldLabel}>Date of birth</span>
                  <input
                    className="customers-input"
                    style={inputStyle}
                    type="date"
                    value={formData.birthDate}
                    onChange={(event) =>
                      updateForm("birthDate", event.target.value)
                    }
                  />
                </label>

                <label>
                  <span style={fieldLabel}>Registration date</span>
                  <input
                    className="customers-input"
                    style={inputStyle}
                    type="date"
                    value={formData.registeredAt}
                    onChange={(event) =>
                      updateForm("registeredAt", event.target.value)
                    }
                  />
                </label>

                <label>
                  <span style={fieldLabel}>Last visit</span>
                  <input
                    className="customers-input"
                    style={inputStyle}
                    type="date"
                    value={formData.lastVisit}
                    onChange={(event) =>
                      updateForm("lastVisit", event.target.value)
                    }
                  />
                </label>

                <label>
                  <span style={fieldLabel}>Visits</span>
                  <input
                    className="customers-input"
                    style={inputStyle}
                    type="number"
                    min="0"
                    value={formData.visits}
                    onChange={(event) =>
                      updateForm("visits", Number(event.target.value))
                    }
                  />
                </label>

                <label>
                  <span style={fieldLabel}>Loyalty points</span>
                  <input
                    className="customers-input"
                    style={inputStyle}
                    type="number"
                    min="0"
                    value={formData.points}
                    onChange={(event) =>
                      updateForm("points", Number(event.target.value))
                    }
                  />
                </label>

                <label>
                  <span style={fieldLabel}>Customer tier</span>
                  <select
                    className="customers-input"
                    style={inputStyle}
                    value={formData.tier}
                    onChange={(event) =>
                      updateForm("tier", event.target.value as Tier)
                    }
                  >
                    <option value="Bronze">Bronze</option>
                    <option value="Silver">Silver</option>
                    <option value="Gold">Gold</option>
                    <option value="VIP">VIP</option>
                  </select>
                </label>

                <label>
                  <span style={fieldLabel}>Status</span>
                  <select
                    className="customers-input"
                    style={inputStyle}
                    value={formData.status}
                    onChange={(event) =>
                      updateForm("status", event.target.value as Status)
                    }
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </label>

                <label>
                  <span style={fieldLabel}>Favourite music</span>
                  <select
                    className="customers-input"
                    style={inputStyle}
                    value={formData.favoriteMusic}
                    onChange={(event) =>
                      updateForm("favoriteMusic", event.target.value)
                    }
                  >
                    {musicStyles.map((style) => (
                      <option key={style} value={style}>
                        {style}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  <span style={fieldLabel}>Preferred area</span>
                  <select
                    className="customers-input"
                    style={inputStyle}
                    value={formData.preferredArea}
                    onChange={(event) =>
                      updateForm("preferredArea", event.target.value)
                    }
                  >
                    {areas.map((area) => (
                      <option key={area} value={area}>
                        {area}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  <span style={fieldLabel}>Events attended</span>
                  <input
                    className="customers-input"
                    style={inputStyle}
                    type="number"
                    min="0"
                    value={formData.eventsAttended}
                    onChange={(event) =>
                      updateForm("eventsAttended", Number(event.target.value))
                    }
                  />
                </label>

                <label>
                  <span style={fieldLabel}>Total spend (€)</span>
                  <input
                    className="customers-input"
                    style={inputStyle}
                    type="number"
                    min="0"
                    value={formData.totalSpend}
                    onChange={(event) =>
                      updateForm("totalSpend", Number(event.target.value))
                    }
                  />
                </label>
              </div>

              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 9,
                  color: muted,
                  fontSize: 12,
                  marginTop: 18,
                }}
              >
                <input
                  type="checkbox"
                  checked={formData.marketingConsent}
                  onChange={(event) =>
                    updateForm("marketingConsent", event.target.checked)
                  }
                />
                Customer has given marketing consent
              </label>

              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: 9,
                  marginTop: 25,
                }}
              >
                <button
                  className="customers-action"
                  style={secondaryButtonStyle}
                  onClick={() => {
                    setShowForm(false);
                    setEditingCustomer(null);
                  }}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  className="customers-action"
                  style={{
                    ...buttonStyle,
                    opacity: saving ? 0.6 : 1,
                  }}
                  onClick={handleSaveCustomer}
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingCustomer
                      ? "Save changes"
                      : "Create customer"}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* =====================================================
          CUSTOMER PROFILE MODAL
      ===================================================== */}

      {selectedCustomer &&
        mounted &&
        createPortal(
          <div
            className="customers-modal-overlay"
            style={modalOverlay}
            onClick={(event) => {
              if (event.target === event.currentTarget) {
                setSelectedCustomer(null);
              }
            }}
          >
            <div
              className="customers-modal"
              style={{ ...modalStyle, maxWidth: 620 }}
            >
              {/* PROFILE HEADER */}

              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  gap: 15,
                }}
              >
                <div>
                  <div
                    style={{
                      color: gold,
                      fontSize: 9,
                      letterSpacing: 2,
                      marginBottom: 8,
                    }}
                  >
                    CUSTOMER PROFILE
                  </div>

                  <h2 style={{ fontSize: 22, margin: 0 }}>
                    {selectedCustomer.name}
                  </h2>

                  <p style={{ color: muted, fontSize: 12, marginTop: 7 }}>
                    {selectedCustomer.email}
                  </p>
                </div>

                <button
                  className="customers-action"
                  style={secondaryButtonStyle}
                  onClick={() => setSelectedCustomer(null)}
                >
                  ✕
                </button>
              </div>

              {/* CUSTOMER BADGES */}

              <div
                style={{
                  display: "flex",
                  gap: 8,
                  flexWrap: "wrap",
                  margin: "16px 0 20px",
                }}
              >
                <span
                  style={{
                    color: getTierColor(selectedCustomer.tier),
                    border: `1px solid ${getTierColor(selectedCustomer.tier)}`,
                    borderRadius: 20,
                    padding: "5px 11px",
                    fontSize: 10,
                  }}
                >
                  {selectedCustomer.tier} member
                </span>

                <span
                  style={{
                    color:
                      selectedCustomer.status === "Active" ? green : muted,
                    border: `1px solid ${
                      selectedCustomer.status === "Active" ? green : border
                    }`,
                    borderRadius: 20,
                    padding: "5px 11px",
                    fontSize: 10,
                  }}
                >
                  {selectedCustomer.status}
                </span>
              </div>

              {/* CUSTOMER INFORMATION */}

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                  gap: 10,
                }}
              >
                {[
                  ["Venue", selectedCustomer.venue],
                  ["Phone", selectedCustomer.phone || "Not provided"],
                  ["Visits", String(selectedCustomer.visits ?? 0)],
                  [
                    "Total spend",
                    `€${Number(selectedCustomer.totalSpend) || 0}`,
                  ],
                  [
                    "Events attended",
                    String(selectedCustomer.eventsAttended ?? 0),
                  ],
                  [
                    "Favourite music",
                    selectedCustomer.favoriteMusic || "Not provided",
                  ],
                  [
                    "Preferred area",
                    selectedCustomer.preferredArea || "Not provided",
                  ],
                  [
                    "Date of birth",
                    selectedCustomer.birthDate || "Not provided",
                  ],
                  ["Last visit", formatDate(selectedCustomer.lastVisit)],
                  ["Registered", formatDate(selectedCustomer.registeredAt)],
                  [
                    "Marketing consent",
                    selectedCustomer.marketingConsent ? "Yes" : "No",
                  ],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    style={{
                      background: surfaceLight,
                      border: `1px solid ${border}`,
                      borderRadius: 8,
                      padding: 12,
                    }}
                  >
                    <div
                      style={{
                        color: muted,
                        fontSize: 10,
                        marginBottom: 6,
                      }}
                    >
                      {label}
                    </div>

                    <div style={{ color: foreground, fontSize: 12 }}>
                      {value}
                    </div>
                  </div>
                ))}
              </div>

              {/* =================================================
                  LOYALTY & REWARDS
              ================================================= */}

              <div
                style={{
                  marginTop: 25,
                  padding: 17,
                  background: surfaceLight,
                  border: `1px solid ${border}`,
                  borderRadius: 11,
                }}
              >
                {/* LOYALTY HEADER */}

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 10,
                    flexWrap: "wrap",
                    marginBottom: 17,
                  }}
                >
                  <div>
                    <div
                      style={{
                        color: gold,
                        fontSize: 9,
                        letterSpacing: 2,
                        fontWeight: 700,
                        marginBottom: 6,
                      }}
                    >
                      NEXUS LOYALTY PROGRAM
                    </div>

                    <h3
                      style={{
                        fontSize: 15,
                        margin: 0,
                        fontWeight: 600,
                      }}
                    >
                      Rewards & redemptions
                    </h3>
                  </div>

                  <div
                    style={{
                      background: "rgba(198,164,91,.12)",
                      border: `1px solid ${gold}`,
                      borderRadius: 9,
                      padding: "9px 13px",
                      textAlign: "right",
                    }}
                  >
                    <div
                      style={{
                        color: muted,
                        fontSize: 9,
                        marginBottom: 4,
                      }}
                    >
                      AVAILABLE BALANCE
                    </div>

                    <div
                      style={{
                        color: champagne,
                        fontSize: 20,
                        fontWeight: 700,
                      }}
                    >
                      {(Number(selectedCustomer.points) || 0).toLocaleString("en-US")}

                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 400,
                          marginLeft: 5,
                        }}
                      >
                        PTS
                      </span>
                    </div>
                  </div>
                </div>

                {/* AVAILABLE REWARDS */}

                <div style={{ marginBottom: 22 }}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      marginBottom: 11,
                    }}
                  >
                    <h4
                      style={{
                        color: foreground,
                        fontSize: 12,
                        margin: 0,
                        fontWeight: 600,
                      }}
                    >
                      Available to redeem
                    </h4>

                    <span
                      style={{
                        color: green,
                        fontSize: 9,
                        letterSpacing: 1,
                      }}
                    >
                      CAN REDEEM NOW
                    </span>
                  </div>

                  {loyaltyRewards.filter(
                    (reward) =>
                      (Number(selectedCustomer.points) || 0) >= reward.points
                  ).length > 0 ? (
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
                        gap: 9,
                      }}
                    >
                      {loyaltyRewards
                        .filter(
                          (reward) =>
                            (Number(selectedCustomer.points) || 0) >=
                            reward.points
                        )
                        .map((reward) => (
                          <div
                            key={reward.id}
                            style={{
                              background: "rgba(117,183,152,.07)",
                              border: "1px solid rgba(117,183,152,.35)",
                              borderRadius: 9,
                              padding: 12,
                            }}
                          >
                            <div
                              style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                gap: 8,
                                marginBottom: 9,
                              }}
                            >
                              <span
                                style={{
                                  color: green,
                                  fontSize: 9,
                                  fontWeight: 700,
                                  letterSpacing: 1,
                                }}
                              >
                                {reward.tier.toUpperCase()}
                              </span>

                              <span style={{ color: green, fontSize: 9 }}>
                                ✓ AVAILABLE
                              </span>
                            </div>

                            <div
                              style={{
                                color: foreground,
                                fontSize: 12,
                                fontWeight: 700,
                                marginBottom: 5,
                              }}
                            >
                              {reward.name}
                            </div>

                            <div
                              style={{
                                color: muted,
                                fontSize: 10,
                                lineHeight: 1.5,
                                minHeight: 30,
                              }}
                            >
                              {reward.description}
                            </div>

                            <div
                              style={{
                                color: champagne,
                                fontSize: 12,
                                fontWeight: 700,
                                marginTop: 10,
                              }}
                            >
                              {reward.points.toLocaleString("en-US")} PTS
                            </div>
                          </div>
                        ))}
                    </div>
                  ) : (
                    <div
                      style={{
                        padding: 15,
                        border: `1px dashed ${border}`,
                        borderRadius: 8,
                        color: muted,
                        fontSize: 11,
                        textAlign: "center",
                      }}
                    >
                      This customer does not currently have enough points to
                      redeem a reward.
                    </div>
                  )}
                </div>

                {/* NEXT REWARD PROGRESS */}

                {(() => {
                  const currentPoints =
                    Number(selectedCustomer.points) || 0;

                  const nextReward = loyaltyRewards.find(
                    (reward) => currentPoints < reward.points
                  );

                  if (!nextReward) {
                    return (
                      <div
                        style={{
                          color: champagne,
                          fontSize: 11,
                          marginBottom: 20,
                        }}
                      >
                        <span style={{ color: green }}>✓</span>{" "}
                        The customer has unlocked every reward in the current
                        catalogue.
                      </div>
                    );
                  }

                  const remaining = nextReward.points - currentPoints;

                  const progress = Math.min(
                    100,
                    (currentPoints / nextReward.points) * 100
                  );

                  return (
                    <div
                      style={{
                        background: surface,
                        border: `1px solid ${border}`,
                        borderRadius: 8,
                        padding: 12,
                        marginBottom: 20,
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          gap: 10,
                          marginBottom: 9,
                        }}
                      >
                        <span style={{ color: muted, fontSize: 10 }}>
                          Next reward: {nextReward.name}
                        </span>

                        <span
                          style={{
                            color: champagne,
                            fontSize: 10,
                            fontWeight: 700,
                          }}
                        >
                          {remaining.toLocaleString("en-US")} PTS LEFT
                        </span>
                      </div>

                      <div
                        style={{
                          height: 5,
                          background: border,
                          borderRadius: 10,
                          overflow: "hidden",
                        }}
                      >
                        <div
                          style={{
                            width: `${progress}%`,
                            height: "100%",
                            background: gold,
                            borderRadius: 10,
                            transition: "width .4s ease",
                          }}
                        />
                      </div>

                      <div
                        style={{
                          color: muted,
                          fontSize: 9,
                          marginTop: 7,
                        }}
                      >
                        {currentPoints.toLocaleString("en-US")} /{" "}
                        {nextReward.points.toLocaleString("en-US")} points
                      </div>
                    </div>
                  );
                })()}

                {/* REDEMPTION HISTORY */}

                <div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 10,
                      marginBottom: 11,
                    }}
                  >
                    <h4
                      style={{
                        color: foreground,
                        fontSize: 12,
                        margin: 0,
                        fontWeight: 600,
                      }}
                    >
                      Redemption history
                    </h4>

                    <span style={{ color: muted, fontSize: 10 }}>
                      {selectedCustomer.redeemedRewards?.length || 0} REDEMPTIONS
                    </span>
                  </div>

                  {selectedCustomer.redeemedRewards &&
                  selectedCustomer.redeemedRewards.length > 0 ? (
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: 8,
                      }}
                    >
                      {[...selectedCustomer.redeemedRewards]
                        .sort(
                          (a, b) =>
                            new Date(b.redeemedAt).getTime() -
                            new Date(a.redeemedAt).getTime()
                        )
                        .map((reward, index) => (
                          <div
                            key={reward.id || `${reward.name}-${index}`}
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              gap: 12,
                              background: surface,
                              border: `1px solid ${border}`,
                              borderRadius: 8,
                              padding: 12,
                            }}
                          >
                            <div>
                              <div
                                style={{
                                  color: foreground,
                                  fontSize: 11,
                                  fontWeight: 600,
                                }}
                              >
                                {reward.name}
                              </div>

                              <div
                                style={{
                                  color: muted,
                                  fontSize: 9,
                                  marginTop: 5,
                                }}
                              >
                                {formatDate(reward.redeemedAt)}
                              </div>
                            </div>

                            <div
                              style={{
                                color: champagne,
                                fontSize: 11,
                                fontWeight: 700,
                                whiteSpace: "nowrap",
                              }}
                            >
                              −{Number(reward.points || 0).toLocaleString("en-US")} PTS
                            </div>
                          </div>
                        ))}
                    </div>
                  ) : (
                    <div
                      style={{
                        padding: 15,
                        border: `1px dashed ${border}`,
                        borderRadius: 8,
                        color: muted,
                        fontSize: 11,
                        textAlign: "center",
                        lineHeight: 1.6,
                      }}
                    >
                      No rewards have been redeemed yet.

                      <div style={{ fontSize: 9, marginTop: 4 }}>
                        Completed redemptions will appear here when recorded
                        by the Loyalty module.
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* PROFILE ACTIONS */}

              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 10,
                  flexWrap: "wrap",
                  marginTop: 22,
                }}
              >
                <button
                  className="customers-action"
                  style={{
                    ...secondaryButtonStyle,
                    color: red,
                    borderColor: "#754545",
                  }}
                  onClick={() => handleDeleteCustomer(selectedCustomer)}
                >
                  Delete customer
                </button>

                <div style={{ display: "flex", gap: 8 }}>
                  <button
                    className="customers-action"
                    style={secondaryButtonStyle}
                    onClick={() => setSelectedCustomer(null)}
                  >
                    Close
                  </button>

                  <button
                    className="customers-action"
                    style={buttonStyle}
                    onClick={() => openEditCustomer(selectedCustomer)}
                  >
                    Edit profile
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}

      <style jsx global>{animationStyles}</style>
    </>
  );
}
