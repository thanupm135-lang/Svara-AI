import React, { useState } from 'react';
import {
  Search,
  Ticket,
  Loader2,
  AlertCircle,
  Clock,
} from 'lucide-react';
import { getTicketByCode, extractApiError } from '../services/api';
import { PriorityBadge, StatusBadge } from '../components/Badges';
import {
  UI_TRANSLATIONS,
  formatDateTime,
  formatCategoryLabel,
  formatLanguageLabel,
} from '../utils/constants';

export default function TrackTicketPage({ uiLang = 'en' }) {
  const t = UI_TRANSLATIONS[uiLang] || UI_TRANSLATIONS.en;
  const [ticketIdInput, setTicketIdInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [ticketData, setTicketData] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSearch = async (e) => {
    e.preventDefault();
    const cleanId = ticketIdInput.trim();
    if (!cleanId) return;

    setLoading(true);
    setErrorMsg('');
    setTicketData(null);

    try {
      const data = await getTicketByCode(cleanId);
      setTicketData(data);
    } catch (err) {
      setErrorMsg(
        extractApiError(err, `Ticket "${cleanId}" not found. Please verify the code.`)
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-container">
      <div className="container narrow-container">
        <div className="page-header">
          <span className="section-kicker">{t.citizenKicker}</span>
          <h1>{t.navTrack}</h1>
          <p className="page-subtitle">{t.trackSubtitle}</p>
        </div>

        {/* Search Bar */}
        <div className="card mb-20">
          <form onSubmit={handleSearch} className="search-bar-row">
            <div className="search-input-wrap">
              <Search size={18} className="search-icon" />
              <input
                type="text"
                className="input input-with-icon"
                placeholder={t.trackInputPlaceholder || 'Enter Ticket ID (e.g., TKT-1006)...'}
                value={ticketIdInput}
                onChange={(e) => setTicketIdInput(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={loading || !ticketIdInput.trim()}>
              {loading ? <Loader2 size={18} className="spin" /> : <Search size={18} />}
              {t.trackSearchBtn}
            </button>
          </form>
        </div>

        {/* Error Alert */}
        {errorMsg && (
          <div className="alert alert-error mb-20">
            <AlertCircle size={20} />
            <div>{errorMsg}</div>
          </div>
        )}

        {/* Ticket Details & Timeline Result */}
        {ticketData ? (
          <div className="card">
            <div className="ticket-top-bar mb-20">
              <div>
                <span className="ticket-code-pill">{ticketData.ticket_code || ticketData.id}</span>
                <h2 className="ticket-heading">{formatCategoryLabel(ticketData.category, uiLang)}</h2>
              </div>
              <div className="ticket-badges-row">
                <PriorityBadge priority={ticketData.priority || 'medium'} lang={uiLang} />
                <StatusBadge status={ticketData.status || 'open'} lang={uiLang} />
              </div>
            </div>

            <div className="summary-stack mb-20">
              <div className="detail-item">
                <span className="detail-label">Complaint Description</span>
                <div className="detail-value">
                  {ticketData.transcript_corrected || ticketData.english_translation || ticketData.transcript}
                </div>
              </div>
            </div>

            <div className="detail-grid mb-20">
              <div className="detail-item">
                <span className="detail-label">Citizen</span>
                <div className="detail-value">{ticketData.citizen_name || ticketData.user_name || 'Anonymous'}</div>
              </div>
              <div className="detail-item">
                <span className="detail-label">Language</span>
                <div className="detail-value">{formatLanguageLabel(ticketData.language)}</div>
              </div>
              <div className="detail-item">
                <span className="detail-label">Department</span>
                <div className="detail-value">{ticketData.department || ticketData.queue || 'General Administration'}</div>
              </div>
              <div className="detail-item">
                <span className="detail-label">Date Submitted</span>
                <div className="detail-value">{formatDateTime(ticketData.created_at, uiLang)}</div>
              </div>
            </div>

            {/* Audit History Timeline */}
            <div className="timeline-header">
              <Clock size={18} />
              <h3>Audit History</h3>
            </div>
            <div className="timeline">
              {(ticketData.history || [
                {
                  status: ticketData.status || 'open',
                  remarks: 'Ticket created and assigned to triage queue.',
                  timestamp: ticketData.created_at,
                  actor: 'System',
                },
              ]).map((event, idx) => (
                <div key={idx} className="timeline-item">
                  <div className="timeline-dot" />
                  <div className="timeline-content">
                    <div className="timeline-top">
                      <StatusBadge status={event.status || event.new_status || 'open'} lang={uiLang} />
                      <span className="timeline-date">{formatDateTime(event.timestamp, uiLang)}</span>
                    </div>
                    <p className="timeline-remarks">{event.remarks || `Status updated to ${event.status}`}</p>
                    <span className="timeline-actor">Updated by: {event.actor || 'System'}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : !errorMsg && (
          <div className="card">
            <div className="empty-analysis">
              <Ticket size={40} className="empty-icon" />
              <h3>{t.searchYourTicketTitle}</h3>
              <p>{t.searchYourTicketDesc}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}