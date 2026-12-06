import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  BarChart3,
  CheckCircle2,
  Clock,
  Filter,
  Inbox,
  Loader2,
  RefreshCw,
  Search,
} from 'lucide-react';
import { PriorityBadge, StatusBadge } from '../components/Badges';
import { getTickets, extractApiError } from '../services/api';
import {
  CATEGORIES,
  PRIORITIES,
  STATUSES,
  UI_TRANSLATIONS,
  formatCategoryLabel,
  formatPriorityLabel,
  formatStatusLabel,
  formatDateTime,
  formatLanguageLabel,
} from '../utils/constants';

export default function AdminDashboardPage({ uiLang = 'en' }) {
  const t = UI_TRANSLATIONS[uiLang] || UI_TRANSLATIONS.en;

  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [filterLang, setFilterLang] = useState('all');
  const [filterCat, setFilterCat] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterPriority, setFilterPriority] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const fetchDashboardData = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const data = await getTickets();
      setTickets(Array.isArray(data) ? data : []);
    } catch (err) {
      setErrorMsg(extractApiError(err, 'Could not load tickets from backend server.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const filteredTickets = tickets.filter((tk) => {
    if (filterLang !== 'all' && (tk.language || '').split('-')[0] !== filterLang) return false;
    if (filterCat !== 'all' && (tk.category || '').toLowerCase() !== filterCat.toLowerCase()) return false;
    if (filterStatus !== 'all' && (tk.status || '').toLowerCase() !== filterStatus.toLowerCase()) return false;
    if (filterPriority !== 'all' && (tk.priority || '').toLowerCase() !== filterPriority.toLowerCase()) return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const code = (tk.ticket_code || tk.id || '').toLowerCase();
      const name = (tk.citizen_name || tk.user_name || '').toLowerCase();
      const trans = (tk.transcript || '').toLowerCase();
      return code.includes(q) || name.includes(q) || trans.includes(q);
    }

    return true;
  });

  const totalCount = tickets.length;
  const openCount = tickets.filter((t) => t.status === 'open').length;
  const progressCount = tickets.filter((t) => t.status === 'in_progress').length;
  const resolvedCount = tickets.filter((t) => t.status === 'resolved').length;
  const urgentCount = tickets.filter((t) => t.priority === 'urgent' || t.priority === 'critical').length;

  return (
    <div className="page-container">
      <div className="container">
        <div className="dashboard-header mb-20">
          <div>
            <span className="section-kicker">{t.adminKicker}</span>
            <h1>{t.navAdmin}</h1>
            <p className="page-subtitle">{t.adminSubtitle}</p>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={fetchDashboardData} disabled={loading}>
            <RefreshCw size={16} className={loading ? 'spin' : ''} />
            {t.refreshData}
          </button>
        </div>

        {errorMsg && (
          <div className="alert alert-error mb-20">
            <AlertCircle size={18} />
            <div>{errorMsg}</div>
          </div>
        )}

        <div className="kpi-grid">
          <div className="kpi-card">
            <div className="kpi-top">
              <span className="kpi-label">{t.totalTickets}</span>
              <Inbox size={20} className="kpi-icon" />
            </div>
            <div className="kpi-value">{totalCount}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-top">
              <span className="kpi-label">{t.kpiOpen}</span>
              <Clock size={20} className="kpi-icon" />
            </div>
            <div className="kpi-value">{openCount}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-top">
              <span className="kpi-label">{t.kpiInProgress}</span>
              <BarChart3 size={20} className="kpi-icon" />
            </div>
            <div className="kpi-value">{progressCount}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-top">
              <span className="kpi-label">{t.kpiResolved}</span>
              <CheckCircle2 size={20} className="kpi-icon" />
            </div>
            <div className="kpi-value">{resolvedCount}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-top">
              <span className="kpi-label">{t.kpiUrgent}</span>
              <AlertCircle size={20} className="kpi-icon" />
            </div>
            <div className="kpi-value">{urgentCount}</div>
          </div>
        </div>

        <div className="card mb-20">
          <div className="filters-grid">
            <div className="search-input-wrap">
              <Search size={16} className="search-icon" />
              <input
                type="text"
                className="input input-with-icon"
                placeholder={t.searchPlaceholder}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <select className="select" value={filterLang} onChange={(e) => setFilterLang(e.target.value)}>
              <option value="all">{t.allLanguages}</option>
              <option value="kn">Kannada (ಕನ್ನಡ)</option>
              <option value="hi">Hindi (हिन्दी)</option>
              <option value="ta">Tamil (தமிழ்)</option>
              <option value="te">Telugu (తెలుగు)</option>
              <option value="ml">Malayalam (മലയാളം)</option>
            </select>

            <select className="select" value={filterCat} onChange={(e) => setFilterCat(e.target.value)}>
              <option value="all">{t.allCategories}</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {formatCategoryLabel(c, uiLang)}
                </option>
              ))}
            </select>

            <select className="select" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
              <option value="all">{t.allStatuses}</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {formatStatusLabel(s, uiLang)}
                </option>
              ))}
            </select>

            <select className="select" value={filterPriority} onChange={(e) => setFilterPriority(e.target.value)}>
              <option value="all">{t.allPriorities}</option>
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {formatPriorityLabel(p, uiLang)}
                </option>
              ))}
            </select>
          </div>

          {loading ? (
            <div className="table-state">
              <Loader2 size={32} className="spin" />
              <p>Loading administrative dashboard...</p>
            </div>
          ) : filteredTickets.length === 0 ? (
            <div className="table-state">
              <Filter size={32} className="empty-icon" />
              <h3>No Tickets Match Filters</h3>
              <p>Try clearing your search query or selecting alternate dropdown filters.</p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="tickets-table">
                <thead>
                  <tr>
                    <th>{t.thCode}</th>
                    <th>{t.thCitizen}</th>
                    <th>{t.thPreview}</th>
                    <th>{t.thCategory}</th>
                    <th>{t.thPriority}</th>
                    <th>{t.thStatus}</th>
                    <th>{t.thDepartment}</th>
                    <th>{t.thDate}</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTickets.map((tk) => {
                    const code = tk.ticket_code || tk.id;
                    return (
                      <tr key={code}>
                        <td>
                          <Link to={`/admin/tickets/${code}`} className="ticket-link">
                            {code}
                          </Link>
                        </td>
                        <td>
                          <div>
                            <strong>{tk.citizen_name || tk.user_name || 'Anonymous'}</strong>
                            <div className="complaint-user">{formatLanguageLabel(tk.language)}</div>
                          </div>
                        </td>
                        <td className="complaint-cell">
                          <div className="complaint-preview">
                            {tk.transcript_corrected || tk.english_translation || tk.transcript}
                          </div>
                        </td>
                        <td>{formatCategoryLabel(tk.category, uiLang)}</td>
                        <td>
                          <PriorityBadge priority={tk.priority || 'medium'} lang={uiLang} />
                        </td>
                        <td>
                          <Link to={`/admin/tickets/${code}`} style={{ textDecoration: 'none' }}>
                            <StatusBadge status={tk.status || 'open'} lang={uiLang} />
                          </Link>
                        </td>
                        <td>{tk.department || tk.queue || 'General'}</td>
                        <td className="date-cell">{formatDateTime(tk.created_at, uiLang)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}