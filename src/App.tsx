import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { TopNav } from './components/TopNav';
import Home from './pages/Home';
import TeamBuilder from './pages/TeamBuilder';
import Presets from './pages/Presets';

export default function App() {
  return (
    <div className="min-h-screen bg-[#050a24] text-slate-100">
      <TopNav />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/team/:teamId" element={<TeamBuilder />} />
        <Route path="/presets" element={<Presets />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}
