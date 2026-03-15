// src/pages/VendorDashboard.js
import React, { useEffect, useState } from "react";
import { ref, onValue, update } from "firebase/database";
import { db } from "../firebase";
import { getAuth, signOut } from "firebase/auth";
import { useNavigate } from "react-router-dom";

export default function VendorDashboard() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const auth = getAuth();
  const vendor = auth.currentUser;
  const navigate = useNavigate();

  // ✅ Fetch orders for this vendor only
  useEffect(() => {
    if (!vendor) return;

    const vendorEmail = vendor.email; // current vendor email
    const ordersRef = ref(db, "orders/");

    const unsubscribe = onValue(ordersRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const vendorOrders = Object.keys(data)
          .map((key) => ({ id: key, ...data[key] }))
          .filter((order) => order.vendorEmail === vendorEmail); // filter by email

        setOrders(vendorOrders);
      } else {
        setOrders([]);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [vendor]);

  // ✅ Update order status
  const updateOrderStatus = (orderId, status) => {
    const orderRef = ref(db, `orders/${orderId}`);
    update(orderRef, { status })
      .then(() => alert(`Order ${orderId} marked as ${status}`))
      .catch((err) => console.error("Error updating status:", err));
  };

  // ✅ Logout
  const handleLogout = async () => {
    try {
      await signOut(auth);
      navigate("/login");
    } catch (error) {
      console.error("Logout error:", error);
      alert("Failed to logout. Please try again.");
    }
  };

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-3xl font-bold text-blue-700">🏪 Vendor Dashboard</h1>
        <button
          className="bg-red-500 text-white px-3 py-1 rounded hover:bg-red-600"
          onClick={handleLogout}
        >
          🔓 Logout
        </button>
      </div>

      <p className="mb-6">Welcome Vendor! Here are the orders placed for your products.</p>

      {loading ? (
        <p>Loading orders...</p>
      ) : orders.length === 0 ? (
        <p className="text-gray-600">No orders yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full table-auto border-collapse border border-gray-300">
            <thead className="bg-orange-100">
              <tr>
                <th className="border border-gray-300 px-4 py-2">Order ID</th>
                <th className="border border-gray-300 px-4 py-2">Product</th>
                <th className="border border-gray-300 px-4 py-2">Quantity</th>
                <th className="border border-gray-300 px-4 py-2">User</th>
                <th className="border border-gray-300 px-4 py-2">Status</th>
                <th className="border border-gray-300 px-4 py-2">Timestamp</th>
                <th className="border border-gray-300 px-4 py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id}>
                  <td className="border border-gray-300 px-4 py-2">{order.id}</td>
                  <td className="border border-gray-300 px-4 py-2">{order.productName}</td>
                  <td className="border border-gray-300 px-4 py-2">{order.quantity}</td>
                  <td className="border border-gray-300 px-4 py-2">{order.userEmail}</td>
                  <td className="border border-gray-300 px-4 py-2">{order.status || "Pending"}</td>
                  <td className="border border-gray-300 px-4 py-2">
                    {order.timestamp ? new Date(order.timestamp).toLocaleString() : "-"}
                  </td>
                  <td className="border border-gray-300 px-4 py-2 flex gap-2">
                    <button
                      className="bg-green-500 text-white px-2 py-1 rounded hover:bg-green-600"
                      onClick={() => updateOrderStatus(order.id, "Accepted")}
                    >
                      Accept
                    </button>
                    <button
                      className="bg-red-500 text-white px-2 py-1 rounded hover:bg-red-600"
                      onClick={() => updateOrderStatus(order.id, "Rejected")}
                    >
                      Reject
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
