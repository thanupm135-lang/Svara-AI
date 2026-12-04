import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Loader2,
  Save,
  ShieldAlert,
  User,
} from 'lucide-react';
import {
  LanguageBadge,
  PriorityBadge,
  SentimentBadge,
  StatusBadge,
} from '../components/Badges';
import {
  extractApiError,
  getTicket,
  updateTicketStatus,
} from '../services/api';
import { STATUSES, formatDateTime } from '../utils/constants';

export default function AdminTicketDetailPage() {
  const { ticketCode } = useParams();

  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [newStatus, setNewStatus] = useState('Open');
  const [remarks, setRemarks] = useState('');
  const [changedBy, setChangedBy] = useState('Admin (Prototype)');
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [saveError, setSaveError] = useState('');

  const loadTicket = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getTicket(ticketCode);
      setTicket(data);
      setNewStatus(data.status);
    } catch (err) {
      setError(extractApiError(err, `Failed to load ticket ${ticketCode}.`));
    } finally {
      setLoading(false);
    }
  }, [ticketCode]);

  useEffect(() => {
    if (ticketCode) {
      loadTicket();
    }
  }, [loadTicket, ticketCode]);

  const handleUpdate = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSaveMessage('');
    setSaveError('');

    try {
      const updated = await updateTicketStatus(ticketCode, {
        status: newStatus,
        remarks: remarks.trim() || null,
        changed_by: changedBy.trim() || 'Admin (Prototype)',
      });
      setTicket(updated);
      setRemarks('');
      setSaveMessage(
        `Ticket ${updated.ticket_code} status saved as "${updated.status}" in PostgreSQL.`
      );
    } catch (err) {
      setSaveError(
        extractApiError(err, 'Failed to update ticket status in PostgreSQL.')
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="page-container">
        <div className="container">
          <div className="card state-card">
            <Loader2 size={32} className="spin" />
            <p>Loading ticket details...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error || !ticket) {
    return (
      <div className="page-container">
        <div className="container narrow-container">
          <div className="card state-card">
            <AlertCircle size={36} className="text-danger" />
            <h2>Ticket Unavailable</h2>
            <p>{error || 'Ticket could not be found.'}</p>
            <Link to="/admin" className="btn btn-primary">
              <ArrowLeft size={16} />
              Back to Admin Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="container">
        <div className="prototype-banner">
          <ShieldAlert size={18} />
          <span>
            <strong>Prototype Admin View:</strong> Status changes and remarks are
            persisted directly to PostgreSQL without production authentication.
          </span>
        </div>

        <div className="detail-nav-row">
          <Link to="/admin" className="btn btn-ghost btn-sm">
            <ArrowLeft size={16} />
            Back to Dashboard
          </Link>
        </div>

        <div className="admin-detail-grid">
          <div className="admin-detail-main">
            <div className="card">
              <div className="ticket-top-bar">
                <div>
                  <span className="ticket-code-label">Support Ticket</span>
                  <h1 className="ticket-heading">{ticket.ticket_code}</h1>
                </div>
                <div className="ticket-badges-row">
                  <StatusBadge status={ticket.status} />
                  <PriorityBadge priority={ticket.priority} />
                </div>
              </div>

              <div className="detail-grid mt-16">
                <div className="detail-item">
                  <span className="detail-label">Original Language</span>
                  <LanguageBadge code={ticket.original_language} />
                </div>
                <div className="detail-item">
                  <span className="detail-label">Category</span>
                  <span className="detail-value">{ticket.category}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Sentiment</span>
                  <SentimentBadge sentiment={ticket.sentiment} />
                </div>
                <div className="detail-item">
                  <span className="detail-label">Assigned Department</span>
                  <span className="detail-value">{ticket.department}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Created At</span>
                  <span className="detail-value">
                    {formatDateTime(ticket.created_at)}
                  </span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Last Updated</span>
                  <span className="detail-value">
                    {formatDateTime(ticket.updated_at)}
                  </span>
                </div>
              </div>

              <div className="reason-box mt-16">
                <strong>Priority Explanation:</strong> {ticket.priority_reason}
              </div>

              <div className="summary-stack mt-16">
                <div className="analysis-block">
                  <span className="analysis-label">Original Complaint</span>
                  <p className="analysis-text regional-text">
                    {ticket.original_transcript}
                  </p>
                </div>
                <div className="analysis-block analysis-block-highlight">
                  <span className="analysis-label">English Translation</span>
                  <p className="analysis-text">{ticket.english_translation}</p>
                </div>
              </div>
            </div>

            <div className="card mt-20">
              <div className="timeline-header">
                <Clock size={18} />
                <h3>Status History</h3>
              </div>

              {ticket.history && ticket.history.length > 0 ? (
                <div className="timeline">
                  {ticket.history.map((item) => (
                    <div key={item.id} className="timeline-item">
                      <div className="timeline-dot" />
                      <div className="timeline-content">
                        <div className="timeline-top">
                          <div className="timeline-statuses">
                            {item.old_status ? (
                              <>
                                <StatusBadge status={item.old_status} />
                                <span className="timeline-arrow">&rarr;</span>
                                <StatusBadge status={item.new_status} />
                              </>
                            ) : (
                              <StatusBadge status={item.new_status} />
                            )}
                          </div>
                          <span className="timeline-date">
                            {formatDateTime(item.changed_at)}
                          </span>
                        </div>
                        {item.remarks && (
                          <p className="timeline-remarks">{item.remarks}</p>
                        )}
                        <span className="timeline-actor">
                          Changed by: {item.changed_by}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="muted-text">No status history recorded.</p>
              )}
            </div>
          </div>

          <aside className="admin-detail-side">
            <div className="card">
              <h3 className="side-title">
                <User size={18} />
                User Information
              </h3>
              <div className="user-info-list">
                <div>
                  <span className="detail-label">Name</span>
                  <div className="detail-value">{ticket.user?.name || '—'}</div>
                </div>
                <div>
                  <span className="detail-label">Email</span>
                  <div className="detail-value">
                    {ticket.user?.email || 'Not provided'}
                  </div>
                </div>
                <div>
                  <span className="detail-label">Phone</span>
                  <div className="detail-value">
                    {ticket.user?.phone || 'Not provided'}
                  </div>
                </div>
                <div>
                  <span className="detail-label">Preferred Language</span>
                  <div className="detail-value">
                    {ticket.user?.preferred_language || ticket.original_language}
                  </div>
                </div>
              </div>
            </div>

            <form className="card mt-20" onSubmit={handleUpdate}>
              <h3 className="side-title">Update Ticket Status</h3>

              <div className="field">
                <label htmlFor="admin-status">New Status</label>
                <select
                  id="admin-status"
                  className="select"
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value)}
                >
                  {STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field mt-12">
                <label htmlFor="admin-actor">Updated By</label>
                <input
                  id="admin-actor"
                  type="text"
                  className="input"
                  value={changedBy}
                  onChange={(e) => setChangedBy(e.target.value)}
                  placeholder="Admin (Prototype)"
                />
              </div>

              <div className="field mt-12">
                <label htmlFor="admin-remarks">Resolution Remarks</label>
                <textarea
                  id="admin-remarks"
                  rows={4}
                  className="textarea"
                  placeholder="Add notes on action taken, department follow-up, or resolution details..."
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                />
              </div>

              {saveError && (
                <div className="alert alert-error mt-12">
                  <AlertCircle size={16} />
                  <div>{saveError}</div>
                </div>
              )}

              {saveMessage && (
                <div className="alert alert-success mt-12">
                  <CheckCircle2 size={16} />
                  <div>{saveMessage}</div>
                </div>
              )}

              <button
                type="submit"
                className="btn btn-primary btn-full mt-16"
                disabled={saving}
              >
                {saving ? (
                  <>
                    <Loader2 size={16} className="spin" />
                    Saving Update...
                  </>
                ) : (
                  <>
                    <Save size={16} />
                    Save Update
                  </>
                )}
              </button>
            </form>
          </aside>
        </div>
      </div>
    </div>
  );
}
