// src/pages/Payment.js
import React from "react";
import { useLocation, useNavigate } from "react-router-dom";

export default function Payment() {
  const location = useLocation();
  const navigate = useNavigate();

  // Destructure the state passed from UserDashboard
  const { productName, price, quantity, total } = location.state || {};

  if (!productName) {
    return (
      <div className="p-6">
        <h2 className="text-2xl font-bold text-red-600">⚠️ No product found!</h2>
        <button
          className="mt-4 bg-blue-500 text-white px-4 py-2 rounded"
          onClick={() => navigate(-1)}
        >
          ⬅ Go Back
        </button>
      </div>
    );
  }

  const handleFakePayment = () => {
    alert(
      `✅ Payment Successful!\n\nProduct: ${productName}\nQuantity: ${quantity}\nTotal Paid: ₹${total}`
    );
    // Redirect back to user dashboard after fake payment
    navigate("/user");
  };

  return (
    <div className="p-6">
      <h1 className="text-3xl font-bold text-purple-700 mb-4">💳 Payment Page</h1>

      <div className="border rounded-lg shadow p-4 mb-6 bg-white">
        <p className="text-lg">
          <strong>Product:</strong> {productName}
        </p>
        <p className="text-lg">
          <strong>Quantity:</strong> {quantity}
        </p>
        <p className="text-lg">
          <strong>Price per unit:</strong> ₹{price}
        </p>
        <p className="text-xl font-bold mt-2 text-green-600">
          Total: ₹{total}
        </p>
      </div>

      <button
        className="bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700"
        onClick={handleFakePayment}
      >
        ✅ Pay Now
      </button>

      <button
        className="ml-4 bg-gray-500 text-white px-6 py-2 rounded-lg hover:bg-gray-600"
        onClick={() => navigate(-1)}
      >
        ❌ Cancel
      </button>
    </div>
  );
}
