// src/components/ProtectedRoute.js
import React, { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { getAuth, onAuthStateChanged } from "firebase/auth";
import { ref, get } from "firebase/database";
import { db } from "../firebase";

const ProtectedRoute = ({ children, allowedRoles }) => {
  const auth = getAuth();
  const [isAllowed, setIsAllowed] = useState(null); // null = loading, true/false = access
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (!currentUser) {
        console.warn("⚠️ No user logged in");
        setIsAllowed(false);
        setLoading(false);
        return;
      }

      try {
        const roleRef = ref(db, `users/${currentUser.uid}/role`);
        const snapshot = await get(roleRef);

        if (snapshot.exists()) {
          const role = snapshot.val()?.toLowerCase(); // normalize
          console.log("🔥 User role from DB:", role, "| Allowed roles:", allowedRoles);

          setIsAllowed(
            allowedRoles.map((r) => r.toLowerCase()).includes(role)
          );
        } else {
          console.warn("❌ No role found in DB for user:", currentUser.uid);
          setIsAllowed(false);
        }
      } catch (err) {
        console.error("❌ Role fetch error:", err);
        setIsAllowed(false);
      }

      setLoading(false);
    });

    return () => unsubscribe();
  }, [auth, allowedRoles]);

  // Show loading screen
  if (loading) return <p className="text-center mt-20">⏳ Loading...</p>;

  // If not allowed, show Access Denied (for debugging instead of redirect)
  if (isAllowed === false) {
    return (
      <p className="text-center mt-20 text-red-500">
        🚫 Access Denied (Role mismatch or missing)
      </p>
    );
    // 👉 Later you can replace with: return <Navigate to="/" replace />;
  }

  // Otherwise, allow access
  return children;
};

export default ProtectedRoute;
