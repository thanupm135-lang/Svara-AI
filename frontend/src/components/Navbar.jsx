import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { AudioLines, Menu, ShieldCheck, X } from 'lucide-react';

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { to: '/', label: 'Home', end: true },
    { to: '/submit', label: 'Submit Complaint' },
    { to: '/track', label: 'Track Ticket' },
    { to: '/admin', label: 'Admin Dashboard' },
  ];

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand" onClick={() => setMobileOpen(false)}>
          <span className="brand-icon">
            <AudioLines size={20} />
          </span>
          <span className="brand-text">
            SVARA<span className="brand-accent">-AI</span>
          </span>
        </Link>

        <nav className="nav-links-desktop" aria-label="Primary Navigation">
          {navLinks.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `nav-link ${isActive ? 'nav-link-active' : ''}`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="nav-right-desktop">
          <span className="lang-pill" title="Supported languages in this MVP">
            <ShieldCheck size={14} />
            ಕನ್ನಡ &bull; हिन्दी
          </span>
          <Link to="/submit" className="btn btn-accent btn-sm">
            Raise Ticket
          </Link>
        </div>

        <button
          type="button"
          className="mobile-menu-btn"
          aria-label="Toggle navigation menu"
          onClick={() => setMobileOpen((prev) => !prev)}
        >
          {mobileOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {mobileOpen && (
        <div className="mobile-drawer">
          {navLinks.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `mobile-nav-link ${isActive ? 'mobile-nav-link-active' : ''}`
              }
            >
              {item.label}
            </NavLink>
          ))}
          <Link
            to="/submit"
            className="btn btn-accent btn-full"
            onClick={() => setMobileOpen(false)}
          >
            Raise Ticket
          </Link>
        </div>
      )}
    </header>
  );
}
