let cur, watch;
function item(box, text, links) { const d = document.createElement("div"), p = document.createElement("div"); d.className = "item"; p.textContent = text; d.append(p); (links || []).forEach(([t, h]) => { const a = document.createElement("a"); a.textContent = t; a.href = h; a.target = "_blank"; a.rel = "noopener"; d.append(a) }); box.append(d) }
const here = () => new Promise((ok, no) => navigator.geolocation ? navigator.geolocation.getCurrentPosition(p => ok([p.coords.latitude.toFixed(5), p.coords.longitude.toFixed(5)]), no, { timeout: 10000 }) : no());
const gmap = p => maps + "search/?api=1&query=" + p[0] + "," + p[1], wa = t => "https://wa.me/?text=" + encodeURIComponent(t);
function km(a, b) { const r = Math.PI / 180; return 12742 * Math.asin(Math.sqrt(Math.sin((b[0] - a[0]) * r / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin((b[1] - a[1]) * r / 2) ** 2)) }
$("gps").onclick = async () => { try { $("from").value = (await here()).join(", "); route() } catch (e) { alert("Allow location access, or type your village.") } };
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
$("mic").onclick = () => { if (!SR) return alert("Voice typing does not work in this browser."); const r = new SR(); r.lang = $("lang").value + "-IN"; r.onresult = e => { $("to").value = e.results[0][0].transcript.replace(/[.।]$/, ""); route() }; r.start() };
async function share(title) {
    const x = $("extra"); x.innerHTML = ""; let t = title; try { const p = await here(); t += " My location: " + gmap(p) } catch (e) { t += " (location not available)" }
    item(x, t, [["Send on WhatsApp", wa(t)], ["Send SMS", "sms:?body=" + encodeURIComponent(t)], ["Call 112", "tel:112"]]); x.scrollIntoView({ block: "center" })
}
$("sos").onclick = () => share("SOS! I need help."); $("group").onclick = () => share("I am here on our trip.");
const base = show; show = (trips, n) => { base(trips, n); cur = { t: trips[n], pts: decode(trips[n].legs[0].shape) }; $("extra").innerHTML = ""; stop() };
function need() { $("extra").innerHTML = ""; if (cur && $("steps").children.length) return true; item($("extra"), "First tap Find my road."); return false }
$("shops").onclick = async () => {
    if (!need()) return; const x = $("extra"); item(x, "Searching…"); const step = Math.ceil(cur.pts.length / 60), line = cur.pts.filter((p, i) => i % step === 0 || i === cur.pts.length - 1), a = "(around:2000," + line.map(p => p.join(",")).join(",") + ")";
    try {
        const r = await fetch("https://overpass-api.de/api/interpreter", { method: "POST", body: new URLSearchParams({ data: `[out:json][timeout:40];(nwr${a}[amenity~"^(${want})$"];${want.includes("|") ? `nwr${a}[shop~"^(tyres|car_repair|motorcycle_repair|tractor)$"];` : ""});out center 80;` }) }); if (!r.ok) throw 0; const d = await r.json(); x.innerHTML = "";
        if (!d.elements.length) item(x, "Nothing listed on the free map. Use the nearby search below.");
        d.elements.forEach(e => { const g = e.tags, p = [e.lat ?? e.center.lat, e.lon ?? e.center.lon], ph = g.phone || g["contact:phone"], l = [["Open map", gmap(p)]]; if (ph) l.push(["Call", "tel:" + ph.split(";")[0]]); const m = L.circleMarker(p, { radius: 6, color: "#c62828" }).addTo(layer), name = (g.name || "No name") + " (" + (g.amenity || g.shop).replace("_", " ") + ")"; const tip = document.createElement("span"); tip.textContent = name; m.bindPopup(tip); item(x, name, l) })
    } catch (e) { x.innerHTML = ""; item(x, "Search failed. Try a shorter trip or try again later.") }
};
$("days").onclick = () => { if (!need()) return; const per = +$("spd").value * +$("hrs").value; if (!(per > 0)) return; let sum = 0, day = 1; const x = $("extra"), P = cur.pts; for (let i = 1; i < P.length; i++) { sum += km(P[i - 1], P[i]); if (sum >= per * day) { const q = P[i].join(","); item(x, "Day " + day + ": stop after about " + Math.round(sum) + " km", [["Food and stay", maps + "search/?api=1&query=" + encodeURIComponent("dhaba lodge near " + q)], ["Stop point", gmap(P[i])]]); day++ } } item(x, "Day " + day + ": reach your destination. Rest every 2 to 3 hours.") };
$("wx").onclick = async () => { if (!need()) return; const x = $("extra"), P = cur.pts; for (const [n, p] of [["Start", P[0]], ["Middle", P[P.length >> 1]], ["End", P[P.length - 1]]]) { try { const d = (await getJSON(`https://api.open-meteo.com/v1/forecast?latitude=${p[0]}&longitude=${p[1]}&daily=weather_code,temperature_2m_max,precipitation_probability_max&timezone=Asia%2FKolkata&forecast_days=3`)).daily; d.time.forEach((t, i) => { const w = []; if ([45, 48].includes(d.weather_code[i])) w.push("Fog warning"); if (d.precipitation_probability_max[i] >= 50) w.push("Rain warning"); if (d.temperature_2m_max[i] >= 40) w.push("Heat warning"); item(x, `${n}, ${t}: ${Math.round(d.temperature_2m_max[i])}°C, rain ${d.precipitation_probability_max[i]}%. ${w.join(", ")}`) }) } catch (e) { item(x, n + ": weather not available.") } } };
function say(t) { speechSynthesis.speak(new SpeechSynthesisUtterance(t)) }
function stop() { if (watch != null) { navigator.geolocation.clearWatch(watch); watch = null } if (window.speechSynthesis) speechSynthesis.cancel(); $("voice").textContent = "🔊 Start voice directions" }
$("voice").onclick = () => {
    if (watch != null) return stop(); if (!need() || !window.speechSynthesis || !navigator.geolocation) return; const M = cur.t.legs[0].maneuvers; let i = 1; say(M[0].instruction); $("voice").textContent = "⏹️ Stop voice directions";
    watch = navigator.geolocation.watchPosition(p => { if (i < M.length && km([p.coords.latitude, p.coords.longitude], cur.pts[M[i].begin_shape_index]) < 0.15) { say(M[i].instruction); i++ } }, () => { stop(); item($("extra"), "Allow location access for voice directions.") }, { enableHighAccuracy: true })
};
let R = []; try { R = JSON.parse(localStorage.getItem("reports")) || [] } catch (e) { }
function reports() { $("reports").innerHTML = ""; R.forEach(t => item($("reports"), t, [["Share", wa(t)]])) }
$("rsave").onclick = async () => { let t = $("rtext").value.trim(); if (!t) return; t = $("rtype").value + ": " + t; try { t += " " + gmap(await here()) } catch (e) { } R.unshift(t); try { localStorage.setItem("reports", JSON.stringify(R)) } catch (e) { } $("rtext").value = ""; reports() }; reports();