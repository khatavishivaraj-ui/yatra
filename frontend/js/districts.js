const open_ = q => window.open(maps + "search/?api=1&query=" + encodeURIComponent(q), "_blank", "noopener");
let want = "fuel|hospital"; const all = $("shops").onclick;
$("shops").onclick = () => { want = "fuel|hospital"; all() }; $("rfuel").onclick = () => { want = "fuel"; all() }; $("rhosp").onclick = () => { want = "hospital"; all() };