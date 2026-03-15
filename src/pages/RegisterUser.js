// src/pages/RegisterPage.js
import React, { useState } from 'react';
import { getAuth, createUserWithEmailAndPassword } from 'firebase/auth';
import { ref, set } from 'firebase/database';
import { db } from '../firebase';
import { useNavigate } from 'react-router-dom';

function RegisterPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('user'); // default role
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const navigate = useNavigate();
  const auth = getAuth();

  const validatePassword = (password) => {
    const strongPasswordRegex =
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#^()])[A-Za-z\d@$!%*?&#^()]{8,}$/;
    return strongPasswordRegex.test(password);
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!email || !password) {
      setErrorMsg('❌ Please enter email and password');
      return;
    }

    if (!validatePassword(password)) {
      setErrorMsg(
        '❌ Password must include uppercase, lowercase, number, special character and be at least 8 characters'
      );
      return;
    }

    try {
      // 🔐 Create user with Firebase Auth
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // ✅ Prepare user data (no vendorId)
      const userData = {
        email: user.email,
        role: role,
      };

      // 🔗 Save user info in Firebase Realtime Database
      await set(ref(db, 'users/' + user.uid), userData);

      setSuccessMsg(`✅ Registered successfully as ${role}`);
      setEmail('');
      setPassword('');
      setRole('user');

      // ✅ Redirect based on role
      switch (role) {
        case 'admin':
          navigate('/dashboard');
          break;
        case 'manager':
          navigate('/manager');
          break;
        case 'user':
          navigate('/user-dashboard'); // ✅ fixed to user-dashboard
          break;
        case 'vendor':
          navigate('/vendor-dashboard'); // ✅ vendor goes here
          break;
        default:
          break;
      }
    } catch (error) {
      console.error('❌ Registration error:', error);
      setErrorMsg(error.message);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100">
      <div className="bg-white p-8 rounded-lg shadow-md w-full max-w-md">
        <h2 className="text-2xl font-bold mb-6 text-center text-blue-700">🔑 Register User</h2>

        <form onSubmit={handleRegister} className="space-y-4">
          <input
            type="email"
            placeholder="📧 Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-4 py-2 border rounded-md"
            required
          />

          <input
            type="password"
            placeholder="🔐 Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-4 py-2 border rounded-md"
            required
          />

          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="w-full px-4 py-2 border rounded-md"
          >
            <option value="admin">Admin</option>
            <option value="manager">Manager</option>
            <option value="user">User</option>
            <option value="vendor">Vendor</option> {/* ✅ Vendor role added */}
          </select>

          {errorMsg && <p className="text-red-600 text-sm">{errorMsg}</p>}
          {successMsg && <p className="text-green-600 text-sm">{successMsg}</p>}

          <button
            type="submit"
            className="w-full bg-blue-600 text-white py-2 rounded-md hover:bg-blue-700 font-semibold"
          >
            🚀 Register
          </button>
        </form>
      </div>
    </div>
  );
}

export default RegisterPage;
