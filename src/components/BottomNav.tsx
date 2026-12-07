import { useHref, useLocation, useNavigate } from "react-router-dom";

const items = [
  { id: "explore", label: "Explore", href: "/" },
  { id: "compare", label: "Compare", href: "/compare" },
  { id: "story", label: "Story", href: "/story" },
  { id: "methods", label: "Methods", href: "/methods" },
] as const;

function Icon({ id }: { id: (typeof items)[number]["id"] }) {
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  if (id === "explore") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="11" cy="11" r="6" {...common} />
        <path d="M16 16l4 4" {...common} />
      </svg>
    );
  }
  if (id === "compare") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M5 18V8M12 18V4M19 18v-6" {...common} />
      </svg>
    );
  }
  if (id === "story") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M6 5h9a3 3 0 0 1 3 3v11H9a3 3 0 0 0-3 3V5z" {...common} />
        <path d="M6 19a3 3 0 0 1 3-3h9" {...common} />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="8" {...common} />
      <path d="M12 11v5" {...common} />
      <path d="M12 8h.01" {...common} />
    </svg>
  );
}

function NavItem({ item, pathname }: { item: (typeof items)[number]; pathname: string }) {
  const href = useHref(item.href);
  const navigate = useNavigate();
  const current =
    item.id === "explore" ? pathname === "/" || pathname.startsWith("/city") : pathname.startsWith(item.href);
  return (
    <li>
      <a
        href={href}
        aria-current={current ? "page" : undefined}
        onClick={(event) => {
          event.preventDefault();
          navigate(item.href);
        }}
      >
        <Icon id={item.id} />
        {item.label}
      </a>
    </li>
  );
}

export function BottomNav() {
  const { pathname } = useLocation();
  return (
    <nav className="nav" aria-label="Primary">
      <ul>
        {items.map((item) => (
          <NavItem key={item.id} item={item} pathname={pathname} />
        ))}
      </ul>
    </nav>
  );
}
