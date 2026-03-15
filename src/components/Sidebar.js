import React from 'react';
import { Link } from 'react-router-dom';

export default function Sidebar() {
  return (
    <div className="w-64 bg-white shadow-lg h-screen p-6 space-y-6">
      <h1 className="text-2xl font-bold text-blue-700 mb-4">🚛 Smart SupplyChain</h1>

      <nav className="flex flex-col space-y-4">
        <Link to="/dashboard" className="text-blue-700 hover:underline">
          📦Dashboard
        </Link>
        <Link to="/add" className="text-green-700 hover:underline">
          ➕ Add Product
        </Link>
        <Link to="/analytics" className="text-purple-700 hover:underline">
          📊 Analytics
        </Link>
        <Link to="/kaggle" className="text-blue-600 hover:underline">
          🛒 Stocks
        </Link>
        <Link to="/profit-estimation" className="text-green-600 hover:underline">
          💹 Profit Estimation
        </Link>
        <Link to="/route-optimization" className="text-indigo-700 hover:underline">
          🗺️ Route Optimization
        </Link>
        <Link to="/reports" className="text-red-600 hover:underline">
          📑 Reports
        </Link>
      </nav>
    </div>
  );
}
