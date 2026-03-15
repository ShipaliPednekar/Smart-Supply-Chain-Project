// src/pages/ProfitEstimation.js
import React, { useState, useEffect } from 'react';
import Sidebar from '../components/Sidebar';
import { ref, onValue } from 'firebase/database';
import { db } from '../firebase';

export default function ProfitEstimation() {
  const [data, setData] = useState([]);

  // Fetch inventory from Firebase
  useEffect(() => {
    const inventoryRef = ref(db, 'inventory/');
    return onValue(inventoryRef, (snapshot) => {
      const val = snapshot.val() || {};
      const list = Object.entries(val).map(([key, item]) => ({
        id: key,
        selling_price: item.selling_price || '', // Default empty if not set
        ...item
      }));
      setData(list);
    });
  }, []);

  // Handle selling price change
  const handleSellingPriceChange = (id, value) => {
    setData(prev =>
      prev.map(item =>
        item.id === id ? { ...item, selling_price: parseFloat(value) || '' } : item
      )
    );
  };

  // Calculate totals
  const totalCost = data.reduce((sum, item) => sum + (item.price * item.stock || 0), 0);
  const totalSellingValue = data.reduce((sum, item) => sum + ((item.selling_price || 0) * item.stock), 0);
  const totalProfit = totalSellingValue - totalCost;
  const profitMargin = totalCost > 0 ? ((totalProfit / totalCost) * 100).toFixed(2) : 0;

  return (
    <div className="flex">
      <Sidebar />
      <div className="flex-1 p-6 bg-gradient-to-br from-gray-50 via-green-50 to-blue-100 min-h-screen">
        <h1 className="text-3xl font-bold text-green-700 mb-6">💹 Profit Estimation</h1>

        {/* Table */}
        <div className="bg-white p-6 rounded-lg shadow-lg overflow-x-auto">
          <table className="min-w-full border-collapse text-left">
            <thead className="bg-green-100 text-green-900 font-semibold">
              <tr>
                <th className="p-3">Item</th>
                <th className="p-3">Category</th>
                <th className="p-3">Stock</th>
                <th className="p-3">Purchase Price (₹)</th>
                <th className="p-3">Selling Price (₹)</th>
                <th className="p-3">Stock Cost (₹)</th>
                <th className="p-3">Selling Value (₹)</th>
                <th className="p-3">Profit (₹)</th>
              </tr>
            </thead>
            <tbody>
              {data.map((item, index) => {
                const stockCost = item.price * item.stock;
                const sellingValue = (item.selling_price || 0) * item.stock;
                const profit = sellingValue - stockCost;

                return (
                  <tr key={item.id} className={index % 2 === 0 ? 'bg-gray-50' : 'bg-white'}>
                    <td className="p-3">{item.item}</td>
                    <td className="p-3">{item.category}</td>
                    <td className="p-3">{item.stock}</td>
                    <td className="p-3">₹{item.price}</td>
                    <td className="p-3">
                      <input
                        type="number"
                        value={item.selling_price}
                        onChange={(e) => handleSellingPriceChange(item.id, e.target.value)}
                        className="border px-2 py-1 rounded w-24"
                        placeholder="Enter"
                      />
                    </td>
                    <td className="p-3">₹{stockCost.toFixed(2)}</td>
                    <td className="p-3">₹{sellingValue.toFixed(2)}</td>
                    <td className={`p-3 ${profit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      ₹{profit.toFixed(2)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Summary */}
        <div className="mt-6 bg-white p-6 rounded-lg shadow-lg">
          <h2 className="text-xl font-bold mb-3 text-green-700">📊 Summary</h2>
          <p>💰 Total Stock Cost: ₹{totalCost.toFixed(2)}</p>
          <p>🏷️ Total Selling Value: ₹{totalSellingValue.toFixed(2)}</p>
          <p className={totalProfit >= 0 ? 'text-green-600 font-bold' : 'text-red-600 font-bold'}>
            📈 Total Profit: ₹{totalProfit.toFixed(2)} ({profitMargin}% margin)
          </p>
        </div>
      </div>
    </div>
  );
}
