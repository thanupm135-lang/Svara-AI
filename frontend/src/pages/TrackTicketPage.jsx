import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  Clock,
  Loader2,
  Search,
  Ticket as TicketIcon,
} from 'lucide-react';
import {
  LanguageBadge,
  PriorityBadge,
  SentimentBadge,
  StatusBadge,
} from '../components/Badges';
import { extractApiError, getTicket } from '../services/api';
import { formatDateTime } from '../utils/constants';

export default function TrackTicketPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCode = searchParams.get('code') || '';

  const [queryCode, setQueryCode] = useState(initialCode);
  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchTicketByCode = async (code) => {
    const trimmed = (code || '').trim();
    if (!trimmed) {
      setError('Please enter a ticket number (for example, SVR-1001).');
      setTicket(null);
      return;
    }

    setLoading(true);
    setError('');
    try {
      const data = await getTicket(trimmed);
      setTicket(data);
    } catch (err) {
      setTicket(null);
      setError(
        extractApiError(
          err,
          `No ticket found matching "${trimmed}". Please verify your ticket number.`
        )
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialCode) {
      fetchTicketByCode(initialCode);
    }
  }, [initialCode]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleaned = queryCode.trim().toUpperCase();
    if (!cleaned) {
      setError('Please enter a valid ticket number.');
      return;
    }
    setSearchParams({ code: cleaned });
    fetchTicketByCode(cleaned);
  };

  return (
    <div className="page-container">
      <div className="container narrow-container">
        <div className="page-header">
          <div>
            <span className="section-kicker">Citizen Tracking</span>
            <h1>Track Your Support Ticket</h1>
            <p className="page-subtitle">
              Enter your unique ticket number (such as <strong>SVR-1001</strong>)
              to view live status, translation, department assignment, and audit
              history.
            </p>
          </div>
        </div>

        <form className="card search-ticket-card" onSubmit={handleSubmit}>
          <div className="search-bar-row">
            <div className="search-input-wrap">
              <Search size={18} className="search-icon" />
              <input
                type="text"
                className="input input-with-icon"
                placeholder="Enter Ticket Number (e.g., SVR-1001)"
                value={queryCode}
                onChange={(e) => setQueryCode(e.target.value)}
                aria-label="Ticket Number"
              />
            </div>
            <button
              type="submit"
              className="btn btn-primary btn-lg"
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 size={18} className="spin" />
                  Searching...
                </>
              ) : (
                <>
                  <Search size={18} />
                  Search Ticket
                </>
              )}
            </button>
          </div>
        </form>

        {error && (
          <div className="alert alert-error mt-20">
            <AlertCircle size={18} />
            <div>{error}</div>
          </div>
        )}

        {!ticket && !loading && !error && (
          <div className="card state-card mt-20">
            <TicketIcon size={38} className="empty-icon" />
            <h3>Ready to Track</h3>
            <p>
              Enter the ticket code generated when you submitted your complaint.
              Need to file a new grievance?{' '}
              <Link to="/submit" className="inline-link">
                Submit a complaint here
              </Link>
              .
            </p>
          </div>
        )}

        {ticket && !loading && (
          <div className="track-results mt-20">
            <div className="card">
              <div className="ticket-top-bar">
                <div>
                  <span className="ticket-code-label">Ticket Number</span>
                  <h2 className="ticket-heading">{ticket.ticket_code}</h2>
                </div>
                <div className="ticket-badges-row">
                  <StatusBadge status={ticket.status} />
                  <PriorityBadge priority={ticket.priority} />
                </div>
              </div>

              <div className="detail-grid mt-16">
                <div className="detail-item">
                  <span className="detail-label">Complainant</span>
                  <span className="detail-value">{ticket.user?.name || '—'}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Language</span>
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
                  <span className="detail-label">Created Date</span>
                  <span className="detail-value">
                    {formatDateTime(ticket.created_at)}
                  </span>
                </div>
              </div>

              <div className="reason-box mt-16">
                <strong>Priority Reason:</strong> {ticket.priority_reason}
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
                <h3>Status History Timeline</h3>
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
                          Updated by: {item.changed_by}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="muted-text">No status history entries recorded yet.</p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
