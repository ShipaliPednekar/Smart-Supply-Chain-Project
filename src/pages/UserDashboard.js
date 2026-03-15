// src/pages/UserDashboard.js
import React, { useEffect, useState } from "react";
import { ref, onValue, push, set } from "firebase/database";
import { db } from "../firebase";
import { getAuth, signOut, onAuthStateChanged } from "firebase/auth";
import { useNavigate } from "react-router-dom";
import UserFeedback from "../components/UserFeedback";

export default function UserDashboard() {
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [quantities, setQuantities] = useState({});
  const [orders, setOrders] = useState([]);
  const [user, setUser] = useState(null);
  const navigate = useNavigate();

  const auth = getAuth();
  const VENDOR_EMAIL = "nutanastekar@gmail.com";

  // Monitor auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });
    return () => unsubscribe();
  }, [auth]);

  // Load inventory
  useEffect(() => {
    const inventoryRef = ref(db, "inventory/");
    const unsubscribe = onValue(inventoryRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const itemList = Object.keys(data).map((key) => ({
          id: key,
          ...data[key],
        }));
        setInventory(itemList);
      } else {
        setInventory([]);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // Load user orders
  useEffect(() => {
    if (!user) return;
    const ordersRef = ref(db, "orders/");
    const unsubscribeOrders = onValue(ordersRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const userOrders = Object.keys(data)
          .map((key) => ({ id: key, ...data[key] }))
          .filter((order) => order.userEmail === user.email);
        setOrders(userOrders);
      } else {
        setOrders([]);
      }
    });
    return () => unsubscribeOrders();
  }, [user]);

  const handleQuantityChange = (id, value) => {
    const val = parseInt(value, 10);
    setQuantities((prev) => ({ ...prev, [id]: val > 0 ? val : 1 }));
  };

  const placeOrder = async (product) => {
    if (!user) {
      alert("⚠️ You must be logged in to place an order.");
      return;
    }

    const quantity = quantities[product.id] || 1;
    const availableStock = product.stock || 0;

    if (quantity <= 0) {
      alert("❌ Please enter a valid quantity.");
      return;
    }

    if (quantity > availableStock) {
      alert(`⚠️ Stock not available. Only ${availableStock} item(s) can be ordered.`);
      return;
    }

    try {
      const ordersRef = ref(db, "orders/");
      await push(ordersRef, {
        productId: product.id,
        productName: product.name || product.item || "Unnamed Product",
        quantity,
        userEmail: user.email,
        vendorEmail: VENDOR_EMAIL,
        status: "Pending",
        timestamp: Date.now(),
      });

      const newStock = availableStock - quantity;
      const productRef = ref(db, `inventory/${product.id}/stock`);
      await set(productRef, newStock);

      // ✅ Pass only necessary fields to Payment page
      navigate("/payment", {
        state: {
          productName: product.name || product.item || "Unnamed Product",
          price: product.price || 0,
          quantity,
          total: (product.price || 0) * quantity,
        },
      });
    } catch (error) {
      console.error("❌ Error placing order:", error);
      alert("Failed to place order. Please check your Firebase rules and try again.");
    }
  };

  const handleLogout = () => {
    signOut(auth)
      .then(() => {
        alert("✅ Successfully logged out.");
        navigate("/"); // ✅ Redirect to login instead of reload
      })
      .catch((err) => console.error("❌ Logout error:", err));
  };

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-3xl font-bold text-purple-700">🙋 User Dashboard</h1>
        <button
          className="bg-red-500 text-white px-4 py-2 rounded hover:bg-red-600"
          onClick={handleLogout}
        >
          Logout
        </button>
      </div>

      <p className="mb-6">Welcome! Browse products and place orders below.</p>

      {loading ? (
        <p>Loading products...</p>
      ) : inventory.length === 0 ? (
        <p>No products available.</p>
      ) : (
        <div className="overflow-x-auto mb-8">
          <table className="min-w-full table-auto border border-gray-300">
            <thead className="bg-purple-100">
              <tr>
                <th className="border px-4 py-2">Item</th>
                <th className="border px-4 py-2">Category</th>
                <th className="border px-4 py-2">Stock</th>
                <th className="border px-4 py-2">Price (₹)</th>
                <th className="border px-4 py-2">Location</th>
                <th className="border px-4 py-2">Quantity</th>
                <th className="border px-4 py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {inventory.map((item) => (
                <tr key={item.id}>
                  <td className="border px-4 py-2">{item.name || item.item || "Unnamed Product"}</td>
                  <td className="border px-4 py-2">{item.category || "-"}</td>
                  <td className="border px-4 py-2">{item.stock || 0}</td>
                  <td className="border px-4 py-2">₹{item.price || 0}</td>
                  <td className="border px-4 py-2">{item.location || "-"}</td>
                  <td className="border px-4 py-2">
                    <input
                      type="number"
                      min="1"
                      className="w-16 border px-2 py-1 rounded"
                      value={quantities[item.id] || 1}
                      onChange={(e) => handleQuantityChange(item.id, e.target.value)}
                    />
                  </td>
                  <td className="border px-4 py-2 flex gap-2">
                    <button
                      className="bg-gray-500 text-white px-3 py-1 rounded hover:bg-gray-600"
                      onClick={() =>
                        alert(`👁 Viewing ${item.name || item.item || "Unnamed Product"}`)
                      }
                    >
                      View
                    </button>
                    <button
                      className="bg-blue-500 text-white px-3 py-1 rounded hover:bg-blue-600"
                      onClick={() => {
                        const location = item.location || "";
                        if (location.trim()) {
                          const query = encodeURIComponent(location + ", India");
                          window.open(
                            `https://www.google.com/maps/search/?api=1&query=${query}`,
                            "_blank"
                          );
                        } else alert("Location not available for this product.");
                      }}
                    >
                      🗺 View on Map
                    </button>
                    <button
                      className="bg-purple-600 text-white px-3 py-1 rounded hover:bg-purple-700"
                      onClick={() => placeOrder(item)}
                    >
                      🛒 Order
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* My Orders */}
      {orders.length > 0 && (
        <div>
          <h2 className="text-2xl font-bold text-purple-700 mb-4">📦 My Orders</h2>
          <div className="overflow-x-auto">
            <table className="min-w-full table-auto border border-gray-300">
              <thead className="bg-purple-50">
                <tr>
                  <th className="border px-4 py-2">Product</th>
                  <th className="border px-4 py-2">Quantity</th>
                  <th className="border px-4 py-2">Status</th>
                  <th className="border px-4 py-2">Track Order</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => {
                  const product = inventory.find((p) => p.id === order.productId);
                  const location = product?.location || "";
                  return (
                    <tr key={order.id}>
                      <td className="border px-4 py-2">{order.productName}</td>
                      <td className="border px-4 py-2">{order.quantity}</td>
                      <td className="border px-4 py-2">{order.status}</td>
                      <td className="border px-4 py-2">
                        {location ? (
                          <button
                            className="bg-green-500 text-white px-3 py-1 rounded hover:bg-green-600"
                            onClick={() => {
                              const query = encodeURIComponent(location + ", India");
                              window.open(
                                `https://www.google.com/maps/search/?api=1&query=${query}`,
                                "_blank"
                              );
                            }}
                          >
                            🛰 Track Order
                          </button>
                        ) : (
                          <span className="text-gray-500">Location N/A</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
       {/* ✅ Feedback form always shown if user logged in */}
       {user ? <UserFeedback /> : <p className="text-gray-600">🔑 Please log in to send feedback.</p>}
    </div>
  );
}
