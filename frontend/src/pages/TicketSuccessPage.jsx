import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  Copy,
  Check,
  Search,
  PlusCircle,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { PriorityBadge, StatusBadge } from '../components/Badges';
import { getTicketByCode, extractApiError } from '../services/api';
import {
  formatDateTime,
  formatLanguageLabel,
  UI_TRANSLATIONS,
} from '../utils/constants';

export default function TicketSuccessPage({ uiLang = 'en' }) {
  const { ticketId } = useParams();
  const location = useLocation();
  const t = UI_TRANSLATIONS[uiLang] || UI_TRANSLATIONS.en || {};

  const [ticket, setTicket] = useState(location.state?.ticket || null);
  const [loading, setLoading] = useState(!location.state?.ticket);
  const [errorMsg, setErrorMsg] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (ticket || !ticketId) return;

    let isMounted = true;
    setLoading(true);

    getTicketByCode(ticketId)
      .then((data) => {
        if (isMounted) {
          setTicket(data);
          setErrorMsg('');
        }
      })
      .catch((err) => {
        if (isMounted) {
          setErrorMsg(extractApiError(err, 'Failed to fetch created ticket details from server.'));
        }
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [ticketId, ticket]);

  const ticketCode = ticket?.ticket_code || ticket?.id || ticketId || 'TKT-0000';

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(ticketCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  if (loading) {
    return (
      <div className="page-container">
        <div className="container narrow-container">
          <div className="card state-card">
            <Loader2 size={36} className="spin empty-icon-accent" />
            <h2>Retrieving Ticket Details...</h2>
          </div>
        </div>
      </div>
    );
  }

  if (errorMsg && !ticket) {
    return (
      <div className="page-container">
        <div className="container narrow-container">
          <div className="card state-card">
            <AlertCircle size={36} className="text-danger" />
            <h2>Ticket Not Found</h2>
            <p>{errorMsg}</p>
            <div className="mt-16">
              <Link to="/submit" className="btn btn-primary">
                Submit a Complaint
              </Link>
            </div>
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
            <CheckCircle2 size={38} />
          </div>

          <span className="section-kicker">{t.savedPostgres || 'SAVED TO POSTGRESQL'}</span>
          <h1>{t.successTitle || 'Complaint Submitted Successfully'}</h1>
          <p className="success-subtitle">
            {(t.successSub || 'Your complaint has been recorded, translated, and routed to the assigned department. Save your ticket number below to track updates.').replace('the assigned department', ticket?.department || ticket?.queue || 'department')}
          </p>

          <div className="ticket-code-banner">
            <div>
              <span className="ticket-code-label">{t.uniqueTicketNo || 'UNIQUE TICKET NUMBER'}</span>
              <span className="ticket-code-value">{ticketCode}</span>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleCopyCode}
            >
              {copied ? <Check size={16} /> : <Copy size={16} />}
              {copied ? (t.copiedId || 'Copied!') : (t.copyId || 'Copy ID')}
            </button>
          </div>

          <div className="detail-grid">
            <div className="detail-item">
              <span className="detail-label">{t.origLang || 'Original Language'}</span>
              <span className="detail-value">
                {formatLanguageLabel(ticket?.language)}
              </span>
            </div>
            <div className="detail-item">
              <span className="detail-label">{t.category || 'Category'}</span>
              <span className="detail-value">{ticket?.category || 'General'}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">{t.priority || 'Priority'}</span>
              <PriorityBadge priority={ticket?.priority || 'medium'} />
            </div>
            <div className="detail-item">
              <span className="detail-label">{t.department || 'Department'}</span>
              <span className="detail-value">
                {ticket?.department || ticket?.queue || 'General'}
              </span>
            </div>
            <div className="detail-item">
              <span className="detail-label">{t.currentStatus || 'Current Status'}</span>
              <StatusBadge status={ticket?.status || 'open'} />
            </div>
            <div className="detail-item">
              <span className="detail-label">{t.createdAt || 'Created At'}</span>
              <span className="detail-value">
                {formatDateTime(ticket?.created_at)}
              </span>
            </div>
          </div>

          <div className="summary-stack">
            <div className="analysis-block">
              <span className="analysis-label">{t.origComplaint || 'ORIGINAL COMPLAINT'}</span>
              <p className="analysis-text regional-text">
                {ticket?.transcript || 'N/A'}
              </p>
            </div>

            <div className="analysis-block analysis-block-highlight">
              <span className="analysis-label">{t.englishSummary || 'ENGLISH SUMMARY'}</span>
              <p className="analysis-text">
                {ticket?.transcript_corrected ||
                  ticket?.english_translation ||
                  ticket?.summary ||
                  ticket?.transcript}
              </p>
            </div>
          </div>

          <div className="success-actions">
            <Link
              to={`/track?code=${encodeURIComponent(ticketCode)}`}
              className="btn btn-primary btn-lg"
            >
              <Search size={18} />
              {t.trackTicketBtn || 'Track Ticket'}
            </Link>

            <Link to="/submit" className="btn btn-accent btn-lg">
              <PlusCircle size={18} />
              {t.submitAnotherBtn || 'Submit Another Complaint'}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}