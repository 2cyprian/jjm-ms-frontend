// src/App.jsx
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ToastProvider } from './utils/toast';
import { ConfirmationProvider } from './utils/confirmation';
import ProtectedRoute from './components/ProtectedRoute';
import LandingPage from './pages/LandingPage';
import Login from './pages/Login';
import Forbidden from './pages/Forbidden';
import CustomerUpload from './pages/CustomerUpload';
import StaffDashboard from './pages/staffDashboard';
import AdminSettings from './pages/AdminSettings';
import AdminInventory from './pages/AdminInventory';
import AdminDashboard from './pages/AdminDashboard';
import BranchManagement from './pages/BranchManagement';
import AdminLandManagement from './pages/AdminLandManagement';
import RentalManagement from './pages/RentalManagement';
import AdminServices from './pages/AdminServices';
import AdminExpenses from './pages/AdminExpenses';
import Orders from './pages/Orders';

function App() {
  return (
    <ToastProvider>
      <ConfirmationProvider>
        <BrowserRouter>
          <Routes>
          {/* Public routes */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/forbidden" element={<Forbidden />} />
          <Route path="/customer" element={<CustomerUpload />} />
          
          {/* Protected routes - require authentication */}
          <Route 
            path="/staff" 
            element={
              <ProtectedRoute>
                <StaffDashboard />
              </ProtectedRoute>
            } 
          />
          
          {/* Admin-only routes */}
          <Route 
            path="/dashboard" 
            element={
              <ProtectedRoute allowedRoles={['admin', 'owner']}>
                <AdminDashboard />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/admin" 
            element={
              <ProtectedRoute allowedRoles={['admin', 'owner']}>
                <AdminSettings />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/inventory" 
            element={
              <ProtectedRoute allowedRoles={['admin', 'owner']}>
                <AdminInventory />
              </ProtectedRoute>
            } 
          />
          
          <Route 
            path="/services" 
            element={
              <ProtectedRoute allowedRoles={['admin', 'owner']}>
                <AdminServices />
              </ProtectedRoute>
            } 
          />
          
          <Route 
            path="/expenses" 
            element={
              <ProtectedRoute allowedRoles={['admin', 'owner', 'staff']}>
                <AdminExpenses />
              </ProtectedRoute>
            } 
          />

          <Route
            path="/orders"
            element={
              <ProtectedRoute allowedRoles={['admin', 'owner', 'manager', 'staff']}>
                <Orders />
              </ProtectedRoute>
            }
          />
          
          {/* Manager/Admin routes */}
          <Route 
            path="/branches" 
            element={
              <ProtectedRoute allowedRoles={['admin', 'owner', 'manager']}>
                <BranchManagement />
              </ProtectedRoute>
            } 
          />
          
          {/* Land Management route */}
          <Route 
            path="/land" 
            element={
              <ProtectedRoute allowedRoles={['admin', 'owner']}>
                <AdminLandManagement />
              </ProtectedRoute>
            } 
          />

          {/* Rental Management route */}
          <Route
            path="/rentals"
            element={
              <ProtectedRoute allowedRoles={['admin', 'owner', 'manager', 'staff']}>
                <RentalManagement />
              </ProtectedRoute>
            }
          />
          </Routes>
        </BrowserRouter>
      </ConfirmationProvider>
    </ToastProvider>
  );
}

export default App;