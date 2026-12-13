
"use client";

import { useEffect, useMemo, useState } from "react";
import { getAll, putOne } from "@/lib/nexusDB";

type Customer = Record<string, unknown> & {
  id: string | number;
};

type TierName = "Bronze" | "Silver" | "Gold" | "VIP";

type Reward = {
  id: number;
  name: string;
  description: string;
  points: number;
  category: string;
};

const TIERS: {
  name: TierName;
  min: number;
  color: string;
  description: string;
}[] = [
  { name: "Bronze", min: 0, color: "#bd895f", description: "Miembro inicial" },
  { name: "Silver", min: 500, color: "#b8c0cc", description: "Cliente habitual" },
  { name: "Gold", min: 1500, color: "#d6ad55", description: "Cliente preferente" },
  { name: "VIP", min: 3500, color: "#d7a5e8", description: "Experiencia exclusiva" },
];

const REWARDS: Reward[] = [
  {
    id: 1,
    name: "Welcome Drink",
    description: "Una consumición de bienvenida",
    points: 250,
    category: "Drinks",
  },
  {
    id: 2,
    name: "Free Drink",
    description: "Una consumición gratis",
    points: 500,
    category: "Drinks",
  },
  {
    id: 3,
    name: "Priority Access",
    description: "Acceso prioritario al club",
    points: 750,
    category: "Access",
  },
  {
    id: 4,
    name: "VIP Table Discount",
    description: "Descuento especial en mesa VIP",
    points: 1500,
    category: "VIP",
  },
  {
    id: 5,
    name: "Exclusive Experience",
    description: "Experiencia exclusiva para dos personas",
    points: 3000,
    category: "Experience",
  },
];

const VENUES = [
  "LA FLACA",
  "TROPIC",
  "AURA",
  "NEXT LEVEL",
  "FOREST",
  "GOOD",
];

function readString(
  customer: Customer,
  keys: string[],
  fallback = ""
): string {
  for (const key of keys) {
    const value = customer[key];
    if (value !== undefined && value !== null && String(value).trim() !== "") {
      return String(value);
    }
  }
  return fallback;
}

function readNumber(customer: Customer, keys: string[]): number {
  for (const key of keys) {
    const value = customer[key];
    if (value !== undefined && value !== null && value !== "") {
      const parsed = Number(value);
      if (Number.isFinite(parsed)) return parsed;
    }
  }
  return 0;
}

function getTier(points: number): TierName {
  if (points >= 3500) return "VIP";
  if (points >= 1500) return "Gold";
  if (points >= 500) return "Silver";
  return "Bronze";
}

function getNextTier(points: number) {
  return TIERS.find((tier) => tier.min > points) ?? null;
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("es-ES").format(value);
}

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

