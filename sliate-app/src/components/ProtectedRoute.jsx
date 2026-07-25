import React from 'react';
import { Navigate } from 'react-router-dom';
import Swal from 'sweetalert2';

// Meka thama murakaraya (Gatekeeper)
const ProtectedRoute = ({ children, allowedRoles }) => {
  // LocalStorage eken user ge data gannawa
  const userString = localStorage.getItem('user');
  const user = userString ? JSON.parse(userString) : null;

  // 1. User log wela nattam, Login page ekata yawanawa
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // 2. User ge role eka me page ekata galapenne nattam, Unauthorized page ekata hari Home ekata hari yawanawa
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    // Unauthorized access ekak nam apita eka pennanna puluwan. Danata home ekata yawamu.
    Swal.fire("Access Denied", "You do not have permission to view this page.", "error");
    return <Navigate to="/" replace />;
  }

  // 3. Okkoma hari nam, page eka (children) pennanawa
  return children;
};

export default ProtectedRoute;