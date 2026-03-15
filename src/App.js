// App.js
import React from 'react';
import RouteOptimization from './pages/RouteOptimization';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import AddProductPage from './pages/AddProductPage';
import AnalyticsPage from './pages/AnalyticsPage';
import Login from './pages/Login';
import KaggleDataPage from './pages/KaggleDataPage';
import RegisterPage from './pages/RegisterPage';
import ProtectedRoute from './components/ProtectedRoute';
import ProfitEstimation from './pages/ProfitEstimation';
import ReportsPage from "./pages/ReportsPage";
import UserDashboard from "./pages/UserDashboard";  
import VendorDashboard from "./pages/VendorDashboard";  
import Payment from "./pages/Payment"; // ✅ Correct import

function App() {
  return (
    <Router>
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<Login />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Payment Route (protected for users) */}
        <Route
          path="/payment"
          element={
            <ProtectedRoute allowedRoles={['user']}>
              <Payment />
            </ProtectedRoute>
          }
        />

        {/* Profit Estimation (Admin only) */}
        <Route
          path="/profit-estimation"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <ProfitEstimation />
            </ProtectedRoute>
          }
        />

        {/* Route Optimization (Admin + Manager) */}
        <Route
          path="/route-optimization"
          element={
            <ProtectedRoute allowedRoles={['admin','manager']}>
              <RouteOptimization />
            </ProtectedRoute>
          }
        />

        {/* Admin Dashboard & Features */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/add"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AddProductPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/analytics"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AnalyticsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/kaggle"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <KaggleDataPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/reports"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <ReportsPage />
            </ProtectedRoute>
          }
        />

        {/* Manager Dashboard */}
        <Route
          path="/manager"
          element={
            <ProtectedRoute allowedRoles={['manager']}>
              <Dashboard />
            </ProtectedRoute>
          }
        />

        {/* User Dashboard */}
        <Route
          path="/user"
          element={
            <ProtectedRoute allowedRoles={['user']}>
              <UserDashboard />
            </ProtectedRoute>
          }
        />

        {/* Vendor Dashboard */}
        <Route
          path="/vendor"
          element={
            <ProtectedRoute allowedRoles={['vendor']}>
              <VendorDashboard />
            </ProtectedRoute>
          }
        />

        {/* Redirect unknown routes */}
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </Router>
  );
}

export default App;
