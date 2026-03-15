import React, { useState } from 'react';
import registerUser from './RegisterUser';
// Adjust path if needed

export default function RegisterPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');

  const handleSuccess = (role) => {
    setMessage(`✅ Registered successfully as ${role}`);
  };

  const handleError = (error) => {
    setMessage(`❌ Error: ${error}`);
  };

  return (
    <div className="p-6 bg-gray-100 min-h-screen flex flex-col items-center justify-center">
      <h2 className="text-2xl font-bold mb-4">🔐 Register a User</h2>

      <input
        type="email"
        placeholder="Enter email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="mb-2 px-4 py-2 border border-gray-300 rounded w-80"
      />

      <input
        type="password"
        placeholder="Enter password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        className="mb-4 px-4 py-2 border border-gray-300 rounded w-80"
      />

      {/* ✅ Role-Based Buttons */}
      <div className="flex gap-4 mb-4">
        <button
          onClick={() => registerUser(email, password, 'admin', handleSuccess, handleError)}
          className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700"
        >
          Register as Admin
        </button>
        <button
          onClick={() => registerUser(email, password, 'manager', handleSuccess, handleError)}
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
        >
          Register as Manager
        </button>
        <button
          onClick={() => registerUser(email, password, 'user', handleSuccess, handleError)}
          className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700"
        >
          Register as User
        </button>
      </div>

      {/* ✅ Success/Error Message */}
      {message && <p className="text-center text-sm">{message}</p>}
    </div>
  );
}
