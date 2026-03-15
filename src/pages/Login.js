import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAuth, signInWithEmailAndPassword, sendPasswordResetEmail } from 'firebase/auth';
import { ref, get } from 'firebase/database';
import { db } from '../firebase'; // ✅ Your firebase DB import

function Login() {
  const navigate = useNavigate();
  const auth = getAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const validatePassword = (password) => {
    const strongPasswordRegex =
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#^()])[A-Za-z\d@$!%*?&#^()]{8,}$/;
    return strongPasswordRegex.test(password);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!email || !password) {
      setErrorMsg('❌ Please enter email and password');
      return;
    }

    if (!validatePassword(password)) {
      setErrorMsg(
        '❌ Please enter a strong password (uppercase, lowercase, number, special character)'
      );
      return;
    }

    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const uid = userCredential.user.uid;

      // 🔍 Fetch role from Firebase DB
      const roleRef = ref(db, `users/${uid}/role`);
      const snapshot = await get(roleRef);

      if (snapshot.exists()) {
        const role = snapshot.val();

        // ✅ Role-based redirect
        if (role === 'admin') {
          navigate('/dashboard'); // Admin page
        } else if (role === 'manager') {
          navigate('/manager'); // Manager page
        } else if (role === 'user') {
          navigate('/user'); // User page
        } else if (role === 'vendor') {
          navigate('/vendor'); // Vendor page
        } else {
          alert(`❌ Unknown role "${role}". Contact admin.`);
        }
      } else {
        alert('⚠️ No role assigned. Please contact admin.');
      }
    } catch (error) {
      console.error('❌ Login error:', error);
      setErrorMsg(`Login Failed: ${error.message}`);
    }
  };

  // ✅ Forgot Password handler
  const handleForgotPassword = async () => {
    if (!email) {
      setErrorMsg('⚠️ Please enter your email first');
      return;
    }
    try {
      await sendPasswordResetEmail(auth, email);
      setSuccessMsg('📩 Password reset email sent. Check your inbox!');
      setErrorMsg('');
    } catch (error) {
      console.error('❌ Password reset error:', error);
      setErrorMsg(`Failed to send reset email: ${error.message}`);
    }
  };

  return (
    <div
      className="relative min-h-screen flex items-center justify-center bg-cover bg-center"
      style={{
        backgroundImage: "url('/images/smart-supply-chain-image.jpg')", // ✅ your image
      }}
    >
      {/* Overlay to darken background */}
      <div className="absolute inset-0 bg-black bg-opacity-50"></div>

      {/* Login card */}
      <div className="relative bg-white p-8 rounded-lg shadow-xl w-full max-w-md z-10">
        <h2 className="text-3xl font-bold text-center text-blue-700 mb-4">
          🚚 𝗦𝗛𝗜𝗣𝗔𝗟𝗜'𝘀 𝗦𝗠𝗔𝗥𝗧 𝗦𝗨𝗣𝗣𝗟𝗬 𝗖𝗛𝗔𝗜𝗡
        </h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="email"
            placeholder="📧 Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-md"
            required
          />
          <input
            type={showPassword ? 'text' : 'password'}
            placeholder="🔐 Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-md"
            required
          />
          <label className="text-sm text-gray-600">
            <input
              type="checkbox"
              checked={showPassword}
              onChange={() => setShowPassword(!showPassword)}
              className="mr-2"
            />
            Show Password
          </label>

          {/* Forgot Password */}
          <p
            onClick={handleForgotPassword}
            className="text-blue-600 text-sm cursor-pointer hover:underline"
          >
            ❓ Forgot Password?
          </p>

          {errorMsg && <p className="text-red-600 text-sm">{errorMsg}</p>}
          {successMsg && <p className="text-green-600 text-sm">{successMsg}</p>}

          <button
            type="submit"
            className="w-full bg-blue-600 text-white font-semibold py-2 rounded-md hover:bg-blue-700"
          >
            🚀 LOGIN
          </button>
        </form>
      </div>
    </div>
  );
}

export default Login;
