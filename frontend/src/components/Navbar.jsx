import React from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useTranslation } from "../translations";

export default function Navbar({ open, setOpen, collapsed, setCollapsed }) {
  const { user, lang, logout } = useAuth();
  const T = useTranslation(lang);
  const navigate = useNavigate();

  const GROUPS = [
    {
      label: T("main"),
      items: [
        { to: "/dashboard",  icon: "🏠", text: T("dashboard") },
        { to: "/diagnose",   icon: "🔬", text: T("diagnose") },
        { to: "/recommend",  icon: "🌱", text: T("recommend") },
      ],
    },
    {
      label: T("insights"),
      items: [
        { to: "/analytics",  icon: "📈", text: T("analytics") },
        { to: "/weather",    icon: "🌤️", text: T("weather") },
        { to: "/market",     icon: "💰", text: T("market") },
        { to: "/subsidies",  icon: "🏛️", text: T("subsidies") },
      ],
    },
    {
      label: T("account"),
      items: [
        { to: "/history",    icon: "📋", text: T("history") },
        { to: "/profile",    icon: "👤", text: T("profile_title") },
        { to: "/settings",   icon: "⚙️", text: T("settings_title") },
      ],
    },
  ];

  const handleLogout = () => { logout(); navigate("/"); };

  return (
    <>
      <button className="hamburger" onClick={() => setOpen(true)} aria-label="Menu">☰</button>
      <div className={`mobile-overlay${open ? " show" : ""}`} onClick={() => setOpen(false)} />

      <aside className={`sidebar${collapsed ? " collapsed" : ""}${open ? " mobile-open" : ""}`}>
        {/* Logo area with collapse button */}
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">🌿</div>
          <div>
            <div className="sidebar-logo-text">AgriTech</div>
            <div className="sidebar-logo-sub">Smart Agriculture</div>
          </div>
          <button
            className="sidebar-collapse-btn"
            onClick={() => setCollapsed(c => !c)}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? "▶" : "◀"}
          </button>
        </div>

        {/* Navigation */}
        <nav className="sidebar-nav">
          {GROUPS.map((g, gi) => (
            <div key={gi} className="sidebar-group">
              <div className="sidebar-group-label">{g.label}</div>
              {g.items.map(item => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) => `nav-item${isActive ? " active" : ""}`}
                  onClick={() => setOpen(false)}
                  title={collapsed ? item.text : undefined}
                >
                  <span className="nav-icon">{item.icon}</span>
                  <span>{item.text}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        {/* Bottom user + logout */}
        <div className="sidebar-bottom">
          <div className="sidebar-user">
            <div className="sidebar-avatar">
              {(user?.username || "U")[0].toUpperCase()}
            </div>
            <div>
              <div className="sidebar-username">{user?.username || T("farmer")}</div>
              <div className="sidebar-email">{user?.email || ""}</div>
            </div>
          </div>
          <button className="sidebar-logout-btn" onClick={handleLogout}>
            <span className="nav-icon">🚪</span>
            <span>{T("logout")}</span>
          </button>
        </div>
      </aside>
    </>
  );
}
