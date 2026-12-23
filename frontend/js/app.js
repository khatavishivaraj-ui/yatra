const $ = id => document.getElementById(id), maps = "https://www.google.com/maps/";
function route() { $("route").href = maps + "dir/?api=1&travelmode=driving&destination=" + encodeURIComponent($("to").value || "Dwarka, Gujarat") + ($("from").value ? "&origin=" + encodeURIComponent($("from").value) : "") }
function calc() {
    const [k, s, h, u, p] = ["km", "spd", "hrs", "use", "price"].map(i => +$(i).value);
    if (!(k > 0 && s > 0 && h > 0)) { $("out").textContent = "Enter distance, speed and hours to see your estimate."; return }
    const t = k / s, l = t * u; $("out").innerHTML = `<div><b>${Math.ceil(t / h)}</b>days, one way</div><div><b>${Math.round(l)}</b>litres fuel</div><div><b>₹${Math.round(l * p).toLocaleString("en-IN")}</b>diesel cost</div>`
}
const kinds = [["⛽ Fuel pumps", "petrol pump"], ["🔧 Mechanics", "tractor mechanic", 1], ["🛞 Puncture shops", "tractor tyre puncture shop"], ["🏬 Showrooms", "tractor showroom", 1], ["⚙️ Spare parts", "tractor spare parts", 1], ["🍛 Food and stay", "dhaba with parking"], ["🏥 Hospitals", "hospital"]];
function near() { const w = $("place").value.trim(); $("near").innerHTML = ""; kinds.forEach(([n, q, b]) => { const a = document.createElement("a"); a.className = "btn"; const [icon, ...rest] = n.split(" "), e = document.createElement("span"); e.textContent = icon; a.append(e, rest.join(" ")); a.target = "_blank"; a.rel = "noopener"; a.href = maps + "search/?api=1&query=" + encodeURIComponent(((b && $("brand").value) || "") + " " + q.replace("tractor", $("veh").value.toLowerCase()) + (w ? " near " + w : " near me")); $("near").append(a) }) }
let done = {}; try { done = JSON.parse(localStorage.getItem("check")) || {} } catch (e) { }
["Driving licence, RC, insurance and PUC", "Lights, indicators and rear reflectors work", "Spare tyre tube, jack and tools", "Engine oil, coolant and brakes checked", "Drinking water and first aid box", "No passengers in the trolley", "Avoid driving at night"].forEach((t, i) => { const l = document.createElement("label"), c = document.createElement("input"); c.type = "checkbox"; c.checked = !!done[i]; c.onchange = () => { done[i] = c.checked; progress(); try { localStorage.setItem("check", JSON.stringify(done)) } catch (e) { } }; l.append(c, t); $("check").append(l) });
function progress() { const n = document.querySelectorAll("#check input:checked").length; $("bar").value = n; $("count").textContent = n === 7 ? "All checked. Have a safe trip!" : n + " of 7 checked" }
progress();
["from", "to"].forEach(i => $(i).oninput = route);["km", "spd", "hrs", "use", "price"].forEach(i => $(i).oninput = calc); $("place").oninput = near; $("brand").onchange = near;
const slow = (top_speed, use_primary) => ({ costing: "motor_scooter", costing_options: { motor_scooter: { top_speed, use_primary, use_hills: 0.1 } } });
const V = {
    Tractor: { speed: 22, use: 4, price: 92, route: slow(25, 0.6), brands: ["Mahindra", "Swaraj", "Sonalika", "Massey Ferguson", "John Deere", "Farmtrac", "Powertrac", "New Holland", "Eicher", "Kubota"], warn: "Tractors are banned on many expressways. Do not take one, and check signboards.", last: "No passengers in the trolley" },
    Car: { speed: 55, use: 3.5, price: 95, route: { costing: "auto" }, brands: ["Maruti Suzuki", "Hyundai", "Tata", "Mahindra", "Toyota", "Kia", "Honda", "MG", "Renault", "Skoda", "Volkswagen", "Nissan"], warn: "Wear seat belts and follow speed limits.", last: "Seat belts work for everyone" },
    Bike: { speed: 45, use: 1, price: 95, route: slow(60, 0.8), brands: ["Hero", "Honda", "TVS", "Bajaj", "Royal Enfield", "Yamaha", "Suzuki", "KTM", "Ola Electric", "Ather"], warn: "Bikes are banned on many expressways. Always wear a helmet, rider and pillion.", last: "Helmets for rider and pillion" }
};
function vehicle(changed) {
    const v = V[$("veh").value]; $("spd").value = v.speed; $("use").value = v.use; $("price").value = v.price; $("warn").textContent = v.warn;
    $("brand").innerHTML = ""; $("brand").add(new Option("Any brand", "")); v.brands.forEach(b => $("brand").add(new Option(b)));
    const box = $("check").children[5]; box.lastChild.textContent = v.last; if (changed) { box.firstChild.checked = false; delete done[5] } progress();
    $("choices").innerHTML = ""; $("steps").innerHTML = ""; $("msg").textContent = ""; if (typeof layer !== "undefined" && layer) layer.clearLayers(); calc(); near()
}
$("veh").onchange = vehicle; route(); vehicle();
const to = new URLSearchParams(location.search).get("to"); if (to) { $("to").value = to; route() }