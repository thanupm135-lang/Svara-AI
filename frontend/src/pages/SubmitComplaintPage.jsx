import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Mic,
  Square,
  RotateCcw,
  Trash2,
  Send,
  Loader2,
  AlertCircle,
  User,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import {
  SUPPORTED_LANGUAGES,
  UI_TRANSLATIONS,
  formatCategoryLabel,
  formatPriorityLabel,
} from '../utils/constants';
import { analyzeComplaint, createTicket, extractApiError } from '../services/api';
import { PriorityBadge } from '../components/Badges';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';

const MAX_CHARS = 4000;

export default function SubmitComplaintPage({ uiLang = 'en' }) {
  const t = UI_TRANSLATIONS[uiLang] || UI_TRANSLATIONS.en;
  const navigate = useNavigate();

  const [citizenName, setCitizenName] = useState('');
  const [citizenEmail, setCitizenEmail] = useState('');
  const [citizenPhone, setCitizenPhone] = useState('');
  const [selectedLangCode, setSelectedLangCode] = useState('kn-IN');
  const [transcript, setTranscript] = useState('');

  const [analysis, setAnalysis] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');

  const selectedLangObj =
    SUPPORTED_LANGUAGES.find((l) => l.code === selectedLangCode) || SUPPORTED_LANGUAGES[0];

  const {
    isSupported: voiceSupported,
    isRecording,
    interimTranscript,
    speechError,
    startRecording,
    stopRecording,
    retryRecording,
    clearSpeechError,
  } = useSpeechRecognition({ language: selectedLangCode, onTranscriptChange: setTranscript });

  const handleAnalyze = async () => {
    const text = transcript.trim();
    if (!text || analyzing) return;

    setAnalyzing(true);
    setAnalysisError('');
    setCreateError('');
    setAnalysis(null);

    try {
      const data = await analyzeComplaint({
        text,
        language: selectedLangCode,
        source_language: selectedLangCode,
      });
      setAnalysis(data);
    } catch (err) {
      setAnalysisError(
        extractApiError(
          err,
          'Could not reach the triage API at http://127.0.0.1:8001. Is the backend running?'
        )
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const handleCreateTicket = async () => {
    if (!analysis || creating) return;

    if (!citizenName.trim()) {
      setCreateError('Please enter the complainant name before creating the ticket.');
      return;
    }

    setCreating(true);
    setCreateError('');

    try {
      const ticket = await createTicket({
        citizen_name: citizenName.trim(),
        citizen_phone: citizenPhone.trim() || '0000000000',
        email: citizenEmail.trim() || null,
        transcript,
        english_translation: analysis.english_translation,
        language: selectedLangCode,
        category: analysis.category,
        priority: analysis.priority,
        urgency: analysis.urgency,
        queue: analysis.queue,
        department: analysis.department,
      });

      navigate(`/ticket-success/${ticket.ticket_code || ticket.id}`, { state: { ticket } });
    } catch (err) {
      setCreateError(extractApiError(err, 'Ticket could not be created.'));
    } finally {
      setCreating(false);
    }
  };

  const resetAnalysis = () => {
    setAnalysis(null);
    setAnalysisError('');
    setCreateError('');
  };

  return (
    <div className="page-container">
      <div className="container narrow-container">
        <div className="page-header">
          <span className="section-kicker">{t.voiceKicker}</span>
          <h1>{t.submitHeaderTitle}</h1>
          <p className="page-subtitle">{t.submitHeaderSub}</p>
        </div>

        <div className="card mb-20">
          <h2 className="form-section-title">
            <User size={20} className="step-icon" />
            {t.sec1Title}
          </h2>

          <div className="form-row-3">
            <div className="field">
              <label>{t.fullName} *</label>
              <input
                type="text"
                className="input"
                placeholder="e.g., Ananya Rao"
                value={citizenName}
                onChange={(e) => setCitizenName(e.target.value)}
              />
            </div>
            <div className="field">
              <label>{t.emailOptional}</label>
              <input
                type="email"
                className="input"
                placeholder="you@example.com"
                value={citizenEmail}
                onChange={(e) => setCitizenEmail(e.target.value)}
              />
            </div>
            <div className="field">
              <label>{t.phoneOptional}</label>
              <input
                type="tel"
                className="input"
                placeholder="+91 98xxxxxxxx"
                value={citizenPhone}
                onChange={(e) => setCitizenPhone(e.target.value)}
              />
            </div>
          </div>

          <div className="field">
            <label>{t.selectLang}</label>
            <select
              className="input"
              value={selectedLangCode}
              onChange={(e) => {
                setSelectedLangCode(e.target.value);
                resetAnalysis();
              }}
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.name} ({lang.nativeName})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="card mb-20">
          <h2 className="form-section-title">
            <Mic size={20} className="step-icon" />
            {t.sec2Title}
          </h2>

          <div className="voice-controls">
            {!isRecording ? (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  clearSpeechError();
                  startRecording();
                }}
              >
                <Mic size={18} />
                {t.startRec} ({selectedLangObj.name})
              </button>
            ) : (
              <button type="button" className="btn btn-danger" onClick={stopRecording}>
                <Square size={18} />
                {t.stopRec}
              </button>
            )}

            <button type="button" className="btn btn-secondary" onClick={retryRecording}>
              <RotateCcw size={18} />
              {t.retryRec}
            </button>

            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                stopRecording();
                setTranscript('');
                resetAnalysis();
              }}
            >
              <Trash2 size={18} />
              {t.clearBtn}
            </button>
          </div>

          {isRecording && (
            <p className="voice-live">
              <span className="voice-dot" /> Listening… {interimTranscript || 'speak now'}
            </p>
          )}

          {!voiceSupported && (
            <p className="voice-hint">
              Voice input needs Chrome or Edge. You can type the complaint below.
            </p>
          )}

          {speechError && (
            <div className="alert-error">
              <AlertCircle size={18} />
              <span>{speechError}</span>
            </div>
          )}

          <div className="field">
            <label>
              {t.transcriptLabel} ({selectedLangObj.name}) *
            </label>
            <textarea
              className="textarea"
              maxLength={MAX_CHARS}
              placeholder={selectedLangObj.placeholder}
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
            />
            <div className="field-hint-row">
              <span>{t.editableHint}</span>
              <span>
                {transcript.length} / {MAX_CHARS} chars
              </span>
            </div>
          </div>

          <div className="sample-prompts">
            <span className="sample-label">
              {t.quickPhrases} {selectedLangObj.name}:
            </span>
            <div className="sample-buttons">
              {selectedLangObj.samples.map((s, idx) => (
                <button
                  key={idx}
                  type="button"
                  className="sample-chip"
                  onClick={() => {
                    setTranscript(s.text);
                    resetAnalysis();
                  }}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div className="form-actions">
            <button
              type="button"
              className="btn btn-primary btn-lg btn-full"
              disabled={analyzing || !transcript.trim()}
              onClick={handleAnalyze}
            >
              {analyzing ? (
                <>
                  <Loader2 size={18} className="spin" />
                  {t.analyzingBtn}
                </>
              ) : (
                <>
                  <Send size={18} />
                  {t.analyzeBtn}
                </>
              )}
            </button>
          </div>
        </div>

        <div className="card">
          <div className="analysis-card-header">
            <div>
              <span className="section-kicker">Step 3 &amp; 4</span>
              <h2>{t.sec3Title}</h2>
            </div>
            <span className="method-pill">
              {analysis?.translated_by && analysis.translated_by !== 'none'
                ? `translated via ${analysis.translated_by}`
                : t.ruleBasedPill}
            </span>
          </div>

          {analysisError && (
            <div className="alert-error">
              <AlertCircle size={18} />
              <span>{analysisError}</span>
            </div>
          )}

          {analyzing && (
            <div className="empty-analysis">
              <Loader2 size={36} className="spin empty-icon" />
              <h3>{t.analyzingBtn}</h3>
              <p>Translating your complaint and routing it to the right department…</p>
            </div>
          )}

          {!analyzing && !analysis && !analysisError && (
            <div className="empty-analysis">
              <Sparkles size={36} className="empty-icon" />
              <h3>{t.waitingTitle}</h3>
              <p>{t.waitingDesc}</p>
            </div>
          )}

          {!analyzing && analysis && (
            <div className="analysis-result">
              <div className="review-block">
                <span className="review-label">English translation</span>
                <p className="review-translation">
                  {analysis.english_translation || '—'}
                </p>
              </div>

              <div className="detail-grid mt-16">
                <div className="detail-item">
                  <span className="detail-label">{t.category}</span>
                  <span className="detail-value">
                    {formatCategoryLabel(analysis.category, uiLang)}
                  </span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">{t.sentiment}</span>
                  <span className="detail-value">{analysis.sentiment}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">{t.priority}</span>
                  <span className="detail-value">
                    <PriorityBadge
                      priority={analysis.priority}
                      label={formatPriorityLabel(analysis.priority, uiLang)}
                      lang={uiLang}
                    />
                  </span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Urgency</span>
                  <span className="detail-value">{analysis.urgency} / 4</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">{t.department}</span>
                  <span className="detail-value">{analysis.department}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Queue</span>
                  <span className="detail-value">{analysis.queue}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Confidence</span>
                  <span className="detail-value">
                    {Math.round((analysis.confidence ?? 0) * 100)}%
                  </span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Review flag</span>
                  <span className="detail-value">
                    {analysis.needs_human_review ? 'Needs human review' : 'Auto-accepted'}
                  </span>
                </div>
              </div>

              {analysis.priority_reason && (
                <p className="review-reason">{analysis.priority_reason}</p>
              )}

              {createError && (
                <div className="alert-error">
                  <AlertCircle size={18} />
                  <span>{createError}</span>
                </div>
              )}

              <div className="review-actions">
                <button
                  type="button"
                  className="btn btn-primary btn-lg"
                  onClick={handleCreateTicket}
                  disabled={creating}
                >
                  {creating ? (
                    <>
                      <Loader2 size={18} className="spin" />
                      Creating ticket…
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={18} />
                      Confirm &amp; create ticket
                    </>
                  )}
                </button>
                <button type="button" className="btn btn-secondary" onClick={handleAnalyze}>
                  Re-analyze
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
