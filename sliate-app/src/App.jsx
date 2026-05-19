import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Home from './pages/Home';
import Login from './pages/Login';
import HodDash from './pages/HodDash';
import LecturerDash from './pages/LecturerDash';
import AdminDash from './pages/AdminDash';       
import RegistrarDash from './pages/RegistrarDash'; 
import ProtectedRoute from './components/ProtectedRoute'; 

// ---- ALUTH PAGES DEKA IMPORT KIRIMA ----
import Vacancies from './pages/Vacancies'; 
import ApplicationForm from './pages/ApplicationForm';

function App() {
  return (
    <Router>
      <Routes>
        {/* Public Routes (Ona kenekta yanna puluwan) */}
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        
        {/* ---- ALUTH ROUTES DEKA METHANATA DANNA ---- */}
        <Route path="/vacancies" element={<Vacancies />} />
        <Route path="/apply" element={<ApplicationForm />} />

        {/* Protected Routes (Role eka anuwa yanna puluwan ewa) */}
        <Route 
          path="/hodDash" 
          element={
            <ProtectedRoute allowedRoles={['hod']}>
              <HodDash />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/lecturers" 
          element={
            <ProtectedRoute allowedRoles={['lecturer']}>
              <LecturerDash />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/adminDash" 
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminDash />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/registrarDash" 
          element={
            <ProtectedRoute allowedRoles={['registrar']}>
              <RegistrarDash />
            </ProtectedRoute>
          } 
        />
      </Routes>
    </Router>
  );
}

export default App;