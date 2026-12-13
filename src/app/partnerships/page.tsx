
"use client";

import { useEffect, useMemo, useState } from "react";
import type { CSSProperties } from "react";
import { getAll, putOne, putMany, removeOne } from "@/lib/nexusDB";

type PartnershipStatus =
  | "Potential"
  | "Negotiation"
  | "Active"
  | "Completed"
  | "Cancelled";

type Partnership = {
  id: number;
  brand: string;
  category: string;
  venue: string;
  type: string;
  status: PartnershipStatus;
  contact: string;
  email: string;
  startDate: string;
  endDate: string;
  investment: number;
  estimatedValue: number;
  description: string;
};

type PartnershipForm = Omit<Partnership, "id">;

const VENUES = [
  "LA FLACA",
  "TROPIC",
  "AURA",
  "NEXT LEVEL",
  "FOREST",
  "GOOD",
];

const CATEGORIES = [
  "Soft Drinks",
  "Energy Drinks",
  "Spirits",
  "Beer",
  "Mixers",
  "Music & Entertainment",
  "Ticketing",
  "Mobility",
];

const STATUSES: PartnershipStatus[] = [
  "Potential",
  "Negotiation",
  "Active",
  "Completed",
  "Cancelled",
];

const INITIAL_PARTNERSHIPS: Partnership[] = [
  {
    id: 1, brand: "Coca-Cola", category: "Soft Drinks", venue: "LA FLACA",
    type: "Official Beverage Partner", status: "Active",
    contact: "Partnerships Team", email: "", startDate: "2026-01-01",
    endDate: "2026-12-31", investment: 12000, estimatedValue: 18000,
    description: "Acuerdo de suministro y visibilidad de marca en el local.",
  },
  {
    id: 2, brand: "Red Bull", category: "Energy Drinks", venue: "AURA",
    type: "Event Sponsorship", status: "Active",
    contact: "Brand Activation Team", email: "", startDate: "2026-02-01",
    endDate: "2026-12-31", investment: 15000, estimatedValue: 24000,
    description: "Patrocinio de eventos, activaciones y presencia de marca.",
  },
  {
    id: 3, brand: "Monster Energy", category: "Energy Drinks", venue: "NEXT LEVEL",
    type: "Brand Activation", status: "Negotiation",
    contact: "Partnerships Team", email: "", startDate: "2026-06-01",
    endDate: "2026-12-31", investment: 8000, estimatedValue: 13500,
    description: "Activaciones de marca y promociones durante eventos.",
  },
  {
    id: 4, brand: "Jägermeister", category: "Spirits", venue: "FOREST",
    type: "Official Spirits Partner", status: "Active",
    contact: "Brand Partnerships", email: "", startDate: "2026-01-15",
    endDate: "2026-12-31", investment: 10000, estimatedValue: 16500,
    description: "Presencia de marca, producto y acciones promocionales.",
  },
  {
    id: 5, brand: "Ron Barceló", category: "Spirits", venue: "TROPIC",
    type: "Event Sponsorship", status: "Active",
    contact: "Marketing Team", email: "", startDate: "2026-03-01",
    endDate: "2026-12-31", investment: 9000, estimatedValue: 14500,
    description: "Patrocinio de fiestas temáticas y promociones especiales.",
  },
  {
    id: 6, brand: "Johnnie Walker", category: "Spirits", venue: "AURA",
    type: "Premium Brand Partnership", status: "Negotiation",
    contact: "Brand Partnerships", email: "", startDate: "2026-07-01",
    endDate: "2027-06-30", investment: 18000, estimatedValue: 28000,
    description: "Experiencias premium y visibilidad en zonas VIP.",
  },
  {
    id: 7, brand: "Absolut Vodka", category: "Spirits", venue: "GOOD",
    type: "Official Spirits Partner", status: "Active",
    contact: "Partnerships Team", email: "", startDate: "2026-02-01",
    endDate: "2026-12-31", investment: 8500, estimatedValue: 14000,
    description: "Acciones de marca y presencia en eventos especiales.",
  },
  {
    id: 8, brand: "Bacardí", category: "Spirits", venue: "TROPIC",
    type: "Event Sponsorship", status: "Potential",
    contact: "Marketing Team", email: "", startDate: "2026-09-01",
    endDate: "2027-08-31", investment: 7500, estimatedValue: 12500,
    description: "Posible colaboración en fiestas y eventos de temporada.",
  },
  {
    id: 9, brand: "Beefeater", category: "Spirits", venue: "LA FLACA",
    type: "Official Spirits Partner", status: "Active",
    contact: "Brand Team", email: "", startDate: "2026-01-01",
    endDate: "2026-12-31", investment: 7000, estimatedValue: 11500,
    description: "Acuerdo de producto y presencia en carta de bebidas.",
  },
  {
    id: 10, brand: "Bombay Sapphire", category: "Spirits", venue: "AURA",
    type: "Premium Brand Activation", status: "Potential",
    contact: "Partnerships Team", email: "", startDate: "2026-10-01",
    endDate: "2027-09-30", investment: 9000, estimatedValue: 15000,
    description: "Experiencias de marca y activaciones en eventos premium.",
  },
  {
    id: 11, brand: "Tanqueray", category: "Spirits", venue: "GOOD",
    type: "Official Spirits Partner", status: "Negotiation",
    contact: "Marketing Team", email: "", startDate: "2026-08-01",
    endDate: "2027-07-31", investment: 6500, estimatedValue: 11000,
    description: "Colaboración de producto y visibilidad en el establecimiento.",
  },
  {
    id: 12, brand: "Heineken", category: "Beer", venue: "NEXT LEVEL",
    type: "Official Beer Partner", status: "Active",
    contact: "Partnerships Team", email: "", startDate: "2026-01-01",
    endDate: "2026-12-31", investment: 11000, estimatedValue: 17500,
    description: "Suministro, visibilidad y patrocinio de eventos.",
  },
  {
    id: 13, brand: "Estrella Damm", category: "Beer", venue: "FOREST",
    type: "Official Beer Partner", status: "Active",
    contact: "Marketing Team", email: "", startDate: "2026-02-01",
    endDate: "2026-12-31", investment: 8500, estimatedValue: 14000,
    description: "Colaboración de producto y presencia de marca.",
  },
  {
    id: 14, brand: "Desperados", category: "Beer", venue: "TROPIC",
    type: "Event Sponsorship", status: "Potential",
    contact: "Brand Activation Team", email: "", startDate: "2026-09-01",
    endDate: "2027-08-31", investment: 6000, estimatedValue: 10000,
    description: "Propuesta de patrocinio para fiestas temáticas.",
  },
  {
    id: 15, brand: "Havana Club", category: "Spirits", venue: "LA FLACA",
    type: "Official Spirits Partner", status: "Negotiation",
    contact: "Partnerships Team", email: "", startDate: "2026-07-01",
    endDate: "2027-06-30", investment: 7500, estimatedValue: 12500,
    description: "Colaboración para eventos y acciones promocionales.",
  },
  {
    id: 16, brand: "Grey Goose", category: "Spirits", venue: "AURA",
    type: "Premium Brand Partnership", status: "Potential",
    contact: "Brand Partnerships", email: "", startDate: "2026-10-01",
    endDate: "2027-09-30", investment: 14000, estimatedValue: 22000,
    description: "Experiencias premium y presencia en espacios VIP.",
  },
  {
    id: 17, brand: "Schweppes", category: "Mixers", venue: "GOOD",
    type: "Official Mixer Partner", status: "Active",
    contact: "Marketing Team", email: "", startDate: "2026-01-01",
    endDate: "2026-12-31", investment: 5000, estimatedValue: 8500,
    description: "Suministro de mixers y visibilidad en carta.",
  },
  {
    id: 18, brand: "Spotify", category: "Music & Entertainment", venue: "NEXT LEVEL",
    type: "Music Partnership", status: "Potential",
    contact: "Partnerships Team", email: "", startDate: "2026-09-01",
    endDate: "2027-08-31", investment: 10000, estimatedValue: 17000,
    description: "Playlists, campañas musicales y promoción de eventos.",
  },
  {
    id: 19, brand: "Ticketmaster", category: "Ticketing", venue: "AURA",
    type: "Ticketing Partnership", status: "Negotiation",
    contact: "Business Development", email: "", startDate: "2026-06-01",
    endDate: "2027-05-31", investment: 4000, estimatedValue: 9000,
    description: "Colaboración para distribución y venta de entradas.",
  },
  {
    id: 20, brand: "DICE", category: "Ticketing", venue: "FOREST",
    type: "Ticketing Partnership", status: "Active",
    contact: "Partnerships Team", email: "", startDate: "2026-03-01",
    endDate: "2027-02-28", investment: 3500, estimatedValue: 8000,
    description: "Gestión y promoción de entradas para eventos seleccionados.",
  },
  {
    id: 21, brand: "Live Nation", category: "Music & Entertainment", venue: "NEXT LEVEL",
    type: "Event Collaboration", status: "Potential",
    contact: "Business Development", email: "", startDate: "2026-10-01",
    endDate: "2027-09-30", investment: 12000, estimatedValue: 20000,
    description: "Posible colaboración en programación y promoción musical.",
  },
  {
    id: 22, brand: "Fever", category: "Ticketing", venue: "LA FLACA",
    type: "Event Promotion", status: "Active",
    contact: "Partnerships Team", email: "", startDate: "2026-04-01",
    endDate: "2027-03-31", investment: 5000, estimatedValue: 10500,
    description: "Promoción de experiencias y eventos en la plataforma.",
  },
  {
    id: 23, brand: "Uber", category: "Mobility", venue: "GOOD",
    type: "Mobility Partnership", status: "Potential",
    contact: "Business Partnerships", email: "", startDate: "2026-09-01",
    endDate: "2027-08-31", investment: 3000, estimatedValue: 7500,
    description: "Acciones de movilidad y códigos promocionales para asistentes.",
  },
  {
    id: 24, brand: "Cabify", category: "Mobility", venue: "TROPIC",
    type: "Mobility Partnership", status: "Negotiation",
    contact: "Business Partnerships", email: "", startDate: "2026-08-01",
    endDate: "2027-07-31", investment: 3000, estimatedValue: 7000,
    description: "Colaboración para facilitar desplazamientos de clientes.",
  },
  {
    id: 25, brand: "Coca-Cola Europacific Partners", category: "Soft Drinks", venue: "FOREST",
    type: "Strategic Supply Partnership", status: "Active",
    contact: "Commercial Team", email: "", startDate: "2026-01-01",
    endDate: "2026-12-31", investment: 10000, estimatedValue: 16000,
    description: "Acuerdo estratégico de suministro y colaboración comercial.",
  },
];

