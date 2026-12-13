
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navigation = [
  { name: "Dashboard", href: "/", icon: "dashboard" },
  { name: "Customers", href: "/customers", icon: "customers" },
  { name: "Loyalty", href: "/loyalty", icon: "loyalty" },
  { name: "Events", href: "/events", icon: "events" },
  { name: "Sales", href: "/sales", icon: "sales" },
  { name: "Finance", href: "/finance", icon: "finance" },
  { name: "Staff", href: "/staff", icon: "staff" },
  { name: "Inventory", href: "/inventory", icon: "inventory" },
  { name: "Partnerships", href: "/partnerships", icon: "partnerships" },
  { name: "Analytics", href: "/analytics", icon: "analytics" },
];

function SidebarIcon({ name }: { name: string }) {
  const common = {
    width: 21,
    height: 21,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.6,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
  };

  switch (name) {
    case "dashboard":
      return (
        <svg {...common}>
          <rect x="3" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="3" width="7" height="7" rx="1.5" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" />
          <rect x="14" y="14" width="7" height="7" rx="1.5" />
        </svg>
      );

    case "customers":
      return (
        <svg {...common}>
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );

    case "loyalty":
      return (
        <svg {...common}>
          <path d="m12 3 2.7 5.47 6.03.88-4.36 4.25 1.03 6.01L12 16.77l-5.4 2.84 1.03-6.01-4.36-4.25 6.03-.88L12 3Z" />
        </svg>
      );

    case "events":
      return (
        <svg {...common}>
          <rect x="3" y="5" width="18" height="16" rx="2" />
          <path d="M16 3v4M8 3v4M3 10h18" />
          <path d="m9 15 2 2 4-4" />
        </svg>
      );

    case "sales":
      return (
        <svg {...common}>
          <path d="M3 3v18h18" />
          <path d="m7 14 4-4 4 3 6-7" />
          <path d="M17 6h4v4" />
        </svg>
      );

    case "finance":
      return (
        <svg {...common}>
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="M3 10h18" />
          <path d="M7 15h3" />
          <path d="M16 14v3M14.5 15.5h3" />
        </svg>
      );

    case "staff":
      return (
        <svg {...common}>
          <circle cx="9" cy="8" r="3.5" />
          <path d="M2.5 20v-1.5A4.5 4.5 0 0 1 7 14h4a4.5 4.5 0 0 1 4.5 4.5V20" />
          <path d="M16 5.5a3.5 3.5 0 0 1 0 6.8" />
          <path d="M18 14.5a4 4 0 0 1 3.5 4V20" />
        </svg>
      );

    case "inventory":
      return (
        <svg {...common}>
          <path d="m12 3 9 5-9 5-9-5 9-5Z" />
          <path d="m3 8 9 5 9-5M3 8v9l9 5 9-5V8" />
          <path d="M12 13v9" />
        </svg>
      );

    case "partnerships":
      return (
        <svg {...common}>
          <path d="m10 13 4-4" />
          <path d="M8 16H6a4 4 0 0 1 0-8h4M16 8h2a4 4 0 0 1 0 8h-4" />
          <path d="m8 12 2 2M14 10l2 2" />
        </svg>
      );

    case "analytics":
      return (
        <svg {...common}>
          <path d="M4 19V5M4 19h17" />
          <path d="m7 15 4-4 3 2 6-7" />
          <path d="M16 6h4v4" />
        </svg>
      );

    default:
      return null;
  }
}

