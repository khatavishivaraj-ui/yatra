let map, layer;
try { map = L.map("map").setView([22.5, 79], 4); L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: "© OpenStreetMap contributors" }).addTo(map); layer = L.layerGroup().addTo(map) } catch (e) { $("msg").textContent = "Map could not load. Check your internet." }
async function getJSON(u) { const r = await fetch(u); if (!r.ok) throw new Error(); return r.json() }
async function locate(text) {
    const g = text.match(/^(-?\d+\.\d+), *(-?\d+\.\d+)$/); if (g) return { lat: +g[1], lon: +g[2] }; const [name, state] = text.split(",").map(x => x.trim().toLowerCase());
    const d = await getJSON("https://geocoding-api.open-meteo.com/v1/search?count=10&countryCode=IN&name=" + encodeURIComponent(name));
    const list = d.results || []; const hit = state ? list.find(r => (r.admin1 || "").toLowerCase() === state) : list[0];
    if (!hit) throw new Error("Could not find “" + text + "”. Write it as Town, State."); return { lat: hit.latitude, lon: hit.longitude }
}
function decode(str) {
    let i = 0, lat = 0, lon = 0, out = []; const next = () => { let b, shift = 0, r = 0; do { b = str.charCodeAt(i++) - 63; r |= (b & 31) << shift; shift += 5 } while (b >= 32); return r & 1 ? ~(r >> 1) : r >> 1 };
    while (i < str.length) { lat += next(); lon += next(); out.push([lat / 1e6, lon / 1e6]) } return out
}
const risky = t => t.legs[0].maneuvers.some(m => /express/i.test((m.street_names || []).join(" ")));
function show(trips, n) {
    layer.clearLayers(); const t = trips[n], pts = decode(t.legs[0].shape);
    trips.forEach((o, i) => { if (i !== n) L.polyline(decode(o.legs[0].shape), { color: "#888", weight: 4 }).addTo(layer) });
    const line = L.polyline(pts, { color: "#12743b", weight: 7 }).addTo(layer);
    L.marker(pts[0], { icon: L.divIcon({ className: "", html: `<div style="font-size:30px">${{ Tractor: "🚜", Car: "🚗", Bike: "🏍️" }[$("veh").value]}</div>`, iconSize: [34, 34] }) }).addTo(layer).bindTooltip("Start", { permanent: true }); L.marker(pts[pts.length - 1]).addTo(layer).bindTooltip("End", { permanent: true }); map.fitBounds(line.getBounds(), { padding: [25, 25] });
    [...$("choices").children].forEach((b, i) => b.classList.toggle("on", i === n));
    $("km").value = Math.round(t.summary.length); calc();
    $("steps").innerHTML = ""; t.legs[0].maneuvers.filter((m, i, a) => m.length >= 1 || i === a.length - 1).forEach(m => { const li = document.createElement("li"); li.textContent = m.instruction + (m.length ? " (" + m.length.toFixed(1) + " km)" : ""); $("steps").append(li) })
}
$("find").onclick = async () => {
    const a = $("from").value.trim(), b = $("to").value.trim();
    if (!a || !b) { $("msg").textContent = "Type both Start from and Go to above."; return }
    if (!map) return; $("find").disabled = true; $("msg").textContent = "Finding roads…"; $("choices").innerHTML = ""; $("steps").innerHTML = ""; layer.clearLayers();
    try {
        const q = { locations: [await locate(a), await locate(b)], ...V[$("veh").value].route, alternates: 2, units: "kilometers" };
        const d = await getJSON("https://valhalla1.openstreetmap.de/route?json=" + encodeURIComponent(JSON.stringify(q)));
        const all = [d.trip, ...(d.alternates || []).map(x => x.trip)], trips = $("veh").value === "Car" ? all : all.filter(t => !risky(t));
        if (!trips.length) { $("msg").textContent = "Every road found uses an expressway. Try a nearer town."; return }
        trips.forEach((t, i) => { const btn = document.createElement("button"); btn.textContent = "Road " + (i + 1) + ": " + Math.round(t.summary.length) + " km"; btn.onclick = () => show(trips, i); $("choices").append(btn) });
        $("msg").textContent = "Tap a road to see it."; show(trips, 0)
    }
    catch (e) { $("msg").textContent = e.message || "Could not get the road now. For long trips, try one day’s distance at a time." }
    finally { $("find").disabled = false }
};