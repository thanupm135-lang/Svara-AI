import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  PlusCircle,
  Search,
} from 'lucide-react';
import { PriorityBadge, StatusBadge } from '../components/Badges';
import { extractApiError, getTicket } from '../services/api';
import { formatDateTime, formatLanguageLabel } from '../utils/constants';

export default function TicketSuccessPage() {
  const { ticketCode } = useParams();
  const location = useLocation();
  const initialTicket = location.state?.ticket || null;

  const [ticket, setTicket] = useState(initialTicket);
  const [loading, setLoading] = useState(!initialTicket);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (initialTicket && initialTicket.ticket_code === ticketCode) {
      return;
    }
    let mounted = true;
    async function fetchCreatedTicket() {
      setLoading(true);
      setError('');
      try {
        const data = await getTicket(ticketCode);
        if (mounted) setTicket(data);
      } catch (err) {
        if (mounted) {
          setError(extractApiError(err, 'Could not load created ticket details.'));
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }
    if (ticketCode) {
      fetchCreatedTicket();
    }
    return () => {
      mounted = false;
    };
  }, [initialTicket, ticketCode]);

  const handleCopy = async () => {
    if (!ticket?.ticket_code) return;
    try {
      await navigator.clipboard.writeText(ticket.ticket_code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  if (loading) {
    return (
      <div className="page-container">
        <div className="container narrow-container">
          <div className="card state-card">
            <Loader2 size={32} className="spin" />
            <p>Loading your ticket confirmation...</p>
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
            <h2>Ticket Not Found</h2>
            <p>{error || 'We could not verify this ticket in the database.'}</p>
            <Link to="/submit" className="btn btn-accent">
              Submit a Complaint
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="container narrow-container">
        <div className="card success-card">
          <div className="success-icon-wrap">
            <CheckCircle2 size={44} />
          </div>

          <span className="section-kicker">Saved to PostgreSQL</span>
          <h1>Complaint Submitted Successfully</h1>
          <p className="success-subtitle">
            Your complaint has been recorded, translated, and routed to the{' '}
            <strong>{ticket.department}</strong>. Save your ticket number below to
            track updates.
          </p>

          <div className="ticket-code-banner">
            <div>
              <span className="ticket-code-label">Unique Ticket Number</span>
              <div className="ticket-code-value">{ticket.ticket_code}</div>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleCopy}
            >
              {copied ? <Check size={16} /> : <Copy size={16} />}
              {copied ? 'Copied' : 'Copy ID'}
            </button>
          </div>

          <div className="detail-grid">
            <div className="detail-item">
              <span className="detail-label">Original Language</span>
              <span className="detail-value">
                {formatLanguageLabel(ticket.original_language)}
              </span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Category</span>
              <span className="detail-value">{ticket.category}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Priority</span>
              <PriorityBadge priority={ticket.priority} />
            </div>
            <div className="detail-item">
              <span className="detail-label">Department</span>
              <span className="detail-value">{ticket.department}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Current Status</span>
              <StatusBadge status={ticket.status} />
            </div>
            <div className="detail-item">
              <span className="detail-label">Created At</span>
              <span className="detail-value">
                {formatDateTime(ticket.created_at)}
              </span>
            </div>
          </div>

          <div className="summary-stack">
            <div className="analysis-block">
              <span className="analysis-label">Original Complaint</span>
              <p className="analysis-text regional-text">
                {ticket.original_transcript}
              </p>
            </div>
            <div className="analysis-block analysis-block-highlight">
              <span className="analysis-label">English Summary</span>
              <p className="analysis-text">{ticket.english_translation}</p>
            </div>
          </div>

          <div className="success-actions">
            <Link
              to={`/track?code=${encodeURIComponent(ticket.ticket_code)}`}
              className="btn btn-primary btn-lg"
            >
              <Search size={18} />
              Track Ticket
            </Link>
            <Link to="/submit" className="btn btn-accent btn-lg">
              <PlusCircle size={18} />
              Submit Another Complaint
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
