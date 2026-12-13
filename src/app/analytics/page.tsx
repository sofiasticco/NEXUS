
"use client";

import { useEffect, useMemo, useState } from "react";
import type { CSSProperties } from "react";
import { getAll } from "@/lib/nexusDB";

type Tier = "Bronze" | "Silver" | "Gold" | "VIP";

type Customer = {
  id: number;
  name: string;
  venue: string;
  visits: number;
  points: number;
  tier: Tier;
  status: "Active" | "Inactive";
  totalSpend: number;
  eventsAttended: number;
  registeredAt: string;
  lastVisit: string;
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

type NightEvent = {
  id: number;
  name: string;
  venue: string;
  date: string;
  time: string;
  category: string;
  capacity: number;
  description: string;
  status: "Upcoming" | "Completed" | "Cancelled";
  attendeeIds: number[];
};

const VENUES = [
  "LA FLACA",
  "TROPIC",
  "AURA",
  "NEXT LEVEL",
  "FOREST",
  "GOOD",
];

const GOLD = "var(--gold)";
const GOLD_LIGHT = "var(--gold-light)";
const TEXT = "var(--foreground)";
const SECONDARY = "var(--text-secondary)";
const MUTED = "var(--text-muted)";
const BORDER = "rgba(198,164,91,0.22)";
const SURFACE = "var(--surface)";
const BACKGROUND_SECONDARY = "var(--background-secondary)";

const money = (value: number) =>
  new Intl.NumberFormat("es-ES", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  }).format(value || 0);

const number = (value: number) =>
  new Intl.NumberFormat("es-ES").format(value || 0);

const percentage = (value: number) =>
  `${(value || 0).toFixed(1).replace(".", ",")}%`;

