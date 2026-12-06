import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Mic, Globe } from 'lucide-react';
import { UI_TRANSLATIONS } from '../utils/constants';

export default function Navbar({ uiLang, setUiLang }) {
  const location = useLocation();
  const t = UI_TRANSLATIONS[uiLang] || UI_TRANSLATIONS.en || {};

  return (
    <nav className="navbar">
      <div className="container nav-container">
        <Link to="/" className="nav-brand">
          <Mic size={24} style={{ color: '#0d9488' }} />
          <span>SVARA-AI</span>
        </Link>

        <ul className="nav-links">
          <li>
            <Link to="/" className={`nav-link ${location.pathname === '/' ? 'active' : ''}`}>
              {t.navHome || 'Home'}
            </Link>
          </li>
          <li>
            <Link to="/submit" className={`nav-link ${location.pathname === '/submit' ? 'active' : ''}`}>
              {t.navSubmit || 'Submit Complaint'}
            </Link>
          </li>
          <li>
            <Link to="/track" className={`nav-link ${location.pathname === '/track' ? 'active' : ''}`}>
              {t.navTrack || 'Track Ticket'}
            </Link>
          </li>
          <li>
            <Link to="/admin" className={`nav-link ${location.pathname === '/admin' ? 'active' : ''}`}>
              {t.navAdmin || 'Admin Dashboard'}
            </Link>
          </li>
        </ul>

        <div className="nav-actions">
          <Globe size={18} style={{ color: '#94a3b8' }} />
          <select
            className="nav-lang-select"
            value={uiLang}
            onChange={(e) => setUiLang(e.target.value)}
          >
            <option value="en">English</option>
            <option value="hi">हिन्दी (Hindi)</option>
            <option value="kn">ಕನ್ನಡ (Kannada)</option>
            <option value="ta">தமிழ் (Tamil)</option>
            <option value="te">తెలుగు (Telugu)</option>
            <option value="ml">മലയാളം (Malayalam)</option>
          </select>
        </div>
      </div>
    </nav>
  );
}