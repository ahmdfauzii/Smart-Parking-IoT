const API_URL = "/api/parking";

const carSvg = "<svg viewBox='0 0 24 24'><path d='M18.92 6.01C18.72 5.42 18.16 5 17.5 5h-11c-.66 0-1.21.42-1.42 1.01L3 12v8c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1h12v1c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-8l-2.08-5.99zM6.5 16c-.83 0-1.5-.67-1.5-1.5S5.67 13 6.5 13s1.5.67 1.5 1.5S7.33 16 6.5 16zm11 0c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zM5 11l1.5-4.5h11L19 11H5z'/></svg>";
const checkSvg = "<svg viewBox='0 0 24 24'><path d='M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z'/></svg>";

function setMsg(text) {
  document.getElementById("toast").innerText = text;
}

async function fetchStatus() {
  try {
    const res = await fetch(API_URL);
    if (!res.ok) throw new Error("HTTP " + res.status);
    const rows = await res.json();
    if (!rows || rows.length === 0) throw new Error("Data kosong");

    const d = rows[0];
    const total = d.total_slots || 10;
    const available = d.available_slots;
    const occupied = Math.max(0, total - available);

    const lastUpdate = new Date(d.updated_at).getTime();
    const isOnline = (Date.now() - lastUpdate) < 15000;
    const connEl = document.getElementById("conn");
    connEl.className = "conn" + (isOnline ? "" : " off");
    document.getElementById("connTxt").innerText = isOnline ? "ESP32 Online" : "ESP32 Offline";

    document.getElementById("avail").innerText = available;
    document.getElementById("occ").innerText = occupied;
    document.getElementById("tot").innerText = total;

    const pct = Math.round((occupied / total) * 100);
    document.getElementById("pct").innerText = pct + "% kapasitas terpakai";
    const bar = document.getElementById("bar");
    bar.style.width = pct + "%";
    bar.style.background = pct >= 100 ? "var(--red)" : pct >= 75 ? "var(--amber)" : "var(--green)";

    const isOpen = !!d.gate_open;
    const g = document.getElementById("gate");
    g.innerText = isOpen ? "BUKA" : "TUTUP";
    g.className = "val gate-val " + (isOpen ? "c-green" : "c-red");

    document.getElementById("ledR").className = "lamp" + (isOpen ? "" : " r-on");
    document.getElementById("ledG").className = "lamp" + (isOpen ? " g-on" : "");
    document.getElementById("gateSub").innerText = isOpen ? "LED Hijau Aktif (D26)" : "LED Merah Aktif (D27)";

    const bg = document.getElementById("btnGate");
    bg.innerText = isOpen ? "Tutup Palang" : "Buka Palang";
    bg.className = isOpen ? "btn-danger" : "btn-primary";

    const s1 = document.getElementById("ir1");
    s1.className = "pill " + (d.ir1 ? "on" : "ok");
    s1.innerHTML = '<span class="dot"></span>IR Masuk (D18): ' + (d.ir1 ? "Terdeteksi" : "Kosong");

    const s2 = document.getElementById("ir2");
    s2.className = "pill " + (d.ir2 ? "on" : "ok");
    s2.innerHTML = '<span class="dot"></span>IR Keluar (D19): ' + (d.ir2 ? "Terdeteksi" : "Kosong");

    let html = "";
    for (let i = 1; i <= total; i++) {
      const isOcc = i <= occupied;
      const num = i < 10 ? "0" + i : i;
      html += `<div class="bay ${isOcc ? "occ" : "avail"}">
        <div class="bay-id">SLOT ${num}</div>
        ${isOcc ? carSvg : checkSvg}
        <div class="bay-st">${isOcc ? "Terisi" : "Tersedia"}</div>
      </div>`;
    }
    document.getElementById("grid").innerHTML = html;
  } catch (err) {
    const connEl = document.getElementById("conn");
    connEl.className = "conn off";
    document.getElementById("connTxt").innerText = "Gagal Konek DB";
  }
}

async function sendCommand(cmd) {
  try {
    setMsg("Mengirim perintah ke ESP32...");
    const res = await fetch(API_URL, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ command: cmd })
    });
    if (!res.ok) throw new Error();
    setMsg("Perintah terkirim, menunggu respon ESP32...");
    setTimeout(fetchStatus, 1000);
  } catch (err) {
    setMsg("Gagal mengirim perintah");
  }
}

function resetSlots() {
  if (!confirm("Reset semua slot parkir kembali menjadi 10/10 kosong?")) return;
  sendCommand("RESET");
}

setInterval(fetchStatus, 1000);
fetchStatus();