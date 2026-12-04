import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BrainCircuit,
  CheckCircle2,
  Languages,
  Mic,
  Search,
  Send,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';

export default function LandingPage() {
  const steps = [
    {
      num: '01',
      title: 'Speak or Type Naturally',
      desc: 'Select Kannada (kn-IN) or Hindi (hi-IN) and speak using the browser microphone or type manually.',
      icon: Mic,
    },
    {
      num: '02',
      title: 'Review & Translate',
      desc: 'Edit your recognized transcript freely, then translate it accurately into English via deep-translator.',
      icon: Languages,
    },
    {
      num: '03',
      title: 'Explainable Rule-Based Triage',
      desc: 'Transparent NLP detects category, sentiment, context-aware priority, urgency reason, and department.',
      icon: BrainCircuit,
    },
    {
      num: '04',
      title: 'Submit & Track Live',
      desc: 'Confirm your reviewed ticket to receive a unique SVR-XXXX code and track every status update.',
      icon: CheckCircle2,
    },
  ];

  const features = [
    {
      icon: Mic,
      title: 'Voice-First Accessibility',
      desc: 'Built on Browser Web Speech API for Kannada (kn-IN) and Hindi (hi-IN), with seamless manual typing fallback for any browser.',
    },
    {
      icon: Languages,
      title: 'Bilingual Preservation',
      desc: 'Stores both your exact regional-language transcript and its English translation side by side for complete clarity.',
    },
    {
      icon: ShieldAlert,
      title: 'Context-Aware Urgency',
      desc: 'Detects deadlines, consequences, and emotional cues to surface Critical and High-priority complaints with clear explanations.',
    },
    {
      icon: Sparkles,
      title: 'Instant Department Routing',
      desc: 'Routes issues directly to Examination, Accounts, Technical Support, Scholarship, Transport, or General Administration.',
    },
  ];

  return (
    <div className="landing-page">
      <section className="hero-section">
        <div className="container hero-grid">
          <div className="hero-content">
            <div className="hero-badge">
              <Languages size={15} />
              <span>Supporting Kannada (kn-IN) &amp; Hindi (hi-IN)</span>
            </div>
            <h1 className="hero-title">
              Your Voice. Your Language. Your Solution.
            </h1>
            <p className="hero-subtitle">
              SVARA-AI is an accessible, voice-first multilingual complaint
              management platform. Speak or write your grievance in Kannada or
              Hindi—we translate it into English, explain urgency and sentiment,
              and route it to the right resolution department.
            </p>

            <div className="hero-actions">
              <Link to="/submit" className="btn btn-accent btn-lg">
                <Mic size={18} />
                Submit Complaint
                <ArrowRight size={17} />
              </Link>
              <Link to="/track" className="btn btn-outline-light btn-lg">
                <Search size={18} />
                Track Complaint
              </Link>
            </div>

            <div className="hero-languages">
              <div className="lang-chip">
                <strong>Kannada</strong>
                <span>kn-IN &bull; ಕನ್ನಡ</span>
              </div>
              <div className="lang-chip">
                <strong>Hindi</strong>
                <span>hi-IN &bull; हिन्दी</span>
              </div>
            </div>
          </div>

          <div className="hero-preview-card">
            <div className="preview-header">
              <span className="preview-dot preview-dot-red" />
              <span className="preview-dot preview-dot-amber" />
              <span className="preview-dot preview-dot-green" />
              <span className="preview-title">Live Triage Pipeline Preview</span>
            </div>

            <div className="preview-body">
              <div className="preview-block">
                <span className="preview-label">Regional Input (Kannada &bull; kn-IN)</span>
                <p className="preview-regional">
                  &ldquo;ನನ್ನ ಪರೀಕ್ಷೆ ನಾಳೆ ಇದೆ ಆದರೆ ನನಗೆ ಇನ್ನೂ ಹಾಲ್ ಟಿಕೆಟ್ ಸಿಕ್ಕಿಲ್ಲ.&rdquo;
                </p>
              </div>

              <div className="preview-block">
                <span className="preview-label">English Translation</span>
                <p className="preview-english">
                  &ldquo;My examination is tomorrow, yet I still haven&apos;t received my hall ticket.&rdquo;
                </p>
              </div>

              <div className="preview-metrics">
                <div>
                  <span className="preview-metric-key">Category</span>
                  <span className="preview-metric-val">Examination</span>
                </div>
                <div>
                  <span className="preview-metric-key">Sentiment</span>
                  <span className="badge badge-amber">Anxious</span>
                </div>
                <div>
                  <span className="preview-metric-key">Priority</span>
                  <span className="badge badge-critical">Critical</span>
                </div>
                <div>
                  <span className="preview-metric-key">Department</span>
                  <span className="preview-metric-val">Examination Dept.</span>
                </div>
              </div>

              <div className="preview-reason">
                <strong>Priority Reason:</strong> The examination is imminent
                (tomorrow) and the hall ticket/admit card is unavailable.
              </div>

              <div className="preview-footer">
                <span>Ticket ID Generated</span>
                <span className="ticket-code-pill">SVR-1001</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-header">
            <span className="section-kicker">Workflow</span>
            <h2>How SVARA-AI Works</h2>
            <p>
              From regional voice input to structured, auditable resolution in four
              transparent steps.
            </p>
          </div>

          <div className="steps-grid">
            {steps.map((step) => {
              const Icon = step.icon;
              return (
                <div key={step.num} className="card step-card">
                  <div className="step-top">
                    <span className="step-num">{step.num}</span>
                    <span className="icon-box">
                      <Icon size={20} />
                    </span>
                  </div>
                  <h3>{step.title}</h3>
                  <p>{step.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section section-muted">
        <div className="container">
          <div className="section-header">
            <span className="section-kicker">Capabilities</span>
            <h2>Designed for Clarity, Speed &amp; Accessibility</h2>
            <p>
              Built without black-box claims—every translation, rule-based score,
              and status transition is reviewable and backed by PostgreSQL.
            </p>
          </div>

          <div className="features-grid">
            {features.map((feat) => {
              const Icon = feat.icon;
              return (
                <div key={feat.title} className="card feature-card">
                  <div className="icon-box icon-box-navy">
                    <Icon size={22} />
                  </div>
                  <h3>{feat.title}</h3>
                  <p>{feat.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section cta-banner-section">
        <div className="container">
          <div className="cta-banner">
            <div>
              <h2>Ready to report an issue in Kannada or Hindi?</h2>
              <p>
                Speak or type your complaint, review the AI triage analysis, and
                receive an instant ticket number.
              </p>
            </div>
            <div className="cta-banner-actions">
              <Link to="/submit" className="btn btn-accent btn-lg">
                <Send size={18} />
                Submit Complaint
              </Link>
              <Link to="/admin" className="btn btn-outline-light btn-lg">
                Open Admin View
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
