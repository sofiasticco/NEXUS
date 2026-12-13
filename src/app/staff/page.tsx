"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { getAll, putMany, putOne, removeOne } from "@/lib/nexusDB";

const VENUES = [
  "LA FLACA",
  "TROPIC",
  "AURA",
  "NEXT LEVEL",
  "FOREST",
  "GOOD",
];

const ROLES = [
  "Manager",
  "Waiter",
  "Runner",
  "Bartender",
  "Dishwasher",
  "Security",
  "Ticket Booth",
  "Host / Hostess",
  "Cleaning",
  "DJ / Technician",
  "Other",
];

const FEEDBACK_CATEGORIES = [
  "Leadership",
  "Teamwork",
  "Reliability",
  "Performance",
  "Communication",
] as const;

const DEMO_SEED_KEY = "nexus-staff-demo-seeded-v1";
const DEMO_STAFF_COUNTS = [25, 25, 25, 18, 18, 18] as const;

type StaffMember = {
  id: string;
  firstName: string;
  lastName: string;
  age: number;
  venue: string;
  role: string;
  employeeType: "Manager" | "Employee";
  experienceYears: number;
  joinedAt: string;
  status: "Active" | "Inactive";
  hourlyRate: number;
  notes: string;
  isDemo?: boolean;
};

type StaffShift = {
  id: string;
  employeeId: string;
  employeeName: string;
  venue: string;
  date: string;
  hours: number;
  hourlyRate: number;
  cost: number;
  role: string;
  status: "Completed" | "Scheduled";
};

type StaffFeedback = {
  id: string;
  subjectId: string;
  subjectName: string;
  subjectType: "Manager" | "Employee";
  venue: string;
  category: (typeof FEEDBACK_CATEGORIES)[number];
  rating: number;
  comment: string;
  createdAt: string;
  anonymous: true;
};

type Sale = {
  id: number;
  venue: string;
  date: string;
  total: number;
};

type Tab =
  | "overview"
  | "managers"
  | "employees"
  | "shifts"
  | "feedback";

type ModalType = "staff" | "shift" | "feedback" | null;

const emptyStaffForm = {
  firstName: "",
  lastName: "",
  age: "",
  venue: VENUES[0],
  role: "Waiter",
  employeeType: "Employee" as "Manager" | "Employee",
  experienceYears: "",
  joinedAt: new Date().toISOString().slice(0, 10),
  status: "Active" as "Active" | "Inactive",
  hourlyRate: "",
  notes: "",
};

const emptyShiftForm = {
  employeeId: "",
  date: new Date().toISOString().slice(0, 10),
  hours: "",
  hourlyRate: "",
  status: "Completed" as "Completed" | "Scheduled",
};

const emptyFeedbackForm = {
  subjectId: "",
  category: "Teamwork" as (typeof FEEDBACK_CATEGORIES)[number],
  rating: 5,
  comment: "",
};

function createId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function money(value: number) {
  return new Intl.NumberFormat("es-ES", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  }).format(Number.isFinite(value) ? value : 0);
}

function monthKey(date: string) {
  return date?.slice(0, 7) || "";
}

