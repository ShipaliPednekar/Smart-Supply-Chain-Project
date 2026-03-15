// src/pages/ReportsPage.js
import React, { useEffect, useState } from "react";
import { ref, onValue } from "firebase/database";
import { db } from "../firebase";
import Sidebar from "../components/Sidebar";
import jsPDF from "jspdf";
import "jspdf-autotable";
import autoTable from "jspdf-autotable"; 
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";

export default function ReportsPage() {
  const [inventory, setInventory] = useState([]);

  useEffect(() => {
    const inventoryRef = ref(db, "inventory");
    onValue(inventoryRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        setInventory(Object.values(data));
      }
    });
  }, []);

  // ✅ Helper function for consistent date formatting
  const formatDate = (item) => {
    if (item.date && item.date !== "N/A") {
      return item.date; // Use CSV date if present
    }
    if (item.timestamp) {
      return new Date(item.timestamp).toLocaleDateString();
    }
    return "N/A";
  };

  // 📑 Download PDF
  const downloadPDF = () => {
    const doc = new jsPDF();
    doc.text("📦 Smart Supply Chain - Inventory Report", 14, 10);

    const tableData = inventory.map((item) => [
      item.item,
      item.category,
      item.stock,
      `₹${item.price}`, // ✅ fixed template literal
      item.location,
      formatDate(item),
    ]);

    autoTable(doc, {
      head: [["Product", "Category", "Stock", "Price", "Location", "Date"]],
      body: tableData,
    });

    doc.save("inventory_report.pdf");
  };

  // 📊 Download Excel
  const downloadExcel = () => {
    const ws = XLSX.utils.json_to_sheet(
      inventory.map((item) => ({
        Product: item.item,
        Category: item.category,
        Stock: item.stock,
        Price: `₹${item.price}`, // ✅ fixed template literal
        Location: item.location,
        Date: formatDate(item),
      }))
    );
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Inventory");
    const excelBuffer = XLSX.write(wb, { bookType: "xlsx", type: "array" });
    saveAs(new Blob([excelBuffer]), "inventory_report.xlsx");
  };

  return (
    <div className="flex">
      <Sidebar />
      <div className="flex-1 p-6">
        <h1 className="text-3xl font-bold mb-6">📑 Reports</h1>

        {/* Buttons */}
        <div className="flex gap-4 mb-6">
          <button
            onClick={downloadPDF}
            className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700"
          >
            📄 Download PDF
          </button>
          <button
            onClick={downloadExcel}
            className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700"
          >
            📊 Download Excel
          </button>
        </div>

        {/* Table Preview */}
        <div className="overflow-x-auto">
          <table className="min-w-full table-auto border border-gray-300">
            <thead className="bg-gray-100">
              <tr>
                <th className="p-2 border">Product</th>
                <th className="p-2 border">Category</th>
                <th className="p-2 border">Stock</th>
                <th className="p-2 border">Price</th>
                <th className="p-2 border">Location</th>
                <th className="p-2 border">Date</th>
              </tr>
            </thead>
            <tbody>
              {inventory.map((item, i) => (
                <tr key={i} className="border-t">
                  <td className="p-2">{item.item}</td>
                  <td className="p-2">{item.category}</td>
                  <td className="p-2">{item.stock}</td>
                  <td className="p-2">₹{item.price}</td>
                  <td className="p-2">{item.location}</td>
                  <td className="p-2">{formatDate(item)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
