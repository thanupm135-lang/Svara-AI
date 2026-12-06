import React, { useState } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import LandingPage from './pages/LandingPage';
import SubmitComplaintPage from './pages/SubmitComplaintPage';
import TrackTicketPage from './pages/TrackTicketPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import AdminTicketDetailPage from './pages/AdminTicketDetailPage';
import TicketSuccessPage from './pages/TicketSuccessPage';

export default function App() {
  const [uiLang, setUiLang] = useState('en');

  return (
    <BrowserRouter>
      <Navbar uiLang={uiLang} setUiLang={setUiLang} />
      <Routes>
        <Route path="/" element={<LandingPage uiLang={uiLang} />} />
        <Route path="/submit" element={<SubmitComplaintPage uiLang={uiLang} />} />
        <Route path="/track" element={<TrackTicketPage uiLang={uiLang} />} />
        <Route path="/admin" element={<AdminDashboardPage uiLang={uiLang} />} />
        
        {/* Match exact detail page route */}
        <Route path="/admin/tickets/:ticketCode" element={<AdminTicketDetailPage uiLang={uiLang} />} />
        
        <Route path="/ticket-success/:ticketId" element={<TicketSuccessPage uiLang={uiLang} />} />
        
        {/* Fallback Catch-All Route to prevent blank screens on unmatched URLs */}
        <Route path="*" element={<AdminDashboardPage uiLang={uiLang} />} />
      </Routes>
    </BrowserRouter>
  );
}