import React, { useEffect, useState } from "react";
import Papa from "papaparse";
import Sidebar from "../components/Sidebar";

const ORS_KEY = process.env.REACT_APP_ORS_API_KEY;
if (!ORS_KEY) console.warn("Please set REACT_APP_ORS_API_KEY in .env");

// -------------------- Helper: Geocode --------------------
async function geocodeAddress(text) {
  const url = `https://api.openrouteservice.org/geocode/search?api_key=${ORS_KEY}&text=${encodeURIComponent(
    text
  )}&size=1&boundary.country=IN`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("Geocode failed: " + res.status);
  const j = await res.json();
  if (!j.features || j.features.length === 0) {
    throw new Error("No geocode result for: " + text);
  }
  return j.features[0].geometry.coordinates; // [lon, lat]
}

async function safeGeocode(addr) {
  try {
    return await geocodeAddress(addr + ", India");
  } catch {
    return await geocodeAddress(addr);
  }
}

export default function DeliverySimulation() {
  const [productsData, setProductsData] = useState([]);
  const [uniqueProducts, setUniqueProducts] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState("");
  const [destination, setDestination] = useState("");
  const [simulationLog, setSimulationLog] = useState([]);
  const [warehouseStock, setWarehouseStock] = useState([]);
  const [isSimulating, setIsSimulating] = useState(false);

  // -------------------- Load CSV --------------------
  useEffect(() => {
    Papa.parse(`${process.env.PUBLIC_URL}/data/products_stock.csv`, {
      download: true,
      header: true,
      skipEmptyLines: true,
      complete: (res) => {
        setProductsData(res.data);
        const uniqueNames = Array.from(
          new Set(res.data.map((p) => p["Product Name"].trim()))
        ).sort();
        setUniqueProducts(uniqueNames);
      },
      error: (err) => console.error("CSV Load Error:", err),
    });
  }, []);

  // -------------------- Start Simulation --------------------
  const startSimulation = async () => {
    if (!selectedProduct || !destination)
      return alert("Select product and destination");

    const availableWarehouses = productsData
      .filter(
        (p) => p["Product Name"] === selectedProduct && Number(p.Stock) > 0
      )
      .map((p) => ({ location: p.Location, stock: Number(p.Stock) }));

    if (availableWarehouses.length === 0) {
      return alert("No warehouses have this product in stock!");
    }

    setWarehouseStock(availableWarehouses);
    setSimulationLog([]);
    setIsSimulating(true);

    // Pick nearest warehouse
    let nearestWarehouse = availableWarehouses[0];
    const destCoord = await safeGeocode(destination);

    let minDist = Infinity;
    for (let wh of availableWarehouses) {
      const whCoord = await safeGeocode(wh.location);
      const dist = Math.sqrt(
        Math.pow(whCoord[0] - destCoord[0], 2) +
          Math.pow(whCoord[1] - destCoord[1], 2)
      );
      if (dist < minDist) {
        minDist = dist;
        nearestWarehouse = wh;
      }
    }

    simulateDelivery(nearestWarehouse, destination);
  };

  // -------------------- Simulate Delivery --------------------
  const simulateDelivery = (warehouse, dest) => {
    let steps = 10; // total steps
    let stepCount = 0;

    const interval = setInterval(() => {
      stepCount++;
      setSimulationLog((prev) => [
        ...prev,
        `Step ${stepCount}: ${warehouse.location} -> ${dest} (${Math.round(
          (stepCount / steps) * 100
        )}%)`,
      ]);

      if (stepCount === steps) {
        clearInterval(interval);
        setIsSimulating(false);

        // Deduct stock
        setWarehouseStock((prev) =>
          prev.map((wh) =>
            wh.location === warehouse.location
              ? { ...wh, stock: wh.stock - 1 }
              : wh
          )
        );

        setSimulationLog((prev) => [
          ...prev,
          `✅ Delivery completed! Stock at ${warehouse.location}: ${
            warehouse.stock - 1
          }`,
        ]);
      }
    }, 500); // 500ms per step
  };

  // -------------------- Render --------------------
  return (
    <div className="flex">
      <Sidebar />
      <div className="flex-1 p-6">
        <h1 className="text-2xl font-bold mb-4">📦 Delivery Simulation</h1>

        <select
          value={selectedProduct}
          onChange={(e) => setSelectedProduct(e.target.value)}
          className="border p-2 rounded w-full mb-2"
        >
          <option value="">-- Select Product --</option>
          {uniqueProducts.map((prod, idx) => (
            <option key={idx} value={prod}>
              {prod}
            </option>
          ))}
        </select>

        <input
          type="text"
          placeholder="Enter Destination City"
          value={destination}
          onChange={(e) => setDestination(e.target.value)}
          className="border p-2 rounded w-full mb-2"
        />

        <button
          disabled={isSimulating}
          onClick={startSimulation}
          className="bg-indigo-600 text-white px-4 py-2 rounded"
        >
          {isSimulating ? "Simulating…" : "Start Simulation"}
        </button>

        <div className="mt-4">
          <h3 className="font-semibold">Simulation Log:</h3>
          <div className="bg-gray-100 p-3 rounded max-h-64 overflow-y-auto">
            {simulationLog.map((log, idx) => (
              <div key={idx}>{log}</div>
            ))}
          </div>
        </div>

        <div className="mt-4">
          <h3 className="font-semibold">Warehouse Stock:</h3>
          <ul>
            {warehouseStock.map((wh, idx) => (
              <li key={idx}>
                {wh.location}: {wh.stock} units
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
