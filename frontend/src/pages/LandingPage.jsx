import React from 'react';
import { Link } from 'react-router-dom';
import { Mic, Search, Sparkles, ArrowRight, Globe, Brain, CheckCircle, ShieldAlert } from 'lucide-react';
import { SUPPORTED_LANGUAGES, UI_TRANSLATIONS, formatCategoryLabel, formatPriorityLabel } from '../utils/constants';

export default function LandingPage({ uiLang = 'en' }) {
  const t = UI_TRANSLATIONS[uiLang] || UI_TRANSLATIONS.en;

  return (
    <div className="page-container">
      <section className="hero-section">
        <div className="container hero-container">
          <div className="hero-content">
            <div className="hero-badge">
              <Globe size={16} />
              <span>{t.heroBadge}</span>
            </div>

            <h1 className="hero-title">{t.heroTitle}</h1>
            <p className="hero-subtitle">{t.heroSubtitle}</p>

            <div className="hero-actions">
              <Link to="/submit" className="btn btn-primary btn-lg">
                <Mic size={20} />
                {t.navSubmit}
                <ArrowRight size={18} />
              </Link>
              <Link to="/track" className="btn btn-secondary btn-lg">
                <Search size={20} />
                {t.navTrack}
              </Link>
            </div>

            <div className="supported-langs-bar">
              {SUPPORTED_LANGUAGES.map((lang) => (
                <div key={lang.code} className="lang-pill">
                  <span className="lang-pill-name">{lang.name}</span>
                  <span className="lang-pill-code">{lang.shortCode}-IN &bull; {lang.nativeName}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="hero-visual">
            <div className="mock-card">
              <div className="mock-header">
                <span className="mock-dot red" />
                <span className="mock-dot yellow" />
                <span className="mock-dot green" />
              </div>
              <div className="mock-body">
                <div className="mock-badge">
                  <span>{t.category}</span>
                  <strong>{formatCategoryLabel('education', uiLang)}</strong>
                </div>
                <div className="mock-badge">
                  <span>{t.sentiment}</span>
                  <strong style={{ color: '#f59e0b' }}>Anxious</strong>
                </div>
                <div className="mock-badge">
                  <span>{t.priority}</span>
                  <strong style={{ color: '#ef4444' }}>{formatPriorityLabel('critical', uiLang)}</strong>
                </div>
                <div className="mock-badge">
                  <span>{t.department}</span>
                  <strong>{formatCategoryLabel('education', uiLang)} Dept.</strong>
                </div>
                <div className="mock-ticket-code">SVR-1001</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="steps-section">
        <div className="container">
          <div className="steps-grid">
            <div className="step-card">
              <div className="step-top">
                <span className="step-num">01</span>
                <Mic className="step-icon" size={24} />
              </div>
              <h3>{t.step1Title}</h3>
              <p>{t.step1Desc}</p>
            </div>

            <div className="step-card">
              <div className="step-top">
                <span className="step-num">02</span>
                <Globe className="step-icon" size={24} />
              </div>
              <h3>{t.step2Title}</h3>
              <p>{t.step2Desc}</p>
            </div>

            <div className="step-card">
              <div className="step-top">
                <span className="step-num">03</span>
                <Brain className="step-icon" size={24} />
              </div>
              <h3>{t.step3Title}</h3>
              <p>{t.step3Desc}</p>
            </div>

            <div className="step-card">
              <div className="step-top">
                <span className="step-num">04</span>
                <CheckCircle className="step-icon" size={24} />
              </div>
              <h3>{t.step4Title}</h3>
              <p>{t.step4Desc}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="features-section">
        <div className="container">
          <div className="features-grid">
            <div className="feature-card">
              <div className="feature-icon-wrap">
                <Mic size={24} />
              </div>
              <h3>{t.feat1Title}</h3>
              <p>{t.feat1Desc}</p>
            </div>

            <div className="feature-card">
              <div className="feature-icon-wrap">
                <Globe size={24} />
              </div>
              <h3>{t.feat2Title}</h3>
              <p>{t.feat2Desc}</p>
            </div>

            <div className="feature-card">
              <div className="feature-icon-wrap">
                <ShieldAlert size={24} />
              </div>
              <h3>{t.feat3Title}</h3>
              <p>{t.feat3Desc}</p>
            </div>

            <div className="feature-card">
              <div className="feature-icon-wrap">
                <Sparkles size={24} />
              </div>
              <h3>{t.feat4Title}</h3>
              <p>{t.feat4Desc}</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}