import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import DisplayPage from './pages/DisplayPage';
import OperatorPage from './pages/OperatorPage';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/operator" element={<OperatorPage />} />
        <Route path="/display" element={<DisplayPage />} />
        <Route path="/" element={<Navigate to="/operator" replace />} />
        <Route path="*" element={<Navigate to="/operator" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