function average(values: number[]) {
  if (!values.length) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function initials(member: Pick<StaffMember, "firstName" | "lastName">) {
  return `${member.firstName.charAt(0)}${member.lastName.charAt(0)}`.toUpperCase();
}

function buildDemoStaff(): StaffMember[] {
  const firstNames = [
    "Lucía", "Martín", "Sofía", "Hugo", "Valeria", "Daniel",
    "Paula", "Mateo", "Carla", "Alejandro", "Alba", "Diego",
    "Claudia", "Pablo", "Emma", "Adrián", "Nora", "Lucas",
    "Irene", "Mario", "Vega", "Álvaro", "Julia", "Marcos",
    "Elena", "Leo", "Aitana", "Gabriel", "Marta", "Bruno",
    "Candela", "David", "Noa", "Sergio", "Ariadna", "Nicolás",
    "Celia", "Andrés", "Inés", "Raúl", "Miriam", "Javier",
  ];

  const lastNames = [
    "García López", "Martínez Ruiz", "Sánchez Martín",
    "Fernández Díaz", "Pérez Romero", "Gómez Navarro",
    "Díaz Torres", "Álvarez Moreno", "Romero Gil",
    "Alonso Serrano", "Gutiérrez Molina", "Navarro Ortega",
    "Torres Rubio", "Domínguez Castro", "Vázquez Ramos",
    "Ramos Iglesias", "Gil Medina", "Castro León",
    "Serrano Vega", "Morales Cano", "Ortiz Delgado",
    "Rubio Márquez", "Marín Santos", "Iglesias Reyes",
    "Medina Fuentes", "Cortés Prieto", "Lozano Núñez",
    "Molina Campos", "Delgado Herrera", "Suárez Flores",
    "Cabrera Pascual", "Vega Rojas", "Reyes Calvo",
    "Herrera Pardo", "Cano Benítez", "Santos Vidal",
    "Flores Méndez", "Prieto Soler", "Rojas Esteban",
    "Calvo Arias", "Pascual Blanco", "Fuentes Pastor",
  ];

  const employeeRoles = [
    "Waiter",
    "Runner",
    "Bartender",
    "Dishwasher",
    "Security",
    "Ticket Booth",
    "Host / Hostess",
    "Cleaning",
    "DJ / Technician",
  ];

  const hourlyRates: Record<string, number> = {
    Manager: 18,
    Waiter: 11,
    Runner: 10,
    Bartender: 12,
    Dishwasher: 10,
    Security: 13,
    "Ticket Booth": 10,
    "Host / Hostess": 11,
    Cleaning: 10,
    "DJ / Technician": 15,
    Other: 10,
  };

  const now = new Date();
  const people: StaffMember[] = [];
  let globalIndex = 0;

  VENUES.forEach((venue, venueIndex) => {
    const venueCount = DEMO_STAFF_COUNTS[venueIndex] ?? 0;

    for (let index = 0; index < venueCount; index += 1) {
      const isManager = index === 0;
      const firstName = firstNames[(globalIndex * 7 + venueIndex * 3) % firstNames.length] ?? "Alex";
      const lastName = lastNames[(globalIndex * 11 + Math.floor(globalIndex / firstNames.length) * 13 + venueIndex * 5) % lastNames.length] ?? "García";
      const role = isManager
        ? "Manager"
        : employeeRoles[(index + venueIndex * 2) % employeeRoles.length] ?? "Waiter";

      const joined = new Date(now);
      joined.setMonth(joined.getMonth() - ((globalIndex * 3) % 30));
      joined.setDate(1 + ((globalIndex * 7) % 26));

      const joinedAt = [
        joined.getFullYear(),
        String(joined.getMonth() + 1).padStart(2, "0"),
        String(joined.getDate()).padStart(2, "0"),
      ].join("-");

      people.push({
        id: `demo-staff-${venue.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${String(index + 1).padStart(2, "0")}`,
        firstName,
        lastName,
        age: isManager ? 31 + venueIndex : 19 + ((globalIndex * 5) % 14),
        venue,
        role,
        employeeType: isManager ? "Manager" : "Employee",
        experienceYears: isManager ? 7 + venueIndex : 1 + ((globalIndex * 3) % 8),
        joinedAt,
        status: "Active",
        hourlyRate: hourlyRates[role] + ((globalIndex % 3) * 0.5),
        notes: "DEMO DATA · Perfil ficticio para probar las funciones de NEXUS.",
        isDemo: true,
      });

      globalIndex += 1;
    }
  });

  return people;
}

export default function StaffPage() {
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [shifts, setShifts] = useState<StaffShift[]>([]);
  const [feedback, setFeedback] = useState<StaffFeedback[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [activeTab, setActiveTab] = useState<Tab>("overview");
  const [selectedVenue, setSelectedVenue] = useState("All venues");
  const [selectedPeriod, setSelectedPeriod] = useState("");
  const [search, setSearch] = useState("");

  const [modal, setModal] = useState<ModalType>(null);
  const [editingStaff, setEditingStaff] = useState<StaffMember | null>(null);

  const [staffForm, setStaffForm] = useState(emptyStaffForm);
  const [shiftForm, setShiftForm] = useState(emptyShiftForm);
  const [feedbackForm, setFeedbackForm] = useState(emptyFeedbackForm);


  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      let [staffData, shiftData, feedbackData, salesData] =
        await Promise.all([
          getAll<StaffMember>("staff"),
          getAll<StaffShift>("staffShifts"),
          getAll<StaffFeedback>("staffFeedback"),
          getAll<Sale>("sales"),
        ]);

      // First-run demo seed: never overwrite or mix with an existing real team.
      if (
        staffData.length === 0 &&
        window.localStorage.getItem(DEMO_SEED_KEY) !== "true"
      ) {
        const demoProfiles = buildDemoStaff();
        await putMany<StaffMember>("staff", demoProfiles);
        window.localStorage.setItem(DEMO_SEED_KEY, "true");
        staffData = await getAll<StaffMember>("staff");
      }

      setStaff(staffData || []);
      setShifts(shiftData || []);
      setFeedback(feedbackData || []);
      setSales(salesData || []);
    } catch (err) {
      console.error("Error loading staff data:", err);
      setError(
        "No se han podido cargar los datos. Comprueba que has actualizado la base de datos a la versión 5."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setSelectedPeriod(new Date().toISOString().slice(0, 7));
    loadData();
  }, [loadData]);

  const venueStaff = useMemo(
    () =>
      staff.filter(
        (person) =>
          selectedVenue === "All venues" ||
          person.venue === selectedVenue
      ),
    [staff, selectedVenue]
  );

  const filteredStaff = useMemo(() => {
    const query = search.trim().toLowerCase();

    return venueStaff.filter((person) => {
      if (!query) return true;

      return [
        person.firstName,
        person.lastName,
        person.role,
        person.venue,
      ].some((value) => value.toLowerCase().includes(query));
    });
  }, [venueStaff, search]);

  const managers = useMemo(
    () =>
      filteredStaff.filter(
        (person) => person.employeeType === "Manager"
      ),
    [filteredStaff]
  );

  const employees = useMemo(
    () =>
      filteredStaff.filter(
        (person) => person.employeeType === "Employee"
      ),
    [filteredStaff]
  );

  const activeStaff = venueStaff.filter(
    (person) => person.status === "Active"
  );

  const hasDemoProfiles = staff.some((person) => person.isDemo);

  const periodShifts = useMemo(
    () =>
      shifts.filter(
        (shift) =>
          monthKey(shift.date) === selectedPeriod &&
          (selectedVenue === "All venues" ||
            shift.venue === selectedVenue)
      ),
    [shifts, selectedPeriod, selectedVenue]
  );

  const completedShifts = periodShifts.filter(
    (shift) => shift.status === "Completed"
  );

  const scheduledShifts = periodShifts.filter(
    (shift) => shift.status === "Scheduled"
  );

  const totalHours = completedShifts.reduce(
    (sum, shift) => sum + Number(shift.hours || 0),
    0
  );

  const totalStaffCost = completedShifts.reduce(
    (sum, shift) => sum + Number(shift.cost || 0),
    0
  );

  const periodFeedback = feedback.filter(
    (item) =>
      monthKey(item.createdAt) === selectedPeriod &&
      (selectedVenue === "All venues" ||
        item.venue === selectedVenue)
  );

  const averageRating = average(
    periodFeedback.map((item) => item.rating)
  );

  const periodSales = sales.filter(
    (sale) =>
      monthKey(sale.date) === selectedPeriod &&
      (selectedVenue === "All venues" ||
        sale.venue === selectedVenue)
  );

  const totalRevenue = periodSales.reduce(
    (sum, sale) => sum + Number(sale.total || 0),
    0
  );

  const labourPercentage =
    totalRevenue > 0 ? (totalStaffCost / totalRevenue) * 100 : 0;

  const getEmployeeShiftCost = (employeeId: string) =>
    periodShifts
      .filter(
        (shift) =>
          shift.employeeId === employeeId &&
          shift.status === "Completed"
      )
      .reduce((sum, shift) => sum + Number(shift.cost || 0), 0);

  const getEmployeeHours = (employeeId: string) =>
    periodShifts
      .filter(
        (shift) =>
          shift.employeeId === employeeId &&
          shift.status === "Completed"
      )
      .reduce((sum, shift) => sum + Number(shift.hours || 0), 0);

  const getPersonRating = (personId: string) => {
    const ratings = feedback
      .filter((item) => item.subjectId === personId)
      .map((item) => item.rating);

    return average(ratings);
  };

  const openCreateStaff = (type: "Manager" | "Employee") => {
    setEditingStaff(null);
    setStaffForm({
      ...emptyStaffForm,
      employeeType: type,
      role: type === "Manager" ? "Manager" : "Waiter",
    });
    setModal("staff");
  };

  const openEditStaff = (person: StaffMember) => {
    setEditingStaff(person);
    setStaffForm({
      firstName: person.firstName,
      lastName: person.lastName,
      age: String(person.age),
      venue: person.venue,
      role: person.role,
      employeeType: person.employeeType,
      experienceYears: String(person.experienceYears),
      joinedAt: person.joinedAt,
      status: person.status,
      hourlyRate: String(person.hourlyRate),
      notes: person.notes || "",
    });
    setModal("staff");
  };

  const saveStaff = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError("");

    try {
      const record: StaffMember = {
        id: editingStaff?.id || createId(),
        firstName: staffForm.firstName.trim(),
        lastName: staffForm.lastName.trim(),
        age: Number(staffForm.age),
        venue: staffForm.venue,
        role: staffForm.role,
        employeeType: staffForm.employeeType,
        experienceYears: Number(staffForm.experienceYears || 0),
        joinedAt: staffForm.joinedAt,
        status: staffForm.status,
        hourlyRate: Number(staffForm.hourlyRate || 0),
        notes: staffForm.notes.trim(),
        isDemo: editingStaff?.isDemo || false,
      };

      await putOne("staff", record);
      await loadData();
      setModal(null);
    } catch (err) {
      console.error(err);
      setError("No se ha podido guardar el perfil.");
    } finally {
      setSaving(false);
    }
  };

  const deleteStaff = async (person: StaffMember) => {
    const confirmed = window.confirm(
      `¿Quieres eliminar el perfil de ${person.firstName} ${person.lastName}?`
    );

    if (!confirmed) return;

    try {
      await removeOne("staff", person.id);
      await loadData();
    } catch (err) {
      console.error(err);
      setError("No se ha podido eliminar el perfil.");
    }
  };

  const openCreateShift = () => {
    const firstPerson = venueStaff.find(
      (person) => person.status === "Active"
    );

    setShiftForm({
      ...emptyShiftForm,
      employeeId: firstPerson?.id || "",
      hourlyRate: firstPerson ? String(firstPerson.hourlyRate) : "",
    });
    setModal("shift");
  };

  const handleShiftEmployeeChange = (employeeId: string) => {
    const person = staff.find((item) => item.id === employeeId);

    setShiftForm((current) => ({
      ...current,
      employeeId,
      hourlyRate: person ? String(person.hourlyRate) : "",
    }));
  };

  const saveShift = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError("");

    try {
      const person = staff.find(
        (item) => item.id === shiftForm.employeeId
      );

      if (!person) {
        setError("Selecciona un empleado válido.");
        setSaving(false);
        return;
      }

      const hours = Number(shiftForm.hours);
      const hourlyRate = Number(shiftForm.hourlyRate);

      const record: StaffShift = {
        id: createId(),
        employeeId: person.id,
        employeeName: `${person.firstName} ${person.lastName}`,
        venue: person.venue,
        date: shiftForm.date,
        hours,
        hourlyRate,
        cost: hours * hourlyRate,
        role: person.role,
        status: shiftForm.status,
      };

      await putOne("staffShifts", record);
      await loadData();
      setModal(null);
    } catch (err) {
      console.error(err);
      setError("No se ha podido guardar el turno.");
    } finally {
      setSaving(false);
    }
  };

  const openFeedback = (person?: StaffMember) => {
    setFeedbackForm({
      ...emptyFeedbackForm,
      subjectId: person?.id || "",
    });
    setModal("feedback");
  };

  const saveFeedback = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    setSaving(true);
    setError("");

    try {
      const person = staff.find(
        (item) => item.id === feedbackForm.subjectId
      );

      if (!person) {
        setError("Selecciona a la persona que quieres valorar.");
        setSaving(false);
        return;
      }

      const record: StaffFeedback = {
        id: createId(),
        subjectId: person.id,
        subjectName: `${person.firstName} ${person.lastName}`,
        subjectType: person.employeeType,
        venue: person.venue,
        category: feedbackForm.category,
        rating: Number(feedbackForm.rating),
        comment: feedbackForm.comment.trim(),
        createdAt: new Date().toISOString().slice(0, 10),
        anonymous: true,
      };

      // No se almacena ningún dato que identifique a quien envía el feedback.
      await putOne("staffFeedback", record);
      await loadData();
      setModal(null);
    } catch (err) {
      console.error(err);
      setError("No se ha podido enviar la valoración.");
    } finally {
      setSaving(false);
    }
  };

  const deleteFeedback = async (item: StaffFeedback) => {
    const confirmed = window.confirm(
      "¿Quieres eliminar esta valoración?"
    );

    if (!confirmed) return;

    try {
      await removeOne("staffFeedback", item.id);
      await loadData();
    } catch (err) {
      console.error(err);
      setError("No se ha podido eliminar la valoración.");
    }
  };

  const visibleShifts = periodShifts.filter((shift) => {
    if (!search.trim()) return true;

    return [
      shift.employeeName,
      shift.role,
      shift.venue,
    ].some((value) =>
      value.toLowerCase().includes(search.toLowerCase())
    );
  });

  const visibleFeedback = periodFeedback.filter((item) => {
    if (!search.trim()) return true;

    return [
      item.subjectName,
      item.category,
      item.comment,
      item.venue,
    ].some((value) =>
      value.toLowerCase().includes(search.toLowerCase())
    );
  });

  const tabs: { id: Tab; label: string; icon: string }[] = [
    { id: "overview", label: "Overview", icon: "◈" },
    { id: "managers", label: "Managers", icon: "♙" },
    { id: "employees", label: "Employees", icon: "♧" },
    { id: "shifts", label: "Shifts & Costs", icon: "◷" },
    { id: "feedback", label: "Feedback", icon: "✧" },
  ];

  return (
    <div className="nexus-dashboard staff-page">
      <header className="staff-header">
        <div>
          <div className="staff-eyebrow">
            NEXUS MANAGEMENT SYSTEM / HUMAN RESOURCES
          </div>
          <h1>Staff Management</h1>
          <p>
            People, performance and workforce costs across your venues.
          </p>
          {hasDemoProfiles && (
            <span className="staff-demo-badge">
              DEMO DATA · FICTIONAL PROFILES
            </span>
          )}
        </div>

        <div className="staff-header-controls">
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
      </header>

      {error && (
        <div className="staff-alert">
          {error}
          <button onClick={() => setError("")}>×</button>
        </div>
      )}

      <div className="staff-layout">
        <aside className="staff-menu">
          <div className="staff-menu-label">PEOPLE MANAGEMENT</div>

          {tabs.map((tab) => (
            <button
              key={tab.id}
              className={
                activeTab === tab.id
                  ? "staff-menu-item active"
                  : "staff-menu-item"
              }
              onClick={() => {
                setActiveTab(tab.id);
                setSearch("");
              }}
            >
              <span className="staff-menu-icon">{tab.icon}</span>
              <span>{tab.label}</span>
              {activeTab === tab.id && <i />}
            </button>
          ))}

          <div className="staff-menu-footer">
            <span className="staff-status-dot" />
            Local database connected
          </div>
        </aside>

        <main className="staff-content">
          {loading ? (
            <div className="staff-loading">
              <div className="staff-spinner" />
              Loading staff data...
            </div>
          ) : (
            <>
              {activeTab !== "overview" && (
                <div className="staff-toolbar">
                  <div className="staff-search">
                    <span>⌕</span>
                    <input
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder="Search staff, roles or venues..."
                    />
                  </div>

                  <div className="staff-toolbar-actions">
                    {activeTab === "managers" && (
                      <button
                        className="staff-primary-button"
                        onClick={() => openCreateStaff("Manager")}
                      >
                        + Add manager
                      </button>
                    )}

                    {activeTab === "employees" && (
                      <button
                        className="staff-primary-button"
                        onClick={() => openCreateStaff("Employee")}
                      >
                        + Add employee
                      </button>
                    )}

                    {activeTab === "shifts" && (
                      <button
                        className="staff-primary-button"
                        onClick={openCreateShift}
                      >
                        + Add shift
                      </button>
                    )}

                    {activeTab === "feedback" && (
                      <button
                        className="staff-primary-button"
                        onClick={() => openFeedback()}
                      >
                        + Submit feedback
                      </button>
                    )}
                  </div>
                </div>
              )}

              {activeTab === "overview" && (
                <>
                  <div className="staff-section-heading">
                    <div>
                      <span className="staff-kicker">WORKFORCE OVERVIEW</span>
                      <h2>People & performance</h2>
                      <p>
                        Your workforce snapshot for {selectedPeriod || "this month"}.
                      </p>
                    </div>

                    <button
                      className="staff-primary-button"
                      onClick={() => openCreateStaff("Employee")}
                    >
                      + Add staff member
                    </button>
                  </div>

                  <div className="staff-kpis">
                    <Kpi
                      label="Total staff"
                      value={String(venueStaff.length)}
                      detail={`${activeStaff.length} active members`}
                      icon="♙"
                      index={0}
                    />
                    <Kpi
                      label="Managers"
                      value={String(
                        venueStaff.filter(
                          (person) => person.employeeType === "Manager"
                        ).length
                      )}
                      detail="Across selected venues"
                      icon="♔"
                      index={1}
                    />
                    <Kpi
                      label="Staff costs"
                      value={money(totalStaffCost)}
                      detail={`${totalHours.toFixed(1)} completed hours`}
                      icon="€"
                      index={2}
                    />
                    <Kpi
                      label="Average rating"
                      value={
                        periodFeedback.length
                          ? `${averageRating.toFixed(1)} / 5`
                          : "—"
                      }
                      detail={`${periodFeedback.length} anonymous reviews`}
                      icon="✧"
                      index={3}
                    />
                  </div>

                  <div className="staff-main-grid">
                    <section className="staff-panel staff-cost-panel">
                      <div className="staff-panel-heading">
                        <div>
                          <span className="staff-kicker">LABOUR EFFICIENCY</span>
                          <h3>Staff cost ratio</h3>
                          <p>Completed shift costs compared with recorded sales.</p>
                        </div>
                        <span className="staff-panel-period">
                          {selectedPeriod}
                        </span>
                      </div>

                      <div className="staff-ratio-value">
                        <strong>{labourPercentage.toFixed(1)}%</strong>
                        <span>Staff costs / revenue</span>
                      </div>

                      <div className="staff-ratio-track">
                        <div
                          className="staff-ratio-fill"
                          style={{
                            width: `${Math.min(labourPercentage, 100)}%`,
                          }}
                        />
                      </div>

                      <div className="staff-ratio-details">
                        <div>
                          <span>Staff costs</span>
                          <strong>{money(totalStaffCost)}</strong>
                        </div>
                        <div>
                          <span>Recorded revenue</span>
                          <strong>{money(totalRevenue)}</strong>
                        </div>
                      </div>

                      <div className="staff-note">
                        This is a venue-level labour-cost indicator, not an
                        individual employee profitability score.
                      </div>
                    </section>

                    <section className="staff-panel">
                      <div className="staff-panel-heading">
                        <div>
                          <span className="staff-kicker">SHIFT OVERVIEW</span>
                          <h3>Workforce activity</h3>
                          <p>Recorded shifts for the selected month.</p>
                        </div>
                      </div>

                      <div className="staff-activity-stats">
                        <div>
                          <span className="staff-stat-icon">◷</span>
                          <div>
                            <strong>{completedShifts.length}</strong>
                            <span>Completed shifts</span>
                          </div>
                        </div>
                        <div>
                          <span className="staff-stat-icon">◌</span>
                          <div>
                            <strong>{scheduledShifts.length}</strong>
                            <span>Scheduled shifts</span>
                          </div>
                        </div>
                        <div>
                          <span className="staff-stat-icon">⌁</span>
                          <div>
                            <strong>{totalHours.toFixed(1)} h</strong>
                            <span>Hours completed</span>
                          </div>
                        </div>
                      </div>

                      <button
                        className="staff-inline-link"
                        onClick={() => setActiveTab("shifts")}
                      >
                        View shift records →
                      </button>
                    </section>
                  </div>

                  <section className="staff-panel">
                    <div className="staff-panel-heading">
                      <div>
                        <span className="staff-kicker">VENUE STRUCTURE</span>
                        <h3>Staff by venue</h3>
                        <p>Active workforce distribution across NEXUS venues.</p>
                      </div>
                    </div>

                    <div className="staff-venue-grid">
                      {VENUES.filter(
                        (venue) =>
                          selectedVenue === "All venues" ||
                          selectedVenue === venue
                      ).map((venue, index) => {
                        const people = staff.filter(
                          (person) =>
                            person.venue === venue &&
                            person.status === "Active"
                        );
                        const venueManagers = people.filter(
                          (person) => person.employeeType === "Manager"
                        ).length;
                        const venueEmployees = people.length - venueManagers;

                        return (
                          <div
                            className="staff-venue-card"
                            key={venue}
                            style={{ animationDelay: `${index * 65}ms` }}
                          >
                            <div className="staff-venue-card-top">
                              <strong>{venue}</strong>
                              <span>{people.length} people</span>
                            </div>

                            <div className="staff-venue-bar">
                              <span
                                style={{
                                  width: `${
                                    people.length
                                      ? (venueManagers / people.length) * 100
                                      : 0
                                  }%`,
                                }}
                              />
                            </div>

                            <div className="staff-venue-details">
                              <span>{venueManagers} managers</span>
                              <span>{venueEmployees} employees</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>

                  <section className="staff-panel">
                    <div className="staff-panel-heading">
                      <div>
                        <span className="staff-kicker">TEAM DIRECTORY</span>
                        <h3>Recently added staff</h3>
                      </div>
                      <button
                        className="staff-inline-link"
                        onClick={() => setActiveTab("employees")}
                      >
                        View directory →
                      </button>
                    </div>

                    <div className="staff-person-list">
                      {[...venueStaff]
                        .sort((a, b) =>
                          b.joinedAt.localeCompare(a.joinedAt)
                        )
                        .slice(0, 5)
                        .map((person) => (
                          <PersonRow
                            key={person.id}
                            person={person}
                            rating={getPersonRating(person.id)}
                            onEdit={() => openEditStaff(person)}
                          />
                        ))}

                      {venueStaff.length === 0 && (
                        <Empty text="No staff profiles registered yet. Add your first team member to get started." />
                      )}
                    </div>
                  </section>
                </>
              )}

              {activeTab === "managers" && (
                <>
                  <div className="staff-section-heading">
                    <div>
                      <span className="staff-kicker">LEADERSHIP DIRECTORY</span>
                      <h2>Venue managers</h2>
                      <p>
                        Managers responsible for each nightclub and its team.
                      </p>
                    </div>
                    <button
                      className="staff-primary-button"
                      onClick={() => openCreateStaff("Manager")}
                    >
                      + Add manager
                    </button>
                  </div>

                  <div className="staff-manager-grid">
                    {managers.map((person, index) => (
                      <PersonCard
                        key={person.id}
                        person={person}
                        rating={getPersonRating(person.id)}
                        cost={getEmployeeShiftCost(person.id)}
                        hours={getEmployeeHours(person.id)}
                        index={index}
                        onEdit={() => openEditStaff(person)}
                        onDelete={() => deleteStaff(person)}
                        onFeedback={() => openFeedback(person)}
                      />
                    ))}
                  </div>

                  {managers.length === 0 && (
                    <Empty text="No managers found. Add a manager profile to start building your leadership directory." />
                  )}
                </>
              )}

              {activeTab === "employees" && (
                <>
                  <div className="staff-section-heading">
                    <div>
                      <span className="staff-kicker">TEAM DIRECTORY</span>
                      <h2>Employees</h2>
                      <p>
                        Employee profiles, positions, experience and shift costs.
                      </p>
                    </div>
                    <button
                      className="staff-primary-button"
                      onClick={() => openCreateStaff("Employee")}
                    >
                      + Add employee
                    </button>
                  </div>

                  <div className="staff-employee-grid">
                    {employees.map((person, index) => (
                      <PersonCard
                        key={person.id}
                        person={person}
                        rating={getPersonRating(person.id)}
                        cost={getEmployeeShiftCost(person.id)}
                        hours={getEmployeeHours(person.id)}
                        index={index}
                        onEdit={() => openEditStaff(person)}
                        onDelete={() => deleteStaff(person)}
                        onFeedback={() => openFeedback(person)}
                      />
                    ))}
                  </div>

                  {employees.length === 0 && (
                    <Empty text="No employees found. Add your first employee profile." />
                  )}
                </>
              )}

              {activeTab === "shifts" && (
                <>
                  <div className="staff-section-heading">
                    <div>
                      <span className="staff-kicker">WORKFORCE COST CONTROL</span>
                      <h2>Shifts & costs</h2>
                      <p>
                        Track worked hours, scheduled shifts and labour costs.
                      </p>
                    </div>
                    <button
                      className="staff-primary-button"
                      onClick={openCreateShift}
                    >
                      + Add shift
                    </button>
                  </div>

                  <div className="staff-kpis staff-kpis-three">
                    <Kpi
                      label="Total labour cost"
                      value={money(totalStaffCost)}
                      detail="Completed shifts"
                      icon="€"
                      index={0}
                    />
                    <Kpi
                      label="Hours worked"
                      value={`${totalHours.toFixed(1)} h`}
                      detail="Completed shifts"
                      icon="◷"
                      index={1}
                    />
                    <Kpi
                      label="Scheduled shifts"
                      value={String(scheduledShifts.length)}
                      detail="Awaiting completion"
                      icon="◌"
                      index={2}
                    />
                  </div>

                  <section className="staff-panel staff-table-panel">
                    <div className="staff-table-summary">
                      <div>
                        <span>SHIFT RECORDS</span>
                        <strong>{visibleShifts.length}</strong>
                      </div>
                      <div>
                        <span>PERIOD COST</span>
                        <strong>{money(totalStaffCost)}</strong>
                      </div>
                    </div>

                    <div className="staff-table-wrap">
                      <table className="staff-table">
                        <thead>
                          <tr>
                            <th>Date</th>
                            <th>Employee</th>
                            <th>Venue</th>
                            <th>Position</th>
                            <th>Hours</th>
                            <th>Hourly rate</th>
                            <th>Total cost</th>
                            <th>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {visibleShifts.map((shift) => (
                            <tr key={shift.id}>
                              <td>{shift.date}</td>
                              <td>
                                <strong>{shift.employeeName}</strong>
                              </td>
                              <td>{shift.venue}</td>
                              <td>{shift.role}</td>
                              <td>{shift.hours} h</td>
                              <td>{money(shift.hourlyRate)}</td>
                              <td>
                                <strong>{money(shift.cost)}</strong>
                              </td>
                              <td>
                                <Status value={shift.status} />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>

                      {visibleShifts.length === 0 && (
                        <Empty text="No shifts found for this period. Add a shift to start tracking labour costs." />
                      )}
                    </div>
                  </section>
                </>
              )}

              {activeTab === "feedback" && (
                <>
                  <div className="staff-section-heading">
                    <div>
                      <span className="staff-kicker">TEAM PERFORMANCE</span>
                      <h2>Anonymous feedback</h2>
                      <p>
                        Peer feedback about leadership, teamwork and performance.
                      </p>
                    </div>
                    <button
                      className="staff-primary-button"
                      onClick={() => openFeedback()}
                    >
                      + Submit feedback
                    </button>
                  </div>

                  <div className="staff-privacy-note">
                    <span>✧</span>
                    <div>
                      <strong>Anonymous by design</strong>
                      <p>
                        Feedback records do not include the name, email or ID
                        of the person submitting them. This screen is intended
                        for management use. Real access restrictions require
                        server-side authentication and permissions.
                      </p>
                    </div>
                  </div>

                  <div className="staff-feedback-summary">
                    <div>
                      <span>AVERAGE RATING</span>
                      <strong>
                        {periodFeedback.length
                          ? `${averageRating.toFixed(1)} / 5`
                          : "—"}
                      </strong>
                    </div>
                    <div>
                      <span>REVIEWS THIS MONTH</span>
                      <strong>{periodFeedback.length}</strong>
                    </div>
                    <div>
                      <span>PEOPLE REVIEWED</span>
                      <strong>
                        {
                          new Set(
                            periodFeedback.map((item) => item.subjectId)
                          ).size
                        }
                      </strong>
                    </div>
                  </div>

                  <section className="staff-panel">
                    <div className="staff-panel-heading">
                      <div>
                        <span className="staff-kicker">MANAGEMENT VIEW</span>
                        <h3>Team feedback records</h3>
                      </div>
                    </div>

                    <div className="staff-feedback-list">
                      {visibleFeedback.map((item, index) => (
                        <div
                          className="staff-feedback-card"
                          key={item.id}
                          style={{ animationDelay: `${index * 55}ms` }}
                        >
                          <div className="staff-feedback-top">
                            <div>
                              <strong>{item.subjectName}</strong>
                              <span>
                                {item.subjectType} · {item.venue}
                              </span>
                            </div>
                            <div className="staff-rating">
                              {"★".repeat(item.rating)}
                              <span>{"★".repeat(5 - item.rating)}</span>
                            </div>
                          </div>

                          <div className="staff-feedback-meta">
                            <span>{item.category}</span>
                            <span>{item.createdAt}</span>
                            <span className="staff-anonymous-tag">
                              Anonymous
                            </span>
                          </div>

                          {item.comment && (
                            <p>{item.comment}</p>
                          )}

                          <div className="staff-feedback-actions">
                            <button
                              className="staff-delete-button"
                              onClick={() => deleteFeedback(item)}
                            >
                              Delete feedback
                            </button>
                          </div>
                        </div>
                      ))}

                      {visibleFeedback.length === 0 && (
                        <Empty text="No feedback found for this period. Anonymous reviews will appear here once submitted." />
                      )}
                    </div>
                  </section>
                </>
              )}
            </>
          )}
        </main>
      </div>

      {/* STAFF PROFILE MODAL */}
      {modal === "staff" && (
        <div
          className="staff-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setModal(null);
          }}
        >
          <form className="staff-modal" onSubmit={saveStaff}>
            <ModalHeader
              eyebrow="PEOPLE MANAGEMENT"
              title={editingStaff ? "Edit staff profile" : "New staff profile"}
              onClose={() => setModal(null)}
            />

            <div className="staff-form-grid">
              <Field label="First name">
                <input
                  required
                  value={staffForm.firstName}
                  onChange={(event) =>
                    setStaffForm({
                      ...staffForm,
                      firstName: event.target.value,
                    })
                  }
                  placeholder="First name"
                />
              </Field>

              <Field label="Last name">
                <input
                  required
                  value={staffForm.lastName}
                  onChange={(event) =>
                    setStaffForm({
                      ...staffForm,
                      lastName: event.target.value,
                    })
                  }
                  placeholder="Last name"
                />
              </Field>

              <Field label="Age">
                <input
                  required
                  type="number"
                  min="16"
                  max="100"
                  value={staffForm.age}
                  onChange={(event) =>
                    setStaffForm({ ...staffForm, age: event.target.value })
                  }
                  placeholder="Age"
                />
              </Field>

              <Field label="Venue">
                <select
                  value={staffForm.venue}
                  onChange={(event) =>
                    setStaffForm({ ...staffForm, venue: event.target.value })
                  }
                >
                  {VENUES.map((venue) => (
                    <option key={venue}>{venue}</option>
                  ))}
                </select>
              </Field>

              <Field label="Staff type">
                <select
                  value={staffForm.employeeType}
                  onChange={(event) =>
                    setStaffForm({
                      ...staffForm,
                      employeeType: event.target.value as
                        | "Manager"
                        | "Employee",
                      role:
                        event.target.value === "Manager"
                          ? "Manager"
                          : staffForm.role === "Manager"
                            ? "Waiter"
                            : staffForm.role,
                    })
                  }
                >
                  <option value="Employee">Employee</option>
                  <option value="Manager">Manager</option>
                </select>
              </Field>

              <Field label="Position">
                <select
                  value={staffForm.role}
                  onChange={(event) =>
                    setStaffForm({ ...staffForm, role: event.target.value })
                  }
                >
                  {ROLES.map((role) => (
                    <option key={role}>{role}</option>
                  ))}
                </select>
              </Field>

              <Field label="Experience (years)">
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={staffForm.experienceYears}
                  onChange={(event) =>
                    setStaffForm({
                      ...staffForm,
                      experienceYears: event.target.value,
                    })
                  }
                  placeholder="Years of experience"
                />
              </Field>

              <Field label="Hourly rate (€)">
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={staffForm.hourlyRate}
                  onChange={(event) =>
                    setStaffForm({
                      ...staffForm,
                      hourlyRate: event.target.value,
                    })
                  }
                  placeholder="0.00"
                />
              </Field>

              <Field label="Start date">
                <input
                  type="date"
                  value={staffForm.joinedAt}
                  onChange={(event) =>
                    setStaffForm({
                      ...staffForm,
                      joinedAt: event.target.value,
                    })
                  }
                />
              </Field>

              <Field label="Status">
                <select
                  value={staffForm.status}
                  onChange={(event) =>
                    setStaffForm({
                      ...staffForm,
                      status: event.target.value as
                        | "Active"
                        | "Inactive",
                    })
                  }
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </Field>

              <Field label="Notes" full>
                <textarea
                  rows={3}
                  value={staffForm.notes}
                  onChange={(event) =>
                    setStaffForm({ ...staffForm, notes: event.target.value })
                  }
                  placeholder="Experience, strengths, responsibilities..."
                />
              </Field>
            </div>

            <ModalFooter
              saving={saving}
              editing={Boolean(editingStaff)}
              onCancel={() => setModal(null)}
            />
          </form>
        </div>
      )}

      {/* SHIFT MODAL */}
      {modal === "shift" && (
        <div
          className="staff-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setModal(null);
          }}
        >
          <form className="staff-modal" onSubmit={saveShift}>
            <ModalHeader
              eyebrow="WORKFORCE COST CONTROL"
              title="Add shift"
              onClose={() => setModal(null)}
            />

            <div className="staff-form-grid">
              <Field label="Employee" full>
                <select
                  required
                  value={shiftForm.employeeId}
                  onChange={(event) =>
                    handleShiftEmployeeChange(event.target.value)
                  }
                >
                  <option value="">Select employee...</option>
                  {staff
                    .filter((person) => person.status === "Active")
                    .map((person) => (
                      <option key={person.id} value={person.id}>
                        {person.firstName} {person.lastName} · {person.venue}
                      </option>
                    ))}
                </select>
              </Field>

              <Field label="Date">
                <input
                  required
                  type="date"
                  value={shiftForm.date}
                  onChange={(event) =>
                    setShiftForm({ ...shiftForm, date: event.target.value })
                  }
                />
              </Field>

              <Field label="Hours worked">
                <input
                  required
                  type="number"
                  min="0.5"
                  step="0.5"
                  value={shiftForm.hours}
                  onChange={(event) =>
                    setShiftForm({ ...shiftForm, hours: event.target.value })
                  }
                  placeholder="e.g. 6"
                />
              </Field>

              <Field label="Hourly rate (€)">
                <input
                  required
                  type="number"
                  min="0"
                  step="0.01"
                  value={shiftForm.hourlyRate}
                  onChange={(event) =>
                    setShiftForm({
                      ...shiftForm,
                      hourlyRate: event.target.value,
                    })
                  }
                  placeholder="0.00"
                />
              </Field>

              <Field label="Status">
                <select
                  value={shiftForm.status}
                  onChange={(event) =>
                    setShiftForm({
                      ...shiftForm,
                      status: event.target.value as
                        | "Completed"
                        | "Scheduled",
                    })
                  }
                >
                  <option value="Completed">Completed</option>
                  <option value="Scheduled">Scheduled</option>
                </select>
              </Field>
            </div>

            <div className="staff-cost-preview">
              <span>Estimated shift cost</span>
              <strong>
                {money(
                  Number(shiftForm.hours || 0) *
                    Number(shiftForm.hourlyRate || 0)
                )}
              </strong>
            </div>

            <ModalFooter
              saving={saving}
              editing={false}
              onCancel={() => setModal(null)}
            />
          </form>
        </div>
      )}

      {/* ANONYMOUS FEEDBACK MODAL */}
      {modal === "feedback" && (
        <div
          className="staff-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setModal(null);
          }}
        >
          <form className="staff-modal" onSubmit={saveFeedback}>
            <ModalHeader
              eyebrow="ANONYMOUS TEAM FEEDBACK"
              title="Submit a review"
              onClose={() => setModal(null)}
            />

            <div className="staff-anonymous-explanation">
              Your identity is not requested or stored with this feedback.
            </div>

            <div className="staff-form-grid">
              <Field label="Person to review" full>
                <select
                  required
                  value={feedbackForm.subjectId}
                  onChange={(event) =>
                    setFeedbackForm({
                      ...feedbackForm,
                      subjectId: event.target.value,
                    })
                  }
                >
                  <option value="">Select a person...</option>
                  {staff
                    .filter((person) => person.status === "Active")
                    .map((person) => (
                      <option key={person.id} value={person.id}>
                        {person.firstName} {person.lastName} · {person.venue}
                      </option>
                    ))}
                </select>
              </Field>

              <Field label="Feedback category" full>
                <select
                  value={feedbackForm.category}
                  onChange={(event) =>
                    setFeedbackForm({
                      ...feedbackForm,
                      category: event.target.value as
                        (typeof FEEDBACK_CATEGORIES)[number],
                    })
                  }
                >
                  {FEEDBACK_CATEGORIES.map((category) => (
                    <option key={category}>{category}</option>
                  ))}
                </select>
              </Field>

              <Field label="Rating" full>
                <div className="staff-rating-picker">
                  {[1, 2, 3, 4, 5].map((rating) => (
                    <button
                      type="button"
                      key={rating}
                      className={
                        feedbackForm.rating >= rating ? "selected" : ""
                      }
                      onClick={() =>
                        setFeedbackForm({ ...feedbackForm, rating })
                      }
                    >
                      ★
                    </button>
                  ))}
                  <span>{feedbackForm.rating} out of 5</span>
                </div>
              </Field>

              <Field label="Comment" full>
                <textarea
                  rows={4}
                  value={feedbackForm.comment}
                  onChange={(event) =>
                    setFeedbackForm({
                      ...feedbackForm,
                      comment: event.target.value,
                    })
                  }
                  placeholder="Share constructive feedback..."
                />
              </Field>
            </div>

            <ModalFooter
              saving={saving}
              editing={false}
              onCancel={() => setModal(null)}
              submitLabel="Send anonymous feedback"
            />
          </form>
        </div>
      )}

      <style jsx>{`
        .staff-page {
          width: 100%;
          min-width: 0;
          max-width: 1800px;
          margin: 0 auto;
          padding: 31px 36px 45px;
          box-sizing: border-box;
          color: var(--foreground);
          animation: staffFadeIn 450ms ease both;
        }

        .staff-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          gap: 25px;
          margin-bottom: 32px;
        }

        .staff-eyebrow,
        .staff-kicker,
        .staff-menu-label {
          color: var(--gold);
          font-size: 9px;
          font-weight: 700;
          letter-spacing: 0.16em;
        }

        .staff-header h1 {
          margin: 8px 0 6px;
          font-size: 28px;
          font-weight: 600;
          letter-spacing: -0.8px;
        }

        .staff-demo-badge {
          display: inline-flex;
          margin-top: 11px;
          padding: 5px 8px;
          border: 1px solid var(--border-gold);
          border-radius: 6px;
          background: var(--gold-soft);
          color: var(--gold);
          font-size: 8px;
          font-weight: 700;
          letter-spacing: 0.08em;
        }

        .staff-header p,
        .staff-section-heading p,
        .staff-panel-heading p {
          margin: 0;
          color: var(--text-secondary);
          font-size: 12px;
        }

        .staff-header-controls {
          display: flex;
          gap: 10px;
        }

        .staff-header-controls select,
        .staff-header-controls input {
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

        .staff-layout {
          display: grid;
          grid-template-columns: 190px minmax(0, 1fr);
          gap: 22px;
          align-items: start;
        }

        .staff-menu {
          position: sticky;
          top: 24px;
          padding: 17px 10px 13px;
          border: 1px solid var(--border);
          border-radius: 14px;
          background: var(--background-secondary);
        }

        .staff-menu-label {
          padding: 4px 9px 14px;
          font-size: 8px;
        }

        .staff-menu-item {
          width: 100%;
          min-height: 39px;
          display: flex;
          align-items: center;
          gap: 9px;
          padding: 0 10px;
          border: 0;
          border-radius: 8px;
          background: transparent;
          color: var(--text-secondary);
          text-align: left;
          font: inherit;
          font-size: 10px;
          cursor: pointer;
          transition: 180ms ease;
        }

        .staff-menu-item:hover {
          background: var(--surface-hover);
          color: var(--text-primary);
          transform: translateX(2px);
        }

        .staff-menu-item.active {
          background: var(--gold-soft);
          color: var(--gold-light);
        }

        .staff-menu-icon {
          width: 18px;
          color: var(--gold);
          font-size: 15px;
          text-align: center;
        }

        .staff-menu-item i {
          width: 5px;
          height: 5px;
          margin-left: auto;
          border-radius: 50%;
          background: var(--gold);
          box-shadow: 0 0 8px var(--gold-glow);
        }

        .staff-menu-footer {
          display: flex;
          align-items: center;
          gap: 7px;
          margin: 17px 5px 0;
          padding: 13px 4px 2px;
          border-top: 1px solid var(--border);
          color: var(--text-muted);
          font-size: 8px;
        }

        .staff-status-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: var(--success);
        }

        .staff-content {
          min-width: 0;
          display: flex;
          flex-direction: column;
          gap: 19px;
        }

        .staff-section-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 15px;
          margin-bottom: 2px;
        }

        .staff-section-heading h2 {
          margin: 7px 0 6px;
          font-size: 22px;
          font-weight: 600;
          letter-spacing: -0.5px;
        }

        .staff-primary-button,
        .staff-secondary-button {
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

        .staff-primary-button:hover {
          transform: translateY(-2px);
          box-shadow: 0 5px 17px var(--gold-glow);
        }

        .staff-primary-button:disabled {
          opacity: 0.55;
          cursor: wait;
        }

        .staff-secondary-button {
          border-color: var(--border);
          background: var(--surface);
          color: var(--text-secondary);
        }

        .staff-kpis {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 12px;
        }

        .staff-kpis-three {
          grid-template-columns: repeat(3, minmax(0, 1fr));
        }

        .staff-kpi {
          min-width: 0;
          position: relative;
          padding: 19px 18px 17px;
          border: 1px solid var(--border);
          border-radius: 13px;
          background: var(--surface);
          overflow: hidden;
          transition: transform 250ms ease, border-color 250ms ease, box-shadow 250ms ease;
          animation: staffCardIn 600ms cubic-bezier(.2,.8,.2,1) both;
        }

        .staff-kpi:hover {
          border-color: var(--border-gold);
          transform: translateY(-4px);
          box-shadow: var(--shadow-md);
        }

        .staff-kpi-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
        }

        .staff-kpi-label {
          color: var(--text-secondary);
          font-size: 10px;
        }

        .staff-kpi-icon {
          width: 27px;
          height: 27px;
          display: grid;
          place-items: center;
          border: 1px solid var(--border);
          border-radius: 8px;
          color: var(--gold);
          font-family: inherit;
          font-size: 15px;
        }

        .staff-kpi-value {
          display: block;
          margin: 17px 0 7px;
          font-size: 25px;
          font-weight: 600;
          letter-spacing: -0.8px;
          font-variant-numeric: tabular-nums;
          overflow-wrap: anywhere;
        }

        .staff-kpi-detail {
          color: var(--text-muted);
          font-size: 9px;
        }

        .staff-main-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 14px;
        }

        .staff-panel {
          min-width: 0;
          padding: 20px;
          border: 1px solid var(--border);
          border-radius: 12px;
          background: var(--surface);
          opacity: 0;
          animation: staffCardIn 650ms cubic-bezier(.2,.8,.2,1) both;
          transition: border-color 250ms ease, box-shadow 250ms ease;
        }

        .staff-panel:hover {
          border-color: var(--border-gold);
          box-shadow: var(--shadow-sm);
        }

        .staff-panel-heading {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 12px;
          margin-bottom: 21px;
        }

        .staff-panel-heading h3 {
          margin: 6px 0 0;
          font-family: inherit;
          font-size: 18px;
          font-weight: 500;
        }

        .staff-panel-heading p {
          margin-top: 5px;
          font-size: 10px;
        }

        .staff-panel-period {
          color: var(--text-muted);
          font-size: 9px;
        }

        .staff-ratio-value {
          display: flex;
          align-items: baseline;
          gap: 10px;
          margin-bottom: 14px;
        }

        .staff-ratio-value strong {
          font-family: inherit;
          font-size: 37px;
          font-weight: 500;
        }

        .staff-ratio-value span {
          color: var(--text-muted);
          font-size: 9px;
        }

        .staff-ratio-track {
          height: 7px;
          border-radius: 10px;
          background: var(--surface-elevated);
          overflow: hidden;
        }

        .staff-ratio-fill {
          height: 100%;
          border-radius: inherit;
          background: var(--gold-gradient);
          transition: width 800ms cubic-bezier(.2,.8,.2,1);
          animation: staffBarIn 900ms ease both;
        }

        .staff-ratio-details {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
          margin-top: 18px;
        }

        .staff-ratio-details div {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .staff-ratio-details span {
          color: var(--text-muted);
          font-size: 8px;
        }

        .staff-ratio-details strong {
          font-family: inherit;
          font-size: 17px;
          font-weight: 500;
        }

        .staff-note {
          margin-top: 17px;
          padding-top: 13px;
          border-top: 1px solid var(--border);
          color: var(--text-muted);
          font-size: 8px;
          line-height: 1.6;
        }

        .staff-activity-stats {
          display: flex;
          flex-direction: column;
          gap: 17px;
        }

        .staff-activity-stats > div {
          display: flex;
          align-items: center;
          gap: 11px;
        }

        .staff-stat-icon {
          width: 34px;
          height: 34px;
          display: grid;
          place-items: center;
          border: 1px solid var(--border);
          border-radius: 9px;
          color: var(--gold);
          font-size: 15px;
        }

        .staff-activity-stats div div {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .staff-activity-stats strong {
          font-family: inherit;
          font-size: 17px;
          font-weight: 500;
        }

        .staff-activity-stats div div span {
          color: var(--text-muted);
          font-size: 9px;
        }

        .staff-inline-link {
          padding: 0;
          border: 0;
          background: transparent;
          color: var(--gold);
          font-size: 9px;
          cursor: pointer;
          transition: 160ms ease;
        }

        .staff-inline-link:hover {
          color: var(--gold-light);
          transform: translateX(2px);
        }

        .staff-panel > .staff-inline-link {
          margin-top: 19px;
        }

        .staff-venue-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 11px;
        }

        .staff-venue-card {
          padding: 14px;
          border: 1px solid var(--border);
          border-radius: 10px;
          animation: staffCardIn 450ms ease both;
          transition: border-color 180ms ease, transform 180ms ease;
        }

        .staff-venue-card:hover {
          border-color: var(--border-gold);
          transform: translateY(-2px);
        }

        .staff-venue-card-top,
        .staff-venue-details {
          display: flex;
          justify-content: space-between;
          gap: 8px;
        }

        .staff-venue-card-top strong {
          font-size: 9px;
        }

        .staff-venue-card-top span,
        .staff-venue-details {
          color: var(--text-muted);
          font-size: 8px;
        }

        .staff-venue-bar {
          height: 5px;
          margin: 13px 0 9px;
          border-radius: 10px;
          background: var(--surface-elevated);
          overflow: hidden;
        }

        .staff-venue-bar span {
          display: block;
          height: 100%;
          border-radius: inherit;
          background: var(--gold-gradient);
          transition: width 700ms ease;
        }

        .staff-person-list {
          display: flex;
          flex-direction: column;
        }

        .staff-person-row {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px 0;
          border-bottom: 1px solid var(--border);
        }

        .staff-person-row:last-child {
          border-bottom: 0;
        }

        .staff-avatar {
          width: 38px;
          height: 38px;
          flex: 0 0 auto;
          display: grid;
          place-items: center;
          border: 1px solid var(--border-gold);
          border-radius: 11px;
          background: var(--gold-soft);
          color: var(--gold);
          font-family: inherit;
          font-size: 12px;
        }

        .staff-person-info {
          min-width: 0;
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .staff-person-info strong {
          color: var(--text-primary);
          font-size: 10px;
        }

        .staff-person-info span {
          color: var(--text-muted);
          font-size: 8px;
        }

        .staff-person-rating {
          color: var(--gold);
          font-size: 9px;
          white-space: nowrap;
        }

        .staff-manager-grid,
        .staff-employee-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 13px;
        }

        .staff-person-card {
          min-width: 0;
          padding: 18px;
          border: 1px solid var(--border);
          border-radius: 13px;
          background: var(--background-secondary);
          animation: staffCardIn 500ms ease both;
          transition: border-color 200ms ease, transform 200ms ease, box-shadow 200ms ease;
        }

        .staff-person-card:hover {
          border-color: var(--border-gold);
          transform: translateY(-3px);
          box-shadow: var(--shadow-md);
        }

        .staff-person-card-top {
          display: flex;
          align-items: flex-start;
          gap: 12px;
        }

        .staff-person-card .staff-avatar {
          width: 44px;
          height: 44px;
          border-radius: 12px;
          font-size: 14px;
        }

        .staff-person-card-heading {
          min-width: 0;
          flex: 1;
        }

        .staff-person-card-heading strong {
          display: block;
          font-family: inherit;
          font-size: 16px;
          font-weight: 500;
        }

        .staff-person-card-heading span {
          display: block;
          margin-top: 5px;
          color: var(--text-muted);
          font-size: 9px;
        }

        .staff-person-card-heading .staff-person-status {
          display: inline-block;
          margin-top: 8px;
        }

        .staff-demo-inline {
          display: inline-block !important;
          width: fit-content;
          margin-top: 6px !important;
          padding: 3px 6px;
          border: 1px solid var(--border-gold);
          border-radius: 5px;
          color: var(--gold) !important;
          font-size: 7px !important;
          font-weight: 700;
          letter-spacing: 0.08em;
        }

        .staff-person-details {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 12px;
          margin: 18px 0;
          padding: 14px 0;
          border-top: 1px solid var(--border);
          border-bottom: 1px solid var(--border);
        }

        .staff-person-details div {
          display: flex;
          flex-direction: column;
          gap: 5px;
        }

        .staff-person-details span {
          color: var(--text-muted);
          font-size: 8px;
        }

        .staff-person-details strong {
          color: var(--text-primary);
          font-size: 10px;
          font-weight: 600;
        }

        .staff-person-notes {
          min-height: 28px;
          margin: 0 0 14px;
          color: var(--text-secondary);
          font-size: 9px;
          line-height: 1.6;
        }

        .staff-card-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 7px;
          padding-top: 12px;
          border-top: 1px solid var(--border);
        }

        .staff-card-actions button,
        .staff-feedback-actions button {
          padding: 6px 9px;
          border: 1px solid var(--border);
          border-radius: 6px;
          background: var(--surface);
          color: var(--text-secondary);
          font-size: 8px;
          cursor: pointer;
          transition: 160ms ease;
        }

        .staff-card-actions button:hover {
          border-color: var(--border-gold);
          color: var(--gold);
        }

        .staff-card-actions button.delete:hover,
        .staff-feedback-actions button:hover {
          border-color: rgba(195, 106, 83, 0.5);
          color: #d28b78;
        }

        .staff-status {
          display: inline-flex;
          width: fit-content;
          padding: 4px 7px;
          border: 1px solid var(--border);
          border-radius: 5px;
          color: var(--text-secondary);
          font-size: 8px;
          white-space: nowrap;
        }

        .staff-status.active,
        .staff-status.completed {
          border-color: rgba(75, 160, 115, 0.3);
          color: var(--success);
        }

        .staff-status.inactive {
          color: var(--text-muted);
        }

        .staff-status.scheduled {
          border-color: var(--border-gold);
          color: var(--gold);
        }

        .staff-toolbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 2px;
        }

        .staff-search {
          min-width: 180px;
          flex: 1;
          max-width: 390px;
          display: flex;
          align-items: center;
          gap: 9px;
          min-height: 39px;
          padding: 0 12px;
          border: 1px solid var(--border);
          border-radius: 9px;
          background: var(--background-secondary);
          color: var(--gold);
        }

        .staff-search input {
          width: 100%;
          border: 0;
          outline: none;
          background: transparent;
          color: var(--text-primary);
          font: inherit;
          font-size: 10px;
        }

        .staff-search input::placeholder {
          color: var(--text-muted);
        }

        .staff-toolbar-actions {
          display: flex;
          gap: 8px;
        }

        .staff-table-panel {
          padding: 0;
          overflow: hidden;
        }

        .staff-table-summary {
          display: flex;
          gap: 40px;
          padding: 19px 20px;
          border-bottom: 1px solid var(--border);
        }

        .staff-table-summary div,
        .staff-feedback-summary div {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .staff-table-summary span,
        .staff-feedback-summary span {
          color: var(--text-muted);
          font-size: 8px;
          letter-spacing: 0.1em;
        }

        .staff-table-summary strong,
        .staff-feedback-summary strong {
          font-family: inherit;
          font-size: 21px;
          font-weight: 500;
        }

        .staff-table-wrap {
          width: 100%;
          overflow-x: auto;
        }

        .staff-table {
          width: 100%;
          min-width: 850px;
          border-collapse: collapse;
          text-align: left;
          white-space: nowrap;
        }

        .staff-table th {
          padding: 11px 12px;
          border-bottom: 1px solid var(--border);
          color: var(--text-muted);
          font-size: 8px;
          font-weight: 700;
          letter-spacing: 0.09em;
          text-transform: uppercase;
        }

        .staff-table td {
          padding: 14px 12px;
          border-bottom: 1px solid var(--border);
          color: var(--text-secondary);
          font-size: 9px;
        }

        .staff-table tbody tr {
          transition: background 160ms ease;
        }

        .staff-table tbody tr:hover {
          background: var(--surface-hover);
        }

        .staff-table tbody tr:last-child td {
          border-bottom: 0;
        }

        .staff-table td strong {
          color: var(--text-primary);
          font-weight: 600;
        }

        .staff-privacy-note {
          display: flex;
          gap: 12px;
          padding: 15px 17px;
          border: 1px solid var(--border-gold);
          border-radius: 11px;
          background: var(--gold-soft);
        }

        .staff-privacy-note > span {
          color: var(--gold);
          font-size: 17px;
        }

        .staff-privacy-note strong {
          color: var(--text-primary);
          font-size: 10px;
        }

        .staff-privacy-note p {
          margin: 5px 0 0;
          color: var(--text-secondary);
          font-size: 9px;
          line-height: 1.6;
        }

        .staff-feedback-summary {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 12px;
          padding: 17px 19px;
          border: 1px solid var(--border);
          border-radius: 12px;
          background: var(--background-secondary);
        }

        .staff-feedback-list {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .staff-feedback-card {
          padding: 15px;
          border: 1px solid var(--border);
          border-radius: 10px;
          animation: staffCardIn 450ms ease both;
          transition: border-color 180ms ease, transform 180ms ease;
        }

        .staff-feedback-card:hover {
          border-color: var(--border-gold);
          transform: translateY(-1px);
        }

        .staff-feedback-top {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 12px;
        }

        .staff-feedback-top > div:first-child {
          display: flex;
          flex-direction: column;
          gap: 5px;
        }

        .staff-feedback-top strong {
          font-size: 10px;
        }

        .staff-feedback-top span {
          color: var(--text-muted);
          font-size: 8px;
        }

        .staff-rating {
          color: var(--gold);
          font-size: 12px;
          white-space: nowrap;
        }

        .staff-rating span {
          color: var(--text-muted);
        }

        .staff-feedback-meta {
          display: flex;
          flex-wrap: wrap;
          gap: 7px;
          margin-top: 12px;
        }

        .staff-feedback-meta span {
          padding: 4px 7px;
          border: 1px solid var(--border);
          border-radius: 5px;
          color: var(--text-muted);
          font-size: 8px;
        }

        .staff-feedback-meta .staff-anonymous-tag {
          border-color: var(--border-gold);
          color: var(--gold);
        }

        .staff-feedback-card p {
          margin: 12px 0 0;
          color: var(--text-secondary);
          font-size: 9px;
          line-height: 1.6;
        }

        .staff-feedback-actions {
          display: flex;
          justify-content: flex-end;
          margin-top: 10px;
        }

        .staff-empty {
          padding: 27px 14px;
          color: var(--text-muted);
          text-align: center;
          font-size: 10px;
          line-height: 1.6;
        }

        .staff-loading {
          min-height: 300px;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
          color: var(--text-secondary);
          font-size: 11px;
        }

        .staff-spinner {
          width: 19px;
          height: 19px;
          border: 2px solid var(--border);
          border-top-color: var(--gold);
          border-radius: 50%;
          animation: staffSpin 700ms linear infinite;
        }

        .staff-alert {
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

        .staff-alert button {
          border: 0;
          background: transparent;
          color: inherit;
          font-size: 17px;
          cursor: pointer;
        }

        .staff-cost-preview {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-top: 18px;
          padding: 13px 15px;
          border: 1px solid var(--border-gold);
          border-radius: 9px;
          background: var(--gold-soft);
        }

        .staff-cost-preview span {
          color: var(--text-secondary);
          font-size: 9px;
        }

        .staff-cost-preview strong {
          font-family: inherit;
          font-size: 19px;
          font-weight: 500;
        }

        /* MODALS */

        .staff-modal-overlay {
          position: fixed;
          z-index: 300;
          inset: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
          background: rgba(0, 0, 0, 0.68);
          backdrop-filter: blur(7px);
          animation: staffFadeIn 180ms ease both;
        }

        .staff-modal {
          width: min(590px, 100%);
          max-height: 90vh;
          overflow-y: auto;
          padding: 25px;
          border: 1px solid var(--border-gold);
          border-radius: 15px;
          background: var(--background-secondary);
          box-shadow: var(--shadow-md);
          animation: staffModalIn 220ms ease both;
        }

        .staff-modal-header {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 22px;
        }

        .staff-modal-header h2 {
          margin: 7px 0 0;
          font-family: inherit;
          font-size: 24px;
          font-weight: 500;
        }

        .staff-modal-close {
          width: 31px;
          height: 31px;
          border: 1px solid var(--border);
          border-radius: 8px;
          background: var(--surface);
          color: var(--text-secondary);
          font-size: 20px;
          cursor: pointer;
          transition: 160ms ease;
        }

        .staff-modal-close:hover {
          border-color: var(--border-gold);
          color: var(--gold);
          transform: rotate(90deg);
        }

        .staff-form-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 14px;
        }

        .staff-field {
          min-width: 0;
          display: flex;
          flex-direction: column;
          gap: 7px;
        }

        .staff-field.full {
          grid-column: 1 / -1;
        }

        .staff-field > span {
          color: var(--text-secondary);
          font-size: 9px;
          font-weight: 600;
        }

        .staff-field input,
        .staff-field select,
        .staff-field textarea {
          width: 100%;
          min-height: 39px;
          padding: 9px 11px;
          border: 1px solid var(--border);
          border-radius: 8px;
          background: var(--surface);
          color: var(--text-primary);
          font: inherit;
          font-size: 10px;
          outline: none;
          resize: vertical;
        }

        .staff-field input:focus,
        .staff-field select:focus,
        .staff-field textarea:focus {
          border-color: var(--border-gold);
        }

        .staff-anonymous-explanation {
          margin-bottom: 17px;
          padding: 11px 13px;
          border: 1px solid var(--border-gold);
          border-radius: 8px;
          background: var(--gold-soft);
          color: var(--text-secondary);
          font-size: 9px;
          line-height: 1.5;
        }

        .staff-rating-picker {
          display: flex;
          align-items: center;
          gap: 6px;
        }

        .staff-rating-picker button {
          padding: 2px;
          border: 0;
          background: transparent;
          color: var(--text-muted);
          font-size: 25px;
          cursor: pointer;
          transition: 150ms ease;
        }

        .staff-rating-picker button:hover {
          transform: scale(1.15);
        }

        .staff-rating-picker button.selected {
          color: var(--gold);
        }

        .staff-rating-picker span {
          margin-left: 8px;
          color: var(--text-muted);
          font-size: 9px;
        }

        .staff-modal-footer {
          display: flex;
          justify-content: flex-end;
          gap: 9px;
          margin-top: 24px;
          padding-top: 17px;
          border-top: 1px solid var(--border);
        }

        @keyframes staffFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @keyframes staffCardIn {
          from {
            opacity: 0;
            transform: translateY(15px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes staffModalIn {
          from { opacity: 0; transform: translateY(9px) scale(0.99); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }

        @keyframes staffSpin {
          to { transform: rotate(360deg); }
        }

        @keyframes staffBarIn {
          from { width: 0; }
        }

        @media (max-width: 1150px) {
          .staff-page {
            padding: 26px 22px 38px;
          }

          .staff-layout {
            grid-template-columns: 165px minmax(0, 1fr);
            gap: 14px;
          }

          .staff-kpis {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .staff-venue-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 850px) {
          .staff-page {
            padding: 24px 17px 35px;
          }

          .staff-header {
            align-items: flex-start;
            flex-direction: column;
          }

          .staff-header-controls {
            width: 100%;
          }

          .staff-header-controls select,
          .staff-header-controls input {
            flex: 1;
            min-width: 0;
          }

          .staff-layout {
            grid-template-columns: minmax(0, 1fr);
          }

          .staff-menu {
            position: static;
            display: flex;
            gap: 5px;
            overflow-x: auto;
            padding: 10px;
          }

          .staff-menu-label,
          .staff-menu-footer {
            display: none;
          }

          .staff-menu-item {
            width: auto;
            min-width: max-content;
            min-height: 34px;
          }

          .staff-main-grid {
            grid-template-columns: minmax(0, 1fr);
          }

          .staff-section-heading {
            align-items: flex-start;
          }

          .staff-section-heading h2 {
            font-size: 22px;
          }
        }

        @media (max-width: 650px) {
          .staff-header h1 {
            font-size: 23px;
          }

          .staff-section-heading {
            flex-direction: column;
          }

          .staff-manager-grid,
          .staff-employee-grid {
            grid-template-columns: minmax(0, 1fr);
          }

          .staff-venue-grid {
            grid-template-columns: minmax(0, 1fr);
          }

          .staff-toolbar {
            align-items: stretch;
            flex-direction: column;
          }

          .staff-search {
            max-width: none;
          }

          .staff-toolbar-actions .staff-primary-button {
            width: 100%;
          }

          .staff-kpis {
            gap: 8px;
          }

          .staff-kpi {
            padding: 13px;
          }

          .staff-kpi-value {
            font-size: 20px;
          }

          .staff-kpi-detail {
            font-size: 8px;
          }

          .staff-panel {
            padding: 15px;
          }

          .staff-feedback-summary {
            gap: 8px;
            padding: 13px;
          }

          .staff-feedback-summary strong {
            font-size: 17px;
          }

          .staff-form-grid {
            grid-template-columns: minmax(0, 1fr);
          }

          .staff-field.full {
            grid-column: auto;
          }

          .staff-modal {
            padding: 19px;
          }

          .staff-ratio-value {
            flex-wrap: wrap;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .staff-page,
          .staff-page *,
          .staff-modal-overlay,
          .staff-modal-overlay * {
            animation: none !important;
            transition: none !important;
            scroll-behavior: auto !important;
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
  index = 0,
}: {
  label: string;
  value: string;
  detail: string;
  icon: string;
  index?: number;
}) {
  return (
    <div
      className="staff-kpi"
      style={{ animationDelay: `${index * 75}ms` }}
    >
      <div className="staff-kpi-top">
        <span className="staff-kpi-label">{label}</span>
        <span className="staff-kpi-icon">{icon}</span>
      </div>
      <strong className="staff-kpi-value">{value}</strong>
      <span className="staff-kpi-detail">{detail}</span>
    </div>
  );
}

function PersonRow({
  person,
  rating,
  onEdit,
}: {
  person: StaffMember;
  rating: number;
  onEdit: () => void;
}) {
  return (
    <div className="staff-person-row">
      <div className="staff-avatar">{initials(person)}</div>
      <div className="staff-person-info">
        <strong>
          {person.firstName} {person.lastName}
        </strong>
        <span>
          {person.role} · {person.venue}
        </span>
      </div>
      <div className="staff-person-rating">
        {rating ? `★ ${rating.toFixed(1)}` : "No rating"}
      </div>
      <button className="staff-inline-link" onClick={onEdit}>
        Edit
      </button>
    </div>
  );
}

function PersonCard({
  person,
  rating,
  cost,
  hours,
  index,
  onEdit,
  onDelete,
  onFeedback,
}: {
  person: StaffMember;
  rating: number;
  cost: number;
  hours: number;
  index: number;
  onEdit: () => void;
  onDelete: () => void;
  onFeedback: () => void;
}) {
  return (
    <article
      className="staff-person-card"
      style={{ animationDelay: `${index * 65}ms` }}
    >
      <div className="staff-person-card-top">
        <div className="staff-avatar">{initials(person)}</div>
        <div className="staff-person-card-heading">
          <strong>
            {person.firstName} {person.lastName}
          </strong>
          <span>
            {person.role} · {person.venue}
          </span>
          <span
            className={`staff-status staff-person-status ${person.status.toLowerCase()}`}
          >
            {person.status}
          </span>
          {person.isDemo && (
            <span className="staff-demo-inline">DEMO</span>
          )}
        </div>
        <div className="staff-person-rating">
          {rating ? `★ ${rating.toFixed(1)}` : "—"}
        </div>
      </div>

      <div className="staff-person-details">
        <div>
          <span>Age</span>
          <strong>{person.age || "—"} years</strong>
        </div>
        <div>
          <span>Experience</span>
          <strong>{person.experienceYears || 0} years</strong>
        </div>
        <div>
          <span>Hours this month</span>
          <strong>{hours.toFixed(1)} h</strong>
        </div>
        <div>
          <span>Shift cost this month</span>
          <strong>{money(cost)}</strong>
        </div>
      </div>

      <p className="staff-person-notes">
        {person.notes || "No additional notes registered."}
      </p>

      <div className="staff-card-actions">
        <button onClick={onEdit}>Edit profile</button>
        <button onClick={onFeedback}>Review</button>
        <button className="delete" onClick={onDelete}>
          Delete
        </button>
      </div>
    </article>
  );
}

function Status({ value }: { value: string }) {
  return (
    <span className={`staff-status ${value.toLowerCase()}`}>
      {value}
    </span>
  );
}

function Empty({ text }: { text: string }) {
  return <div className="staff-empty">{text}</div>;
}

function Field({
  label,
  children,
  full = false,
}: {
  label: string;
  children: React.ReactNode;
  full?: boolean;
}) {
  return (
    <label className={`staff-field ${full ? "full" : ""}`}>
      <span>{label}</span>
      {children}
    </label>
  );
}

function ModalHeader({
  eyebrow,
  title,
  onClose,
}: {
  eyebrow: string;
  title: string;
  onClose: () => void;
}) {
  return (
    <div className="staff-modal-header">
      <div>
        <span className="staff-kicker">{eyebrow}</span>
        <h2>{title}</h2>
      </div>
      <button
        type="button"
        className="staff-modal-close"
        onClick={onClose}
      >
        ×
      </button>
    </div>
  );
}

function ModalFooter({
  saving,
  editing,
  onCancel,
  submitLabel,
}: {
  saving: boolean;
  editing: boolean;
  onCancel: () => void;
  submitLabel?: string;
}) {
  return (
    <div className="staff-modal-footer">
      <button
        type="button"
        className="staff-secondary-button"
        onClick={onCancel}
      >
        Cancel
      </button>
      <button
        type="submit"
        className="staff-primary-button"
        disabled={saving}
      >
        {saving
          ? "Saving..."
          : submitLabel || (editing ? "Save changes" : "Save profile")}
      </button>
    </div>
  );
}