export default function LoyaltyPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [venueFilter, setVenueFilter] = useState("All venues");
  const [tierFilter, setTierFilter] = useState("All tiers");
  const [selectedCustomer, setSelectedCustomer] = useState<string | number | null>(
    null
  );
  const [activeTab, setActiveTab] = useState<"overview" | "rewards">("overview");
  const [savingReward, setSavingReward] = useState<number | null>(null);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;

    async function loadCustomers() {
      try {
        setLoading(true);
        setError("");

        const data = await getAll<Customer>("customers");

        if (active) {
          setCustomers(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        console.error("Error loading loyalty customers:", err);
        if (active) {
          setError("No se han podido cargar los clientes. Comprueba la conexión con IndexedDB.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadCustomers();

    return () => {
      active = false;
    };
  }, []);

  const enrichedCustomers = useMemo(() => {
    return customers.map((customer) => {
      const name = readString(customer, ["name", "fullName", "customerName"], "Cliente");
      const email = readString(customer, ["email", "mail"], "—");
      const venue = readString(customer, ["venue", "club", "location"], "Sin asignar");
      const points = Math.max(
        0,
        readNumber(customer, [
          "points",
          "loyaltyPoints",
          "totalPoints",
          "availablePoints",
        ])
      );
      const spent = readNumber(customer, ["totalSpent", "totalSpend", "spent", "totalSales"]);
      const visits = readNumber(customer, ["visits", "totalVisits", "visitCount"]);
      const tier = getTier(points);

      return {
        customer,
        id: customer.id,
        name,
        email,
        venue,
        points,
        spent,
        visits,
        tier,
      };
    });
  }, [customers]);

  const filteredCustomers = useMemo(() => {
    const term = search.trim().toLowerCase();

    return enrichedCustomers
      .filter((item) => {
        const matchesSearch =
          !term ||
          item.name.toLowerCase().includes(term) ||
          item.email.toLowerCase().includes(term);

        const matchesVenue =
          venueFilter === "All venues" || item.venue === venueFilter;

        const matchesTier =
          tierFilter === "All tiers" || item.tier === tierFilter;

        return matchesSearch && matchesVenue && matchesTier;
      })
      .sort((a, b) => b.points - a.points);
  }, [enrichedCustomers, search, venueFilter, tierFilter]);

  const totalPoints = enrichedCustomers.reduce((sum, item) => sum + item.points, 0);
  const totalSpent = enrichedCustomers.reduce((sum, item) => sum + item.spent, 0);
  const activeMembers = enrichedCustomers.filter((item) => item.points > 0).length;
  const averagePoints =
    enrichedCustomers.length > 0
      ? Math.round(totalPoints / enrichedCustomers.length)
      : 0;

  const tierCounts = TIERS.map((tier) => ({
    ...tier,
    count: enrichedCustomers.filter((item) => item.tier === tier.name).length,
  }));

  const selected = enrichedCustomers.find(
    (item) => String(item.id) === String(selectedCustomer)
  );

  async function redeemReward(reward: Reward) {
    if (!selected) {
      setNotice("Selecciona primero un cliente.");
      return;
    }

    if (selected.points < reward.points) {
      setNotice("Este cliente no tiene puntos suficientes para este canje.");
      return;
    }

    try {
      setSavingReward(reward.id);
      setNotice("");

      const original = selected.customer;
      const newPoints = selected.points - reward.points;

      // Actualiza el campo de puntos que ya utilice el registro.
      const pointField = [
        "points",
        "loyaltyPoints",
        "totalPoints",
        "availablePoints",
      ].find((key) => Object.prototype.hasOwnProperty.call(original, key)) ?? "points";

      const updatedCustomer: Customer = {
        ...original,
        [pointField]: newPoints,
        updatedAt: new Date().toISOString(),
      };

      await putOne("customers", updatedCustomer);

      setCustomers((previous) =>
        previous.map((customer) =>
          String(customer.id) === String(selected.id) ? updatedCustomer : customer
        )
      );

      setNotice(
        `Canje realizado: ${reward.name}. Se han descontado ${formatNumber(
          reward.points
        )} puntos.`
      );
    } catch (err) {
      console.error("Error redeeming reward:", err);
      setNotice("No se ha podido guardar el canje. Inténtalo de nuevo.");
    } finally {
      setSavingReward(null);
    }
  }

  return (
    <div className="loyalty-page">
      <div className="loyalty-background-glow" />

      <header className="loyalty-header">
        <div>
          <div className="loyalty-eyebrow">
            <span className="eyebrow-line" />
            NEXUS MANAGEMENT SYSTEM
          </div>
          <h1>
            Loyalty <span>Program.</span>
          </h1>
          <p>
            Construye relaciones duraderas y convierte cada visita en una
            experiencia de valor.
          </p>
        </div>

        <div className="loyalty-header-right">
          <div className="loyalty-live">
            <span className="live-dot" />
            LIVE PROGRAM
          </div>
          <div className="loyalty-header-date">
            CUSTOMER RELATIONSHIP MANAGEMENT
          </div>
        </div>
      </header>

      <nav className="loyalty-tabs">
        <button
          className={activeTab === "overview" ? "active" : ""}
          onClick={() => setActiveTab("overview")}
        >
          <span>◈</span> Overview
        </button>
        <button
          className={activeTab === "rewards" ? "active" : ""}
          onClick={() => setActiveTab("rewards")}
        >
          <span>✧</span> Rewards & Redeem
        </button>
      </nav>

      {notice && (
        <div className="loyalty-notice">
          <span>✦</span>
          {notice}
          <button onClick={() => setNotice("")}>×</button>
        </div>
      )}

      {activeTab === "overview" ? (
        <>
          <section className="loyalty-kpis">
            <div className="loyalty-kpi">
              <div className="kpi-top">
                <span className="kpi-label">TOTAL MEMBERS</span>
                <span className="kpi-icon">♙</span>
              </div>
              <strong>{formatNumber(enrichedCustomers.length)}</strong>
              <span className="kpi-foot">Clientes registrados</span>
            </div>

            <div className="loyalty-kpi">
              <div className="kpi-top">
                <span className="kpi-label">LOYALTY POINTS</span>
                <span className="kpi-icon">✧</span>
              </div>
              <strong>{formatNumber(totalPoints)}</strong>
              <span className="kpi-foot">Puntos disponibles en el sistema</span>
            </div>

            <div className="loyalty-kpi">
              <div className="kpi-top">
                <span className="kpi-label">ACTIVE MEMBERS</span>
                <span className="kpi-icon">↗</span>
              </div>
              <strong>{formatNumber(activeMembers)}</strong>
              <span className="kpi-foot">
                {enrichedCustomers.length
                  ? `${Math.round((activeMembers / enrichedCustomers.length) * 100)}% del total`
                  : "Sin miembros activos"}
              </span>
            </div>

            <div className="loyalty-kpi">
              <div className="kpi-top">
                <span className="kpi-label">AVERAGE POINTS</span>
                <span className="kpi-icon">◎</span>
              </div>
              <strong>{formatNumber(averagePoints)}</strong>
              <span className="kpi-foot">Puntos medios por cliente</span>
            </div>
          </section>

          <section className="loyalty-section">
            <div className="section-heading">
              <div>
                <span className="section-kicker">MEMBERSHIP STRUCTURE</span>
                <h2>Membership tiers</h2>
                <p>Distribución de clientes según sus puntos acumulados.</p>
              </div>
              <span className="section-count">
                {formatNumber(enrichedCustomers.length)} MEMBERS
              </span>
            </div>

            <div className="tier-grid">
              {tierCounts.map((tier, index) => (
                <div
                  className={`tier-card tier-${tier.name.toLowerCase()}`}
                  key={tier.name}
                  style={{ animationDelay: `${index * 90}ms` }}
                >
                  <div className="tier-card-top">
                    <span className="tier-symbol">
                      {tier.name === "VIP"
                        ? "✦"
                        : tier.name === "Gold"
                        ? "◆"
                        : tier.name === "Silver"
                        ? "◇"
                        : "○"}
                    </span>
                    <span className="tier-status">LEVEL 0{index + 1}</span>
                  </div>
                  <h3>{tier.name}</h3>
                  <p>{tier.description}</p>
                  <div className="tier-card-bottom">
                    <strong>{formatNumber(tier.count)}</strong>
                    <span>members</span>
                  </div>
                  <div className="tier-min">
                    {formatNumber(tier.min)}+ points
                  </div>
                  <div className="tier-progress-track">
                    <div
                      className="tier-progress-fill"
                      style={{
                        width: `${
                          enrichedCustomers.length
                            ? (tier.count / enrichedCustomers.length) * 100
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="loyalty-section">
            <div className="section-heading">
              <div>
                <span className="section-kicker">CUSTOMER INTELLIGENCE</span>
                <h2>Loyalty leaderboard</h2>
                <p>Los clientes con mayor número de puntos acumulados.</p>
              </div>
              <button
                className="text-action"
                onClick={() => setActiveTab("rewards")}
              >
                Manage rewards <span>↗</span>
              </button>
            </div>

            <div className="loyalty-filters">
              <div className="loyalty-search">
                <span>⌕</span>
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search customer..."
                />
              </div>

              <select
                value={venueFilter}
                onChange={(event) => setVenueFilter(event.target.value)}
              >
                <option>All venues</option>
                {VENUES.map((venue) => (
                  <option key={venue}>{venue}</option>
                ))}
              </select>

              <select
                value={tierFilter}
                onChange={(event) => setTierFilter(event.target.value)}
              >
                <option>All tiers</option>
                {TIERS.map((tier) => (
                  <option key={tier.name}>{tier.name}</option>
                ))}
              </select>
            </div>

            <div className="loyalty-table-wrap">
              <table className="loyalty-table">
                <thead>
                  <tr>
                    <th>RANK</th>
                    <th>CUSTOMER</th>
                    <th>VENUE</th>
                    <th>MEMBERSHIP</th>
                    <th>VISITS</th>
                    <th>SPENT</th>
                    <th>POINTS</th>
                    <th>ACTION</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCustomers.slice(0, 12).map((item, index) => (
                    <tr key={String(item.id)}>
                      <td>
                        <span className={`rank-number ${index < 3 ? "top-rank" : ""}`}>
                          {String(index + 1).padStart(2, "0")}
                        </span>
                      </td>
                      <td>
                        <div className="customer-cell">
                          <div className="customer-avatar">
                            {getInitials(item.name)}
                          </div>
                          <div>
                            <strong>{item.name}</strong>
                            <span>{item.email}</span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="venue-label">{item.venue}</span>
                      </td>
                      <td>
                        <span className={`membership-pill ${item.tier.toLowerCase()}`}>
                          <span />
                          {item.tier}
                        </span>
                      </td>
                      <td>{formatNumber(item.visits)}</td>
                      <td>€{formatNumber(item.spent)}</td>
                      <td>
                        <strong className="points-value">
                          {formatNumber(item.points)} <small>pts</small>
                        </strong>
                      </td>
                      <td>
                        <button
                          className="select-customer"
                          onClick={() => {
                            setSelectedCustomer(item.id);
                            setActiveTab("rewards");
                          }}
                        >
                          Select <span>→</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {!loading && filteredCustomers.length === 0 && (
                <div className="loyalty-empty">
                  No se han encontrado clientes con esos filtros.
                </div>
              )}

              {loading && (
                <div className="loyalty-empty">
                  <span className="loading-spinner" />
                  Cargando datos de fidelización...
                </div>
              )}

              {!loading && filteredCustomers.length > 12 && (
                <div className="table-footer">
                  Mostrando 12 de {formatNumber(filteredCustomers.length)} clientes
                </div>
              )}
            </div>
          </section>

          <section className="loyalty-bottom-grid">
            <div className="loyalty-insight-card">
              <div className="insight-icon">✧</div>
              <div>
                <span className="section-kicker">PROGRAM INSIGHT</span>
                <h3>Customer engagement</h3>
                <p>
                  {activeMembers > 0
                    ? `${formatNumber(activeMembers)} clientes ya cuentan con puntos. Sigue impulsando las visitas y el consumo para aumentar su fidelidad.`
                    : "Todavía no hay puntos registrados. Empieza a impulsar la participación de tus clientes en el programa."}
                </p>
              </div>
            </div>

            <div className="loyalty-insight-card">
              <div className="insight-icon">↗</div>
              <div>
                <span className="section-kicker">BUSINESS OVERVIEW</span>
                <h3>Customer value</h3>
                <p>
                  El gasto registrado de los clientes asciende a{" "}
                  <strong>€{formatNumber(totalSpent)}</strong>. Utiliza las
                  recompensas para incentivar nuevas visitas y aumentar el valor
                  de cada relación.
                </p>
              </div>
            </div>
          </section>
        </>
      ) : (
        <section className="loyalty-rewards-layout">
          <div className="rewards-main">
            <div className="section-heading">
              <div>
                <span className="section-kicker">REWARD MANAGEMENT</span>
                <h2>Rewards catalogue</h2>
                <p>Selecciona un cliente y canjea sus puntos por recompensas.</p>
              </div>
              <span className="section-count">{REWARDS.length} REWARDS</span>
            </div>

            <div className="rewards-grid">
              {REWARDS.map((reward, index) => (
                <article
                  className="reward-card"
                  key={reward.id}
                  style={{ animationDelay: `${index * 80}ms` }}
                >
                  <div className="reward-card-top">
                    <span className="reward-icon">
                      {reward.category === "Drinks"
                        ? "◉"
                        : reward.category === "Access"
                        ? "↗"
                        : reward.category === "VIP"
                        ? "◆"
                        : "✧"}
                    </span>
                    <span className="reward-category">{reward.category}</span>
                  </div>
                  <h3>{reward.name}</h3>
                  <p>{reward.description}</p>
                  <div className="reward-card-bottom">
                    <div>
                      <strong>{formatNumber(reward.points)}</strong>
                      <span> points</span>
                    </div>
                    <button
                      disabled={
                        !selected ||
                        selected.points < reward.points ||
                        savingReward !== null
                      }
                      onClick={() => redeemReward(reward)}
                    >
                      {savingReward === reward.id ? "Saving..." : "Redeem"}
                      <span>→</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>

            <div className="rewards-disclaimer">
              <span>ⓘ</span>
              Los canjes descuentan los puntos del registro del cliente en
              IndexedDB. Este catálogo es una configuración inicial de
              recompensas de NEXUS.
            </div>
          </div>

          <aside className="redeem-sidebar">
            <span className="section-kicker">REDEMPTION PANEL</span>
            <h2>Customer selection</h2>
            <p className="redeem-description">
              Elige un cliente para consultar su saldo y realizar un canje.
            </p>

            <select
              className="customer-selector"
              value={selectedCustomer === null ? "" : String(selectedCustomer)}
              onChange={(event) => {
                const match = enrichedCustomers.find(
                  (item) => String(item.id) === event.target.value
                );
                setSelectedCustomer(match ? match.id : null);
              }}
            >
              <option value="">Select a customer</option>
              {enrichedCustomers
                .slice()
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((item) => (
                  <option key={String(item.id)} value={String(item.id)}>
                    {item.name}
                  </option>
                ))}
            </select>

            {selected ? (
              <div className="selected-customer-card">
                <div className="selected-avatar">
                  {getInitials(selected.name)}
                </div>
                <h3>{selected.name}</h3>
                <span className={`membership-pill ${selected.tier.toLowerCase()}`}>
                  <span />
                  {selected.tier} Member
                </span>

                <div className="selected-points">
                  <span>AVAILABLE BALANCE</span>
                  <strong>{formatNumber(selected.points)}</strong>
                  <small>LOYALTY POINTS</small>
                </div>

                <div className="selected-progress">
                  <div className="progress-label">
                    <span>Next membership level</span>
                    <strong>
                      {getNextTier(selected.points)?.name ?? "MAX LEVEL"}
                    </strong>
                  </div>
                  {getNextTier(selected.points) ? (
                    <>
                      <div className="progress-track">
                        <div
                          className="progress-fill"
                          style={{
                            width: `${
                              ((selected.points -
                                TIERS.find((t) => t.name === selected.tier)!.min) /
                                (getNextTier(selected.points)!.min -
                                  TIERS.find((t) => t.name === selected.tier)!.min)) *
                              100
                            }%`,
                          }}
                        />
                      </div>
                      <span>
                        {formatNumber(
                          getNextTier(selected.points)!.min - selected.points
                        )}{" "}
                        points to unlock
                      </span>
                    </>
                  ) : (
                    <span>Has alcanzado el nivel más alto.</span>
                  )}
                </div>
              </div>
            ) : (
              <div className="select-placeholder">
                <span>♙</span>
                <strong>No customer selected</strong>
                <p>Selecciona un cliente para ver su saldo de puntos.</p>
              </div>
            )}

            <div className="redeem-help">
              <span>✦</span>
              <div>
                <strong>How it works</strong>
                <p>
                  Elige una recompensa del catálogo. El sistema comprobará el
                  saldo y descontará los puntos correspondientes.
                </p>
              </div>
            </div>
          </aside>
        </section>
      )}

      {error && <div className="loyalty-error">{error}</div>}

      <footer className="loyalty-footer">
        <span>NEXUS <b>•</b> LOYALTY MANAGEMENT</span>
        <span>BUILDING BETTER CUSTOMER RELATIONSHIPS</span>
      </footer>

      <style jsx>{`
        .loyalty-page {
          position: relative;
          isolation: isolate;
          width: 100%;
          min-height: 100vh;
          padding: 38px 42px 28px;
          overflow: hidden;
          color: var(--text-primary);
          background: var(--background);
          animation: loyaltyFadeIn 0.55s ease both;
        }

        .loyalty-background-glow {
          position: absolute;
          z-index: -1;
          top: -230px;
          right: -150px;
          width: 560px;
          height: 560px;
          border-radius: 50%;
          background: radial-gradient(
            circle,
            var(--gold-soft) 0%,
            transparent 68%
          );
          opacity: 0.5;
          pointer-events: none;
        }

        .loyalty-header {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          gap: 24px;
          margin-bottom: 32px;
        }

        .loyalty-eyebrow,
        .section-kicker {
          display: flex;
          align-items: center;
          gap: 9px;
          color: var(--gold);
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 2px;
        }

        .eyebrow-line {
          width: 22px;
          height: 1px;
          background: var(--gold);
        }

        .loyalty-header h1 {
          margin: 13px 0 8px;
          font-size: clamp(34px, 4vw, 48px);
          font-weight: 650;
          letter-spacing: -2px;
          line-height: 1.05;
        }

        .loyalty-header h1 span {
          color: var(--gold);
          font-family: Georgia, serif;
          font-weight: 400;
          font-style: italic;
        }

        .loyalty-header p,
        .section-heading p {
          margin: 0;
          color: var(--text-secondary);
          font-size: 13px;
          line-height: 1.7;
        }

        .loyalty-header-right {
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          gap: 10px;
          padding-bottom: 5px;
        }

        .loyalty-live {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 8px 12px;
          border: 1px solid var(--border);
          border-radius: 30px;
          background: var(--surface);
          color: var(--text-secondary);
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 1.3px;
        }

        .live-dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: var(--success);
          box-shadow: 0 0 10px var(--success);
          animation: livePulse 2s infinite;
        }

        .loyalty-header-date {
          color: var(--text-muted);
          font-size: 9px;
          letter-spacing: 1.1px;
        }

        .loyalty-tabs {
          display: flex;
          gap: 8px;
          margin-bottom: 25px;
          border-bottom: 1px solid var(--border);
        }

        .loyalty-tabs button {
          display: flex;
          align-items: center;
          gap: 9px;
          padding: 12px 17px;
          border: 0;
          border-bottom: 2px solid transparent;
          background: transparent;
          color: var(--text-secondary);
          font-size: 12px;
          cursor: pointer;
          transition: 0.25s ease;
        }

        .loyalty-tabs button span {
          color: var(--gold);
          font-size: 16px;
        }

        .loyalty-tabs button:hover,
        .loyalty-tabs button.active {
          color: var(--text-primary);
        }

        .loyalty-tabs button.active {
          border-bottom-color: var(--gold);
        }

        .loyalty-kpis {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 15px;
          margin-bottom: 36px;
        }

        .loyalty-kpi {
          position: relative;
          min-width: 0;
          padding: 20px 21px;
          overflow: hidden;
          border: 1px solid var(--border);
          border-radius: 13px;
          background: var(--surface);
          transition: transform 0.3s ease, border-color 0.3s ease,
            box-shadow 0.3s ease;
          animation: loyaltyRise 0.55s ease both;
        }

        .loyalty-kpi:nth-child(2) {
          animation-delay: 70ms;
        }
        .loyalty-kpi:nth-child(3) {
          animation-delay: 140ms;
        }
        .loyalty-kpi:nth-child(4) {
          animation-delay: 210ms;
        }

        .loyalty-kpi:hover {
          transform: translateY(-4px);
          border-color: var(--border-gold);
          box-shadow: var(--shadow-md);
        }

        .kpi-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
        }

        .kpi-label {
          color: var(--text-muted);
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 1.3px;
        }

        .kpi-icon {
          color: var(--gold);
          font-size: 21px;
        }

        .loyalty-kpi > strong {
          display: block;
          margin: 18px 0 5px;
          font-size: clamp(25px, 2.5vw, 32px);
          font-weight: 650;
          letter-spacing: -1px;
          font-variant-numeric: tabular-nums;
        }

        .kpi-foot {
          color: var(--text-muted);
          font-size: 10px;
        }

        .loyalty-section {
          margin-bottom: 36px;
        }

        .section-heading {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          gap: 20px;
          margin-bottom: 18px;
        }

        .section-heading h2,
        .redeem-sidebar h2 {
          margin: 7px 0 5px;
          font-size: 21px;
          font-weight: 600;
          letter-spacing: -0.5px;
        }

        .section-count {
          flex-shrink: 0;
          padding: 7px 10px;
          border: 1px solid var(--border);
          border-radius: 5px;
          color: var(--text-muted);
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 1px;
        }

        .tier-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 14px;
        }

        .tier-card {
          --tier-color: #bd895f;
          position: relative;
          min-width: 0;
          padding: 19px;
          overflow: hidden;
          border: 1px solid var(--border);
          border-radius: 12px;
          background: var(--surface);
          animation: loyaltyRise 0.55s ease both;
          transition: transform 0.3s ease, border-color 0.3s ease;
        }

        .tier-card:hover {
          transform: translateY(-5px);
          border-color: var(--tier-color);
        }

        .tier-silver {
          --tier-color: #b8c0cc;
        }
        .tier-gold {
          --tier-color: #d6ad55;
        }
        .tier-vip {
          --tier-color: #d7a5e8;
        }

        .tier-card-top,
        .tier-card-bottom {
          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .tier-symbol {
          color: var(--tier-color);
          font-size: 23px;
        }

        .tier-status {
          color: var(--text-muted);
          font-size: 9px;
          letter-spacing: 1px;
        }

        .tier-card h3 {
          margin: 18px 0 4px;
          color: var(--tier-color);
          font-family: Georgia, serif;
          font-size: 25px;
          font-weight: 400;
        }

        .tier-card > p {
          margin: 0;
          color: var(--text-muted);
          font-size: 10px;
        }

        .tier-card-bottom {
          justify-content: flex-start;
          gap: 8px;
          margin-top: 22px;
        }

        .tier-card-bottom strong {
          font-size: 26px;
          font-weight: 650;
        }

        .tier-card-bottom span,
        .tier-min {
          color: var(--text-muted);
          font-size: 10px;
        }

        .tier-min {
          margin-top: 3px;
        }

        .tier-progress-track,
        .progress-track {
          height: 4px;
          margin-top: 15px;
          overflow: hidden;
          border-radius: 10px;
          background: var(--surface-elevated);
        }

        .tier-progress-fill {
          height: 100%;
          border-radius: inherit;
          background: var(--tier-color);
          transition: width 0.7s ease;
        }

        .text-action {
          padding: 8px 0;
          border: 0;
          background: transparent;
          color: var(--gold);
          font-size: 11px;
          cursor: pointer;
        }

        .text-action span {
          margin-left: 5px;
        }

        .loyalty-filters {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
          margin-bottom: 13px;
        }

        .loyalty-search {
          display: flex;
          flex: 1;
          align-items: center;
          gap: 9px;
          min-width: 190px;
          padding: 0 12px;
          border: 1px solid var(--border);
          border-radius: 7px;
          background: var(--surface);
        }

        .loyalty-search span {
          color: var(--gold);
          font-size: 20px;
        }

        .loyalty-search input {
          width: 100%;
          padding: 11px 0;
          border: 0;
          outline: 0;
          background: transparent;
          color: var(--text-primary);
          font-size: 11px;
        }

        .loyalty-filters select,
        .customer-selector {
          min-width: 135px;
          padding: 10px 12px;
          border: 1px solid var(--border);
          border-radius: 7px;
          outline: 0;
          background: var(--surface);
          color: var(--text-primary);
          font-size: 11px;
        }

        .loyalty-table-wrap {
          overflow: auto;
          border: 1px solid var(--border);
          border-radius: 11px;
          background: var(--surface);
        }

        .loyalty-table {
          width: 100%;
          border-collapse: collapse;
          text-align: left;
          white-space: nowrap;
        }

        .loyalty-table th {
          padding: 14px 13px;
          border-bottom: 1px solid var(--border);
          color: var(--text-muted);
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 1px;
        }

        .loyalty-table td {
          padding: 12px 13px;
          border-bottom: 1px solid var(--border);
          color: var(--text-secondary);
          font-size: 11px;
        }

        .loyalty-table tbody tr {
          transition: background 0.2s ease;
          animation: loyaltyFadeIn 0.35s ease both;
        }

        .loyalty-table tbody tr:hover {
          background: var(--surface-elevated);
        }

        .loyalty-table tbody tr:last-child td {
          border-bottom: 0;
        }

        .rank-number {
          color: var(--text-muted);
          font-size: 10px;
          font-variant-numeric: tabular-nums;
        }

        .rank-number.top-rank {
          color: var(--gold);
          font-weight: 800;
        }

        .customer-cell {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .customer-avatar,
        .selected-avatar {
          display: grid;
          flex-shrink: 0;
          place-items: center;
          width: 33px;
          height: 33px;
          border: 1px solid var(--border-gold);
          border-radius: 50%;
          background: var(--gold-soft);
          color: var(--gold);
          font-size: 10px;
          font-weight: 800;
        }

        .customer-cell > div:last-child {
          display: flex;
          flex-direction: column;
          gap: 3px;
        }

        .customer-cell strong {
          color: var(--text-primary);
          font-size: 11px;
          font-weight: 600;
        }

        .customer-cell span {
          color: var(--text-muted);
          font-size: 9px;
        }

        .venue-label {
          color: var(--text-secondary);
          font-size: 9px;
          letter-spacing: 0.3px;
        }

        .membership-pill {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 5px 8px;
          border: 1px solid var(--border);
          border-radius: 20px;
          color: var(--text-secondary);
          font-size: 9px;
        }

        .membership-pill > span {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: #bd895f;
        }

        .membership-pill.silver > span {
          background: #b8c0cc;
        }
        .membership-pill.gold > span {
          background: #d6ad55;
        }
        .membership-pill.vip > span {
          background: #d7a5e8;
        }

        .points-value {
          color: var(--gold);
          font-size: 12px;
          font-variant-numeric: tabular-nums;
        }

        .points-value small {
          color: var(--text-muted);
          font-size: 9px;
          font-weight: 400;
        }

        .select-customer {
          padding: 6px 9px;
          border: 1px solid var(--border);
          border-radius: 5px;
          background: transparent;
          color: var(--text-secondary);
          font-size: 10px;
          cursor: pointer;
          transition: 0.2s ease;
        }

        .select-customer:hover {
          border-color: var(--gold);
          color: var(--gold);
        }

        .select-customer span {
          margin-left: 5px;
        }

        .loyalty-empty {
          display: flex;
          min-height: 110px;
          align-items: center;
          justify-content: center;
          gap: 12px;
          color: var(--text-muted);
          font-size: 12px;
        }

        .table-footer {
          padding: 12px 15px;
          border-top: 1px solid var(--border);
          color: var(--text-muted);
          font-size: 10px;
        }

        .loyalty-bottom-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 14px;
          margin-bottom: 32px;
        }

        .loyalty-insight-card {
          display: flex;
          align-items: flex-start;
          gap: 15px;
          padding: 19px;
          border: 1px solid var(--border);
          border-radius: 11px;
          background: var(--surface);
          transition: border-color 0.25s ease, transform 0.25s ease;
        }

        .loyalty-insight-card:hover {
          transform: translateY(-3px);
          border-color: var(--border-gold);
        }

        .insight-icon {
          display: grid;
          flex-shrink: 0;
          place-items: center;
          width: 37px;
          height: 37px;
          border: 1px solid var(--border-gold);
          border-radius: 9px;
          background: var(--gold-soft);
          color: var(--gold);
          font-size: 19px;
        }

        .loyalty-insight-card h3 {
          margin: 7px 0 5px;
          font-size: 14px;
          font-weight: 600;
        }

        .loyalty-insight-card p {
          margin: 0;
          color: var(--text-secondary);
          font-size: 11px;
          line-height: 1.7;
        }

        .loyalty-insight-card p strong {
          color: var(--gold);
        }

        .loyalty-rewards-layout {
          display: grid;
          grid-template-columns: minmax(0, 1fr) 310px;
          align-items: start;
          gap: 22px;
          margin: 8px 0 35px;
        }

        .rewards-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 13px;
        }

        .reward-card {
          display: flex;
          min-width: 0;
          flex-direction: column;
          padding: 19px;
          border: 1px solid var(--border);
          border-radius: 11px;
          background: var(--surface);
          animation: loyaltyRise 0.5s ease both;
          transition: transform 0.25s ease, border-color 0.25s ease;
        }

        .reward-card:hover {
          transform: translateY(-4px);
          border-color: var(--border-gold);
        }

        .reward-card-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .reward-icon {
          display: grid;
          place-items: center;
          width: 38px;
          height: 38px;
          border: 1px solid var(--border-gold);
          border-radius: 10px;
          background: var(--gold-soft);
          color: var(--gold);
          font-size: 19px;
        }

        .reward-category {
          color: var(--text-muted);
          font-size: 9px;
          letter-spacing: 1px;
          text-transform: uppercase;
        }

        .reward-card h3 {
          margin: 19px 0 6px;
          font-size: 15px;
          font-weight: 600;
        }

        .reward-card > p {
          min-height: 32px;
          margin: 0;
          color: var(--text-secondary);
          font-size: 11px;
          line-height: 1.6;
        }

        .reward-card-bottom {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          margin-top: 21px;
          padding-top: 14px;
          border-top: 1px solid var(--border);
        }

        .reward-card-bottom > div strong {
          color: var(--gold);
          font-size: 19px;
        }

        .reward-card-bottom > div span {
          color: var(--text-muted);
          font-size: 10px;
        }

        .reward-card-bottom button {
          padding: 8px 11px;
          border: 1px solid var(--border-gold);
          border-radius: 6px;
          background: var(--gold-soft);
          color: var(--gold);
          font-size: 10px;
          cursor: pointer;
          transition: 0.2s ease;
        }

        .reward-card-bottom button:hover:not(:disabled) {
          background: var(--gold);
          color: #17130c;
        }

        .reward-card-bottom button:disabled {
          cursor: not-allowed;
          opacity: 0.35;
        }

        .reward-card-bottom button span {
          margin-left: 8px;
        }

        .rewards-disclaimer {
          display: flex;
          gap: 9px;
          margin-top: 15px;
          padding: 13px;
          border: 1px solid var(--border);
          border-radius: 8px;
          color: var(--text-muted);
          font-size: 10px;
          line-height: 1.6;
        }

        .rewards-disclaimer span {
          color: var(--gold);
        }

        .redeem-sidebar {
          position: sticky;
          top: 22px;
          padding: 20px;
          border: 1px solid var(--border);
          border-radius: 12px;
          background: var(--surface);
        }

        .redeem-sidebar h2 {
          font-size: 19px;
        }

        .redeem-description {
          margin: 0 0 17px;
          color: var(--text-secondary);
          font-size: 11px;
          line-height: 1.6;
        }

        .customer-selector {
          width: 100%;
        }

        .selected-customer-card {
          display: flex;
          flex-direction: column;
          align-items: center;
          margin-top: 17px;
          padding: 19px 13px;
          border: 1px solid var(--border);
          border-radius: 10px;
          background: var(--background);
          animation: loyaltyFadeIn 0.3s ease both;
        }

        .selected-avatar {
          width: 49px;
          height: 49px;
          font-size: 14px;
        }

        .selected-customer-card h3 {
          margin: 11px 0 8px;
          font-size: 15px;
        }

        .selected-points {
          display: flex;
          width: 100%;
          flex-direction: column;
          align-items: center;
          gap: 4px;
          margin-top: 22px;
          padding: 17px 0;
          border-top: 1px solid var(--border);
          border-bottom: 1px solid var(--border);
        }

        .selected-points span,
        .selected-points small {
          color: var(--text-muted);
          font-size: 9px;
          letter-spacing: 1px;
        }

        .selected-points strong {
          color: var(--gold);
          font-size: 35px;
          font-weight: 650;
          font-variant-numeric: tabular-nums;
        }

        .selected-progress {
          width: 100%;
          margin-top: 17px;
        }

        .progress-label {
          display: flex;
          justify-content: space-between;
          gap: 10px;
          color: var(--text-secondary);
          font-size: 9px;
        }

        .progress-label strong {
          color: var(--gold);
        }

        .progress-fill {
          height: 100%;
          border-radius: inherit;
          background: var(--gold);
          transition: width 0.5s ease;
        }

        .selected-progress > span {
          display: block;
          margin-top: 7px;
          color: var(--text-muted);
          font-size: 9px;
        }

        .select-placeholder {
          display: flex;
          min-height: 180px;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          margin-top: 17px;
          padding: 20px;
          border: 1px dashed var(--border-strong);
          border-radius: 10px;
          text-align: center;
        }

        .select-placeholder > span {
          color: var(--gold);
          font-size: 28px;
        }

        .select-placeholder strong {
          margin-top: 10px;
          font-size: 12px;
        }

        .select-placeholder p {
          max-width: 190px;
          color: var(--text-muted);
          font-size: 10px;
          line-height: 1.6;
        }

        .redeem-help {
          display: flex;
          gap: 10px;
          margin-top: 18px;
          padding: 13px;
          border: 1px solid var(--border-gold);
          border-radius: 8px;
          background: var(--gold-soft);
        }

        .redeem-help > span {
          color: var(--gold);
        }

        .redeem-help strong {
          font-size: 10px;
        }

        .redeem-help p {
          margin: 5px 0 0;
          color: var(--text-secondary);
          font-size: 9px;
          line-height: 1.6;
        }

        .loyalty-notice,
        .loyalty-error {
          display: flex;
          align-items: center;
          gap: 10px;
          margin: 0 0 18px;
          padding: 12px 14px;
          border: 1px solid var(--border-gold);
          border-radius: 8px;
          background: var(--gold-soft);
          color: var(--text-primary);
          font-size: 11px;
          animation: loyaltyFadeIn 0.25s ease both;
        }

        .loyalty-notice > span {
          color: var(--gold);
        }

        .loyalty-notice button {
          margin-left: auto;
          border: 0;
          background: transparent;
          color: var(--text-secondary);
          font-size: 18px;
          cursor: pointer;
        }

        .loyalty-error {
          border-color: var(--danger, #c65d5d);
          background: transparent;
        }

        .loyalty-footer {
          display: flex;
          justify-content: space-between;
          gap: 15px;
          padding-top: 17px;
          border-top: 1px solid var(--border);
          color: var(--text-muted);
          font-size: 8px;
          letter-spacing: 1.2px;
        }

        .loyalty-footer b {
          color: var(--gold);
        }

        .loading-spinner {
          width: 15px;
          height: 15px;
          border: 2px solid var(--border);
          border-top-color: var(--gold);
          border-radius: 50%;
          animation: spin 0.7s linear infinite;
        }

        @keyframes loyaltyFadeIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }

        @keyframes loyaltyRise {
          from {
            opacity: 0;
            transform: translateY(13px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes livePulse {
          0%, 100% {
            opacity: 1;
            box-shadow: 0 0 8px var(--success);
          }
          50% {
            opacity: 0.5;
            box-shadow: 0 0 2px var(--success);
          }
        }

        @keyframes spin {
          to {
            transform: rotate(360deg);
          }
        }

        @media (max-width: 1150px) {
          .loyalty-page {
            padding: 30px 25px;
          }

          .loyalty-kpis {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .tier-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .loyalty-rewards-layout {
            grid-template-columns: minmax(0, 1fr) 280px;
          }
        }

        @media (max-width: 800px) {
          .loyalty-rewards-layout {
            grid-template-columns: 1fr;
          }

          .redeem-sidebar {
            position: static;
          }

          .loyalty-bottom-grid {
            grid-template-columns: 1fr;
          }
        }

        @media (max-width: 600px) {
          .loyalty-page {
            padding: 25px 15px;
          }

          .loyalty-header {
            align-items: flex-start;
            flex-direction: column;
          }

          .loyalty-header-right {
            align-items: flex-start;
          }

          .loyalty-kpis {
            gap: 9px;
          }

          .loyalty-kpi {
            padding: 15px;
          }

          .tier-grid {
            gap: 9px;
          }

          .tier-card {
            padding: 14px;
          }

          .section-heading {
            align-items: flex-start;
            flex-direction: column;
          }

          .rewards-grid {
            grid-template-columns: 1fr;
          }

          .loyalty-footer {
            flex-direction: column;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .loyalty-page *,
          .loyalty-page *::before,
          .loyalty-page *::after {
            animation-duration: 0.01ms !important;
            animation-iteration-count: 1 !important;
            scroll-behavior: auto !important;
            transition-duration: 0.01ms !important;
          }
        }
      `}</style>
    </div>
  );
}
