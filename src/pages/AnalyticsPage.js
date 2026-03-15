// src/pages/AnalyticsPage.js
import React, { useEffect, useState } from "react";
import { ref, onValue } from "firebase/database";
import { db } from "../firebase";
import { Bar, Line, Pie } from "react-chartjs-2";
import Sidebar from "../components/Sidebar";
import {
  Chart as ChartJS,
  Title,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
} from "chart.js";

ChartJS.register(
  Title,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement
);

export default function AnalyticsPage() {
  const [inventory, setInventory] = useState([]);

  useEffect(() => {
    const inventoryRef = ref(db, "inventory");
    onValue(inventoryRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const items = Object.values(data);
        setInventory(items);
      }
    });
  }, []);

  // 📌 Prepare Data
  const categoryCount = {};
  const stockTrend = {};
  let totalValue = 0;

  inventory.forEach((item) => {
    // Category Distribution
    categoryCount[item.category] = (categoryCount[item.category] || 0) + 1;

    // Stock Trend
    const date = new Date(item.timestamp).toLocaleDateString();
    stockTrend[date] = (stockTrend[date] || 0) + item.stock;

    // Total Inventory Value
    totalValue += item.stock * item.price;
  });

  // 📊 Bar Chart: Category Distribution
  const barData = {
    labels: Object.keys(categoryCount),
    datasets: [
      {
        label: "Products per Category",
        data: Object.values(categoryCount),
        backgroundColor: ["#4F46E5", "#10B981", "#F59E0B", "#EF4444", "#3B82F6"],
      },
    ],
  };

  // 📈 Line Chart: Stock Trend
  const lineData = {
    labels: Object.keys(stockTrend),
    datasets: [
      {
        label: "Stock Added Over Time",
        data: Object.values(stockTrend),
        borderColor: "#3B82F6",
        fill: false,
      },
    ],
  };

  // 🍰 Pie Chart: Category Share
  const pieData = {
    labels: Object.keys(categoryCount),
    datasets: [
      {
        label: "Category Share",
        data: Object.values(categoryCount),
        backgroundColor: ["#6366F1", "#10B981", "#F59E0B", "#EF4444", "#06B6D4"],
      },
    ],
  };

  return (
    <div className="flex">
      <Sidebar />
      <div className="flex-1 p-6">
        <h1 className="text-3xl font-bold mb-6">📊 Analytics & Reports</h1>

        {/* Bar Chart */}
        <div className="bg-white shadow rounded p-2 mb-4">
          <h2 className="text-xl font-semibold mb-2">Products per Category</h2>
          <Bar data={barData} />
        </div>

        {/* Line Chart */}
        <div className="bg-white shadow rounded p-4 mb-6">
          <h2 className="text-xl font-semibold mb-2">Stock Trend Over Time</h2>
          <Line data={lineData} />
        </div>

        {/* Pie Chart */}
        <div className="bg-white shadow rounded p-2">
          <h2 className="text-xl font-semibold mb-2">Category Share</h2>
          <Pie data={pieData} />
        </div>

        {/* Total Value */}
        <div className="mt-6 p-4 bg-blue-50 rounded shadow text-lg font-semibold">
          💰 Total Inventory Value: ₹{totalValue.toLocaleString()}
        </div>
      </div>
    </div>
  );
}
