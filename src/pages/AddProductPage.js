// src/pages/AddProductPage.js
import React, { useState, useEffect } from 'react';
import Sidebar from '../components/Sidebar';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ref, push, update, get } from 'firebase/database';
import { db } from '../firebase';

export default function AddProductPage() {
  const [form, setForm] = useState({
    category: '',
    item: '',
    stock: '',
    location: '',
    price: '',
    costPrice: '',
    transportCost: '',
    date: '', // YYYY-MM-DD string for input
  });

  const navigate = useNavigate();
  const [params] = useSearchParams();
  const editId = params.get('edit');

  // ✅ Today’s date for min restriction
  const todayDate = new Date().toISOString().split('T')[0];

  // ✅ Pre-fill when editing
  useEffect(() => {
    if (editId) {
      get(ref(db, `inventory/${editId}`)).then((snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.val();

          // Convert stored timestamp back to YYYY-MM-DD for <input type="date" />
          if (data.date) {
            const formattedDate = new Date(data.date).toISOString().split('T')[0];
            data.date = formattedDate;
          }

          setForm({
            category: data.category || '',
            item: data.item || '',
            stock: data.stock || '',
            location: data.location || '',
            price: data.price || '',
            costPrice: data.costPrice || '',
            transportCost: data.transportCost || '',
            date: data.date || '',
          });
        }
      });
    }
  }, [editId]);

  // ✅ Handle form submit
  const handleSubmit = (e) => {
    e.preventDefault();

    const { category, item, stock, location, price, costPrice, transportCost, date } = form;

    if (
      !category.trim() ||
      !item.trim() ||
      !location.trim() ||
      !price ||
      !stock ||
      !costPrice ||
      !transportCost ||
      !date
    ) {
      alert('❌ Please fill all fields!');
      return;
    }

    // ✅ Validate date (must be today or future)
    const today = new Date();
    const selectedDate = new Date(date);
    today.setHours(0, 0, 0, 0);
    if (selectedDate < today) {
      alert('❌ Please select today or a future date!');
      return;
    }

    // ✅ Parse numbers safely
    const parsedStock = parseInt(stock);
    const parsedPrice = parseFloat(price);
    const parsedCostPrice = parseFloat(costPrice);
    const parsedTransportCost = parseFloat(transportCost);

    if (
      isNaN(parsedStock) ||
      isNaN(parsedPrice) ||
      isNaN(parsedCostPrice) ||
      isNaN(parsedTransportCost)
    ) {
      alert('❌ Invalid numeric values!');
      return;
    }

    // ✅ Normalize product date (timestamp for filtering)
    const normalizedDate = new Date(date).setHours(0, 0, 0, 0);

    const formData = {
      category,
      item,
      stock: parsedStock,
      price: parsedPrice,
      costPrice: parsedCostPrice,
      transportCost: parsedTransportCost,
      location,
      date: normalizedDate, // store as timestamp
      timestamp: Date.now(), // time of insert/update
    };

    if (editId) {
      update(ref(db, `inventory/${editId}`), formData)
        .then(() => {
          alert('✅ Product updated');
          navigate('/dashboard');
        })
        .catch((err) => {
          console.error('❌ Firebase update error:', err);
        });
    } else {
      push(ref(db, 'inventory/'), formData)
        .then(() => {
          alert('✅ Product added');
          navigate('/dashboard');
        })
        .catch((err) => {
          console.error('❌ Firebase push error:', err);
          alert('Firebase Error: ' + err.message);
        });
    }
  };

  return (
    <div className="flex">
      <Sidebar />
      <div className="flex-1 p-8">
        <h1 className="text-3xl font-bold text-blue-700 mb-6">
          {editId ? '✏️ Edit Product' : '➕ Add Product'}
        </h1>

        <form
          onSubmit={handleSubmit}
          className="max-w-md bg-white p-6 rounded-lg shadow-lg space-y-4"
        >
          <input
            type="text"
            placeholder="Category"
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            className="w-full p-2 border rounded"
          />
          <input
            type="text"
            placeholder="Item Name"
            value={form.item}
            onChange={(e) => setForm({ ...form, item: e.target.value })}
            className="w-full p-2 border rounded"
          />
          <input
            type="number"
            placeholder="Stock Quantity"
            value={form.stock}
            onChange={(e) => setForm({ ...form, stock: e.target.value })}
            className="w-full p-2 border rounded"
          />
          <input
            type="number"
            placeholder="Price per Unit (₹)"
            value={form.price}
            onChange={(e) => setForm({ ...form, price: e.target.value })}
            className="w-full p-2 border rounded"
          />
          <input
            type="number"
            placeholder="Cost Price (₹)"
            value={form.costPrice}
            onChange={(e) => setForm({ ...form, costPrice: e.target.value })}
            className="w-full p-2 border rounded"
          />
          <input
            type="number"
            placeholder="Transport Cost (₹)"
            value={form.transportCost}
            onChange={(e) => setForm({ ...form, transportCost: e.target.value })}
            className="w-full p-2 border rounded"
          />
          <input
            type="text"
            placeholder="Storage Location"
            value={form.location}
            onChange={(e) => setForm({ ...form, location: e.target.value })}
            className="w-full p-2 border rounded"
          />
          {/* ✅ New Date Field with restriction */}
          <input
            type="date"
            value={form.date}
            min={todayDate} // Prevent past dates
            onChange={(e) => setForm({ ...form, date: e.target.value })}
            className="w-full p-2 border rounded"
          />

          <div className="flex justify-between mt-4">
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="px-4 py-2 bg-gray-400 text-white rounded hover:bg-gray-500"
            >
              ← Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
            >
              {editId ? '💾 Update' : '✅ Add'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
