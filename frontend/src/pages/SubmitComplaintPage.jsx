import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  BrainCircuit,
  CheckCircle2,
  Eraser,
  Info,
  Languages,
  Loader2,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Sparkles,
  User,
} from 'lucide-react';
import {
  PriorityBadge,
  SentimentBadge,
} from '../components/Badges';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import {
  analyzeComplaint,
  createTicket,
  extractApiError,
} from '../services/api';
import { SUPPORTED_LANGUAGES } from '../utils/constants';

export default function SubmitComplaintPage() {
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [language, setLanguage] = useState('kn-IN');
  const [transcript, setTranscript] = useState('');

  const [analysis, setAnalysis] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const selectedLangObj =
    SUPPORTED_LANGUAGES.find((l) => l.code === language) ||
    SUPPORTED_LANGUAGES[0];

  const {
    isSupported,
    isRecording,
    interimTranscript,
    speechError,
    startRecording,
    stopRecording,
    retryRecording,
    clearSpeechError,
  } = useSpeechRecognition({
    language,
    onTranscriptChange: (updater) => {
      setTranscript((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        return next;
      });
      setAnalysis(null);
    },
  });

  const handleLanguageChange = (nextLang) => {
    setLanguage(nextLang);
    setAnalysis(null);
    setErrorMsg('');
    clearSpeechError();
  };

  const handleTranscriptEdit = (e) => {
    setTranscript(e.target.value);
    if (analysis) {
      setAnalysis(null);
    }
  };

  const handleClearTranscript = () => {
    if (isRecording) stopRecording();
    setTranscript('');
    setAnalysis(null);
    setErrorMsg('');
    clearSpeechError();
  };

  const handleSampleFill = (sampleText) => {
    if (isRecording) stopRecording();
    setTranscript(sampleText);
    setAnalysis(null);
    setErrorMsg('');
  };

  const handleAnalyze = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (isRecording) {
      stopRecording();
    }

    if (!name.trim()) {
      setErrorMsg('Please enter your name before analyzing the complaint.');
      return;
    }

    if (!transcript.trim()) {
      setErrorMsg(
        'Please record or type your complaint in Kannada or Hindi before analyzing.'
      );
      return;
    }

    setIsAnalyzing(true);
    try {
      const result = await analyzeComplaint({
        text: transcript.trim(),
        source_language: language,
      });
      setAnalysis(result);
    } catch (err) {
      setErrorMsg(
        extractApiError(
          err,
          'Could not translate or analyze your complaint. Your text has been preserved; please retry.'
        )
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSubmitTicket = async () => {
    if (!analysis) return;
    if (!name.trim()) {
      setErrorMsg('Please enter your name before submitting.');
      return;
    }

    setErrorMsg('');
    setIsSubmitting(true);
    try {
      const created = await createTicket({
        name: name.trim(),
        email: email.trim() || null,
        phone: phone.trim() || null,
        original_language: analysis.language,
        original_transcript: analysis.original_transcript,
        english_translation: analysis.english_translation,
        category: analysis.category,
        sentiment: analysis.sentiment,
        priority: analysis.priority,
        priority_reason: analysis.priority_reason,
        department: analysis.department,
      });

      navigate(`/ticket-success/${encodeURIComponent(created.ticket_code)}`, {
        state: { ticket: created },
      });
    } catch (err) {
      setErrorMsg(
        extractApiError(
          err,
          'Failed to create ticket in database. Please verify backend and PostgreSQL status.'
        )
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="page-container">
      <div className="container">
        <div className="page-header">
          <div>
            <span className="section-kicker">Voice-First Intake</span>
            <h1>Submit a Support Complaint</h1>
            <p className="page-subtitle">
              Choose Kannada or Hindi, speak using your microphone or type
              manually, review the English translation &amp; triage analysis, and
              confirm submission.
            </p>
          </div>
        </div>

        <div className="submit-grid">
          <form className="card form-card" onSubmit={handleAnalyze}>
            <div className="form-section">
              <h2 className="form-section-title">
                <User size={18} />
                1. Complainant &amp; Language
              </h2>

              <div className="form-row-3">
                <div className="field">
                  <label htmlFor="user-name">
                    Full Name <span className="required">*</span>
                  </label>
                  <input
                    id="user-name"
                    type="text"
                    className="input"
                    placeholder="e.g., Ananya Rao"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>

                <div className="field">
                  <label htmlFor="user-email">Email (Optional)</label>
                  <input
                    id="user-email"
                    type="email"
                    className="input"
                    placeholder="ananya@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>

                <div className="field">
                  <label htmlFor="user-phone">Phone (Optional)</label>
                  <input
                    id="user-phone"
                    type="tel"
                    className="input"
                    placeholder="+91 98765 43210"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>
              </div>

              <div className="field">
                <label>
                  Select Complaint Language <span className="required">*</span>
                </label>
                <div className="language-selector">
                  {SUPPORTED_LANGUAGES.map((lang) => {
                    const active = language === lang.code;
                    return (
                      <button
                        key={lang.code}
                        type="button"
                        onClick={() => handleLanguageChange(lang.code)}
                        className={`lang-option ${active ? 'lang-option-active' : ''}`}
                      >
                        <Languages size={18} />
                        <div>
                          <div className="lang-option-name">
                            {lang.name} ({lang.nativeName})
                          </div>
                          <div className="lang-option-code">
                            Speech API: {lang.code}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="form-divider" />

            <div className="form-section">
              <div className="voice-header">
                <h2 className="form-section-title">
                  <Mic size={18} />
                  2. Record Voice or Type Manually
                </h2>
                {isRecording && (
                  <span className="recording-indicator">
                    <span className="pulse-dot" />
                    Listening ({language})...
                  </span>
                )}
              </div>

              {!isSupported && (
                <div className="alert alert-info">
                  <Info size={18} />
                  <div>
                    <strong>Voice recognition unavailable in this browser.</strong>{' '}
                    Browser Web Speech API works best in Google Chrome or
                    Microsoft Edge. You can still type or paste your{' '}
                    {selectedLangObj.name} complaint manually below.
                  </div>
                </div>
              )}

              {speechError && (
                <div className="alert alert-warning">
                  <AlertCircle size={18} />
                  <div>
                    <strong>Microphone Notice:</strong> {speechError}
                  </div>
                </div>
              )}

              <div className="voice-controls">
                {!isRecording ? (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={startRecording}
                    disabled={!isSupported || isAnalyzing || isSubmitting}
                  >
                    <Mic size={18} />
                    Start Recording ({selectedLangObj.name})
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn btn-danger"
                    onClick={stopRecording}
                  >
                    <MicOff size={18} />
                    Stop Recording
                  </button>
                )}

                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={retryRecording}
                  disabled={!isSupported || isAnalyzing || isSubmitting}
                >
                  <RotateCcw size={16} />
                  Retry Recording
                </button>

                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={handleClearTranscript}
                  disabled={(!transcript && !interimTranscript) || isAnalyzing || isSubmitting}
                >
                  <Eraser size={16} />
                  Clear
                </button>
              </div>

              {interimTranscript && (
                <div className="interim-box">
                  <span className="interim-label">Live speech preview:</span>{' '}
                  {interimTranscript}
                </div>
              )}

              <div className="field">
                <label htmlFor="complaint-transcript">
                  Complaint Transcript ({selectedLangObj.name} &mdash; Editable / Manual Entry){' '}
                  <span className="required">*</span>
                </label>
                <textarea
                  id="complaint-transcript"
                  rows={5}
                  className="textarea regional-text"
                  placeholder={selectedLangObj.placeholder}
                  value={transcript}
                  onChange={handleTranscriptEdit}
                />
                <div className="field-hint-row">
                  <span>
                    You can freely edit the recognized transcript or type directly.
                  </span>
                  <span>{transcript.length} / 4000 chars</span>
                </div>
              </div>

              <div className="sample-prompts">
                <span className="sample-label">Quick {selectedLangObj.name} test phrases:</span>
                <div className="sample-buttons">
                  {selectedLangObj.samples.map((sample) => (
                    <button
                      key={sample.label}
                      type="button"
                      className="sample-chip"
                      onClick={() => handleSampleFill(sample.text)}
                    >
                      {sample.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {errorMsg && (
              <div className="alert alert-error">
                <AlertCircle size={18} />
                <div>{errorMsg}</div>
              </div>
            )}

            <div className="form-actions">
              <button
                type="submit"
                className="btn btn-accent btn-lg"
                disabled={isAnalyzing || isSubmitting}
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 size={18} className="spin" />
                    Translating &amp; Analyzing...
                  </>
                ) : (
                  <>
                    <BrainCircuit size={18} />
                    Analyze Complaint
                  </>
                )}
              </button>
            </div>
          </form>

          <aside className="analysis-column">
            <div className="card analysis-card">
              <div className="analysis-card-header">
                <div>
                  <span className="section-kicker">Step 3 &amp; 4</span>
                  <h2>Complaint Analysis Review</h2>
                </div>
                <span className="method-pill">Rule-Based NLP</span>
              </div>

              {!analysis && !isAnalyzing && (
                <div className="empty-analysis">
                  <Sparkles size={34} className="empty-icon" />
                  <h3>Waiting for Analysis</h3>
                  <p>
                    Enter your name and complaint in Kannada or Hindi, then click{' '}
                    <strong>Analyze Complaint</strong>. You will review the English
                    translation, category, sentiment, priority, and department
                    before creating a ticket.
                  </p>
                </div>
              )}

              {isAnalyzing && (
                <div className="empty-analysis">
                  <Loader2 size={34} className="spin empty-icon-accent" />
                  <h3>Processing Complaint...</h3>
                  <p>
                    Translating from {selectedLangObj.name} ({language}) to
                    English and evaluating priority rules.
                  </p>
                </div>
              )}

              {analysis && !isAnalyzing && (
                <div className="analysis-results">
                  <div className="analysis-block">
                    <span className="analysis-label">
                      Original Complaint ({analysis.language_name} &bull;{' '}
                      {analysis.language})
                    </span>
                    <p className="analysis-text regional-text">
                      {analysis.original_transcript}
                    </p>
                  </div>

                  <div className="analysis-block analysis-block-highlight">
                    <span className="analysis-label">English Translation</span>
                    <p className="analysis-text">{analysis.english_translation}</p>
                  </div>

                  <div className="analysis-grid">
                    <div className="metric-box">
                      <span className="metric-label">Category</span>
                      <span className="metric-value">{analysis.category}</span>
                    </div>
                    <div className="metric-box">
                      <span className="metric-label">Sentiment</span>
                      <SentimentBadge sentiment={analysis.sentiment} />
                    </div>
                    <div className="metric-box">
                      <span className="metric-label">Priority</span>
                      <PriorityBadge priority={analysis.priority} />
                    </div>
                    <div className="metric-box">
                      <span className="metric-label">Assigned Department</span>
                      <span className="metric-value">{analysis.department}</span>
                    </div>
                  </div>

                  <div className="reason-box">
                    <strong>Priority Explanation:</strong> {analysis.priority_reason}
                  </div>

                  <div className="confirm-notice">
                    <CheckCircle2 size={16} />
                    <span>
                      Please confirm the details above. No ticket has been created
                      yet.
                    </span>
                  </div>

                  <button
                    type="button"
                    className="btn btn-primary btn-lg btn-full"
                    onClick={handleSubmitTicket}
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 size={18} className="spin" />
                        Saving Ticket to PostgreSQL...
                      </>
                    ) : (
                      <>
                        <Send size={18} />
                        Confirm &amp; Submit Complaint
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
