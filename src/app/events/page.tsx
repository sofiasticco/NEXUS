
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  getAll,
  putOne,
  putMany,
  removeOne,
} from "@/lib/nexusDB";

type EventStatus = "Upcoming" | "Completed" | "Cancelled";
type Tier = "Bronze" | "Silver" | "Gold" | "VIP";

type NightEvent = {
  id: number;
  name: string;
  venue: string;
  date: string;
  time: string;
  category: string;
  capacity: number;
  description: string;
  status: EventStatus;
  attendeeIds: number[];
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

const venues = [
  "LA FLACA",
  "TROPIC",
  "AURA",
  "NEXT LEVEL",
  "FOREST",
  "GOOD",
];

const categories = [
  "Club Night",
  "Live Music",
  "Electronic",
  "Latin",
  "Special Event",
  "Private Event",
];

const statuses: EventStatus[] = [
  "Upcoming",
  "Completed",
  "Cancelled",
];

const initialEvents: NightEvent[] = [
  {
    id: 1,
    name: "Golden Friday",
    venue: "AURA",
    date: "2026-11-27",
    time: "23:00",
    category: "Club Night",
    capacity: 500,
    description:
      "A premium Friday night experience with commercial and house music.",
    status: "Upcoming",
    attendeeIds: [],
  },
  {
    id: 2,
    name: "Latin Heat",
    venue: "TROPIC",
    date: "2026-11-28",
    time: "23:30",
    category: "Latin",
    capacity: 650,
    description:
      "A night dedicated to reggaeton, Latin hits and urban music.",
    status: "Upcoming",
    attendeeIds: [],
  },
  {
    id: 3,
    name: "Next Level Sessions",
    venue: "NEXT LEVEL",
    date: "2026-12-04",
    time: "23:00",
    category: "Electronic",
    capacity: 800,
    description:
      "Electronic music night featuring guest DJs and special performances.",
    status: "Upcoming",
    attendeeIds: [],
  },
  {
    id: 4,
    name: "Forest Sounds",
    venue: "FOREST",
    date: "2026-12-05",
    time: "22:30",
    category: "Live Music",
    capacity: 450,
    description:
      "An immersive music experience with live performances and DJs.",
    status: "Upcoming",
    attendeeIds: [],
  },
  {
    id: 5,
    name: "La Flaca Club Night",
    venue: "LA FLACA",
    date: "2026-12-11",
    time: "23:00",
    category: "Club Night",
    capacity: 400,
    description:
      "A signature night with a mix of current hits and classic tracks.",
    status: "Upcoming",
    attendeeIds: [],
  },
  {
    id: 6,
    name: "Good Vibes Party",
    venue: "GOOD",
    date: "2026-12-12",
    time: "23:00",
    category: "Special Event",
    capacity: 550,
    description:
      "A special party focused on social experiences and entertainment.",
    status: "Upcoming",
    attendeeIds: [],
  },
];

const emptyForm = {
  name: "",
  venue: "AURA",
  date: "",
  time: "23:00",
  category: "Club Night",
  capacity: "500",
  description: "",
  status: "Upcoming" as EventStatus,
};

function formatDate(value: string) {
  if (!value) return "—";
  const parts = value.split("-");
  return parts.length === 3
    ? `${parts[2]}/${parts[1]}/${parts[0]}`
    : value;
}

function formatPercent(value: number) {
  return `${Math.round(value)}%`;
}

function getTier(points: number): Tier {
  if (points >= 1800) return "VIP";
  if (points >= 1100) return "Gold";
  if (points >= 550) return "Silver";
  return "Bronze";
}

function statusColors(status: EventStatus) {
  const colors: Record<EventStatus, { background: string; color: string }> = {
    Upcoming: {
      background: "rgba(226,199,131,0.15)",
      color: "#C6A45B",
    },
    Completed: {
      background: "rgba(125,180,137,0.15)",
      color: "#65A879",
    },
    Cancelled: {
      background: "rgba(229,138,128,0.15)",
      color: "#D77E73",
    },
  };

  return colors[status];
}

export default function EventsPage() {
  const [events, setEvents] = useState<NightEvent[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<NightEvent | null>(null);

  const [form, setForm] = useState({ ...emptyForm });
  const [search, setSearch] = useState("");
  const [venueFilter, setVenueFilter] = useState("All venues");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [categoryFilter, setCategoryFilter] = useState("All categories");
  const [customerSearch, setCustomerSearch] = useState("");

  // LOAD DATA
  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      try {
        const [savedEvents, savedCustomers] = await Promise.all([
          getAll<NightEvent>("events"),
          getAll<Customer>("customers"),
        ]);

        let finalEvents = savedEvents;

        if (savedEvents.length === 0) {
          await putMany<NightEvent>("events", initialEvents);
          finalEvents = initialEvents;
        }

        if (!cancelled) {
          setEvents(finalEvents);
          setCustomers(savedCustomers);
        }
      } catch (error) {
        console.error("Error loading events:", error);
        alert(
          "No se han podido cargar los eventos. Comprueba la conexión con IndexedDB."
        );
      } finally {
        if (!cancelled) setLoaded(true);
      }
    }

    loadData();

    return () => {
      cancelled = true;
    };
  }, []);

  // CALCULATED DATA
  const totalAttendees = events.reduce(
    (sum, event) => sum + event.attendeeIds.length,
    0
  );

  const upcomingEvents = events.filter(
    (event) => event.status === "Upcoming"
  );

  const completedEvents = events.filter(
    (event) => event.status === "Completed"
  );

  const totalCapacity = upcomingEvents.reduce(
    (sum, event) => sum + event.capacity,
    0
  );

  const upcomingAttendees = upcomingEvents.reduce(
    (sum, event) => sum + event.attendeeIds.length,
    0
  );

  const occupancy =
    totalCapacity > 0
      ? (upcomingAttendees / totalCapacity) * 100
      : 0;

  const filteredEvents = useMemo(() => {
    const term = search.trim().toLowerCase();

    return events
      .filter((event) => {
        const matchesSearch =
          event.name.toLowerCase().includes(term) ||
          event.venue.toLowerCase().includes(term) ||
          event.category.toLowerCase().includes(term);

        const matchesVenue =
          venueFilter === "All venues" || event.venue === venueFilter;

        const matchesStatus =
          statusFilter === "All statuses" || event.status === statusFilter;

        const matchesCategory =
          categoryFilter === "All categories" ||
          event.category === categoryFilter;

        return (
          matchesSearch &&
          matchesVenue &&
          matchesStatus &&
          matchesCategory
        );
      })
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [events, search, venueFilter, statusFilter, categoryFilter]);

  const matchingCustomers = useMemo(() => {
    const term = customerSearch.trim().toLowerCase();

    if (!term) return [];

    return customers
      .filter(
        (customer) =>
          customer.name.toLowerCase().includes(term) ||
          customer.email.toLowerCase().includes(term) ||
          String(customer.id).includes(term)
      )
      .slice(0, 10);
  }, [customers, customerSearch]);

  const venueSummary = venues.map((venue) => {
    const venueEvents = events.filter((event) => event.venue === venue);

    return {
      venue,
      count: venueEvents.length,
      attendees: venueEvents.reduce(
        (sum, event) => sum + event.attendeeIds.length,
        0
      ),
    };
  });

  // FORM FUNCTIONS
  function openNewForm() {
    setEditingId(null);
    setForm({ ...emptyForm });
    setShowForm(true);
  }

  function openEditForm(event: NightEvent) {
    setEditingId(event.id);

    setForm({
      name: event.name,
      venue: event.venue,
      date: event.date,
      time: event.time,
      category: event.category,
      capacity: String(event.capacity),
      description: event.description,
      status: event.status,
    });

    setSelectedEvent(null);
    setShowForm(true);
  }

  async function saveEvent() {
    if (saving) return;

    if (!form.name.trim()) {
      alert("Introduce el nombre del evento.");
      return;
    }

    if (!form.date) {
      alert("Selecciona una fecha para el evento.");
      return;
    }

    const capacity = Number(form.capacity);

    if (!Number.isInteger(capacity) || capacity <= 0) {
      alert("Introduce un aforo válido.");
      return;
    }

    const currentEvent =
      editingId !== null
        ? events.find((event) => event.id === editingId)
        : null;

    if (currentEvent && capacity < currentEvent.attendeeIds.length) {
      alert(
        "El aforo no puede ser inferior al número de asistentes registrados."
      );
      return;
    }

    const eventToSave: NightEvent = {
      id:
        editingId !== null
          ? editingId
          : events.length > 0
            ? Math.max(...events.map((event) => event.id)) + 1
            : 1,
      name: form.name.trim(),
      venue: form.venue,
      date: form.date,
      time: form.time,
      category: form.category,
      capacity,
      description: form.description.trim(),
      status: form.status,
      attendeeIds: currentEvent?.attendeeIds ?? [],
    };

    setSaving(true);

    try {
      await putOne<NightEvent>("events", eventToSave);

      setEvents((previous) => {
        if (editingId !== null) {
          return previous.map((event) =>
            event.id === editingId ? eventToSave : event
          );
        }

        return [...previous, eventToSave];
      });

      setShowForm(false);
      setEditingId(null);
      setForm({ ...emptyForm });
    } catch (error) {
      console.error("Error saving event:", error);
      alert("No se ha podido guardar el evento.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteEvent(event: NightEvent) {
    if (event.attendeeIds.length > 0) {
      alert(
        "No puedes eliminar un evento que tiene asistentes registrados. Retira primero las asistencias."
      );
      return;
    }

    if (!window.confirm(`¿Quieres eliminar el evento "${event.name}"?`)) {
      return;
    }

    try {
      await removeOne("events", event.id);

      setEvents((previous) =>
        previous.filter((item) => item.id !== event.id)
      );

      setSelectedEvent(null);
    } catch (error) {
      console.error("Error deleting event:", error);
      alert("No se ha podido eliminar el evento.");
    }
  }

  async function updateEventStatus(
    eventId: number,
    status: EventStatus
  ) {
    const event = events.find((item) => item.id === eventId);
    if (!event) return;

    const updatedEvent = { ...event, status };

    try {
      await putOne<NightEvent>("events", updatedEvent);

      setEvents((previous) =>
        previous.map((item) =>
          item.id === eventId ? updatedEvent : item
        )
      );

      setSelectedEvent(updatedEvent);
    } catch (error) {
      console.error("Error updating event status:", error);
      alert("No se ha podido actualizar el estado.");
    }
  }

  // ATTENDANCE FUNCTIONS
  async function registerAttendance(customer: Customer) {
    if (!selectedEvent || saving) return;

    const event = events.find((item) => item.id === selectedEvent.id);
    if (!event) return;

    if (event.status !== "Upcoming") {
      alert("Solo puedes registrar asistentes en eventos próximos.");
      return;
    }

    if (event.attendeeIds.includes(customer.id)) {
      alert("Este cliente ya está registrado en el evento.");
      return;
    }

    if (event.attendeeIds.length >= event.capacity) {
      alert("El evento ha alcanzado su aforo máximo.");
      return;
    }

    const updatedEvent: NightEvent = {
      ...event,
      attendeeIds: [...event.attendeeIds, customer.id],
    };

    const updatedCustomer: Customer = {
      ...customer,
      visits: customer.visits + 1,
      eventsAttended: customer.eventsAttended + 1,
      points: customer.points + 50,
      tier: getTier(customer.points + 50),
      lastVisit: event.date,
    };

    setSaving(true);

    try {
      await putOne<NightEvent>("events", updatedEvent);
      await putOne<Customer>("customers", updatedCustomer);

      setEvents((previous) =>
        previous.map((item) =>
          item.id === event.id ? updatedEvent : item
        )
      );

      setCustomers((previous) =>
        previous.map((item) =>
          item.id === customer.id ? updatedCustomer : item
        )
      );

      setSelectedEvent(updatedEvent);
      setCustomerSearch("");

      alert(
        `${customer.name} registrado correctamente. Se han añadido 50 puntos de fidelización.`
      );
    } catch (error) {
      console.error("Error registering attendance:", error);

      try {
        const [freshEvents, freshCustomers] = await Promise.all([
          getAll<NightEvent>("events"),
          getAll<Customer>("customers"),
        ]);

        setEvents(freshEvents);
        setCustomers(freshCustomers);

        const refreshedEvent = freshEvents.find(
          (item) => item.id === event.id
        );

        setSelectedEvent(refreshedEvent ?? null);
      } catch (reloadError) {
        console.error("Error reloading data:", reloadError);
      }

      alert(
        "No se ha podido completar el registro. Se han vuelto a cargar los datos para comprobar el estado."
      );
    } finally {
      setSaving(false);
    }
  }

  async function removeAttendance(customerId: number) {
    if (!selectedEvent || saving) return;

    const event = events.find((item) => item.id === selectedEvent.id);
    if (!event) return;

    const customer = customers.find((item) => item.id === customerId);

    if (
      !window.confirm(
        `¿Retirar a ${customer?.name ?? "este cliente"} de la lista de asistentes?`
      )
    ) {
      return;
    }

    const updatedEvent: NightEvent = {
      ...event,
      attendeeIds: event.attendeeIds.filter((id) => id !== customerId),
    };

    setSaving(true);

    try {
      await putOne<NightEvent>("events", updatedEvent);

      setEvents((previous) =>
        previous.map((item) =>
          item.id === event.id ? updatedEvent : item
        )
      );

      setSelectedEvent(updatedEvent);
    } catch (error) {
      console.error("Error removing attendance:", error);
      alert("No se ha podido retirar al asistente.");
    } finally {
      setSaving(false);
    }
  }

  function getCustomerName(customerId: number) {
    return (
      customers.find((customer) => customer.id === customerId)?.name ??
      `Customer #${customerId}`
    );
  }

  if (!loaded) {
    return (
      <div className="nexus-events nexus-events-loading">
        <div className="events-loading-mark">N</div>
        <p>Loading NEXUS Events...</p>
        <style jsx>{`
          .nexus-events-loading {
            min-height: 70vh;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 14px;
            color: var(--text-secondary);
          }
          .events-loading-mark {
            width: 48px;
            height: 48px;
            display: grid;
            place-items: center;
            border: 1px solid var(--border-gold);
            border-radius: 14px;
            color: var(--gold);
            font-size: 22px;
            font-weight: 800;
            animation: eventsPulse 1.5s ease-in-out infinite;
          }
          @keyframes eventsPulse {
            50% {
              opacity: 0.45;
              transform: scale(0.94);
            }
          }
        `}</style>
      </div>
    );
  }

  return (
    <div className="nexus-events">
      <style jsx global>{`
        .nexus-events {
          min-height: 100vh;
          width: 100%;
          padding: 32px;
          color: var(--foreground);
          background:
            radial-gradient(
              circle at 90% 0%,
              rgba(198, 164, 91, 0.075),
              transparent 28%
            ),
            var(--background);
          animation: eventsPageIn 0.55s ease both;
        }

        .events-container {
          width: 100%;
          max-width: 1600px;
          margin: 0 auto;
        }

        .events-topbar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 15px;
          margin-bottom: 34px;
          animation: eventsFadeUp 0.55s ease both;
        }

        .events-back {
          color: var(--gold);
          text-decoration: none;
          font-size: 12px;
          font-weight: 700;
          transition: opacity 0.2s ease;
        }

        .events-back:hover {
          opacity: 0.7;
        }

        .events-primary,
        .events-secondary,
        .events-danger {
          border-radius: 8px;
          cursor: pointer;
          font-family: inherit;
          font-weight: 700;
          transition:
            transform 0.2s ease,
            background 0.2s ease,
            border-color 0.2s ease,
            box-shadow 0.2s ease,
            opacity 0.2s ease;
        }

        .events-primary {
          background: var(--gold);
          color: #101010;
          border: 1px solid var(--gold);
          padding: 11px 17px;
          font-size: 12px;
          box-shadow: 0 5px 18px rgba(198, 164, 91, 0.12);
        }

        .events-primary:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 8px 24px rgba(198, 164, 91, 0.22);
        }

        .events-secondary {
          background: transparent;
          color: var(--gold);
          border: 1px solid var(--border);
          padding: 9px 13px;
          font-size: 11px;
        }

        .events-secondary:hover:not(:disabled) {
          border-color: var(--border-gold);
          background: var(--gold-soft);
          transform: translateY(-1px);
        }

        .events-danger {
          background: transparent;
          color: #D77E73;
          border: 1px solid rgba(215, 126, 115, 0.4);
          padding: 8px 11px;
          font-size: 11px;
        }

        .events-danger:hover:not(:disabled) {
          background: rgba(215, 126, 115, 0.1);
          transform: translateY(-1px);
        }

        .events-primary:disabled,
        .events-secondary:disabled,
        .events-danger:disabled {
          opacity: 0.45;
          cursor: not-allowed;
          transform: none;
        }

        .events-eyebrow {
          color: var(--gold);
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 3px;
          margin-bottom: 10px;
        }

        .events-title {
          margin: 0;
          font-size: clamp(27px, 3vw, 36px);
          font-weight: 750;
          letter-spacing: -1.2px;
          line-height: 1.15;
        }

        .events-subtitle {
          color: var(--text-secondary);
          font-size: 13px;
          line-height: 1.6;
          margin-top: 10px;
          max-width: 650px;
        }

        .events-kpis {
          display: grid;
          grid-template-columns: repeat(5, minmax(0, 1fr));
          gap: 14px;
          margin: 30px 0;
        }

        .events-card,
        .events-section {
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: 13px;
          box-shadow: var(--shadow-sm);
        }

        .events-card {
          padding: 19px;
          position: relative;
          overflow: hidden;
          transition:
            transform 0.25s ease,
            border-color 0.25s ease,
            box-shadow 0.25s ease;
        }

        .events-kpis .events-card {
          animation: eventsFadeUp 0.55s ease both;
        }

        .events-kpis .events-card:nth-child(2) {
          animation-delay: 0.06s;
        }

        .events-kpis .events-card:nth-child(3) {
          animation-delay: 0.12s;
        }

        .events-kpis .events-card:nth-child(4) {
          animation-delay: 0.18s;
        }

        .events-kpis .events-card:nth-child(5) {
          animation-delay: 0.24s;
        }

        .events-card:hover {
          transform: translateY(-4px);
          border-color: var(--border-gold);
          box-shadow: var(--shadow-md);
        }

        .events-kpi-label {
          color: var(--text-secondary);
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 1.1px;
          text-transform: uppercase;
          margin-bottom: 13px;
        }

        .events-kpi-value {
          color: var(--gold-light);
          font-size: 28px;
          font-weight: 750;
          letter-spacing: -0.8px;
          font-variant-numeric: tabular-nums;
        }

        .events-kpi-note {
          color: var(--text-muted);
          font-size: 10px;
          margin-top: 8px;
          line-height: 1.5;
        }

        .events-section {
          padding: 22px;
          margin-bottom: 20px;
          animation: eventsFadeUp 0.65s ease both;
        }

        .events-section-title {
          font-size: 15px;
          font-weight: 750;
          margin: 0;
          letter-spacing: -0.2px;
        }

        .events-venue-grid {
          display: grid;
          grid-template-columns: repeat(6, minmax(0, 1fr));
          gap: 11px;
          margin-top: 18px;
        }

        .events-venue-card {
          padding: 15px;
          background: var(--background-secondary);
          border: 1px solid var(--border);
          border-radius: 10px;
          transition: all 0.22s ease;
        }

        .events-venue-card:hover {
          transform: translateY(-3px);
          border-color: var(--border-gold);
          background: var(--surface-elevated);
        }

        .events-venue-name {
          color: var(--gold);
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 0.8px;
        }

        .events-venue-number {
          font-size: 24px;
          font-weight: 750;
          margin-top: 10px;
        }

        .events-venue-note {
          color: var(--text-muted);
          font-size: 10px;
          margin-top: 4px;
        }

        .events-venue-attendees {
          color: var(--gold-light);
          font-size: 11px;
          margin-top: 9px;
        }

        .events-directory-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          flex-wrap: wrap;
          margin-bottom: 18px;
        }

        .events-result-count {
          color: var(--text-secondary);
          font-size: 11px;
        }

        .events-filters {
          display: grid;
          grid-template-columns: minmax(180px, 1.5fr) repeat(3, minmax(140px, 1fr));
          gap: 10px;
          margin-bottom: 20px;
        }

        .events-input {
          width: 100%;
          min-width: 0;
          padding: 10px 12px;
          border: 1px solid var(--border);
          border-radius: 8px;
          outline: none;
          background: var(--background-secondary);
          color: var(--foreground);
          font: inherit;
          font-size: 11px;
          transition:
            border-color 0.2s ease,
            box-shadow 0.2s ease;
        }

        .events-input:focus {
          border-color: var(--gold);
          box-shadow: 0 0 0 3px var(--gold-soft);
        }

        .events-input::placeholder {
          color: var(--text-muted);
        }

        .events-input option {
          background: var(--surface);
          color: var(--foreground);
        }

        .events-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 14px;
        }

        .events-event-card {
          display: flex;
          flex-direction: column;
          gap: 13px;
          animation: eventsFadeUp 0.45s ease both;
        }

        .events-event-top {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 10px;
        }

        .events-event-venue {
          color: var(--gold);
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 1.1px;
          margin-bottom: 7px;
        }

        .events-event-name {
          font-size: 16px;
          font-weight: 750;
          line-height: 1.3;
          margin: 0;
          overflow-wrap: anywhere;
        }

        .events-badge {
          display: inline-block;
          flex-shrink: 0;
          padding: 5px 9px;
          border-radius: 30px;
          font-size: 9px;
          font-weight: 800;
        }

        .events-event-meta {
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
          color: var(--text-secondary);
          font-size: 11px;
        }

        .events-event-category {
          color: var(--text-secondary);
          font-size: 10px;
        }

        .events-capacity-heading {
          display: flex;
          justify-content: space-between;
          gap: 10px;
          font-size: 10px;
          margin-bottom: 8px;
        }

        .events-capacity-track {
          height: 5px;
          background: var(--background-secondary);
          border-radius: 20px;
          overflow: hidden;
        }

        .events-capacity-fill {
          height: 100%;
          background: linear-gradient(90deg, var(--gold), var(--gold-light));
          border-radius: 20px;
          transition: width 0.8s cubic-bezier(0.2, 0.7, 0.2, 1);
          box-shadow: 0 0 10px rgba(198, 164, 91, 0.25);
        }

        .events-card-actions {
          display: flex;
          gap: 8px;
          margin-top: auto;
          padding-top: 4px;
        }

        .events-card-actions button {
          flex: 1;
        }

        .events-empty {
          text-align: center;
          padding: 42px 20px;
          color: var(--text-secondary);
          font-size: 12px;
          border: 1px dashed var(--border);
          border-radius: 10px;
        }

        .events-footer {
          color: var(--text-muted);
          font-size: 9px;
          text-align: center;
          letter-spacing: 1.1px;
          padding: 12px 0 25px;
        }

        .events-modal-overlay {
          position: fixed;
          inset: 0;
          z-index: 100;
          display: flex;
          justify-content: center;
          align-items: center;
          padding: 20px;
          overflow-y: auto;
          background: rgba(0, 0, 0, 0.72);
          backdrop-filter: blur(8px);
          animation: eventsOverlayIn 0.2s ease both;
        }

        .events-modal {
          width: 100%;
          max-width: 700px;
          max-height: 90vh;
          overflow-y: auto;
          padding: 25px;
          border: 1px solid var(--border-gold);
          border-radius: 15px;
          background: var(--surface);
          color: var(--foreground);
          box-shadow: 0 25px 80px rgba(0, 0, 0, 0.4);
          animation: eventsModalIn 0.3s cubic-bezier(0.2, 0.8, 0.2, 1) both;
        }

        .events-modal-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 12px;
          margin-bottom: 22px;
        }

        .events-modal-title {
          font-size: 21px;
          font-weight: 750;
          margin: 0;
        }

        .events-form-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 14px;
        }

        .events-field {
          display: flex;
          flex-direction: column;
          gap: 7px;
          min-width: 0;
        }

        .events-field-full {
          grid-column: 1 / -1;
        }

        .events-field-label {
          color: var(--text-secondary);
          font-size: 10px;
          font-weight: 700;
        }

        .events-form-actions {
          display: flex;
          justify-content: flex-end;
          gap: 10px;
          margin-top: 23px;
        }

        .events-detail-stats {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 10px;
          margin: 22px 0;
        }

        .events-detail-stat {
          padding: 14px;
          background: var(--background-secondary);
          border: 1px solid var(--border);
          border-radius: 9px;
        }

        .events-detail-stat-label {
          color: var(--text-secondary);
          font-size: 9px;
          letter-spacing: 0.8px;
          text-transform: uppercase;
          margin-bottom: 9px;
        }

        .events-detail-stat-value {
          font-size: 17px;
          font-weight: 750;
          overflow-wrap: anywhere;
        }

        .events-modal-divider {
          border: 0;
          border-top: 1px solid var(--border);
          margin: 22px 0;
        }

        .events-subsection-title {
          font-size: 14px;
          font-weight: 750;
          margin: 0 0 7px;
        }

        .events-help-text {
          color: var(--text-secondary);
          font-size: 10px;
          line-height: 1.6;
          margin: 0 0 13px;
        }

        .events-customer-results {
          border: 1px solid var(--border);
          border-radius: 9px;
          margin-top: 8px;
          overflow: hidden;
        }

        .events-customer-row,
        .events-attendee-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
          padding: 11px;
        }

        .events-customer-row + .events-customer-row {
          border-top: 1px solid var(--border);
        }

        .events-attendee-list {
          display: grid;
          gap: 8px;
          max-height: 230px;
          overflow-y: auto;
        }

        .events-attendee-row {
          background: var(--background-secondary);
          border: 1px solid transparent;
          border-radius: 8px;
          transition: border-color 0.2s ease;
        }

        .events-attendee-row:hover {
          border-color: var(--border-gold);
        }

        .events-person-name {
          font-size: 11px;
          font-weight: 750;
        }

        .events-person-detail {
          color: var(--text-secondary);
          font-size: 9px;
          margin-top: 4px;
          overflow-wrap: anywhere;
        }

        .events-attendee-actions {
          display: flex;
          justify-content: space-between;
          gap: 10px;
          flex-wrap: wrap;
          margin-top: 24px;
        }

        .events-note {
          color: var(--text-muted);
          font-size: 9px;
          line-height: 1.6;
          margin-top: 14px;
        }

        @keyframes eventsPageIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }

        @keyframes eventsFadeUp {
          from {
            opacity: 0;
            transform: translateY(15px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes eventsOverlayIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }

        @keyframes eventsModalIn {
          from {
            opacity: 0;
            transform: translateY(15px) scale(0.98);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        @media (max-width: 1150px) {
          .events-kpis {
            grid-template-columns: repeat(3, minmax(0, 1fr));
          }

          .events-venue-grid {
            grid-template-columns: repeat(3, minmax(0, 1fr));
          }

          .events-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 760px) {
          .nexus-events {
            padding: 22px 16px;
          }

          .events-kpis {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 10px;
          }

          .events-card {
            padding: 15px;
          }

          .events-kpi-value {
            font-size: 24px;
          }

          .events-venue-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .events-filters {
            grid-template-columns: 1fr 1fr;
          }

          .events-grid {
            grid-template-columns: 1fr;
          }

          .events-section {
            padding: 16px;
          }

          .events-detail-stats {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 480px) {
          .events-kpis {
            grid-template-columns: 1fr 1fr;
          }

          .events-filters {
            grid-template-columns: 1fr;
          }

          .events-form-grid {
            grid-template-columns: 1fr;
          }

          .events-field-full {
            grid-column: auto;
          }

          .events-modal {
            padding: 18px;
          }

          .events-modal-overlay {
            padding: 10px;
          }

          .events-modal-header {
            align-items: flex-start;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .nexus-events *,
          .nexus-events *::before,
          .nexus-events *::after {
            animation-duration: 0.01ms !important;
            animation-iteration-count: 1 !important;
            scroll-behavior: auto !important;
            transition-duration: 0.01ms !important;
          }
        }
      `}</style>

      <div className="events-container">
        {/* TOP BAR */}
        <div className="events-topbar">
          <a href="/" className="events-back">
            ← Back to Dashboard
          </a>

          <button className="events-primary" onClick={openNewForm}>
            + Create Event
          </button>
        </div>

        {/* HEADER */}
        <header>
          <div className="events-eyebrow">
            NEXUS NIGHTLIFE MANAGEMENT SYSTEM
          </div>

          <h1 className="events-title">Events & Attendance</h1>

          <p className="events-subtitle">
            Manage events, capacity and customer attendance across all NEXUS
            venues.
          </p>
        </header>

        {/* KPIS */}
        <section className="events-kpis">
          <div className="events-card">
            <div className="events-kpi-label">Total Events</div>
            <div className="events-kpi-value">{events.length}</div>
            <div className="events-kpi-note">All registered events</div>
          </div>

          <div className="events-card">
            <div className="events-kpi-label">Upcoming Events</div>
            <div className="events-kpi-value">{upcomingEvents.length}</div>
            <div className="events-kpi-note">Scheduled events</div>
          </div>

          <div className="events-card">
            <div className="events-kpi-label">Completed Events</div>
            <div className="events-kpi-value">{completedEvents.length}</div>
            <div className="events-kpi-note">Events marked as completed</div>
          </div>

          <div className="events-card">
            <div className="events-kpi-label">Total Attendance</div>
            <div className="events-kpi-value">{totalAttendees}</div>
            <div className="events-kpi-note">Registered attendance records</div>
          </div>

          <div className="events-card">
            <div className="events-kpi-label">Upcoming Occupancy</div>
            <div className="events-kpi-value">{formatPercent(occupancy)}</div>
            <div className="events-kpi-note">
              Registered attendees vs. total capacity
            </div>
          </div>
        </section>

        {/* VENUE OVERVIEW */}
        <section className="events-section">
          <h2 className="events-section-title">Events by Venue</h2>

          <div className="events-venue-grid">
            {venueSummary.map((item) => (
              <div className="events-venue-card" key={item.venue}>
                <div className="events-venue-name">{item.venue}</div>
                <div className="events-venue-number">{item.count}</div>
                <div className="events-venue-note">Events</div>
                <div className="events-venue-attendees">
                  {item.attendees} attendees
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* EVENT DIRECTORY */}
        <section className="events-section">
          <div className="events-directory-heading">
            <h2 className="events-section-title">Event Directory</h2>
            <span className="events-result-count">
              {filteredEvents.length} results
            </span>
          </div>

          <div className="events-filters">
            <input
              className="events-input"
              placeholder="Search events..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />

            <select
              className="events-input"
              value={venueFilter}
              onChange={(event) => setVenueFilter(event.target.value)}
            >
              <option value="All venues">All venues</option>
              {venues.map((venue) => (
                <option key={venue} value={venue}>
                  {venue}
                </option>
              ))}
            </select>

            <select
              className="events-input"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <option value="All statuses">All statuses</option>
              {statuses.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>

            <select
              className="events-input"
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
            >
              <option value="All categories">All categories</option>
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>

          <div className="events-grid">
            {filteredEvents.map((event) => {
              const percentage =
                event.capacity > 0
                  ? (event.attendeeIds.length / event.capacity) * 100
                  : 0;

              const badge = statusColors(event.status);

              return (
                <div className="events-card events-event-card" key={event.id}>
                  <div className="events-event-top">
                    <div>
                      <div className="events-event-venue">{event.venue}</div>
                      <h3 className="events-event-name">{event.name}</h3>
                    </div>

                    <span
                      className="events-badge"
                      style={{
                        background: badge.background,
                        color: badge.color,
                      }}
                    >
                      {event.status}
                    </span>
                  </div>

                  <div className="events-event-meta">
                    <span>◷ {formatDate(event.date)}</span>
                    <span>{event.time}</span>
                  </div>

                  <div className="events-event-category">{event.category}</div>

                  <div>
                    <div className="events-capacity-heading">
                      <span style={{ color: "var(--text-secondary)" }}>
                        Capacity
                      </span>
                      <span style={{ color: "var(--gold-light)" }}>
                        {event.attendeeIds.length} / {event.capacity}
                      </span>
                    </div>

                    <div className="events-capacity-track">
                      <div
                        className="events-capacity-fill"
                        style={{
                          width: `${Math.min(percentage, 100)}%`,
                        }}
                      />
                    </div>
                  </div>

                  <div className="events-card-actions">
                    <button
                      className="events-secondary"
                      onClick={() => {
                        setSelectedEvent(event);
                        setCustomerSearch("");
                      }}
                    >
                      Manage
                    </button>

                    <button
                      className="events-secondary"
                      onClick={() => openEditForm(event)}
                    >
                      Edit
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {filteredEvents.length === 0 && (
            <div className="events-empty">
              No events found. Try changing your filters.
            </div>
          )}
        </section>

        <footer className="events-footer">
          NEXUS NIGHTLIFE MANAGEMENT SYSTEM · EVENTS & ATTENDANCE
        </footer>
      </div>

      {/* CREATE / EDIT EVENT MODAL */}
      {showForm && (
        <div
          className="events-modal-overlay"
          onClick={(event) => {
            if (event.target === event.currentTarget && !saving) {
              setShowForm(false);
            }
          }}
        >
          <div className="events-modal">
            <div className="events-modal-header">
              <div>
                <div className="events-eyebrow">EVENT MANAGEMENT</div>
                <h2 className="events-modal-title">
                  {editingId !== null ? "Edit Event" : "New Event"}
                </h2>
              </div>

              <button
                className="events-secondary"
                onClick={() => setShowForm(false)}
                disabled={saving}
              >
                ✕ Close
              </button>
            </div>

            <div className="events-form-grid">
              <label className="events-field events-field-full">
                <span className="events-field-label">Event Name *</span>
                <input
                  className="events-input"
                  placeholder="e.g. Golden Friday"
                  value={form.name}
                  onChange={(event) =>
                    setForm({ ...form, name: event.target.value })
                  }
                />
              </label>

              <label className="events-field">
                <span className="events-field-label">Venue</span>
                <select
                  className="events-input"
                  value={form.venue}
                  onChange={(event) =>
                    setForm({ ...form, venue: event.target.value })
                  }
                >
                  {venues.map((venue) => (
                    <option key={venue} value={venue}>
                      {venue}
                    </option>
                  ))}
                </select>
              </label>

              <label className="events-field">
                <span className="events-field-label">Category</span>
                <select
                  className="events-input"
                  value={form.category}
                  onChange={(event) =>
                    setForm({ ...form, category: event.target.value })
                  }
                >
                  {categories.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </label>

              <label className="events-field">
                <span className="events-field-label">Date *</span>
                <input
                  type="date"
                  className="events-input"
                  value={form.date}
                  onChange={(event) =>
                    setForm({ ...form, date: event.target.value })
                  }
                />
              </label>

              <label className="events-field">
                <span className="events-field-label">Time</span>
                <input
                  type="time"
                  className="events-input"
                  value={form.time}
                  onChange={(event) =>
                    setForm({ ...form, time: event.target.value })
                  }
                />
              </label>

              <label className="events-field">
                <span className="events-field-label">Capacity</span>
                <input
                  type="number"
                  min="1"
                  className="events-input"
                  value={form.capacity}
                  onChange={(event) =>
                    setForm({ ...form, capacity: event.target.value })
                  }
                />
              </label>

              <label className="events-field">
                <span className="events-field-label">Status</span>
                <select
                  className="events-input"
                  value={form.status}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      status: event.target.value as EventStatus,
                    })
                  }
                >
                  {statuses.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </label>

              <label className="events-field events-field-full">
                <span className="events-field-label">Description</span>
                <textarea
                  className="events-input"
                  style={{
                    minHeight: "90px",
                    resize: "vertical",
                  }}
                  placeholder="Describe the event..."
                  value={form.description}
                  onChange={(event) =>
                    setForm({ ...form, description: event.target.value })
                  }
                />
              </label>
            </div>

            <div className="events-form-actions">
              <button
                className="events-secondary"
                onClick={() => setShowForm(false)}
                disabled={saving}
              >
                Cancel
              </button>

              <button
                className="events-primary"
                onClick={saveEvent}
                disabled={saving}
              >
                {saving
                  ? "Saving..."
                  : editingId !== null
                    ? "Save Changes"
                    : "Create Event"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EVENT DETAILS AND ATTENDANCE MODAL */}
      {selectedEvent && (
        <div
          className="events-modal-overlay"
          onClick={(event) => {
            if (event.target === event.currentTarget && !saving) {
              setSelectedEvent(null);
            }
          }}
        >
          <div className="events-modal">
            <div className="events-modal-header">
              <div>
                <div className="events-eyebrow">EVENT PROFILE</div>
                <h2 className="events-modal-title" style={{ fontSize: "24px" }}>
                  {selectedEvent.name}
                </h2>
                <div
                  style={{
                    color: "var(--gold)",
                    fontSize: "11px",
                    fontWeight: 800,
                    marginTop: "7px",
                  }}
                >
                  {selectedEvent.venue}
                </div>
              </div>

              <button
                className="events-secondary"
                onClick={() => setSelectedEvent(null)}
                disabled={saving}
              >
                ✕ Close
              </button>
            </div>

            <div className="events-detail-stats">
              <div className="events-detail-stat">
                <div className="events-detail-stat-label">Date</div>
                <div className="events-detail-stat-value">
                  {formatDate(selectedEvent.date)}
                </div>
              </div>

              <div className="events-detail-stat">
                <div className="events-detail-stat-label">Time</div>
                <div className="events-detail-stat-value">
                  {selectedEvent.time}
                </div>
              </div>

              <div className="events-detail-stat">
                <div className="events-detail-stat-label">Attendees</div>
                <div
                  className="events-detail-stat-value"
                  style={{ color: "var(--gold-light)" }}
                >
                  {selectedEvent.attendeeIds.length}
                </div>
              </div>

              <div className="events-detail-stat">
                <div className="events-detail-stat-label">Capacity</div>
                <div className="events-detail-stat-value">
                  {selectedEvent.capacity}
                </div>
              </div>
            </div>

            {selectedEvent.description && (
              <p
                style={{
                  color: "var(--text-secondary)",
                  fontSize: "11px",
                  lineHeight: 1.7,
                  marginBottom: "22px",
                }}
              >
                {selectedEvent.description}
              </p>
            )}

            {/* STATUS */}
            <label className="events-field" style={{ marginBottom: "22px" }}>
              <span className="events-field-label">Event Status</span>
              <select
                className="events-input"
                value={selectedEvent.status}
                disabled={saving}
                onChange={(event) =>
                  updateEventStatus(
                    selectedEvent.id,
                    event.target.value as EventStatus
                  )
                }
              >
                {statuses.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </label>

            <hr className="events-modal-divider" />

            {/* ADD CUSTOMER */}
            <div>
              <h3 className="events-subsection-title">
                Register Attendance
              </h3>

              <p className="events-help-text">
                Search for an existing customer to register them for this
                event. Each registration adds 50 loyalty points and updates
                their attendance history.
              </p>

              <input
                className="events-input"
                placeholder="Search customer by name, email or ID..."
                value={customerSearch}
                onChange={(event) => setCustomerSearch(event.target.value)}
                disabled={saving || selectedEvent.status !== "Upcoming"}
              />

              {matchingCustomers.length > 0 && (
                <div className="events-customer-results">
                  {matchingCustomers.map((customer) => {
                    const alreadyRegistered =
                      selectedEvent.attendeeIds.includes(customer.id);

                    return (
                      <div className="events-customer-row" key={customer.id}>
                        <div>
                          <div className="events-person-name">
                            {customer.name}
                          </div>
                          <div className="events-person-detail">
                            {customer.email} · {customer.tier}
                          </div>
                        </div>

                        <button
                          className="events-secondary"
                          style={{
                            opacity: alreadyRegistered ? 0.5 : 1,
                          }}
                          disabled={alreadyRegistered || saving}
                          onClick={() => registerAttendance(customer)}
                        >
                          {alreadyRegistered ? "Registered" : "Add"}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {customerSearch.trim() && matchingCustomers.length === 0 && (
                <p className="events-help-text" style={{ marginTop: "10px" }}>
                  No customers found. Add the customer in Customer CRM first.
                </p>
              )}

              {selectedEvent.status !== "Upcoming" && (
                <p className="events-help-text" style={{ marginTop: "10px" }}>
                  Attendance registration is only available for upcoming
                  events.
                </p>
              )}
            </div>

            <hr className="events-modal-divider" />

            {/* ATTENDEE LIST */}
            <div>
              <div className="events-directory-heading">
                <h3 className="events-subsection-title" style={{ margin: 0 }}>
                  Attendee List
                </h3>

                <span
                  style={{
                    color: "var(--gold)",
                    fontSize: "11px",
                    fontWeight: 800,
                  }}
                >
                  {selectedEvent.attendeeIds.length} / {selectedEvent.capacity}
                </span>
              </div>

              {selectedEvent.attendeeIds.length === 0 ? (
                <p className="events-help-text" style={{ padding: "12px 0" }}>
                  No attendees registered yet.
                </p>
              ) : (
                <div className="events-attendee-list">
                  {selectedEvent.attendeeIds.map((customerId) => {
                    const customer = customers.find(
                      (item) => item.id === customerId
                    );

                    return (
                      <div
                        className="events-attendee-row"
                        key={customerId}
                      >
                        <div>
                          <div className="events-person-name">
                            {getCustomerName(customerId)}
                          </div>
                          <div className="events-person-detail">
                            {customer?.email ?? "Customer record unavailable"}
                          </div>
                        </div>

                        <button
                          className="events-danger"
                          disabled={saving}
                          onClick={() => removeAttendance(customerId)}
                        >
                          Remove
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="events-attendee-actions">
              <button
                className="events-danger"
                disabled={saving}
                onClick={() => deleteEvent(selectedEvent)}
              >
                Delete Event
              </button>

              <button
                className="events-primary"
                disabled={saving}
                onClick={() => openEditForm(selectedEvent)}
              >
                Edit Event
              </button>
            </div>

            <p className="events-note">
              Note: Removing an attendee from this list does not automatically
              reverse previously awarded loyalty points.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
