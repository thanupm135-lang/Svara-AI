import { Navigate, Route, Routes } from 'react-router-dom';
import Footer from './components/Footer';
import Navbar from './components/Navbar';
import AdminDashboardPage from './pages/AdminDashboardPage';
import AdminTicketDetailPage from './pages/AdminTicketDetailPage';
import LandingPage from './pages/LandingPage';
import SubmitComplaintPage from './pages/SubmitComplaintPage';
import TicketSuccessPage from './pages/TicketSuccessPage';
import TrackTicketPage from './pages/TrackTicketPage';

export default function App() {
  return (
    <div className="app-shell">
      <Navbar />
      <main className="app-main">
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/submit" element={<SubmitComplaintPage />} />
          <Route path="/ticket-success/:ticketCode" element={<TicketSuccessPage />} />
          <Route path="/track" element={<TrackTicketPage />} />
          <Route path="/admin" element={<AdminDashboardPage />} />
          <Route path="/admin/tickets/:ticketCode" element={<AdminTicketDetailPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}
