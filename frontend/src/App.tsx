import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Login from './pages/Login';
import Register from './pages/Register';
import Platforms from './pages/Platforms';
import NewPost from './pages/NewPost';
import React from 'react';

// Guard for authenticated access
const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const token = localStorage.getItem('token');
  if (!token) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
};

export default function App() {
  return (
    <Router>
      <Routes>
        {/* Auth Routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        
        {/* Protected Dashboard Routes */}
        <Route path="/" element={<ProtectedRoute><Layout><Dashboard /></Layout></ProtectedRoute>} />
        <Route path="/platforms" element={<ProtectedRoute><Layout><Platforms /></Layout></ProtectedRoute>} />
        <Route path="/new-post" element={<ProtectedRoute><Layout><NewPost /></Layout></ProtectedRoute>} />
        
        {/* Fallback */}
        <Route path="*" element={<div className="flex items-center justify-center h-screen bg-slate-950 text-white">404 Not Found</div>} />
      </Routes>
    </Router>
  );
}
