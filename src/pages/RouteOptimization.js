// src/pages/RouteOptimization.js
import React, { useEffect, useState } from "react";
import Papa from "papaparse";
import Sidebar from "../components/Sidebar";

const ORS_KEY = process.env.REACT_APP_ORS_API_KEY;
if (!ORS_KEY) console.warn("Please set REACT_APP_ORS_API_KEY in .env");

export default function RouteOptimization() {
  const [products, setProducts] = useState([]);
  const [uniqueProducts, setUniqueProducts] = useState([]);
  const [searchProduct, setSearchProduct] = useState("");
  const [endAddress, setEndAddress] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [log, setLog] = useState("");

  // -------------------- Load Products from CSV --------------------
  useEffect(() => {
    Papa.parse(
      `${process.env.PUBLIC_URL}/data/e-commerecesalesdata/product_details.csv`,
      {
        download: true,
        header: true,
        skipEmptyLines: true,
        complete: (res) => {
          setProducts(res.data);
          const uniqueNames = Array.from(
            new Set(
              res.data
                .map((p) => String(p["Product Name"] || "").trim())
                .filter(Boolean)
            )
          ).sort();
          setUniqueProducts(uniqueNames);
          setLog(`✅ Loaded ${res.data.length} products from CSV`);
        },
        error: (err) => {
          console.error("CSV load error", err);
          setLog("❌ Failed to load CSV: " + err.message);
        },
      }
    );
  }, []);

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

  // -------------------- Fetch Routes --------------------
  const fetchRoutes = async (startCoord, endCoord) => {
    const res = await fetch(
      "https://api.openrouteservice.org/v2/directions/driving-car",
      {
        method: "POST",
        headers: {
          Authorization: ORS_KEY,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ coordinates: [startCoord, endCoord] }),
      }
    );
    if (!res.ok) throw new Error("ORS directions failed");
    const data = await res.json();
    if (!data.routes || data.routes.length === 0) throw new Error("No route data");
    return data.routes[0].summary;
  };

  // -------------------- Search by Product --------------------
  const handleSearchByProduct = async () => {
    setResults([]);
    setLoading(true);
    setLog("");
    try {
      if (!searchProduct || !endAddress) {
        setLog("⚠️ Please select a product and enter delivery address.");
        setLoading(false);
        return;
      }

      const matchingProducts = products.filter((p) =>
        String(p["Product Name"] || "")
          .toLowerCase()
          .includes(searchProduct.toLowerCase())
      );

      if (matchingProducts.length === 0) {
        setLog("❌ No products found with that name.");
        setLoading(false);
        return;
      }

      const productLocations = Array.from(
        new Set(
          matchingProducts.map((p) => p.Location || "").filter(Boolean)
        )
      );

      if (productLocations.length === 0) {
        setLog("❌ No warehouse locations found for this product.");
        setLoading(false);
        return;
      }

      // Geocode warehouses
      const whCoords = [];
      for (let loc of productLocations) {
        try {
          const c = await safeGeocode(loc);
          whCoords.push({ locationName: loc, coord: c });
        } catch (err) {
          console.warn("Failed to geocode", loc);
        }
      }

      if (whCoords.length === 0) {
        setLog("❌ No valid warehouse coordinates found.");
        setLoading(false);
        return;
      }

      // Geocode destination
      const endCoord = await safeGeocode(endAddress);

      // Calculate nearest warehouse
      let nearestWh = null;
      let nearestDist = Infinity;
      for (let wh of whCoords) {
        const dist = Math.sqrt(
          Math.pow(wh.coord[0] - endCoord[0], 2) +
            Math.pow(wh.coord[1] - endCoord[1], 2)
        );
        if (dist < nearestDist) {
          nearestDist = dist;
          nearestWh = wh;
        }
      }

      if (!nearestWh) {
        setLog("❌ Could not determine nearest warehouse.");
        setLoading(false);
        return;
      }

      // -------------------- Fetch routes for all warehouses --------------------
      const routes = [];
      for (let wh of whCoords) {
        try {
          const summary = await fetchRoutes(wh.coord, endCoord);
          routes.push({
            locationName: wh.locationName,
            distanceKm: (summary.distance / 1000).toFixed(2),
            durationMin: (summary.duration / 60).toFixed(1),
            googleMapsLink: `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(
              wh.locationName + ", India"
            )}&destination=${encodeURIComponent(endAddress + ", India")}`,
          });
        } catch {
          console.warn("Failed to fetch route for", wh.locationName);
        }
      }

      
      routes.sort((a, b) => parseFloat(a.distanceKm) - parseFloat(b.distanceKm));

      setResults([
        {
          nearestWarehouse: routes[0].locationName,
          productCount: matchingProducts.length,
          sampleProducts: matchingProducts.slice(0, 5).map((p) => p["Product Name"]),
          routes,
        },
      ]);

      setLog("✅ Search complete.");
    } catch (err) {
      console.error(err);
      setLog("❌ Error: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  // -------------------- Render --------------------
  return (
    <div className="flex">
      <Sidebar />
      <div className="flex-1 p-8">
        <h1 className="text-3xl font-bold text-blue-700 mb-4">🚚 Route Optimization</h1>

        {/* Search by product */}
        <div className="bg-white p-6 rounded shadow mb-6">
          <h2 className="font-semibold mb-2">Search Routes</h2>
          <select
            value={searchProduct}
            onChange={(e) => setSearchProduct(e.target.value)}
            className="border px-3 py-2 rounded w-full mb-2"
          >
            <option value="">-- Select a Product --</option>
            {uniqueProducts.map((prod, idx) => (
              <option key={idx} value={prod}>
                {prod}
              </option>
            ))}
          </select>

          <input
            value={endAddress}
            onChange={(e) => setEndAddress(e.target.value)}
            placeholder="Enter delivery address"
            className="border px-3 py-2 rounded w-full mb-2"
          />

          <button
            onClick={handleSearchByProduct}
            disabled={loading}
            className="bg-indigo-600 text-white px-4 py-2 rounded"
          >
            {loading ? "Searching…" : "Search Routes"}
          </button>

          <div className="mt-2 text-xs text-gray-500">{log}</div>
        </div>

        {/* Results */}
        {results.length > 0 && (
          <div>
            <h2 className="text-xl font-semibold mb-3">Results</h2>
            {results.map((r, idx) => (
              <div key={idx} className="bg-white p-4 rounded shadow mb-3">
                <div className="font-semibold">
                  Nearest Warehouse: {r.nearestWarehouse} ({r.productCount} products)
                </div>
                <div className="text-sm mt-1">
                  Products: {r.sampleProducts.join(", ")}
                </div>

                <h3 className="font-semibold mt-2">All Possible Routes:</h3>
                {r.routes.map((route, i) => (
                  <div key={i} className="p-2 bg-gray-100 rounded mt-1 text-sm">
                    {i === 0 && <strong>Nearest → </strong>}
                    {route.locationName}: {route.distanceKm} km, {route.durationMin} min -{" "}
                    <a
                      href={route.googleMapsLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 underline"
                    >
                      View in Google Maps
                    </a>
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}

        {/* 🌱 Green Supply Chain Analysis */}
        {results.length > 0 && (
          <div className="bg-white p-6 rounded shadow mt-6">
            <h2 className="font-semibold mb-2">🌱 Green Supply Chain Analysis</h2>
            {results.map((r, idx) =>
              r.routes.map((route, i) => {
                const fuelUsed = route.distanceKm * 0.15;
                const co2Emitted = fuelUsed * 2.31;
                return (
                  <div key={i} className="p-3 bg-gray-100 rounded mb-3">
                    <p>
                      <strong>Warehouse:</strong> {route.locationName}
                    </p>
                    <p>
                      <strong>Distance:</strong> {route.distanceKm} km
                    </p>
                    <p>
                      <strong>Fuel Used:</strong> {fuelUsed.toFixed(2)} L
                    </p>
                    <p>
                      <strong>CO₂ Emissions:</strong> {co2Emitted.toFixed(2)} kg
                    </p>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
}
