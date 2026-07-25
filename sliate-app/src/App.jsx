import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Home from './pages/Home';
import Login from './pages/Login';
import HodDash from './pages/HodDash';
import LecturerDash from './pages/LecturerDash';
import AdminDash from './pages/AdminDash';       
import RegistrarDash from './pages/RegistrarDash'; 
import ProtectedRoute from './components/ProtectedRoute'; 
import Vacancies from './pages/Vacancies'; 
import ApplicationForm from './pages/ApplicationForm';

// --- ALUTHIN: ChatWidget eka import kirima ---
import ChatWidget from './components/ChatWidget'; 

function App() {
  return (
    <Router>
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        
        <Route path="/vacancies" element={<Vacancies />} />
        <Route path="/apply" element={<ApplicationForm />} />

        {/* Protected Routes */}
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

      {/* --- ALUTHIN: ChatWidget eka Routes walin pallaha danna --- */}
      {/* Mehema dammama hama page ekema bottom-right wala eka penawa */}
      <ChatWidget />
      
    </Router>
  );
}

export default App;