const safeDate = (value?: string) => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const getDateKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
    2,
    "0"
  )}-${String(date.getDate()).padStart(2, "0")}`;

const formatDate = (value?: string) => {
  const date = safeDate(value);
  if (!date) return "—";

  return date.toLocaleDateString("es-ES", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const cardStyle: CSSProperties = {
  background: SURFACE,
  border: `1px solid ${BORDER}`,
  borderRadius: 14,
  padding: 20,
  minWidth: 0,
};

const sectionTitle: CSSProperties = {
  fontSize: 16,
  fontWeight: 700,
  color: TEXT,
  marginBottom: 18,
};

const labelStyle: CSSProperties = {
  fontSize: 11,
  color: MUTED,
  textTransform: "uppercase",
  letterSpacing: 1.1,
  fontWeight: 700,
};

const selectStyle: CSSProperties = {
  background: BACKGROUND_SECONDARY,
  color: TEXT,
  border: `1px solid ${BORDER}`,
  borderRadius: 8,
  padding: "9px 12px",
  outline: "none",
  fontSize: 12,
};

function MetricCard({
  label,
  value,
  detail,
  accent,
}: {
  label: string;
  value: string;
  detail: string;
  accent?: string;
}) {
  return (
    <div style={cardStyle}>
      <div style={labelStyle}>{label}</div>

      <div
        style={{
          fontSize: 27,
          fontWeight: 800,
          color: accent || GOLD_LIGHT,
          marginTop: 12,
          letterSpacing: -0.8,
        }}
      >
        {value}
      </div>

      <div style={{ fontSize: 11, color: SECONDARY, marginTop: 8 }}>
        {detail}
      </div>
    </div>
  );
}

function Bar({
  label,
  value,
  max,
  displayValue,
  color = GOLD,
}: {
  label: string;
  value: number;
  max: number;
  displayValue: string;
  color?: string;
}) {
  const width = max > 0 ? Math.max(0, (value / max) * 100) : 0;

  return (
    <div style={{ marginBottom: 17 }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          gap: 12,
          marginBottom: 7,
          fontSize: 12,
        }}
      >
        <span style={{ color: TEXT, fontWeight: 600 }}>{label}</span>

        <span style={{ color: SECONDARY, fontWeight: 600 }}>
          {displayValue}
        </span>
      </div>

      <div
        style={{
          height: 7,
          background: BACKGROUND_SECONDARY,
          borderRadius: 20,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            height: "100%",
            width: `${width}%`,
            background: color,
            borderRadius: 20,
            transition: "width 0.3s ease",
          }}
        />
      </div>
    </div>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div
      style={{
        padding: "28px 12px",
        textAlign: "center",
        color: MUTED,
        fontSize: 12,
        border: `1px dashed ${BORDER}`,
        borderRadius: 10,
      }}
    >
      {message}
    </div>
  );
}

export default function AnalyticsPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [events, setEvents] = useState<NightEvent[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedVenue, setSelectedVenue] = useState("All venues");
  const [period, setPeriod] = useState("all");

  // La fecha actual se obtiene en el navegador, después del montaje.
  // Esto evita el error de prerenderización de Next.js.
  const [currentDate, setCurrentDate] = useState<Date | null>(null);

  useEffect(() => {
    setCurrentDate(new Date());
  }, []);

  // LOAD DATABASE DATA
  useEffect(() => {
    let active = true;

    async function loadData() {
      try {
        const [customerData, salesData, eventData] = await Promise.all([
          getAll<Customer>("customers"),
          getAll<Sale>("sales"),
          getAll<NightEvent>("events"),
        ]);

        if (!active) return;

        setCustomers(customerData || []);
        setSales(salesData || []);
        setEvents(eventData || []);
      } catch (err) {
        console.error("Error loading analytics:", err);

        if (active) {
          setError("No se han podido cargar los datos de NEXUS.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadData();

    return () => {
      active = false;
    };
  }, []);

  // FILTERED SALES
  const filteredSales = useMemo(() => {
    return sales.filter((sale) => {
      const venueMatches =
        selectedVenue === "All venues" || sale.venue === selectedVenue;

      const date = safeDate(sale.date);
      let periodMatches = true;

      if (period !== "all") {
        if (!date || !currentDate) {
          periodMatches = false;
        } else {
          const start = new Date(currentDate);
          start.setHours(0, 0, 0, 0);

          if (period === "30") {
            start.setDate(start.getDate() - 29);
          } else if (period === "month") {
            start.setDate(1);
          } else if (period === "year") {
            start.setMonth(0, 1);
          }

          periodMatches = date >= start && date <= currentDate;
        }
      }

      return venueMatches && periodMatches;
    });
  }, [sales, selectedVenue, period, currentDate]);

  // FILTERED CUSTOMERS
  const filteredCustomers = useMemo(() => {
    if (selectedVenue === "All venues") return customers;

    return customers.filter(
      (customer) => customer.venue === selectedVenue
    );
  }, [customers, selectedVenue]);

  // FILTERED EVENTS
  const filteredEvents = useMemo(() => {
    if (selectedVenue === "All venues") return events;

    return events.filter(
      (event) => event.venue === selectedVenue
    );
  }, [events, selectedVenue]);

  // ANALYTICS CALCULATIONS
  const analytics = useMemo(() => {
    const revenue = filteredSales.reduce(
      (sum, sale) => sum + (Number(sale.total) || 0),
      0
    );

    const transactions = filteredSales.length;

    const averageTicket =
      transactions > 0 ? revenue / transactions : 0;

    const todayKey = currentDate ? getDateKey(currentDate) : "";

    const todayRevenue = todayKey
      ? filteredSales
          .filter((sale) => {
            const date = safeDate(sale.date);
            if (!date) return false;

            return getDateKey(date) === todayKey;
          })
          .reduce(
            (sum, sale) => sum + (Number(sale.total) || 0),
            0
          )
      : 0;

    const activeCustomers = filteredCustomers.filter(
      (customer) => customer.status === "Active"
    ).length;

    const customerSpend = filteredCustomers.reduce(
      (sum, customer) => sum + (Number(customer.totalSpend) || 0),
      0
    );

    const averageCustomerSpend =
      filteredCustomers.length > 0
        ? customerSpend / filteredCustomers.length
        : 0;

    const tiers: Tier[] = ["VIP", "Gold", "Silver", "Bronze"];

    const tierCounts = tiers.map((tier) => ({
      name: tier,
      count: filteredCustomers.filter(
        (customer) => customer.tier === tier
      ).length,
    }));

    const venueRevenue = VENUES.map((venue) => {
      const venueSales = filteredSales.filter(
        (sale) => sale.venue === venue
      );

      return {
        name: venue,
        revenue: venueSales.reduce(
          (sum, sale) => sum + (Number(sale.total) || 0),
          0
        ),
        transactions: venueSales.length,
      };
    }).sort((a, b) => b.revenue - a.revenue);

    const categories = Array.from(
      new Set(
        filteredSales.map((sale) => sale.category || "Other")
      )
    )
      .map((category) => ({
        name: category,

        revenue: filteredSales
          .filter(
            (sale) => (sale.category || "Other") === category
          )
          .reduce(
            (sum, sale) => sum + (Number(sale.total) || 0),
            0
          ),

        quantity: filteredSales
          .filter(
            (sale) => (sale.category || "Other") === category
          )
          .reduce(
            (sum, sale) => sum + (Number(sale.quantity) || 0),
            0
          ),
      }))
      .sort((a, b) => b.revenue - a.revenue);

    const paymentMethods = Array.from(
      new Set(
        filteredSales.map(
          (sale) => sale.paymentMethod || "Other"
        )
      )
    )
      .map((method) => ({
        name: method,
        count: filteredSales.filter(
          (sale) => (sale.paymentMethod || "Other") === method
        ).length,
      }))
      .sort((a, b) => b.count - a.count);

    const completedEvents = filteredEvents.filter(
      (event) => event.status === "Completed"
    );

    const upcomingEvents = filteredEvents.filter(
      (event) => event.status === "Upcoming"
    );

    const totalAttendance = filteredEvents.reduce(
      (sum, event) => sum + (event.attendeeIds?.length || 0),
      0
    );

    const totalCapacity = filteredEvents.reduce(
      (sum, event) => sum + (Number(event.capacity) || 0),
      0
    );

    const attendanceRate =
      totalCapacity > 0
        ? (totalAttendance / totalCapacity) * 100
        : 0;

    const topEvents = [...filteredEvents]
      .sort(
        (a, b) =>
          (b.attendeeIds?.length || 0) -
          (a.attendeeIds?.length || 0)
      )
      .slice(0, 5);

    // Monthly revenue: uses the browser date initialized in useEffect.
    const monthlyRevenue = currentDate
      ? Array.from({ length: 6 }, (_, index) => {
          const date = new Date(currentDate);

          date.setDate(1);
          date.setMonth(date.getMonth() - (5 - index));

          const month = date.getMonth();
          const year = date.getFullYear();

          const monthRevenue = filteredSales
            .filter((sale) => {
              const saleDate = safeDate(sale.date);

              return (
                saleDate &&
                saleDate.getMonth() === month &&
                saleDate.getFullYear() === year
              );
            })
            .reduce(
              (sum, sale) => sum + (Number(sale.total) || 0),
              0
            );

          return {
            label: date.toLocaleDateString("es-ES", {
              month: "short",
            }),
            revenue: monthRevenue,
          };
        })
      : [];

    const topCustomers = [...filteredCustomers]
      .sort(
        (a, b) =>
          (Number(b.totalSpend) || 0) -
          (Number(a.totalSpend) || 0)
      )
      .slice(0, 5);

    return {
      revenue,
      transactions,
      averageTicket,
      todayRevenue,
      activeCustomers,
      customerCount: filteredCustomers.length,
      averageCustomerSpend,
      tierCounts,
      venueRevenue,
      categories,
      paymentMethods,
      completedEvents,
      upcomingEvents,
      totalAttendance,
      attendanceRate,
      topEvents,
      monthlyRevenue,
      topCustomers,
    };
  }, [
    filteredSales,
    filteredCustomers,
    filteredEvents,
    currentDate,
  ]);

  // BUSINESS INSIGHTS
  const insights = useMemo(() => {
    const result: string[] = [];

    if (analytics.transactions === 0) {
      result.push(
        "Todavía no hay ventas registradas para el periodo seleccionado."
      );
    } else {
      const topVenue = analytics.venueRevenue[0];

      if (topVenue && topVenue.revenue > 0) {
        result.push(
          `${topVenue.name} lidera los ingresos con ${money(
            topVenue.revenue
          )}.`
        );
      }

      const topCategory = analytics.categories[0];

      if (topCategory) {
        result.push(
          `${topCategory.name} es la categoría con mayor facturación.`
        );
      }

      if (analytics.averageTicket > 0) {
        result.push(
          `El ticket medio actual es de ${money(
            analytics.averageTicket
          )} por operación.`
        );
      }
    }

    if (analytics.customerCount > 0) {
      result.push(
        `${percentage(
          (analytics.activeCustomers / analytics.customerCount) * 100
        )} de los clientes registrados están marcados como activos.`
      );
    }

    if (analytics.totalAttendance > 0) {
      result.push(
        `Los eventos seleccionados acumulan ${number(
          analytics.totalAttendance
        )} asistentes registrados.`
      );
    }

    return result;
  }, [analytics]);

  const maxVenueRevenue = Math.max(
    ...analytics.venueRevenue.map((item) => item.revenue),
    1
  );

  const maxCategoryRevenue = Math.max(
    ...analytics.categories.map((item) => item.revenue),
    1
  );

  const maxMonthRevenue = Math.max(
    ...analytics.monthlyRevenue.map((item) => item.revenue),
    1
  );

  // LOADING STATE
  if (loading) {
    return (
      <main
        style={{
          minHeight: "100vh",
          background: "var(--background)",
          color: TEXT,
          padding: 40,
        }}
      >
        <p style={{ color: SECONDARY }}>
          Loading NEXUS analytics...
        </p>
      </main>
    );
  }

  // ERROR STATE
  if (error) {
    return (
      <main
        style={{
          minHeight: "100vh",
          background: "var(--background)",
          color: TEXT,
          padding: 40,
        }}
      >
        <h1 style={{ color: GOLD_LIGHT }}>
          Business Intelligence
        </h1>

        <p style={{ color: "#D97777", marginTop: 16 }}>
          {error}
        </p>
      </main>
    );
  }

  return (
    <main
      style={{
        minHeight: "100vh",
        background: "var(--background)",
        color: TEXT,
        padding: "34px 3.5%",
        paddingBottom: 60,
      }}
    >
      {/* HEADER */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: 20,
          flexWrap: "wrap",
          marginBottom: 30,
        }}
      >
        <div>
          <div style={labelStyle}>
            NEXUS MANAGEMENT SYSTEM
          </div>

          <h1
            style={{
              fontSize: 29,
              fontWeight: 800,
              color: GOLD_LIGHT,
              marginTop: 8,
              letterSpacing: -0.8,
            }}
          >
            Business Intelligence
          </h1>

          <p
            style={{
              color: SECONDARY,
              fontSize: 13,
              marginTop: 7,
            }}
          >
            Business performance, revenue and customer insights
          </p>
        </div>

        <div
          style={{
            display: "flex",
            gap: 10,
            flexWrap: "wrap",
          }}
        >
          <select
            value={selectedVenue}
            onChange={(e) => setSelectedVenue(e.target.value)}
            style={selectStyle}
          >
            <option value="All venues">All venues</option>

            {VENUES.map((venue) => (
              <option key={venue} value={venue}>
                {venue}
              </option>
            ))}
          </select>

          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            style={selectStyle}
          >
            <option value="all">All time</option>
            <option value="30">Last 30 days</option>
            <option value="month">This month</option>
            <option value="year">This year</option>
          </select>
        </div>
      </div>

      {/* MAIN KPIS */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
          gap: 14,
          marginBottom: 24,
        }}
      >
        <MetricCard
          label="Total revenue"
          value={money(analytics.revenue)}
          detail="Based on recorded sales"
        />

        <MetricCard
          label="Transactions"
          value={number(analytics.transactions)}
          detail="Registered sales"
        />

        <MetricCard
          label="Average ticket"
          value={money(analytics.averageTicket)}
          detail="Revenue per transaction"
        />

        <MetricCard
          label="Today's revenue"
          value={money(analytics.todayRevenue)}
          detail="Sales recorded today"
        />

        <MetricCard
          label="Active customers"
          value={number(analytics.activeCustomers)}
          detail={`${number(analytics.customerCount)} customers in total`}
        />
      </div>

      {/* REVENUE CHART + VENUE PERFORMANCE */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
          gap: 16,
          marginBottom: 18,
        }}
      >
        <section style={cardStyle}>
          <h2 style={sectionTitle}>
            Revenue evolution
          </h2>

          <p
            style={{
              color: MUTED,
              fontSize: 11,
              marginTop: -10,
              marginBottom: 22,
            }}
          >
            Monthly revenue · Last 6 months
          </p>

          {analytics.transactions === 0 ? (
            <EmptyState message="No sales data available." />
          ) : analytics.monthlyRevenue.length === 0 ? (
            <EmptyState message="Calculating monthly revenue..." />
          ) : (
            <div
              style={{
                display: "flex",
                alignItems: "flex-end",
                gap: 12,
                height: 190,
                paddingTop: 10,
              }}
            >
              {analytics.monthlyRevenue.map((month, index) => (
                <div
                  key={`${month.label}-${index}`}
                  style={{
                    flex: 1,
                    height: "100%",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "flex-end",
                    alignItems: "center",
                    gap: 8,
                    minWidth: 0,
                  }}
                >
                  <span
                    style={{
                      fontSize: 9,
                      color: SECONDARY,
                      textAlign: "center",
                    }}
                  >
                    {month.revenue > 0
                      ? money(month.revenue)
                      : "—"}
                  </span>

                  <div
                    style={{
                      width: "100%",
                      maxWidth: 42,
                      height: `${Math.max(
                        month.revenue > 0
                          ? 4
                          : 1,
                        (month.revenue / maxMonthRevenue) * 125
                      )}px`,
                      background:
                        month.revenue > 0
                          ? `linear-gradient(180deg, ${GOLD_LIGHT}, ${GOLD})`
                          : BACKGROUND_SECONDARY,
                      borderRadius: "5px 5px 0 0",
                    }}
                  />

                  <span
                    style={{
                      fontSize: 10,
                      color: SECONDARY,
                      textTransform: "capitalize",
                    }}
                  >
                    {month.label}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section style={cardStyle}>
          <h2 style={sectionTitle}>
            Venue performance
          </h2>

          {analytics.venueRevenue.every(
            (item) => item.revenue === 0
          ) ? (
            <EmptyState message="No venue revenue available." />
          ) : (
            analytics.venueRevenue.map((venue) => (
              <Bar
                key={venue.name}
                label={venue.name}
                value={venue.revenue}
                max={maxVenueRevenue}
                displayValue={money(venue.revenue)}
              />
            ))
          )}
        </section>
      </div>

      {/* SALES ANALYTICS */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
          gap: 16,
          marginBottom: 18,
        }}
      >
        <section style={cardStyle}>
          <h2 style={sectionTitle}>
            Sales by category
          </h2>

          {analytics.categories.length === 0 ? (
            <EmptyState message="No sales categories available." />
          ) : (
            analytics.categories.map((category) => (
              <Bar
                key={category.name}
                label={category.name}
                value={category.revenue}
                max={maxCategoryRevenue}
                displayValue={money(category.revenue)}
              />
            ))
          )}
        </section>

        <section style={cardStyle}>
          <h2 style={sectionTitle}>
            Payment methods
          </h2>

          {analytics.paymentMethods.length === 0 ? (
            <EmptyState message="No payment data available." />
          ) : (
            analytics.paymentMethods.map((method) => (
              <div
                key={method.name}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  padding: "13px 0",
                  borderBottom: `1px solid ${BORDER}`,
                }}
              >
                <span
                  style={{
                    color: TEXT,
                    fontSize: 13,
                  }}
                >
                  {method.name}
                </span>

                <span
                  style={{
                    color: GOLD_LIGHT,
                    fontWeight: 700,
                    fontSize: 13,
                  }}
                >
                  {number(method.count)} transactions
                </span>
              </div>
            ))
          )}
        </section>

        <section style={cardStyle}>
          <h2 style={sectionTitle}>
            Customer loyalty
          </h2>

          <p
            style={{
              fontSize: 11,
              color: MUTED,
              marginTop: -9,
              marginBottom: 18,
            }}
          >
            Distribution by loyalty tier
          </p>

          {analytics.customerCount === 0 ? (
            <EmptyState message="No customer data available." />
          ) : (
            <>
              {analytics.tierCounts.map((tier) => (
                <Bar
                  key={tier.name}
                  label={tier.name}
                  value={tier.count}
                  max={analytics.customerCount}
                  displayValue={`${number(
                    tier.count
                  )} (${percentage(
                    (tier.count / analytics.customerCount) * 100
                  )})`}
                />
              ))}

              <div
                style={{
                  marginTop: 20,
                  paddingTop: 16,
                  borderTop: `1px solid ${BORDER}`,
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 12,
                }}
              >
                <span
                  style={{
                    color: SECONDARY,
                    fontSize: 11,
                  }}
                >
                  Average customer spend
                </span>

                <strong
                  style={{
                    color: GOLD_LIGHT,
                    fontSize: 14,
                  }}
                >
                  {money(analytics.averageCustomerSpend)}
                </strong>
              </div>
            </>
          )}
        </section>
      </div>

      {/* CUSTOMER + EVENTS */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
          gap: 16,
          marginBottom: 18,
        }}
      >
        <section style={cardStyle}>
          <h2 style={sectionTitle}>
            Top customers
          </h2>

          {analytics.topCustomers.length === 0 ? (
            <EmptyState message="No customer profiles available." />
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table
                style={{
                  width: "100%",
                  borderCollapse: "collapse",
                  fontSize: 12,
                  minWidth: 280,
                }}
              >
                <thead>
                  <tr
                    style={{
                      color: MUTED,
                      textAlign: "left",
                    }}
                  >
                    <th style={{ padding: "0 8px 12px 0" }}>
                      Customer
                    </th>

                    <th style={{ padding: "0 8px 12px" }}>
                      Tier
                    </th>

                    <th
                      style={{
                        padding: "0 0 12px 8px",
                        textAlign: "right",
                      }}
                    >
                      Spend
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {analytics.topCustomers.map((customer) => (
                    <tr
                      key={customer.id}
                      style={{
                        borderTop: `1px solid ${BORDER}`,
                      }}
                    >
                      <td
                        style={{
                          padding: "13px 8px 13px 0",
                          color: TEXT,
                        }}
                      >
                        {customer.name}
                      </td>

                      <td
                        style={{
                          padding: "13px 8px",
                          color: GOLD,
                        }}
                      >
                        {customer.tier}
                      </td>

                      <td
                        style={{
                          padding: "13px 0 13px 8px",
                          textAlign: "right",
                          color: GOLD_LIGHT,
                          fontWeight: 700,
                        }}
                      >
                        {money(customer.totalSpend)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section style={cardStyle}>
          <h2 style={sectionTitle}>
            Events performance
          </h2>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(2, 1fr)",
              gap: 10,
              marginBottom: 20,
            }}
          >
            <div
              style={{
                background: BACKGROUND_SECONDARY,
                padding: 14,
                borderRadius: 10,
              }}
            >
              <div style={labelStyle}>
                Upcoming events
              </div>

              <div
                style={{
                  color: GOLD_LIGHT,
                  fontSize: 23,
                  fontWeight: 800,
                  marginTop: 8,
                }}
              >
                {number(analytics.upcomingEvents.length)}
              </div>
            </div>

            <div
              style={{
                background: BACKGROUND_SECONDARY,
                padding: 14,
                borderRadius: 10,
              }}
            >
              <div style={labelStyle}>
                Total attendance
              </div>

              <div
                style={{
                  color: GOLD_LIGHT,
                  fontSize: 23,
                  fontWeight: 800,
                  marginTop: 8,
                }}
              >
                {number(analytics.totalAttendance)}
              </div>
            </div>
          </div>

          <div style={{ marginBottom: 18 }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontSize: 12,
                marginBottom: 8,
              }}
            >
              <span style={{ color: SECONDARY }}>
                Attendance / capacity
              </span>

              <strong style={{ color: GOLD_LIGHT }}>
                {percentage(analytics.attendanceRate)}
              </strong>
            </div>

            <div
              style={{
                height: 8,
                borderRadius: 20,
                background: BACKGROUND_SECONDARY,
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  height: "100%",
                  width: `${Math.min(
                    100,
                    analytics.attendanceRate
                  )}%`,
                  background: GOLD,
                  borderRadius: 20,
                }}
              />
            </div>
          </div>

          {analytics.topEvents.length === 0 ? (
            <EmptyState message="No events registered." />
          ) : (
            analytics.topEvents.map((event) => (
              <div
                key={event.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 12,
                  padding: "11px 0",
                  borderTop: `1px solid ${BORDER}`,
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div
                    style={{
                      color: TEXT,
                      fontSize: 12,
                      fontWeight: 600,
                    }}
                  >
                    {event.name}
                  </div>

                  <div
                    style={{
                      color: MUTED,
                      fontSize: 10,
                      marginTop: 4,
                    }}
                  >
                    {event.venue} · {formatDate(event.date)}
                  </div>
                </div>

                <div
                  style={{
                    color: GOLD_LIGHT,
                    fontSize: 12,
                    fontWeight: 700,
                    whiteSpace: "nowrap",
                  }}
                >
                  {number(event.attendeeIds?.length || 0)} guests
                </div>
              </div>
            ))
          )}
        </section>
      </div>

      {/* VENUE RANKING */}
      <section
        style={{
          ...cardStyle,
          marginBottom: 18,
        }}
      >
        <h2 style={sectionTitle}>
          Venue ranking
        </h2>

        {analytics.venueRevenue.every(
          (item) => item.revenue === 0
        ) ? (
          <EmptyState message="No venue performance data available." />
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                minWidth: 500,
                fontSize: 12,
              }}
            >
              <thead>
                <tr
                  style={{
                    color: MUTED,
                    textAlign: "left",
                  }}
                >
                  <th style={{ padding: "0 12px 14px 0" }}>
                    Ranking
                  </th>

                  <th style={{ padding: "0 12px 14px" }}>
                    Venue
                  </th>

                  <th
                    style={{
                      padding: "0 12px 14px",
                      textAlign: "right",
                    }}
                  >
                    Transactions
                  </th>

                  <th
                    style={{
                      padding: "0 0 14px 12px",
                      textAlign: "right",
                    }}
                  >
                    Revenue
                  </th>
                </tr>
              </thead>

              <tbody>
                {analytics.venueRevenue.map((venue, index) => (
                  <tr
                    key={venue.name}
                    style={{
                      borderTop: `1px solid ${BORDER}`,
                    }}
                  >
                    <td
                      style={{
                        padding: "15px 12px 15px 0",
                        color: GOLD,
                      }}
                    >
                      #{index + 1}
                    </td>

                    <td
                      style={{
                        padding: "15px 12px",
                        color: TEXT,
                        fontWeight: 700,
                      }}
                    >
                      {venue.name}
                    </td>

                    <td
                      style={{
                        padding: "15px 12px",
                        textAlign: "right",
                        color: SECONDARY,
                      }}
                    >
                      {number(venue.transactions)}
                    </td>

                    <td
                      style={{
                        padding: "15px 0 15px 12px",
                        textAlign: "right",
                        color: GOLD_LIGHT,
                        fontWeight: 700,
                      }}
                    >
                      {money(venue.revenue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* BUSINESS INSIGHTS */}
      <section
        style={{
          ...cardStyle,
          background: BACKGROUND_SECONDARY,
          border: `1px solid ${BORDER}`,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            marginBottom: 18,
          }}
        >
          <span style={{ fontSize: 20 }}>✦</span>

          <div>
            <h2
              style={{
                color: GOLD_LIGHT,
                fontSize: 16,
                fontWeight: 800,
              }}
            >
              Business insights
            </h2>

            <p
              style={{
                color: MUTED,
                fontSize: 11,
                marginTop: 4,
              }}
            >
              Automatically generated from your current data
            </p>
          </div>
        </div>

        {insights.length === 0 ? (
          <EmptyState message="Insights will appear when data becomes available." />
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: 12,
            }}
          >
            {insights.map((insight, index) => (
              <div
                key={index}
                style={{
                  padding: 15,
                  borderRadius: 10,
                  background: SURFACE,
                  border: `1px solid ${BORDER}`,
                  color: SECONDARY,
                  fontSize: 12,
                  lineHeight: 1.6,
                }}
              >
                <span
                  style={{
                    color: GOLD,
                    marginRight: 8,
                  }}
                >
                  ✦
                </span>

                {insight}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* FOOTER */}
      <div
        style={{
          marginTop: 24,
          textAlign: "right",
          color: MUTED,
          fontSize: 10,
        }}
      >
        NEXUS BUSINESS INTELLIGENCE · LIVE DATABASE DATA
      </div>
    </main>
  );
}
