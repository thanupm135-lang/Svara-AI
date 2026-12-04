import { Link } from 'react-router-dom';
import { AudioLines } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-inner">
        <div className="footer-brand">
          <div className="footer-logo">
            <AudioLines size={18} />
            <span>SVARA-AI</span>
          </div>
          <p className="footer-desc">
            Voice-first multilingual complaint intake and departmental routing
            platform supporting Kannada (kn-IN) and Hindi (hi-IN).
          </p>
        </div>

        <div className="footer-links">
          <div>
            <h4>Platform</h4>
            <ul>
              <li>
                <Link to="/submit">Submit Complaint</Link>
              </li>
              <li>
                <Link to="/track">Track Ticket</Link>
              </li>
              <li>
                <Link to="/admin">Admin Dashboard (Prototype)</Link>
              </li>
            </ul>
          </div>
          <div>
            <h4>Architecture</h4>
            <ul>
              <li>Browser Web Speech API (kn-IN / hi-IN)</li>
              <li>GoogleTranslator via deep-translator</li>
              <li>Explainable Rule-Based NLP &amp; PostgreSQL</li>
            </ul>
          </div>
        </div>
      </div>
      <div className="footer-bottom">
        <div className="container footer-bottom-inner">
          <span>SVARA-AI Hackathon MVP</span>
          <span>Languages: Kannada (kn-IN) &amp; Hindi (hi-IN) only</span>
        </div>
      </div>
    </footer>
  );
}