export default function Sidebar() {
  const pathname = usePathname();

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <>
      <aside className="nexus-sidebar">
        <Link
          href="/"
          className="nexus-sidebar-brand"
          aria-label="NEXUS Dashboard"
        >
          <span>N</span>
          <i />
        </Link>

        <div className="nexus-sidebar-divider" />

        <nav
          className="nexus-sidebar-nav"
          aria-label="Navegación principal"
        >
          {navigation.map((item) => {
            const active = isActive(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`nexus-sidebar-link ${active ? "active" : ""}`}
                data-tooltip={item.name}
                aria-label={item.name}
                aria-current={active ? "page" : undefined}
              >
                <span className="nexus-sidebar-icon">
                  <SidebarIcon name={item.icon} />
                </span>

                {active && (
                  <span className="nexus-sidebar-active-indicator" />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="nexus-sidebar-bottom">
          <div
            className="nexus-sidebar-status"
            title="Sistema operativo"
            aria-label="Sistema operativo"
          >
            <span />
          </div>

          <span className="nexus-sidebar-version">
            NEXUS · 1.0
          </span>
        </div>
      </aside>

      <style jsx>{`
        .nexus-sidebar {
          position: fixed;
          z-index: 100;
          top: 0;
          left: 0;
          bottom: 0;
          width: 76px;
          display: flex;
          flex-direction: column;
          align-items: center;
          padding: 25px 0 20px;
          background: var(--background-secondary);
          border-right: 1px solid var(--border);
          transition: background 250ms ease, border-color 250ms ease;
        }

        .nexus-sidebar-brand {
          position: relative;
          flex: 0 0 auto;
          width: 43px;
          height: 43px;
          display: flex;
          align-items: center;
          justify-content: center;
          border: 1px solid var(--border-gold);
          border-radius: 13px;
          background: var(--surface);
          color: var(--gold);
          font-family: Georgia, serif;
          font-size: 29px;
          font-weight: 600;
          text-decoration: none;
          transition: all 250ms ease;
        }

        .nexus-sidebar-brand:hover {
          background: var(--surface-elevated);
          border-color: var(--gold);
          transform: translateY(-2px);
          box-shadow: 0 5px 20px var(--gold-glow);
        }

        .nexus-sidebar-brand i {
          position: absolute;
          right: 5px;
          bottom: 5px;
          width: 5px;
          height: 5px;
          border-radius: 50%;
          background: var(--gold-light);
        }

        .nexus-sidebar-divider {
          flex: 0 0 auto;
          width: 32px;
          height: 1px;
          margin: 24px 0 25px;
          background: var(--border-strong);
        }

        .nexus-sidebar-nav {
          width: 100%;
          flex: 1 1 auto;
          min-height: 0;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: space-evenly;
          gap: 4px;
          padding: 8px 0;
          overflow-y: auto;
          overflow-x: hidden;
          scrollbar-width: none;
        }

        .nexus-sidebar-nav::-webkit-scrollbar {
          display: none;
        }

        .nexus-sidebar-link {
          position: relative;
          flex: 0 0 auto;
          width: 46px;
          height: 46px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 13px;
          color: var(--text-secondary);
          text-decoration: none;
          transition:
            color 220ms ease,
            background 220ms ease,
            transform 220ms ease,
            box-shadow 220ms ease;
        }

        .nexus-sidebar-link:hover {
          color: var(--gold);
          background: var(--surface-hover);
          transform: scale(1.06);
        }

        .nexus-sidebar-link.active {
          color: var(--gold-light);
          background: var(--gold-soft);
          box-shadow: inset 0 0 0 1px var(--border-gold);
        }

        .nexus-sidebar-link.active:hover {
          background: var(--gold-soft);
          transform: scale(1.04);
        }

        .nexus-sidebar-icon {
          display: flex;
          align-items: center;
          justify-content: center;
          transition: transform 220ms ease;
        }

        .nexus-sidebar-link:hover .nexus-sidebar-icon {
          transform: scale(1.08);
        }

        .nexus-sidebar-active-indicator {
          position: absolute;
          left: -15px;
          top: 50%;
          transform: translateY(-50%);
          width: 3px;
          height: 22px;
          border-radius: 0 4px 4px 0;
          background: var(--gold-gradient);
          box-shadow: 0 0 12px var(--gold-glow);
        }

        .nexus-sidebar-link::after {
          content: attr(data-tooltip);
          position: absolute;
          z-index: 200;
          left: calc(100% + 14px);
          top: 50%;
          padding: 9px 13px;
          transform: translate(-5px, -50%);
          border: 1px solid var(--border-gold);
          border-radius: 8px;
          background: var(--surface-elevated);
          color: var(--text-primary);
          font-family: var(--font-geist-sans), Arial, sans-serif;
          font-size: 11px;
          font-weight: 600;
          letter-spacing: 0.035em;
          white-space: nowrap;
          box-shadow: var(--shadow-md);
          opacity: 0;
          visibility: hidden;
          pointer-events: none;
          transition:
            opacity 180ms ease,
            transform 180ms ease,
            visibility 180ms ease;
        }

        .nexus-sidebar-link:hover::after,
        .nexus-sidebar-link:focus-visible::after {
          opacity: 1;
          visibility: visible;
          transform: translate(0, -50%);
        }

        .nexus-sidebar-bottom {
          flex: 0 0 auto;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 11px;
          margin-top: 12px;
          padding-top: 18px;
          border-top: 1px solid var(--border);
        }

        .nexus-sidebar-status {
          width: 29px;
          height: 29px;
          display: flex;
          align-items: center;
          justify-content: center;
          border: 1px solid var(--border);
          border-radius: 50%;
          background: var(--surface);
        }

        .nexus-sidebar-status span {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: var(--success);
          box-shadow: 0 0 9px var(--success-soft);
          animation: nexusStatusPulse 2.5s ease-in-out infinite;
        }

        .nexus-sidebar-version {
          color: var(--text-muted);
          font-size: 8px;
          font-weight: 600;
          letter-spacing: 0.04em;
          white-space: nowrap;
        }

        @keyframes nexusStatusPulse {
          0%, 100% {
            opacity: 1;
            transform: scale(1);
          }

          50% {
            opacity: 0.65;
            transform: scale(0.85);
          }
        }

        @media (max-height: 650px) {
          .nexus-sidebar {
            padding-top: 15px;
            padding-bottom: 12px;
          }

          .nexus-sidebar-divider {
            margin: 15px 0;
          }

          .nexus-sidebar-nav {
            justify-content: flex-start;
            gap: 8px;
          }

          .nexus-sidebar-link {
            width: 42px;
            height: 42px;
          }

          .nexus-sidebar-bottom {
            padding-top: 10px;
          }
        }

        @media (max-width: 700px) {
          .nexus-sidebar {
            width: 68px;
            padding-top: 18px;
            padding-bottom: 14px;
          }

          .nexus-sidebar-link {
            width: 43px;
            height: 43px;
          }

          .nexus-sidebar-active-indicator {
            left: -13px;
          }

          .nexus-sidebar-link::after {
            left: calc(100% + 10px);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .nexus-sidebar,
          .nexus-sidebar * {
            animation: none !important;
            transition: none !important;
          }
        }
      `}</style>
    </>
  );
}
