import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock3,
  Eye,
  Filter,
  FolderKanban,
  Inbox,
  Loader2,
  RefreshCw,
  Search,
  ShieldAlert,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  PriorityBadge,
  SentimentBadge,
  StatusBadge,
} from '../components/Badges';
import {
  extractApiError,
  getDashboardStats,
  getDepartments,
  listTickets,
} from '../services/api';
import {
  CATEGORIES,
  DEPARTMENTS,
  PRIORITIES,
  PRIORITY_COLORS,
  STATUSES,
  STATUS_COLORS,
  formatDateTime,
} from '../utils/constants';

export default function AdminDashboardPage() {
  const [stats, setStats] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [departments, setDepartments] = useState(DEPARTMENTS);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboardData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [statsRes, ticketsRes, deptRes] = await Promise.all([
        getDashboardStats(),
        listTickets({
          search,
          category: categoryFilter,
          priority: priorityFilter,
          status: statusFilter,
          department: departmentFilter,
        }),
        getDepartments().catch(() => []),
      ]);

      setStats(statsRes);
      setTickets(ticketsRes);
      if (Array.isArray(deptRes) && deptRes.length > 0) {
        setDepartments(deptRes.map((d) => d.name));
      }
    } catch (err) {
      setError(
        extractApiError(
          err,
          'Could not load dashboard statistics from PostgreSQL.'
        )
      );
    } finally {
      setLoading(false);
    }
  }, [search, categoryFilter, priorityFilter, statusFilter, departmentFilter]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const handleResetFilters = () => {
    setSearch('');
    setCategoryFilter('');
    setPriorityFilter('');
    setStatusFilter('');
    setDepartmentFilter('');
  };

  const summaryCards = stats
    ? [
        {
          label: 'Total Tickets',
          value: stats.total_tickets,
          icon: FolderKanban,
          tone: 'kpi-navy',
        },
        {
          label: 'Open Tickets',
          value: stats.open_tickets,
          icon: Inbox,
          tone: 'kpi-blue',
        },
        {
          label: 'In Progress',
          value: stats.in_progress_tickets,
          icon: Clock3,
          tone: 'kpi-amber',
        },
        {
          label: 'Resolved',
          value: stats.resolved_tickets,
          icon: CheckCircle2,
          tone: 'kpi-green',
        },
        {
          label: 'Critical Tickets',
          value: stats.critical_tickets,
          icon: AlertTriangle,
          tone: 'kpi-red',
        },
      ]
    : [];

  return (
    <div className="page-container">
      <div className="container">
        <div className="prototype-banner">
          <ShieldAlert size={18} />
          <span>
            <strong>Prototype Admin Access:</strong> Authentication is not
            enabled in this hackathon MVP. All figures and tickets below are
            queried live from PostgreSQL.
          </span>
        </div>

        <div className="page-header dashboard-header">
          <div>
            <span className="section-kicker">Operations Console</span>
            <h1>Admin Complaint Dashboard</h1>
            <p className="page-subtitle">
              Real-time analytics, department workload distribution, and ticket
              triage queue.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={fetchDashboardData}
            disabled={loading}
          >
            <RefreshCw size={16} className={loading ? 'spin' : ''} />
            Refresh Data
          </button>
        </div>

        {error && (
          <div className="alert alert-error mb-20">
            <AlertCircle size={18} />
            <div>{error}</div>
          </div>
        )}

        {stats && (
          <>
            <section className="kpi-grid">
              {summaryCards.map((card) => {
                const Icon = card.icon;
                return (
                  <div key={card.label} className={`card kpi-card ${card.tone}`}>
                    <div className="kpi-top">
                      <span className="kpi-label">{card.label}</span>
                      <Icon size={20} className="kpi-icon" />
                    </div>
                    <div className="kpi-value">{card.value}</div>
                  </div>
                );
              })}
            </section>

            <section className="charts-grid">
              <div className="card chart-card">
                <h3>Tickets by Category</h3>
                <div className="chart-wrap">
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart
                      data={stats.by_category}
                      margin={{ top: 10, right: 16, left: -12, bottom: 32 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis
                        dataKey="name"
                        tick={{ fontSize: 11, fill: '#64748B' }}
                        interval={0}
                        angle={-18}
                        textAnchor="end"
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fontSize: 12, fill: '#64748B' }}
                      />
                      <Tooltip />
                      <Bar
                        dataKey="count"
                        name="Tickets"
                        fill="#172554"
                        radius={[6, 6, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="card chart-card">
                <h3>Tickets by Priority</h3>
                <div className="chart-wrap">
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart
                      data={stats.by_priority}
                      margin={{ top: 10, right: 16, left: -12, bottom: 8 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis
                        dataKey="name"
                        tick={{ fontSize: 12, fill: '#64748B' }}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fontSize: 12, fill: '#64748B' }}
                      />
                      <Tooltip />
                      <Bar dataKey="count" name="Tickets" radius={[6, 6, 0, 0]}>
                        {stats.by_priority.map((entry) => (
                          <Cell
                            key={entry.name}
                            fill={PRIORITY_COLORS[entry.name] || '#0D9488'}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="card chart-card">
                <h3>Tickets by Department</h3>
                <div className="chart-wrap">
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart
                      data={stats.by_department}
                      layout="vertical"
                      margin={{ top: 8, right: 20, left: 20, bottom: 8 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis
                        type="number"
                        allowDecimals={false}
                        tick={{ fontSize: 12, fill: '#64748B' }}
                      />
                      <YAxis
                        type="category"
                        dataKey="name"
                        width={165}
                        tick={{ fontSize: 11, fill: '#475569' }}
                      />
                      <Tooltip />
                      <Bar
                        dataKey="count"
                        name="Tickets"
                        fill="#0D9488"
                        radius={[0, 6, 6, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="card chart-card">
                <h3>Tickets by Status</h3>
                <div className="chart-wrap">
                  <ResponsiveContainer width="100%" height={260}>
                    <PieChart>
                      <Pie
                        data={stats.by_status}
                        dataKey="count"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={52}
                        outerRadius={88}
                        paddingAngle={3}
                        label={({ name, count }) => `${name}: ${count}`}
                      >
                        {stats.by_status.map((entry) => (
                          <Cell
                            key={entry.name}
                            fill={STATUS_COLORS[entry.name] || '#64748B'}
                          />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </section>
          </>
        )}

        <section className="card table-card mt-20">
          <div className="table-header-row">
            <div>
              <h2>Recent Support Tickets</h2>
              <p className="muted-text">
                Search by ticket ID, user name, or complaint text and filter by
                attributes.
              </p>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={handleResetFilters}
            >
              <Filter size={15} />
              Clear Filters
            </button>
          </div>

          <div className="filters-grid">
            <div className="search-input-wrap">
              <Search size={16} className="search-icon" />
              <input
                type="text"
                className="input input-with-icon"
                placeholder="Search ID, name, or complaint..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              className="select"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter by category"
            >
              <option value="">All Categories</option>
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <select
              className="select"
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              aria-label="Filter by priority"
            >
              <option value="">All Priorities</option>
              {PRIORITIES.map((pri) => (
                <option key={pri} value={pri}>
                  {pri}
                </option>
              ))}
            </select>

            <select
              className="select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by status"
            >
              <option value="">All Statuses</option>
              {STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>

            <select
              className="select"
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              aria-label="Filter by department"
            >
              <option value="">All Departments</option>
              {departments.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>

          {loading ? (
            <div className="table-state">
              <Loader2 size={28} className="spin" />
              <p>Loading tickets from PostgreSQL...</p>
            </div>
          ) : tickets.length === 0 ? (
            <div className="table-state">
              <Inbox size={34} className="empty-icon" />
              <h3>No Tickets Found</h3>
              <p>
                No complaints match the current filters, or no tickets have been
                submitted yet.
              </p>
              <Link to="/submit" className="btn btn-accent btn-sm">
                Submit First Complaint
              </Link>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="tickets-table">
                <thead>
                  <tr>
                    <th>Ticket ID</th>
                    <th>Complaint (English)</th>
                    <th>Category</th>
                    <th>Priority</th>
                    <th>Sentiment</th>
                    <th>Department</th>
                    <th>Status</th>
                    <th>Date</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {tickets.map((t) => (
                    <tr key={t.id}>
                      <td>
                        <Link
                          to={`/admin/tickets/${encodeURIComponent(t.ticket_code)}`}
                          className="ticket-link"
                        >
                          {t.ticket_code}
                        </Link>
                      </td>
                      <td className="complaint-cell">
                        <div className="complaint-preview">
                          {t.english_translation}
                        </div>
                        <div className="complaint-user">
                          By: {t.user?.name || 'Unknown'}
                        </div>
                      </td>
                      <td>{t.category}</td>
                      <td>
                        <PriorityBadge priority={t.priority} />
                      </td>
                      <td>
                        <SentimentBadge sentiment={t.sentiment} />
                      </td>
                      <td>{t.department}</td>
                      <td>
                        <StatusBadge status={t.status} />
                      </td>
                      <td className="date-cell">{formatDateTime(t.created_at)}</td>
                      <td>
                        <Link
                          to={`/admin/tickets/${encodeURIComponent(t.ticket_code)}`}
                          className="btn btn-secondary btn-xs"
                        >
                          <Eye size={14} />
                          View
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
