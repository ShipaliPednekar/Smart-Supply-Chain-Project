// src/pages/Dashboard.js
import React, { useState, useEffect } from 'react';
import Sidebar from '../components/Sidebar';
import { ref, onValue, remove } from 'firebase/database';
import { db } from '../firebase';
import { useNavigate } from 'react-router-dom';
import { getAuth, signOut } from 'firebase/auth';
import sendEmail from '../utils/sendEmail';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
  Legend
} from 'recharts';

export default function Dashboard() {
  const navigate = useNavigate();
  const auth = getAuth();

  const [data, setData] = useState([]);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [role, setRole] = useState('');

  
  useEffect(() => {
    const user = auth.currentUser;
    if (user) {
      const roleRef = ref(db, `users/${user.uid}/role`);
      onValue(roleRef, (snapshot) => {
        if (snapshot.exists()) {
          setRole(snapshot.val());
        }
      });
    }
  }, [auth]);

  
  useEffect(() => {
    const inventoryRef = ref(db, 'inventory/');
    return onValue(inventoryRef, (snapshot) => {
      const val = snapshot.val() || {};
      const list = Object.entries(val).map(([key, item]) => ({
        id: key,
        ...item
      }));
      setData(list);
    });
  }, []);

  // ✅ Delete product (Admin only)
  const handleDelete = (id) => {
    if (window.confirm('🗑️ Are you sure you want to delete this product?')) {
      remove(ref(db, `inventory/${id}`))
        .then(() => alert('✅ Product deleted!'))
        .catch((error) => {
          console.error('❌ Error deleting:', error);
          alert('Error deleting product!');
        });
    }
  };

  // ✅ Logout
  const handleLogout = () => {
    signOut(auth).then(() => navigate('/'));
  };

  // ✅ Get normalized product date (use `date` if available, else fallback to timestamp)
  const getProductDate = (item) => {
    if (item.date) {
      if (typeof item.date === 'number') {
        return new Date(item.date);
      } else if (typeof item.date === 'string') {
        // handle DD-MM-YYYY from CSV
        const [day, month, year] = item.date.split('-');
        return new Date(`${year}-${month}-${day}`);
      }
    }
    if (item.timestamp) {
      return new Date(item.timestamp);
    }
    return null;
  };

  // ✅ Combined Search + Date Filter
  const filteredData = data.filter((item) => {
    const matchesSearch =
      item.item?.toLowerCase().includes(searchTerm) ||
      item.category?.toLowerCase().includes(searchTerm) ||
      item.location?.toLowerCase().includes(searchTerm);

    const matchesDate = (() => {
      if (!startDate || !endDate) return true;
      const itemDate = getProductDate(item);
      if (!itemDate) return false;
      return (
        itemDate >= new Date(startDate) &&
        itemDate <= new Date(endDate)
      );
    })();

    return matchesSearch && matchesDate;
  });

  // ✅ Stock summary for chart
  const getStockByCategory = (list = filteredData) => {
    const summary = {};
    list.forEach((item) => {
      summary[item.category] = (summary[item.category] || 0) + item.stock;
    });
    return Object.entries(summary).map(([category, stock]) => ({
      category,
      stock
    }));
  };

  // ✅ Profit vs Cost summary for chart
  const getProfitVsCost = (list = filteredData) => {
    return list.map((item) => {
      const costPrice = item.costPrice ?? item.CostPrice ?? 0;
      const transportCost = item.transportCost ?? item.TransportCost ?? 0;
      const totalRevenue = item.stock * (item.price || 0);
      const totalCost = item.stock * (costPrice + transportCost);
      const profit = totalRevenue - totalCost;

      return {
        name: item.item,
        revenue: totalRevenue,
        cost: totalCost,
        profit: profit
      };
    });
  };

  // ✅ Total Calculations
  const totalInventoryValue = filteredData.reduce(
    (total, item) => total + (item.price * item.stock || 0),
    0
  );

  const totalProfit = filteredData.reduce((total, item) => {
    const costPrice = item.costPrice ?? item.CostPrice ?? 0;
    const transportCost = item.transportCost ?? item.TransportCost ?? 0;
    const revenue = item.price * item.stock || 0;
    const cost = item.stock * (costPrice + transportCost);
    return total + (revenue - cost);
  }, 0);

  return (
    <div className="flex">
      <Sidebar />
      <div className="flex-1 p-6 bg-gradient-to-br from-gray-50 via-blue-50 to-purple-100 min-h-screen">
        
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-extrabold text-blue-700">
            📦 {role?.toUpperCase()} Dashboard
          </h1>
          <div className="flex gap-4">
            {(role === 'admin' || role === 'manager') && (
              <button
                onClick={() => navigate('/add')}
                className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700"
              >
                ➕ Add Product
              </button>
            )}
            <button
              onClick={handleLogout}
              className="bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700"
            >
              🔓 Logout
            </button>
          </div>
        </div>

        {/* Date Filter */}
        <div className="flex gap-4 mb-4">
          <div>
            <label className="block text-sm font-semibold mb-1">Start Date</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="border px-3 py-2 rounded"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1">End Date</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="border px-3 py-2 rounded"
            />
          </div>
        </div>

        {/* Search */}
        <div className="mb-4">
          <input
            type="text"
            placeholder="Search by item, category, or location..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value.toLowerCase())}
            className="w-full px-4 py-2 border border-gray-300 rounded-md"
          />
        </div>

        {/* Inventory Table */}
        <div className="bg-white p-6 rounded-lg shadow-xl mb-8 overflow-x-auto">
          <table className="min-w-full border-collapse text-left">
            <thead className="bg-blue-100 text-blue-900 font-semibold">
              <tr>
                <th className="p-3">Item</th>
                <th className="p-3">Category</th>
                <th className="p-3">Stock</th>
                <th className="p-3">Price (₹)</th>
                <th className="p-3">Cost Price (₹)</th>
                <th className="p-3">Transport Cost (₹)</th>
                <th className="p-3">Profit (₹)</th>
                <th className="p-3">Location</th>
                <th className="p-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredData.map((item, index) => {
                const costPrice = item.costPrice ?? item.CostPrice ?? 0;
                const transportCost = item.transportCost ?? item.TransportCost ?? 0;
                const revenue = item.price * item.stock || 0;
                const cost = item.stock * (costPrice + transportCost);
                const profit = revenue - cost;

                return (
                  <tr
                    key={item.id}
                    className={
                      item.stock === 0
                        ? 'bg-red-200'
                        : index % 2 === 0
                        ? 'bg-gray-50'
                        : 'bg-white'
                    }
                  >
                    <td className="p-3">{item.item}</td>
                    <td className="p-3">{item.category}</td>
                    <td className="p-3">
                      {item.stock === 0 ? (
                        <span className="text-red-800 font-bold">🚨 Out of Stock (0)</span>
                      ) : item.stock < 5 ? (
                        <span className="text-red-600 font-semibold">🔴 Low Stock {item.stock}</span>
                     
                      ) : item.stock > 1000 ? (

                        <span className="text-red-600 font-semibold">🟢 Overstock {item.stock}</span>
                      ) : (
                        item.stock
                      )}
                    </td>
                    <td className="p-3">₹{item.price}</td>
                    <td className="p-3">₹{costPrice}</td>
                    <td className="p-3">₹{transportCost}</td>
                    <td className="p-3 text-green-700 font-semibold">₹{profit.toFixed(2)}</td>
                    <td className="p-3">
                      {item.location}
                      <br />
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                          item.location
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 text-sm hover:underline"
                      >
                        📍 View on Map
                      </a>
                    </td>
                    <td className="p-3">
                      {role === 'admin' ? (
                        <div className="flex gap-1 flex-wrap">
                          <button
                            onClick={() => navigate(`/add?edit=${item.id}`)}
                            className="text-blue-600 hover:underline"
                          >
                            ✏️ Edit
                          </button>
                          <button
                            onClick={() => handleDelete(item.id)}
                            className="text-red-600 hover:underline"
                          >
                            🗑️ Delete
                          </button>
                          <button
                            onClick={() =>
                              sendEmail(item.item, item.stock, item.category, 'Admin')
                            }
                            className="bg-yellow-500 px-2 py-1 text-white text-xs rounded hover:bg-yellow-600"
                          >
                            📧 Notify Manager
                          </button>
                        </div>
                      ) : role === 'manager' ? (
                        <div className="flex gap-1 flex-wrap">
                          <button
                            onClick={() => navigate(`/add?edit=${item.id}`)}
                            className="text-blue-600 hover:underline"
                          >
                            ✏️ Edit
                          </button>
                          <button
                            onClick={() =>
                              sendEmail(item.item, item.stock, item.category, 'Manager')
                            }
                            className="bg-green-500 px-2 py-1 text-white text-xs rounded hover:bg-green-600"
                          >
                            📧 Notify Vendor
                          </button>
                        </div>
                      ) : (
                        <span className="text-gray-500">🔒 View Only</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Totals */}
        <div className="text-right mb-6 text-lg font-bold text-purple-800">
          💰 Total Inventory Value: ₹{totalInventoryValue.toFixed(2)}
          <br />
          📈 Total Profit: ₹{totalProfit.toFixed(2)}
        </div>

        {/* Chart: Inventory by Category */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-8">
          <h2 className="text-xl font-bold text-purple-700 mb-4 text-center">
            📊 Inventory by Category
          </h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={getStockByCategory()}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="category" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="stock" fill="#6b5b95" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Chart: Profit vs Cost */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-8">
          <h2 className="text-xl font-bold text-green-700 mb-4 text-center">
            💸 Profit vs Cost per Product
          </h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={getProfitVsCost()}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" hide />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="revenue" fill="#2a9d8f" name="Revenue" />
              <Bar dataKey="cost" fill="#e76f51" name="Cost" />
              <Bar dataKey="profit" fill="#264653" name="Profit" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Recent Activity */}
        <div className="bg-white rounded-xl shadow-lg p-6">
          <h2 className="text-xl font-bold text-blue-800 mb-4">📋 Recent Activity</h2>
          <ul className="space-y-3 max-h-60 overflow-y-auto">
            {[...filteredData]
              .sort((a, b) => {
                const dateA = getProductDate(a)?.getTime() || 0;
                const dateB = getProductDate(b)?.getTime() || 0;
                return dateB - dateA;
              })
              .slice(0, 5)
              .map((item) => {
                const activityDate = getProductDate(item);
                return (
                  <li key={item.id} className="border-l-4 border-blue-500 pl-4">
                    <strong>{item.item}</strong> – {item.category} – {item.stock} units
                    <br />
                    <span className="text-sm text-gray-500">
                      📅 {activityDate ? activityDate.toLocaleString() : 'No Date'}
                    </span>
                  </li>
                );
              })}
          </ul>
        </div>
      </div>
    </div>
  );
}
