export async function getRoute(start, end) {
  const apiKey = process.env.REACT_APP_ORS_API_KEY;

  const url = `https://api.openrouteservice.org/v2/directions/driving-car?api_key=${apiKey}&start=${start}&end=${end}`;

  try {
    const res = await fetch(url);
    const data = await res.json();
    return data;
  } catch (error) {
    console.error("❌ Error fetching route:", error);
    return null;
  }
}
