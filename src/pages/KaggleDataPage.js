// src/pages/KaggleDataPage.js
import React, { useEffect, useState } from "react";
import Papa from "papaparse";
import { db } from "../firebase";
import Sidebar from "../components/Sidebar";
import { push, ref, get, update } from "firebase/database";

export default function KaggleDataPage() {
  const [data, setData] = useState([]);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [filteredData, setFilteredData] = useState([]);

  // ✅ Load CSV once
  useEffect(() => {
    const csvPath = `${process.env.PUBLIC_URL}/data/e-commerecesalesdata/product_details.csv`;
    console.log("📄 Fetching CSV from:", csvPath);

    Papa.parse(csvPath, {
      download: true,
      header: true,
      skipEmptyLines: true,
      transformHeader: (header) =>
        header.trim().replace(/\s+/g, "_").toLowerCase(), // converts CostPrice -> costprice
      complete: (result) => {
        console.log("✅ CSV Loaded:", result.data);
        const cleaned = result.data.filter(
          (row) =>
            row.product_name &&
            row.category &&
            row.stock &&
            row.price &&
            row.location
        );

        // Convert numeric columns and calculate profit
        const numericCleaned = cleaned.map((row, index) => {
          const stock = parseInt(row.stock);
          const price = parseFloat(row.price);
          const costPrice = parseFloat(row.costprice || 0); // lowercase key
          const transportCost = parseFloat(row.transportcost || 0); // lowercase key
          const profit = (price - costPrice - transportCost) * stock;

          return {
            id: index,
            product_name: row.product_name,
            category: row.category,
            stock: stock,
            price: price,
            costPrice: costPrice,
            transportCost: transportCost,
            profit: profit,
            location: row.location,
            date:
              (row.date || row.Date || "").trim() !== ""
                ? row.date || row.Date
                : "N/A",
          };
        });

        setData(numericCleaned);
      },
      error: (err) => {
        console.error("❌ CSV Parsing Error:", err.message);
      },
    });
  }, []);

  // ✅ Filtering
  useEffect(() => {
    const filtered = data.filter(
      (product) =>
        product.product_name.toLowerCase().includes(search.toLowerCase()) &&
        (categoryFilter === "" || product.category === categoryFilter)
    );
    setFilteredData(filtered);
  }, [data, search, categoryFilter]);

  // ✅ Add product to Firebase (merge same product+location)
  const addToFirebase = async (productId) => {
    const product = data.find((p) => p.id === productId);

    if (!product) {
      alert("❌ Product not found!");
      return;
    }

    if (product.stock <= 0) {
      alert(`⚠️ "${product.product_name}" is out of stock!`);
      return;
    }

    try {
      const inventoryRef = ref(db, "inventory");
      const snapshot = await get(inventoryRef);
      let existingKey = null;

      if (snapshot.exists()) {
        const items = snapshot.val();
        Object.entries(items).forEach(([key, item]) => {
          if (
            item.item === product.product_name &&
            item.location === product.location
          ) {
            existingKey = key;
          }
        });
      }

      const newItem = {
        item: product.product_name,
        category: product.category,
        stock: existingKey ? undefined : 1, // only add stock if new
        price: product.price,
        costPrice: product.costPrice,
        transportCost: product.transportCost,
        profit: product.profit / product.stock, // per unit profit
        location: product.location,
        date:
          product.date && product.date !== "N/A"
            ? product.date
            : new Date().toLocaleDateString(),
        timestamp: Date.now(),
        pushed: true,
      };

      if (existingKey) {
        // Update stock
        const existingItem = snapshot.val()[existingKey];
        await update(ref(db, `inventory/${existingKey}`), {
          stock: existingItem.stock + 1,
        });
        alert(
          `✅ Stock updated for "${product.product_name}" at ${product.location}`
        );
      } else {
        await push(inventoryRef, newItem);
        alert(
          `✅ 1 unit of "${product.product_name}" added to Inventory (new entry)`
        );
      }

      // Reduce local stock
      setData((prevData) =>
        prevData.map((p) =>
          p.id === productId ? { ...p, stock: p.stock - 1 } : p
        )
      );
    } catch (error) {
      console.error("❌ Firebase push failed:", error);
      alert("Failed to add product to Dashboard.");
    }
  };

  const uniqueCategories = [...new Set(data.map((product) => product.category))];

  return (
    <div className="flex">
      <Sidebar />
      <div className="flex-1 p-4">
        <h1 className="text-2xl font-semibold mb-4">📦 My Inventory</h1>

        {/* 🔍 Search & Filter */}
        <div className="mb-4 flex flex-wrap gap-4">
          <input
            type="text"
            placeholder="🔍 Search Product Name"
            className="border px-3 py-2 rounded w-64"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="border px-3 py-2 rounded"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="">All Categories</option>
            {uniqueCategories.map((category, i) => (
              <option key={i} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>

        {/* 📊 Table */}
        <div className="overflow-x-auto">
          <table className="min-w-full table-auto border border-gray-300">
            <thead className="bg-gray-100">
              <tr>
                <th className="p-2 border">Product Name</th>
                <th className="p-2 border">Category</th>
                <th className="p-2 border">Stock</th>
                <th className="p-2 border">Price</th>
                <th className="p-2 border">Cost Price</th>
                <th className="p-2 border">Transport Cost</th>
                <th className="p-2 border">Profit</th>
                <th className="p-2 border">Location</th>
                <th className="p-2 border">Date</th>
                <th className="p-2 border">Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredData.length > 0 ? (
                filteredData.map((product) => (
                  <tr key={product.id} className="border-t">
                    <td className="p-2">{product.product_name}</td>
                    <td className="p-2">{product.category}</td>
                    <td className="p-2">{product.stock}</td>
                    <td className="p-2">₹{product.price}</td>
                    <td className="p-2">₹{product.costPrice}</td>
                    <td className="p-2">₹{product.transportCost}</td>
                    <td className="p-2">₹{product.profit}</td>
                    <td className="p-2">{product.location}</td>
                    <td className="p-2">{product.date}</td>
                    <td className="p-2">
                      <button
                        onClick={() => addToFirebase(product.id)}
                        className="bg-green-600 text-white px-3 py-1 rounded hover:bg-green-700"
                      >
                        ➕ Add
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="10" className="p-4 text-center text-gray-500">
                    No products found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