const EMPTY_FORM: PartnershipForm = {
  brand: "",
  category: "Soft Drinks",
  venue: "LA FLACA",
  type: "",
  status: "Potential",
  contact: "",
  email: "",
  startDate: "",
  endDate: "",
  investment: 0,
  estimatedValue: 0,
  description: "",
};

const money = (value: number) =>
  new Intl.NumberFormat("es-ES", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

const STATUS_COLORS: Record<PartnershipStatus, string> = {
  Potential: "#A7A39A",
  Negotiation: "#D6A84B",
  Active: "#65B887",
  Completed: "#83A9C9",
  Cancelled: "#D97878",
};

const inputStyle: CSSProperties = {
  width: "100%",
  minWidth: 0,
  padding: "11px 13px",
  borderRadius: 9,
  border: "1px solid var(--border)",
  background: "var(--surface)",
  color: "var(--foreground)",
  outline: "none",
  fontSize: 13,
  fontFamily: "inherit",
};

const labelStyle: CSSProperties = {
  display: "block",
  fontSize: 10,
  fontWeight: 700,
  color: "var(--text-secondary)",
  marginBottom: 7,
  textTransform: "uppercase",
  letterSpacing: "0.07em",
};

export default function PartnershipsPage() {
  const [partnerships, setPartnerships] = useState<Partnership[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState("");
  const [venueFilter, setVenueFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<PartnershipForm>(EMPTY_FORM);

  const [error, setError] = useState("");
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadPartnerships() {
      try {
        const stored = await getAll<Partnership>("partnerships");

        if (!active) return;

        if (stored.length === 0) {
          await putMany<Partnership>("partnerships", INITIAL_PARTNERSHIPS);

          if (!active) return;
          setPartnerships(INITIAL_PARTNERSHIPS);
        } else {
          setPartnerships(
            [...stored].sort((a, b) => a.brand.localeCompare(b.brand))
          );
        }
      } catch (err) {
        console.error("Error loading partnerships:", err);
        if (active) {
          setLoadError("No se han podido cargar los acuerdos. Recarga la página.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadPartnerships();

    return () => {
      active = false;
    };
  }, []);

  const filteredPartnerships = useMemo(() => {
    const query = search.toLowerCase().trim();

    return partnerships.filter((item) => {
      const matchesSearch =
        !query ||
        item.brand.toLowerCase().includes(query) ||
        item.type.toLowerCase().includes(query) ||
        item.venue.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query) ||
        item.contact.toLowerCase().includes(query);

      const matchesVenue = venueFilter === "All" || item.venue === venueFilter;
      const matchesCategory =
        categoryFilter === "All" || item.category === categoryFilter;
      const matchesStatus =
        statusFilter === "All" || item.status === statusFilter;

      return matchesSearch && matchesVenue && matchesCategory && matchesStatus;
    });
  }, [partnerships, search, venueFilter, categoryFilter, statusFilter]);

  const stats = useMemo(() => {
    const active = partnerships.filter((p) => p.status === "Active");

    return {
      total: partnerships.length,
      active: active.length,
      negotiation: partnerships.filter((p) => p.status === "Negotiation").length,
      investment: active.reduce((sum, p) => sum + Number(p.investment || 0), 0),
      estimatedValue: active.reduce(
        (sum, p) => sum + Number(p.estimatedValue || 0),
        0
      ),
    };
  }, [partnerships]);

  function openNewModal() {
    setEditingId(null);
    setForm({ ...EMPTY_FORM });
    setError("");
    setModalOpen(true);
  }

  function openEditModal(partnership: Partnership) {
    const { id, ...rest } = partnership;
    setEditingId(id);
    setForm({ ...rest });
    setError("");
    setModalOpen(true);
  }

  function closeModal() {
    if (saving) return;
    setModalOpen(false);
    setError("");
  }

  function updateForm<K extends keyof PartnershipForm>(
    key: K,
    value: PartnershipForm[K]
  ) {
    setForm((previous) => ({ ...previous, [key]: value }));
  }

  async function handleSave() {
    if (!form.brand.trim()) {
      setError("Introduce el nombre de la marca.");
      return;
    }

    if (!form.type.trim()) {
      setError("Introduce el tipo de colaboración.");
      return;
    }

    if (form.startDate && form.endDate && form.endDate < form.startDate) {
      setError("La fecha de finalización no puede ser anterior a la de inicio.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      if (editingId !== null) {
        const updated: Partnership = {
          ...form,
          id: editingId,
          brand: form.brand.trim(),
          type: form.type.trim(),
        };

        await putOne<Partnership>("partnerships", updated);

        setPartnerships((previous) =>
          previous
            .map((item) => (item.id === editingId ? updated : item))
            .sort((a, b) => a.brand.localeCompare(b.brand))
        );
      } else {
        const newId =
          Math.max(0, ...partnerships.map((item) => Number(item.id) || 0)) + 1;

        const created: Partnership = {
          ...form,
          id: newId,
          brand: form.brand.trim(),
          type: form.type.trim(),
        };

        await putOne<Partnership>("partnerships", created);

        setPartnerships((previous) =>
          [...previous, created].sort((a, b) => a.brand.localeCompare(b.brand))
        );
      }

      setModalOpen(false);
      setForm({ ...EMPTY_FORM });
      setEditingId(null);
    } catch (err) {
      console.error("Error saving partnership:", err);
      setError("No se ha podido guardar el acuerdo. Inténtalo de nuevo.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(partnership: Partnership) {
    const confirmed = window.confirm(
      `¿Seguro que quieres eliminar el acuerdo con ${partnership.brand}?`
    );

    if (!confirmed) return;

    try {
      await removeOne("partnerships", partnership.id);
      setPartnerships((previous) =>
        previous.filter((item) => item.id !== partnership.id)
      );
      setLoadError("");
    } catch (err) {
      console.error("Error deleting partnership:", err);
      setLoadError("No se ha podido eliminar el acuerdo.");
    }
  }

  const cardStyle: CSSProperties = {
    background: "var(--surface)",
    border: "1px solid var(--border)",
    borderRadius: 14,
    padding: 20,
    minWidth: 0,
  };

  const buttonStyle: CSSProperties = {
    border: "1px solid var(--border)",
    background: "var(--surface)",
    color: "var(--foreground)",
    borderRadius: 9,
    padding: "9px 13px",
    fontSize: 11,
    fontWeight: 650,
    cursor: "pointer",
    transition: "all 180ms ease",
    whiteSpace: "nowrap",
  };

  const kpis = [
    {
      label: "Total partners",
      value: stats.total.toString(),
      detail: "Registered brands",
      icon: "◇",
    },
    {
      label: "Active partnerships",
      value: stats.active.toString(),
      detail: "Currently active",
      icon: "↗",
    },
    {
      label: "In negotiation",
      value: stats.negotiation.toString(),
      detail: "Pending agreements",
      icon: "⇄",
    },
    {
      label: "Total investment",
      value: money(stats.investment),
      detail: "Active partnerships",
      icon: "€",
    },
    {
      label: "Estimated value",
      value: money(stats.estimatedValue),
      detail: "Active partnerships",
      icon: "✧",
    },
  ];

  return (
    <div className="nexus-page partnerships-page">
      <div className="partnerships-header page-enter">
        <div>
          <div className="page-eyebrow">NEXUS / BUSINESS DEVELOPMENT</div>
          <h1>Brand Partnerships</h1>
          <p className="page-description">
            Gestiona acuerdos comerciales, patrocinios y colaboraciones de los
            seis establecimientos.
          </p>
        </div>

        <button className="primary-button" onClick={openNewModal}>
          <span className="button-plus">＋</span>
          New Partnership
        </button>
      </div>

      <section className="partnership-kpis">
        {kpis.map((item, index) => (
          <article
            className="partnership-kpi"
            key={item.label}
            style={{ animationDelay: `${index * 75}ms` }}
          >
            <div className="kpi-topline">
              <span>{item.label}</span>
              <span className="kpi-icon">{item.icon}</span>
            </div>
            <div className="kpi-value">{item.value}</div>
            <div className="kpi-detail">{item.detail}</div>
            <div className="kpi-accent" />
          </article>
        ))}
      </section>

      <section className="directory-panel panel-enter">
        <div className="directory-heading">
          <div>
            <div className="section-eyebrow">RELATIONSHIP MANAGEMENT</div>
            <h2>Partnership Directory</h2>
          </div>
          <div className="results-count">
            <strong>{filteredPartnerships.length}</strong>
            <span> / {partnerships.length} partnerships</span>
          </div>
        </div>

        <div className="filters-grid">
          <div className="search-field">
            <span className="search-icon">⌕</span>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search brand, contact or partnership..."
              aria-label="Search partnerships"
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
            onChange={(e) => setVenueFilter(e.target.value)}
            aria-label="Filter by venue"
          >
            <option value="All">All Venues</option>
            {VENUES.map((venue) => (
              <option key={venue} value={venue}>{venue}</option>
            ))}
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
          >
            <option value="All">All Categories</option>
            {CATEGORIES.map((category) => (
              <option key={category} value={category}>{category}</option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
          >
            <option value="All">All Statuses</option>
            {STATUSES.map((status) => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>

        {(venueFilter !== "All" ||
          categoryFilter !== "All" ||
          statusFilter !== "All" ||
          search) && (
          <button
            className="reset-filters"
            onClick={() => {
              setSearch("");
              setVenueFilter("All");
              setCategoryFilter("All");
              setStatusFilter("All");
            }}
          >
            Reset filters <span>↺</span>
          </button>
        )}
      </section>

      {loadError && (
        <div className="page-error">
          <span>!</span>
          {loadError}
        </div>
      )}

      <section className="table-panel panel-enter">
        <div className="table-topbar">
          <div>
            <span className="table-live-dot" />
            <span>PARTNERSHIP OVERVIEW</span>
          </div>
          <span className="table-record-count">
            {filteredPartnerships.length} RECORDS
          </span>
        </div>

        {loading ? (
          <div className="empty-state">
            <div className="loading-spinner" />
            <p>Loading partnerships...</p>
          </div>
        ) : filteredPartnerships.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">◇</div>
            <h3>No partnerships found</h3>
            <p>Try changing your search or filter criteria.</p>
            <button
              className="secondary-button"
              onClick={() => {
                setSearch("");
                setVenueFilter("All");
                setCategoryFilter("All");
                setStatusFilter("All");
              }}
            >
              Clear filters
            </button>
          </div>
        ) : (
          <div className="table-scroll">
            <table className="partnership-table">
              <thead>
                <tr>
                  <th>Brand / Partner</th>
                  <th>Category</th>
                  <th>Venue</th>
                  <th>Partnership Type</th>
                  <th>Investment</th>
                  <th>Estimated Value</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredPartnerships.map((item, index) => (
                  <tr
                    key={item.id}
                    className="partnership-row"
                    style={{ animationDelay: `${Math.min(index * 25, 400)}ms` }}
                  >
                    <td>
                      <div className="brand-cell">
                        <div className="brand-avatar">
                          {item.brand.slice(0, 1).toUpperCase()}
                        </div>
                        <div>
                          <div className="brand-name">{item.brand}</div>
                          <div className="brand-contact">
                            {item.contact || "Contact pending"}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="muted-cell">{item.category}</td>
                    <td>
                      <span className="venue-tag">{item.venue}</span>
                    </td>
                    <td className="type-cell">{item.type}</td>
                    <td className="money-cell">{money(item.investment)}</td>
                    <td className="money-cell gold-cell">
                      {money(item.estimatedValue)}
                    </td>
                    <td>
                      <span
                        className="status-pill"
                        style={{
                          color: STATUS_COLORS[item.status],
                          background: `${STATUS_COLORS[item.status]}18`,
                          borderColor: `${STATUS_COLORS[item.status]}45`,
                        }}
                      >
                        <span
                          className="status-dot"
                          style={{ background: STATUS_COLORS[item.status] }}
                        />
                        {item.status}
                      </span>
                    </td>
                    <td>
                      <div className="row-actions">
                        <button
                          className="action-button edit-action"
                          onClick={() => openEditModal(item)}
                        >
                          Edit
                        </button>
                        <button
                          className="action-button delete-action"
                          onClick={() => handleDelete(item)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && filteredPartnerships.length > 0 && (
          <div className="table-footer">
            <span>Showing {filteredPartnerships.length} of {partnerships.length} partnerships</span>
            <span> NEXUS <b>•</b> BUSINESS DEVELOPMENT</span>
          </div>
        )}
      </section>

      {modalOpen && (
        <div className="modal-backdrop" onMouseDown={closeModal}>
          <div
            className="partnership-modal"
            onMouseDown={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="partnership-modal-title"
          >
            <div className="modal-header">
              <div>
                <div className="section-eyebrow">
                  {editingId !== null ? "EDIT RECORD" : "NEW BUSINESS RELATIONSHIP"}
                </div>
                <h2 id="partnership-modal-title">
                  {editingId !== null ? "Edit Partnership" : "New Partnership"}
                </h2>
                <p>Partnership information and commercial terms</p>
              </div>
              <button
                className="modal-close"
                onClick={closeModal}
                disabled={saving}
                aria-label="Close modal"
              >
                ×
              </button>
            </div>

            <div className="modal-form-grid">
              <div className="form-field">
                <label style={labelStyle}>Brand / Partner *</label>
                <input
                  style={inputStyle}
                  value={form.brand}
                  onChange={(e) => updateForm("brand", e.target.value)}
                  placeholder="Brand name"
                  autoFocus
                />
              </div>

              <div className="form-field">
                <label style={labelStyle}>Category</label>
                <select
                  style={inputStyle}
                  value={form.category}
                  onChange={(e) => updateForm("category", e.target.value)}
                >
                  {CATEGORIES.map((category) => (
                    <option key={category} value={category}>{category}</option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label style={labelStyle}>Venue</label>
                <select
                  style={inputStyle}
                  value={form.venue}
                  onChange={(e) => updateForm("venue", e.target.value)}
                >
                  {VENUES.map((venue) => (
                    <option key={venue} value={venue}>{venue}</option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label style={labelStyle}>Partnership Type *</label>
                <input
                  style={inputStyle}
                  value={form.type}
                  onChange={(e) => updateForm("type", e.target.value)}
                  placeholder="e.g. Event Sponsorship"
                />
              </div>

              <div className="form-field">
                <label style={labelStyle}>Status</label>
                <select
                  style={inputStyle}
                  value={form.status}
                  onChange={(e) =>
                    updateForm("status", e.target.value as PartnershipStatus)
                  }
                >
                  {STATUSES.map((status) => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label style={labelStyle}>Contact Person</label>
                <input
                  style={inputStyle}
                  value={form.contact}
                  onChange={(e) => updateForm("contact", e.target.value)}
                  placeholder="Contact name or department"
                />
              </div>

              <div className="form-field">
                <label style={labelStyle}>Contact Email</label>
                <input
                  style={inputStyle}
                  type="email"
                  value={form.email}
                  onChange={(e) => updateForm("email", e.target.value)}
                  placeholder="contact@brand.com"
                />
              </div>

              <div className="form-field">
                <label style={labelStyle}>Investment (€)</label>
                <input
                  style={inputStyle}
                  type="number"
                  min="0"
                  value={form.investment}
                  onChange={(e) =>
                    updateForm("investment", Math.max(0, Number(e.target.value)))
                  }
                />
              </div>

              <div className="form-field">
                <label style={labelStyle}>Estimated Value (€)</label>
                <input
                  style={inputStyle}
                  type="number"
                  min="0"
                  value={form.estimatedValue}
                  onChange={(e) =>
                    updateForm("estimatedValue", Math.max(0, Number(e.target.value)))
                  }
                />
              </div>

              <div className="form-field">
                <label style={labelStyle}>Start Date</label>
                <input
                  style={inputStyle}
                  type="date"
                  value={form.startDate}
                  onChange={(e) => updateForm("startDate", e.target.value)}
                />
              </div>

              <div className="form-field">
                <label style={labelStyle}>End Date</label>
                <input
                  style={inputStyle}
                  type="date"
                  value={form.endDate}
                  onChange={(e) => updateForm("endDate", e.target.value)}
                />
              </div>
            </div>

            <div className="form-field description-field">
              <label style={labelStyle}>Description</label>
              <textarea
                style={{
                  ...inputStyle,
                  resize: "vertical",
                  fontFamily: "inherit",
                  minHeight: 90,
                }}
                value={form.description}
                onChange={(e) => updateForm("description", e.target.value)}
                placeholder="Describe the agreement, activation or collaboration..."
                rows={3}
              />
            </div>

            {error && <div className="form-error">{error}</div>}

            <div className="modal-footer">
              <button
                className="secondary-button"
                onClick={closeModal}
                disabled={saving}
              >
                Cancel
              </button>
              <button
                className="primary-button modal-save"
                onClick={handleSave}
                disabled={saving}
              >
                {saving
                  ? "Saving..."
                  : editingId !== null
                    ? "Save Changes"
                    : "Create Partnership"}
              </button>
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        .partnerships-page {
          width: 100%;
          max-width: 1500px;
          margin: 0 auto;
          padding: 34px 30px 60px;
          color: var(--foreground);
          min-height: 100vh;
        }

        .partnerships-header {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 22px;
          margin-bottom: 28px;
        }

        .page-eyebrow,
        .section-eyebrow {
          color: var(--gold);
          font-size: 10px;
          font-weight: 750;
          letter-spacing: 0.16em;
          margin-bottom: 10px;
        }

        .partnerships-header h1 {
          font-size: clamp(25px, 3vw, 32px);
          font-weight: 720;
          letter-spacing: -0.045em;
          line-height: 1.15;
          margin: 0;
        }

        .page-description {
          color: var(--text-secondary);
          font-size: 12px;
          line-height: 1.6;
          margin: 10px 0 0;
        }

        .primary-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          padding: 12px 17px;
          border-radius: 9px;
          border: 1px solid var(--gold);
          background: var(--gold);
          color: #17130b;
          font-size: 11px;
          font-weight: 750;
          cursor: pointer;
          transition: transform 180ms ease, box-shadow 180ms ease, filter 180ms ease;
          box-shadow: 0 5px 18px rgba(190, 155, 80, 0.12);
        }

        .primary-button:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 9px 24px rgba(190, 155, 80, 0.22);
          filter: brightness(1.06);
        }

        .primary-button:active:not(:disabled) {
          transform: translateY(0) scale(0.98);
        }

        .primary-button:disabled,
        .secondary-button:disabled {
          opacity: 0.55;
          cursor: not-allowed;
        }

        .button-plus {
          font-size: 16px;
          line-height: 10px;
        }

        .partnership-kpis {
          display: grid;
          grid-template-columns: repeat(5, minmax(0, 1fr));
          gap: 13px;
          margin-bottom: 22px;
        }

        .partnership-kpi {
          position: relative;
          overflow: hidden;
          min-width: 0;
          padding: 18px 18px 17px;
          border: 1px solid var(--border);
          border-radius: 13px;
          background: var(--surface);
          animation: cardReveal 600ms cubic-bezier(.2,.7,.2,1) both;
          transition: transform 220ms ease, border-color 220ms ease, box-shadow 220ms ease;
        }

        .partnership-kpi:hover {
          transform: translateY(-4px);
          border-color: var(--border-gold);
          box-shadow: var(--shadow-md);
        }

        .kpi-topline {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          color: var(--text-secondary);
          font-size: 10px;
          font-weight: 650;
          margin-bottom: 15px;
        }

        .kpi-icon {
          display: grid;
          place-items: center;
          width: 27px;
          height: 27px;
          border-radius: 8px;
          background: var(--gold-soft);
          color: var(--gold);
          font-size: 15px;
        }

        .kpi-value {
          color: var(--gold);
          font-size: clamp(21px, 2.2vw, 27px);
          font-weight: 750;
          letter-spacing: -0.045em;
          overflow-wrap: anywhere;
          line-height: 1.15;
        }

        .kpi-detail {
          color: var(--text-muted);
          font-size: 10px;
          margin-top: 8px;
        }

        .kpi-accent {
          position: absolute;
          left: 0;
          bottom: 0;
          height: 2px;
          width: 0;
          background: var(--gold);
          transition: width 350ms ease;
        }

        .partnership-kpi:hover .kpi-accent {
          width: 100%;
        }

        .directory-panel,
        .table-panel {
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: 14px;
          overflow: hidden;
        }

        .directory-panel {
          padding: 19px;
          margin-bottom: 18px;
        }

        .directory-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 12px;
          margin-bottom: 17px;
        }

        .directory-heading .section-eyebrow {
          margin-bottom: 5px;
          font-size: 9px;
        }

        .directory-heading h2 {
          font-size: 15px;
          font-weight: 700;
          margin: 0;
          letter-spacing: -0.02em;
        }

        .results-count {
          color: var(--text-muted);
          font-size: 11px;
        }

        .results-count strong {
          color: var(--gold);
          font-size: 14px;
        }

        .filters-grid {
          display: grid;
          grid-template-columns: minmax(220px, 1.6fr) repeat(3, minmax(145px, 1fr));
          gap: 9px;
        }

        .filters-grid select,
        .search-field {
          width: 100%;
          min-width: 0;
          height: 40px;
          border: 1px solid var(--border);
          border-radius: 8px;
          background: var(--background-secondary);
          color: var(--foreground);
          font: inherit;
          font-size: 11px;
          transition: border-color 180ms ease, box-shadow 180ms ease;
        }

        .filters-grid select {
          padding: 0 11px;
          cursor: pointer;
        }

        .filters-grid select:focus,
        .search-field:focus-within {
          outline: none;
          border-color: var(--gold);
          box-shadow: 0 0 0 3px var(--gold-soft);
        }

        .search-field {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 0 10px;
        }

        .search-field input {
          min-width: 0;
          flex: 1;
          border: 0;
          outline: 0;
          background: transparent;
          color: var(--foreground);
          font: inherit;
          font-size: 11px;
        }

        .search-field input::placeholder {
          color: var(--text-muted);
        }

        .search-icon {
          color: var(--text-muted);
          font-size: 19px;
        }

        .clear-search {
          border: 0;
          background: transparent;
          color: var(--text-muted);
          cursor: pointer;
          font-size: 17px;
        }

        .reset-filters {
          display: inline-flex;
          gap: 6px;
          align-items: center;
          margin-top: 12px;
          padding: 0;
          border: 0;
          background: transparent;
          color: var(--text-secondary);
          font-size: 10px;
          cursor: pointer;
          transition: color 180ms ease;
        }

        .reset-filters:hover {
          color: var(--gold);
        }

        .reset-filters span {
          font-size: 14px;
        }

        .page-error {
          display: flex;
          align-items: center;
          gap: 9px;
          padding: 12px 14px;
          margin-bottom: 16px;
          border: 1px solid rgba(217, 120, 120, 0.25);
          border-radius: 9px;
          background: rgba(190, 70, 70, 0.1);
          color: #d97878;
          font-size: 11px;
        }

        .page-error span {
          display: grid;
          place-items: center;
          width: 18px;
          height: 18px;
          border: 1px solid currentColor;
          border-radius: 50%;
          font-weight: 800;
        }

        .table-panel {
          animation-delay: 120ms;
        }

        .table-topbar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          padding: 13px 17px;
          border-bottom: 1px solid var(--border);
          color: var(--text-secondary);
          font-size: 9px;
          font-weight: 750;
          letter-spacing: 0.1em;
        }

        .table-live-dot {
          display: inline-block;
          width: 6px;
          height: 6px;
          margin-right: 8px;
          border-radius: 50%;
          background: var(--success);
          box-shadow: 0 0 9px var(--success);
        }

        .table-record-count {
          color: var(--text-muted);
          font-size: 9px;
        }

        .table-scroll {
          width: 100%;
          overflow-x: auto;
        }

        .partnership-table {
          width: 100%;
          min-width: 1050px;
          border-collapse: collapse;
          text-align: left;
        }

        .partnership-table th {
          padding: 13px 13px;
          background: var(--background-secondary);
          color: var(--text-muted);
          font-size: 9px;
          font-weight: 750;
          letter-spacing: 0.065em;
          text-transform: uppercase;
          white-space: nowrap;
        }

        .partnership-table td {
          padding: 13px;
          border-top: 1px solid var(--border);
          font-size: 11px;
          vertical-align: middle;
        }

        .partnership-row {
          animation: rowReveal 400ms ease both;
          transition: background 160ms ease;
        }

        .partnership-row:hover {
          background: var(--background-secondary);
        }

        .brand-cell {
          display: flex;
          align-items: center;
          gap: 10px;
          min-width: 165px;
        }

        .brand-avatar {
          display: grid;
          flex: 0 0 31px;
          place-items: center;
          width: 31px;
          height: 31px;
          border: 1px solid var(--border-gold);
          border-radius: 9px;
          background: var(--gold-soft);
          color: var(--gold);
          font-size: 12px;
          font-weight: 800;
        }

        .brand-name {
          color: var(--foreground);
          font-weight: 720;
          font-size: 11px;
        }

        .brand-contact {
          color: var(--text-muted);
          font-size: 9px;
          margin-top: 4px;
        }

        .muted-cell,
        .type-cell {
          color: var(--text-secondary);
        }

        .venue-tag {
          display: inline-block;
          padding: 5px 7px;
          border: 1px solid var(--border-gold);
          border-radius: 6px;
          background: var(--gold-soft);
          color: var(--gold);
          font-size: 9px;
          font-weight: 750;
          white-space: nowrap;
        }

        .money-cell {
          color: var(--foreground);
          font-variant-numeric: tabular-nums;
          white-space: nowrap;
        }

        .gold-cell {
          color: var(--gold);
          font-weight: 750;
        }

        .status-pill {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 5px 8px;
          border: 1px solid;
          border-radius: 20px;
          font-size: 9px;
          font-weight: 750;
          white-space: nowrap;
        }

        .status-dot {
          width: 5px;
          height: 5px;
          border-radius: 50%;
        }

        .row-actions {
          display: flex;
          align-items: center;
          gap: 5px;
        }

        .action-button {
          padding: 6px 9px;
          border: 1px solid var(--border);
          border-radius: 6px;
          background: var(--surface);
          color: var(--text-secondary);
          font-size: 9px;
          font-weight: 650;
          cursor: pointer;
          transition: all 160ms ease;
        }

        .edit-action:hover {
          border-color: var(--border-gold);
          background: var(--gold-soft);
          color: var(--gold);
        }

        .delete-action:hover {
          border-color: rgba(217, 120, 120, 0.45);
          background: rgba(217, 120, 120, 0.1);
          color: #d97878;
        }

        .table-footer {
          display: flex;
          justify-content: space-between;
          gap: 12px;
          padding: 12px 16px;
          border-top: 1px solid var(--border);
          color: var(--text-muted);
          font-size: 9px;
        }

        .table-footer b {
          color: var(--gold);
        }

        .empty-state {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          min-height: 245px;
          padding: 35px 20px;
          color: var(--text-secondary);
          text-align: center;
        }

        .empty-icon {
          display: grid;
          place-items: center;
          width: 44px;
          height: 44px;
          margin-bottom: 12px;
          border: 1px solid var(--border-gold);
          border-radius: 13px;
          background: var(--gold-soft);
          color: var(--gold);
          font-size: 22px;
        }

        .empty-state h3 {
          margin: 0;
          color: var(--foreground);
          font-size: 14px;
        }

        .empty-state p {
          margin: 7px 0 15px;
          color: var(--text-muted);
          font-size: 11px;
        }

        .loading-spinner {
          width: 25px;
          height: 25px;
          border: 2px solid var(--border);
          border-top-color: var(--gold);
          border-radius: 50%;
          animation: spin 750ms linear infinite;
        }

        .secondary-button {
          padding: 9px 13px;
          border: 1px solid var(--border);
          border-radius: 8px;
          background: var(--surface);
          color: var(--foreground);
          font-size: 10px;
          font-weight: 650;
          cursor: pointer;
          transition: all 180ms ease;
        }

        .secondary-button:hover:not(:disabled) {
          border-color: var(--border-gold);
          color: var(--gold);
          transform: translateY(-1px);
        }

        .modal-backdrop {
          position: fixed;
          inset: 0;
          z-index: 10000;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 18px;
          background: rgba(0, 0, 0, 0.72);
          backdrop-filter: blur(7px);
          animation: backdropIn 180ms ease both;
        }

        .partnership-modal {
          width: 100%;
          max-width: 720px;
          max-height: 90vh;
          overflow-y: auto;
          padding: 25px;
          border: 1px solid var(--border-gold);
          border-radius: 16px;
          background: var(--background-secondary);
          color: var(--foreground);
          box-shadow: 0 24px 90px rgba(0, 0, 0, 0.35);
          animation: modalIn 260ms cubic-bezier(.2,.8,.2,1) both;
        }

        .modal-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 15px;
          margin-bottom: 23px;
        }

        .modal-header .section-eyebrow {
          margin-bottom: 7px;
          font-size: 9px;
        }

        .modal-header h2 {
          margin: 0;
          font-size: 20px;
          letter-spacing: -0.035em;
        }

        .modal-header p {
          margin: 7px 0 0;
          color: var(--text-secondary);
          font-size: 11px;
        }

        .modal-close {
          display: grid;
          flex: 0 0 31px;
          place-items: center;
          width: 31px;
          height: 31px;
          border: 1px solid var(--border);
          border-radius: 8px;
          background: var(--surface);
          color: var(--text-secondary);
          font-size: 20px;
          cursor: pointer;
          transition: all 160ms ease;
        }

        .modal-close:hover:not(:disabled) {
          border-color: var(--border-gold);
          color: var(--gold);
          transform: rotate(90deg);
        }

        .modal-form-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 15px;
        }

        .form-field {
          min-width: 0;
        }

        .form-field input:focus,
        .form-field select:focus,
        .form-field textarea:focus {
          border-color: var(--gold) !important;
          box-shadow: 0 0 0 3px var(--gold-soft);
        }

        .description-field {
          margin-top: 17px;
        }

        .form-error {
          margin-top: 14px;
          padding: 10px 12px;
          border: 1px solid rgba(217, 120, 120, 0.25);
          border-radius: 8px;
          background: rgba(190, 70, 70, 0.1);
          color: #d97878;
          font-size: 11px;
        }

        .modal-footer {
          display: flex;
          justify-content: flex-end;
          gap: 9px;
          margin-top: 22px;
          padding-top: 17px;
          border-top: 1px solid var(--border);
        }

        .modal-save {
          min-width: 145px;
        }

        .page-enter {
          animation: pageEnter 550ms cubic-bezier(.2,.7,.2,1) both;
        }

        .panel-enter {
          animation: panelEnter 600ms cubic-bezier(.2,.7,.2,1) both;
        }

        @keyframes pageEnter {
          from { opacity: 0; transform: translateY(13px); }
          to { opacity: 1; transform: translateY(0); }
        }

        @keyframes panelEnter {
          from { opacity: 0; transform: translateY(16px); }
          to { opacity: 1; transform: translateY(0); }
        }

        @keyframes cardReveal {
          from { opacity: 0; transform: translateY(13px) scale(.985); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }

        @keyframes rowReveal {
          from { opacity: 0; transform: translateX(-7px); }
          to { opacity: 1; transform: translateX(0); }
        }

        @keyframes backdropIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @keyframes modalIn {
          from { opacity: 0; transform: translateY(13px) scale(.985); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }

        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        @media (max-width: 1150px) {
          .partnership-kpis {
            grid-template-columns: repeat(3, minmax(0, 1fr));
          }

          .filters-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 700px) {
          .partnerships-page {
            padding: 25px 16px 45px;
          }

          .partnership-kpis {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 9px;
          }

          .partnership-kpi {
            padding: 14px;
          }

          .kpi-value {
            font-size: 21px;
          }

          .directory-panel {
            padding: 14px;
          }

          .filters-grid {
            grid-template-columns: 1fr;
          }

          .partnership-modal {
            padding: 19px;
          }

          .table-footer {
            flex-direction: column;
          }
        }

        @media (max-width: 430px) {
          .modal-form-grid {
            grid-template-columns: 1fr;
          }

          .partnerships-header {
            gap: 16px;
          }

          .partnerships-header .primary-button {
            width: 100%;
          }

          .partnership-kpis {
            grid-template-columns: 1fr 1fr;
          }

          .kpi-topline {
            font-size: 9px;
          }

          .modal-footer {
            flex-direction: column-reverse;
          }

          .modal-footer button {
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
