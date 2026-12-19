"use strict";
/* AI CCTV ASP SECURE VISION 1.3 - script.js
   Flow: location + dynamic code -> permissions -> dashboard -> camera / monitoring.
   Signaling (Firebase) carries only connection setup data. Video and audio go directly device to device. */

/* FIREBASE CONFIGURATION (UNCHANGED FROM YOUR ORIGINAL CODE) */
const FIREBASE_SIGNAL_CONFIG = Object.freeze({
    apiKey: "AIzaSyDWGVvovHyFHnoA0E0Z61S2gazDlwd5HNs",
    authDomain: "asp--vision.firebaseapp.com",
    databaseURL: "https://asp--vision-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "asp--vision",
    storageBucket: "asp--vision.firebasestorage.app",
    messagingSenderId: "530344887315",
    appId: "1:530344887315:web:b524b75bdcbfc756e06be6",
    measurementId: "G-GZDNFP3XDL"
});

const $ = (id) => document.getElementById(id);
const TZ = "Asia/Karachi", MAX_CAMERAS = 6, CODE_TTL = 60, MAX_ATTEMPTS = 5, LOCK_MS = 300000, GATE_KEY = "asv_gate";
const RTC_CONFIG = { iceServers: [] }; /* no STUN/TURN: media stays on the local network */

const REGIONS = {
    punjab: { n: "Punjab", c: ["Lahore", "Faisalabad", "Rawalpindi", "Multan"] },
    sindh: { n: "Sindh", c: ["Karachi", "Hyderabad", "Sukkur", "Larkana"] },
    kp: { n: "Khyber Pakhtunkhwa", c: ["Peshawar", "Mardan", "Mingora", "Abbottabad"] },
    balochistan: { n: "Balochistan", c: ["Quetta", "Gwadar", "Turbat", "Khuzdar"] },
    gb: { n: "Gilgit-Baltistan", c: ["Gilgit", "Skardu", "Chilas", "Aliabad (Hunza)"] },
    ajk: { n: "Azad Jammu & Kashmir", c: ["Muzaffarabad", "Mirpur", "Kotli", "Rawalakot"] },
    ict: { n: "Islamabad Capital Territory (Federal Capital)", c: [] }
};
const ISB = "Islamabad (Federal Capital)";

const INFO = {
    dynamicPasscode: ["Security Gate", "This gate protects the system. Choose your country, province or state, and city. The live local time then appears. Enter the access code for this moment. You have 5 attempts; after that the gate locks for 5 minutes."],
    locationSelect: ["Location", "Choose where you are. Your selection is shown live in the header together with the local date and time."],
    permissions: ["Device Permissions", "Microphone: for camera sound. Camera: front and back cameras. Location: requested for your device. The system starts only after all three are allowed. Your position is not stored or sent anywhere."],
    systemStatus: ["System Status", "Shows that the system is ready, your selected location, and the live local date and time."],
    surveillanceAudio: ["Camera and Microphone", "Pick the camera and its direction. The microphone switch controls whether this device sends live sound to the monitoring device."],
    pairingLifecycle: ["Pairing Code", "A temporary 6-digit code is shown while the camera waits. It works once, expires after 60 seconds, and disappears as soon as a monitoring device uses it."],
    multiCamera: ["Multi-Camera Monitoring", "Connect from 1 up to 6 cameras at once. Use Add Another Device to pair each additional camera with its own code."],
    viewerPairing: ["Pair a Camera", "Open Start Surveillance on the camera device, then type the 6-digit code shown there. The code must be used within 60 seconds."],
    connectionStats: ["Connection", "Shows the connection state, active cameras out of 6, how long you have been connected, and whether the link is direct on your local network."],
    liveTelemetry: ["Live Camera Information", "Shows the selected camera's direction, measured frame rate, battery level when the device reports it, its city, and your local time."],
    displayModes: ["Audio and Display", "Control sound for all cameras, hide the interface with Clean Mode, use Fullscreen, choose Contain or Cover, or switch Night Mode."],
    connectionSettings: ["Connection Settings", "Auto Reconnect retries a dropped connection a few times with growing pauses. The privacy indicator shows when a live camera stream is active."]
};

const S = { loc: null, db: null, auth: null, offset: 0, autoReconnect: true, sound: false, unlocked: false };
const cam = { stream: null, pc: null, dc: null, ref: null, code: null, timer: null, used: false, monOn: false, emg: false, wake: null, switching: false, facing: "environment", battery: null, pending: [], failTimer: null };
const view = { sessions: new Map(), focus: null, spot: null, seq: 0, startedAt: 0, ticker: null, statsTimer: null };

/* ---------- helpers ---------- */
const text = (id, v) => { const e = $(id); if (e) e.textContent = v; };
const show = (id, on) => $(id).classList.toggle("hidden", !on);
const setToggle = (btn, on) => { btn.setAttribute("aria-checked", String(on)); btn.classList.toggle("active", on); };
const storeGet = () => { try { return JSON.parse(localStorage.getItem(GATE_KEY)) || {}; } catch (e) { return {}; } };
const storeSet = (v) => { try { localStorage.setItem(GATE_KEY, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } };

function notify(message) {
    const n = document.createElement("div");
    n.className = "notification-message";
    n.textContent = message;
    $("notificationContainer").appendChild(n);
    setTimeout(() => n.remove(), 4500);
}

function confirmAction(title, message) {
    return new Promise((resolve) => {
        const d = $("confirmationDialog");
        text("confirmationTitle", title); text("confirmationMessage", message);
        const done = (v) => { $("dialogConfirmButton").onclick = $("dialogCancelButton").onclick = null; d.close(); resolve(v); };
        $("dialogConfirmButton").onclick = () => done(true);
        $("dialogCancelButton").onclick = () => done(false);
        d.showModal();
    });
}

/* ---------- clock (Pakistan time, 12-hour) ---------- */
function clockParts(d = new Date()) {
    const o = {};
    new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour12: true, hour: "2-digit", minute: "2-digit", second: "2-digit", day: "2-digit", month: "2-digit" })
        .formatToParts(d).forEach((p) => { o[p.type] = p.value; });
    return o;
}
const codeAt = (d) => { const p = clockParts(d); return p.hour + p.minute + p.day + p.month; };
const validCodes = () => [codeAt(new Date()), codeAt(new Date(Date.now() - 60000))];

function tick() {
    const d = new Date(), p = clockParts(d);
    const time = `${p.hour}:${p.minute}:${p.second} ${(p.dayPeriod || "").toUpperCase()}`;
    const date = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(d);
    text("gateClockDate", date); text("gateClockTime", time);
    if (S.unlocked) {
        text("headerLiveDate", date); text("headerLiveClock", time);
        text("liveDateTime", `${date} ${time}`); text("cameraLiveDateTime", `${date} ${time}`);
    }
}

/* ---------- gate: location + dynamic code ---------- */
const gate = { country: null, region: "", city: "", ticker: null };

function fillRegions() {
    const s = $("regionSelect");
    s.innerHTML = "";
    s.add(new Option("Select province or state", ""));
    Object.entries(REGIONS).forEach(([k, r]) => s.add(new Option(r.n, k)));
    s.disabled = false;
}
function fillCities() {
    const s = $("citySelect");
    s.innerHTML = "";
    s.add(new Option("Select city", ""));
    if (gate.region) { s.add(new Option(ISB, "Islamabad")); REGIONS[gate.region].c.forEach((c) => s.add(new Option(c, c))); }
    s.disabled = !gate.region;
}
function refreshGateState() {
    const st = storeGet(), locked = (st.lockUntil || 0) > Date.now(), ready = !!gate.city && !locked;
    $("dynamicPasscodeInput").disabled = !ready;
    $("unlockSystemButton").disabled = !ready;
    show("gateLockoutBox", locked);
    text("gateAttemptsText", `${Math.max(0, MAX_ATTEMPTS - (st.fails || 0))} attempts remaining`);
    if (locked) {
        const left = Math.ceil((st.lockUntil - Date.now()) / 1000);
        text("gateLockoutTimer", `${String(Math.floor(left / 60)).padStart(2, "0")}:${String(left % 60).padStart(2, "0")}`);
        if (!gate.ticker) gate.ticker = setInterval(refreshGateState, 1000);
    } else if (gate.ticker) {
        clearInterval(gate.ticker); gate.ticker = null;
        if (st.lockUntil) storeSet({ fails: 0, lockUntil: 0 });
        text("gateAttemptsText", `${MAX_ATTEMPTS} attempts remaining`);
    }
}

function initGate() {
    $("countryList").addEventListener("click", (e) => {
        const b = e.target.closest(".country-option");
        if (!b) return;
        gate.country = b.dataset.country;
        $("countryList").querySelectorAll(".country-option").forEach((x) => x.setAttribute("aria-checked", String(x === b)));
        fillRegions(); gate.region = ""; gate.city = ""; fillCities(); refreshGateState();
    });
    $("regionSelect").addEventListener("change", (e) => { gate.region = e.target.value; gate.city = ""; fillCities(); refreshGateState(); });
    $("citySelect").addEventListener("change", (e) => { gate.city = e.target.value; refreshGateState(); });
    $("togglePasscodeVisibility").addEventListener("click", (e) => {
        const input = $("dynamicPasscodeInput"), hide = input.type === "password";
        input.type = hide ? "text" : "password";
        e.currentTarget.setAttribute("aria-pressed", String(hide));
        e.currentTarget.setAttribute("aria-label", hide ? "Hide code" : "Show code");
        e.currentTarget.querySelector(".eye-open").classList.toggle("hidden", hide);
        e.currentTarget.querySelector(".eye-closed").classList.toggle("hidden", !hide);
    });
    $("dynamicPasscodeInput").addEventListener("input", (e) => { e.target.value = e.target.value.replace(/\D/g, "").slice(0, 8); });
    $("accessGateForm").addEventListener("submit", (e) => {
        e.preventDefault();
        const st = storeGet();
        if ((st.lockUntil || 0) > Date.now() || !gate.city) return;
        const entered = $("dynamicPasscodeInput").value;
        $("dynamicPasscodeInput").value = "";
        if (/^\d{8}$/.test(entered) && validCodes().includes(entered)) {
            storeSet({ fails: 0, lockUntil: 0 });
            text("gateErrorMessage", ""); text("gateSuccessMessage", "Code entered successfully.");
            S.loc = { region: REGIONS[gate.region].n, city: gate.city === "Islamabad" ? ISB : gate.city };
            setTimeout(async () => { show("accessGateOverlay", false); if (await permissionsGranted()) startApp(); else show("permissionGateOverlay", true); }, 900);
        } else {
            const fails = (st.fails || 0) + 1;
            storeSet(fails >= MAX_ATTEMPTS ? { fails, lockUntil: Date.now() + LOCK_MS } : { fails, lockUntil: 0 });
            text("gateSuccessMessage", "");
            text("gateErrorMessage", fails >= MAX_ATTEMPTS ? "Too many incorrect attempts." : "Incorrect code.");
        }
        refreshGateState();
    });
    refreshGateState();
}

/* ---------- permissions ---------- */
function setPerm(id, state) {
    const e = $(id);
    e.textContent = state.toUpperCase();
    e.classList.toggle("granted", state === "granted"); e.classList.toggle("denied", state === "denied");
}
async function askMedia(constraints, id) {
    try { (await navigator.mediaDevices.getUserMedia(constraints)).getTracks().forEach((t) => t.stop()); setPerm(id, "granted"); return true; }
    catch (e) { setPerm(id, "denied"); return false; }
}
async function permissionsGranted() {
    try {
        const r = await Promise.all(["camera", "microphone", "geolocation"].map((n) => navigator.permissions.query({ name: n })));
        return r.every((p) => p.state === "granted");
    } catch (e) { /* this browser cannot report permission state */ }
    try { return localStorage.getItem("asv_perm_ok") === "1"; } catch (e) { return false; }
}
async function requestPermissions() {
    const b = $("allowPermissionsButton");
    b.disabled = true; text("permissionMessage", "");
    if (!navigator.mediaDevices || !window.isSecureContext) {
        text("permissionMessage", "This page must be opened over HTTPS to use the camera and microphone.");
        b.disabled = false; return;
    }
    const mic = await askMedia({ audio: true }, "permMicStatus");
    const cameraOk = await askMedia({ video: true }, "permCameraStatus");
    const loc = await new Promise((res) => {
        if (!navigator.geolocation) return res(false);
        navigator.geolocation.getCurrentPosition(() => res(true), () => res(false), { timeout: 15000 });
    });
    setPerm("permLocationStatus", loc ? "granted" : "denied");
    b.disabled = false;
    if (mic && cameraOk && loc) { startApp(); return; }
    b.textContent = "TRY AGAIN";
    text("permissionMessage", "All three permissions are required. Allow them in your browser's site settings, then try again.");
}

function startApp() {
    S.unlocked = true;
    try { localStorage.setItem("asv_perm_ok", "1"); } catch (e) { /* storage unavailable */ }
    show("permissionGateOverlay", false);
    document.body.classList.remove("app-locked");
    const label = `${S.loc.city}, ${S.loc.region}, Pakistan`;
    text("headerLocationText", label); text("cameraLocationValue", label);
    setToggle($("autoReconnectToggle"), S.autoReconnect);
    tick(); refreshDevices();
}

/* ---------- Firebase signaling ---------- */
function initFirebase() {
    if (!window.firebase || !firebase.database) return false;
    if (!S.db) {
        if (!firebase.apps.length) firebase.initializeApp(FIREBASE_SIGNAL_CONFIG);
        S.db = firebase.database();
        S.auth = firebase.auth ? firebase.auth() : null;
        S.db.ref(".info/serverTimeOffset").on("value", (s) => { S.offset = s.val() || 0; });
    }
    return true;
}
async function ensureAuth() {
    if (!initFirebase()) throw new Error("signaling-unavailable");
    if (S.auth && !S.auth.currentUser) { try { await S.auth.signInAnonymously(); } catch (e) { /* continue; database rules decide access */ } }
}
const sdp = (d) => ({ type: d.type, sdp: d.sdp });
async function addCandidate(pc, pending, json) {
    const c = JSON.parse(json);
    if (!pc.remoteDescription) { pending.push(c); return; }
    try { await pc.addIceCandidate(c); } catch (e) { /* ignore stale candidate */ }
}
async function flushCandidates(pc, pending) {
    while (pending.length) { try { await pc.addIceCandidate(pending.shift()); } catch (e) { /* ignore */ } }
}
async function newCode() {
    for (let i = 0; i < 6; i++) {
        const n = crypto.getRandomValues(new Uint32Array(1))[0] % 1000000, code = String(n).padStart(6, "0");
        if (!(await S.db.ref("signals/" + code).once("value")).exists()) return code;
    }
    throw new Error("code");
}

/* ---------- camera device ---------- */
async function refreshDevices() {
    try {
        const list = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === "videoinput");
        const s = $("cameraSelect");
        s.innerHTML = "";
        s.add(new Option("Automatic (by direction)", ""));
        list.forEach((d, i) => s.add(new Option(d.label || `Camera ${i + 1}`, d.deviceId)));
    } catch (e) { /* device list unavailable */ }
}
function cameraConstraints() {
    const id = $("cameraSelect").value;
    return { video: id ? { deviceId: { exact: id } } : { facingMode: { ideal: cam.facing } }, audio: true };
}
function facingNow() {
    const t = cam.stream && cam.stream.getVideoTracks()[0];
    const f = t && t.getSettings().facingMode;
    return f === "user" || f === "environment" ? f : ($("cameraSelect").value ? "unknown" : cam.facing);
}
const facingLabel = (f) => (f === "user" ? "FRONT" : f === "environment" ? "BACK" : "UNKNOWN");

function applyStream(stream) {
    cam.stream = stream;
    applyAudio();
    show("privacyBanner", true);
    $("localVideo").srcObject = stream;
    show("cameraPlaceholder", false); show("cameraLiveIndicator", true);
    text("cameraPreviewMode", `${facingLabel(facingNow())} CAMERA`);
    text("cameraStatus", "CAMERA LIVE");
}
async function getCameraStream() {
    try { return await navigator.mediaDevices.getUserMedia(cameraConstraints()); }
    catch (e) { const c = cameraConstraints(); c.audio = false; return navigator.mediaDevices.getUserMedia(c); }
}
async function startCamera() {
    $("cameraStartButton").disabled = true;
    try {
        applyStream(await getCameraStream());
        lockScreen();
        await refreshDevices();
        $("cameraStopButton").disabled = false;
        await createPairing();
    } catch (e) {
        stopCamera();
        text("cameraPairingMessage", e.message === "signaling-unavailable" ? "Signaling service is unavailable. Check your internet connection." : "Camera could not start. Check permissions and that no other app is using it.");
    }
}
function swapSenders(next) {
    if (cam.pc) cam.pc.getSenders().forEach((s) => { const x = next.getTracks().find((k) => s.track && k.kind === s.track.kind); if (x) s.replaceTrack(x); });
}
async function restartStream() {
    if (!cam.stream || cam.switching) return;
    cam.switching = true;
    const prev = cam.facing;
    cam.stream.getTracks().forEach((k) => k.stop()); /* the old camera must be released first, or phones cannot open the other one */
    try {
        let next;
        try { next = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { exact: cam.facing } }, audio: true }); }
        catch (e) { next = await getCameraStream(); }
        applyStream(next); swapSenders(next);
    } catch (e) {
        cam.facing = prev;
        try { const back = await getCameraStream(); applyStream(back); swapSenders(back); notify("Could not switch the camera. The previous camera was restored."); }
        catch (x) { stopCamera(); notify("Camera stopped. Press START CAMERA again."); }
    }
    cam.switching = false; sendMeta();
}
function stopCamera() {
    clearInterval(cam.timer); clearTimeout(cam.failTimer);
    closePeer(true);
    if (cam.stream) cam.stream.getTracks().forEach((t) => t.stop());
    cam.stream = null; $("localVideo").srcObject = null;
    show("cameraPlaceholder", true); show("cameraLiveIndicator", false);
    text("cameraStatus", "CAMERA OFFLINE"); text("cameraMicStatusText", "OFF"); show("privacyBanner", false); releaseScreen(); text("cameraPreviewMode", "CAMERA NOT SELECTED");
    text("cameraPairingCode", "------"); text("pairingCodeExpiry", "WAITING FOR CAMERA"); text("cameraPairingMessage", "No active pairing code.");
    $("cameraStartButton").disabled = false; $("cameraStopButton").disabled = true;
}
function closePeer(removeNode) {
    if (cam.ref) { cam.ref.off(); ["answer", "viewerCandidates", "restart", "used"].forEach((k) => cam.ref.child(k).off()); if (removeNode) cam.ref.remove().catch(() => {}); }
    if (cam.dc) { try { cam.dc.close(); } catch (e) { /* closed */ } }
    if (cam.pc) cam.pc.close();
    cam.pc = cam.dc = cam.ref = null; cam.used = false; cam.pending = []; cam.monOn = false; setEmergency(false);
}

async function createPairing() {
    await ensureAuth();
    closePeer(true); clearInterval(cam.timer);
    const pc = new RTCPeerConnection(RTC_CONFIG);
    cam.pc = pc; cam.pending = []; cam.used = false;
    cam.stream.getTracks().forEach((t) => pc.addTrack(t, cam.stream));
    cam.dc = pc.createDataChannel("meta");
    cam.dc.onopen = sendMeta;
    cam.dc.onmessage = (m) => {
        try {
            const c = JSON.parse(m.data);
            if (c.cmd === "facing" && (c.value === "user" || c.value === "environment")) { cam.facing = c.value; $("cameraSelect").value = ""; restartStream(); }
            if (c.cmd === "mic") { cam.monOn = !!c.on; applyAudio(); }
        } catch (e) { /* ignore invalid command */ }
    };
    cam.code = await newCode();
    const ref = S.db.ref("signals/" + cam.code);
    cam.ref = ref;
    pc.onicecandidate = (e) => { if (e.candidate) ref.child("cameraCandidates").push(JSON.stringify(e.candidate)); };
    pc.onconnectionstatechange = () => {
        const st = pc.connectionState;
        if (st === "connected") { clearTimeout(cam.failTimer); text("cameraStatus", "VIEWER CONNECTED"); text("cameraPairingMessage", "Monitoring device connected."); }
        if (st === "failed" || st === "disconnected") {
            text("cameraStatus", "VIEWER DISCONNECTED");
            clearTimeout(cam.failTimer);
            cam.failTimer = setTimeout(() => { if (cam.pc === pc && pc.connectionState !== "connected" && cam.stream) createPairing().catch(() => {}); }, 30000);
        }
    };
    const offer = await pc.createOffer();
    await ref.set({ createdAt: firebase.database.ServerValue.TIMESTAMP, used: false, offer: sdp(offer) });
    ref.onDisconnect().remove();
    await pc.setLocalDescription(offer);

    ref.child("answer").on("value", async (s) => {
        if (!s.exists() || pc.signalingState !== "have-local-offer") return;
        await pc.setRemoteDescription(s.val()); await flushCandidates(pc, cam.pending);
    });
    ref.child("viewerCandidates").on("child_added", (s) => addCandidate(pc, cam.pending, s.val()));
    ref.child("restart").on("value", async (s) => {
        if (!s.exists() || !cam.used || pc.signalingState !== "stable") return;
        const o = await pc.createOffer({ iceRestart: true });
        await pc.setLocalDescription(o);
        await ref.child("answer").remove();
        await ref.child("offer").set({ ...sdp(o), n: Date.now() });
    });
    ref.child("used").on("value", (s) => {
        if (s.val() === true && !cam.used) {
            cam.used = true; clearInterval(cam.timer); ref.onDisconnect().cancel();
            text("cameraPairingCode", "------"); text("pairingCodeExpiry", "CODE USED"); text("cameraPairingMessage", "Code accepted. Connecting...");
        }
    });
    ref.on("value", (s) => {
        if (cam.used && !s.exists() && cam.pc === pc) { notify("Monitoring device disconnected."); createPairing().catch(() => {}); }
    });

    let left = CODE_TTL;
    text("cameraPairingCode", cam.code.replace(/(\d{3})(\d{3})/, "$1 $2"));
    text("cameraPairingMessage", "Enter this code on the monitoring device.");
    const paint = () => text("pairingCodeExpiry", `EXPIRES IN ${left}s`);
    paint();
    cam.timer = setInterval(() => {
        left -= 1; paint();
        if (left <= 0) { clearInterval(cam.timer); if (!cam.used) createPairing().catch(() => {}); }
    }, 1000);
}

const orientNow = () => { const v = $("localVideo"); return v.videoHeight > v.videoWidth ? "portrait" : "landscape"; };
function applyAudio() {
    const on = cam.monOn || cam.emg;
    if (cam.stream) cam.stream.getAudioTracks().forEach((k) => { k.enabled = on; });
    text("cameraMicStatusText", cam.stream ? (on ? "LIVE" : "OFF") : "OFF");
    sendMeta();
}
function setEmergency(on) {
    cam.emg = on;
    const b = $("emergencyButton");
    if (b) { b.setAttribute("aria-pressed", String(on)); b.classList.toggle("active", on); b.querySelector("span").textContent = on ? "STOP TALKING" : "EMERGENCY TALK"; }
    applyAudio();
}
function toggleEmergency() { if (!cam.stream) return notify("Start the camera first."); setEmergency(!cam.emg); }
async function lockScreen() {
    try {
        if (navigator.wakeLock && !cam.wake) { cam.wake = await navigator.wakeLock.request("screen"); cam.wake.addEventListener("release", () => { cam.wake = null; }); }
    } catch (e) { cam.wake = null; }
}
function releaseScreen() { if (cam.wake) { cam.wake.release().catch(() => {}); cam.wake = null; } }
function sendMeta() {
    if (!cam.dc || cam.dc.readyState !== "open") return;
    const b = cam.battery;
    cam.dc.send(JSON.stringify({ facing: facingNow(), mic: cam.monOn || cam.emg, emg: cam.emg, orient: orientNow(), loc: S.loc ? `${S.loc.city}, ${S.loc.region}` : "", battery: b ? { level: b.level, charging: b.charging } : null }));
}
async function initBattery() {
    if (!navigator.getBattery) return;
    try {
        cam.battery = await navigator.getBattery();
        ["levelchange", "chargingchange"].forEach((n) => cam.battery.addEventListener(n, sendMeta));
        setInterval(sendMeta, 20000);
    } catch (e) { /* battery information unavailable */ }
}

/* ---------- monitoring device ---------- */
function emptySlot() {
    const d = document.createElement("div"); d.className = "empty-slot";
    const a = document.createElement("strong"); a.textContent = "ASP SECURE VISION";
    const b = document.createElement("span"); b.textContent = "Camera not connected";
    const c = document.createElement("button"); c.type = "button"; c.className = "secondary-button"; c.textContent = "ADD ANOTHER DEVICE";
    c.onclick = () => $("addAnotherDeviceButton").click();
    d.append(a, b, c);
    return d;
}
function layoutGrid() {
    const n = view.sessions.size, slots = n === 0 ? 1 : [1, 2, 4, 4, 6, 6][n - 1], grid = $("multiCameraGrid");
    grid.className = `multi-camera-grid slots-${slots}${view.spot ? " spotlight" : ""}`;
    grid.querySelectorAll(".empty-slot").forEach((e) => e.remove());
    for (let i = n; n > 0 && i < slots; i++) grid.appendChild(emptySlot());
    show("viewerPlaceholder", n === 0);
    text("activeCameraCountBadge", n); text("sidebarActiveCameras", `${n} / ${MAX_CAMERAS}`);
    text("slotCounterText", n >= MAX_CAMERAS ? "All 6 slots used" : `Max ${MAX_CAMERAS} Cameras`);
    $("addAnotherDeviceButton").disabled = n >= MAX_CAMERAS;
    $("disconnectViewerButton").disabled = n === 0;
}
function viewerState() {
    const live = [...view.sessions.values()].filter((s) => s.pc.connectionState === "connected").length;
    const label = live ? "CONNECTED" : view.sessions.size ? "CONNECTING" : "DISCONNECTED";
    text("connectionStatus", label); text("viewerStatus", label);
    $("connectionStatusDot").classList.toggle("active", !!live);
    const p = $("privacyIndicator"); p.textContent = live ? "ON" : "OFF"; p.classList.toggle("active", !!live);
    if (!view.sessions.size) text("connectionTimer", "00:00:00");
    document.querySelector(".system-status-text").textContent = live ? "MONITORING LIVE" : "SYSTEM READY";
}
function paintFocus() {
    const s = view.sessions.get(view.focus);
    const m = (s && s.meta) || {};
    text("cameraModeValue", s ? facingLabel(m.facing) : "UNKNOWN");
    text("batteryValue", m.battery ? `${Math.round(m.battery.level * 100)}%${m.battery.charging ? " (charging)" : ""}` : "UNAVAILABLE");
    text("cityValue", m.loc || "--");
    text("fpsValue", s && s.fps ? s.fps : "--");
    text("connectionType", s && s.pc.connectionState === "connected" ? s.connType || "CONNECTED" : "NOT CONNECTED");
    view.sessions.forEach((x) => x.tile.classList.toggle("focused", x === s));
}
async function pollStats() {
    for (const s of view.sessions.values()) {
        if (s.pc.connectionState !== "connected") continue;
        try {
            const stats = await s.pc.getStats();
            let fps = null, local = null, pair = null;
            stats.forEach((r) => {
                if (r.type === "inbound-rtp" && r.kind === "video") {
                    if (typeof r.framesPerSecond === "number") fps = r.framesPerSecond;
                    else if (s.lastFrames) fps = (r.framesDecoded - s.lastFrames.n) / ((r.timestamp - s.lastFrames.t) / 1000);
                    s.lastFrames = { n: r.framesDecoded, t: r.timestamp };
                }
                if (r.type === "candidate-pair" && (r.nominated || r.state === "succeeded") && r.selected !== false) pair = r;
            });
            if (pair) stats.forEach((r) => { if (r.id === pair.localCandidateId) local = r; });
            s.fps = fps != null && isFinite(fps) ? `${Math.round(fps)} FPS` : "--";
            s.connType = local ? (local.candidateType === "host" ? "DIRECT - LOCAL NETWORK" : "NON-LOCAL PATH") : "CONNECTED";
        } catch (e) { s.fps = "--"; }
    }
    paintFocus();
}

const ICONS = {
    sound: "M4 9v6h4l5 4V5L8 9H4z M16.5 8.5a5 5 0 010 7 M19 6a8.5 8.5 0 010 12",
    mute: "M4 9v6h4l5 4V5L8 9H4z M17 9l5 6 M22 9l-5 6",
    flip: "M5 8h11l-3-3 M19 16H8l3 3",
    more: "M12 5v.01 M12 12v.01 M12 19v.01",
    expand: "M4 9V4h5 M20 9V4h-5 M4 15v5h5 M20 15v5h-5"
};
function icon(name) {
    const ns = "http://www.w3.org/2000/svg", s = document.createElementNS(ns, "svg"), p = document.createElementNS(ns, "path");
    s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("fill", "none"); s.setAttribute("aria-hidden", "true");
    p.setAttribute("d", ICONS[name]); p.setAttribute("stroke", "currentColor"); p.setAttribute("stroke-width", "2");
    p.setAttribute("stroke-linecap", "round"); p.setAttribute("stroke-linejoin", "round");
    s.appendChild(p);
    return s;
}
function sendCmd(sess, obj) {
    if (sess.channel && sess.channel.readyState === "open") { sess.channel.send(JSON.stringify(obj)); return true; }
    return false;
}
function setSpot(id) {
    view.spot = view.spot === id ? null : id;
    $("multiCameraGrid").classList.toggle("spotlight", !!view.spot);
    view.sessions.forEach((s) => s.tile.classList.toggle("spot-tile", s.id === view.spot));
}
function handleEmergency(sess) {
    const on = !!sess.meta.emg;
    if (on && !sess.emg) {
        sess.emg = true; sess.video.muted = false; sess.paintSound();
        sess.tile.classList.add("emergency"); notify(`Camera ${sess.id} wants to speak.`);
    } else if (!on && sess.emg) {
        sess.emg = false; sess.video.muted = !sess.soundOn; sess.paintSound();
        sess.tile.classList.remove("emergency");
    }
}

function buildTile(id) {
    const tile = document.createElement("article");
    tile.className = "camera-feed-tile"; tile.dataset.orientation = "landscape";
    const head = document.createElement("div"); head.className = "tile-header";
    const title = document.createElement("strong"); title.textContent = `CAMERA ${id}`;
    const rm = document.createElement("button"); rm.type = "button"; rm.className = "tile-remove-btn"; rm.textContent = "REMOVE";
    head.append(title, rm);
    const wrap = document.createElement("div"); wrap.className = "tile-video-wrapper";
    const video = document.createElement("video"); video.autoplay = true; video.playsInline = true; video.muted = true;
    video.disablePictureInPicture = true; video.style.objectFit = $("fitModeSelect").value;
    wrap.appendChild(video);
    const foot = document.createElement("div"); foot.className = "tile-footer";
    const info = document.createElement("span"); info.textContent = "CONNECTING";
    const btns = document.createElement("div"); btns.className = "tile-buttons";
    const mk = (name, tip) => { const b = document.createElement("button"); b.type = "button"; b.className = "tile-icon"; b.dataset.tip = tip; b.setAttribute("aria-label", tip); b.appendChild(icon(name)); return b; };
    const snd = mk("sound", ""), flip = mk("flip", "Switch front or back camera"), spot = mk("expand", "Enlarge or restore this camera"), more = mk("more", "Camera details");
    btns.append(snd, flip, spot, more); foot.append(info, btns);
    tile.append(head, wrap, foot);
    const paintSound = () => {
        const tip = video.muted ? "Sound is off. Click to listen." : "Sound is on. Click to mute.";
        snd.replaceChildren(icon(video.muted ? "mute" : "sound")); snd.dataset.tip = tip; snd.setAttribute("aria-label", tip);
    };
    paintSound();
    video.addEventListener("resize", () => { tile.dataset.orientation = video.videoHeight > video.videoWidth ? "portrait" : "landscape"; });
    return { tile, video, info, rm, paintSound, snd, flip, spot, more };
}

async function connectViewer() {
    const input = $("viewerPairingCode"), code = input.value.trim();
    const msg = (t) => text("viewerConnectionMessage", t);
    if (!/^\d{6}$/.test(code)) return msg("Enter the 6-digit code shown on the camera device.");
    if (view.sessions.size >= MAX_CAMERAS) return msg("All 6 camera slots are in use.");
    if ([...view.sessions.values()].some((s) => s.code === code)) return msg("This camera is already connected.");
    $("connectViewerButton").disabled = true;
    try {
        await ensureAuth();
        const ref = S.db.ref("signals/" + code), snap = await ref.once("value"), d = snap.val();
        const age = Date.now() + S.offset - ((d && d.createdAt) || 0);
        if (!d || d.used || !d.offer || age > CODE_TTL * 1000) throw new Error("invalid");
        await createSession(code, ref, d);
        input.value = ""; msg("Camera connected.");
        notify("Camera is ON and live."); 
    } catch (e) {
        msg(e.message === "signaling-unavailable" ? "Signaling service is unavailable. Check your internet connection." : "Invalid or expired code.");
    }
    $("connectViewerButton").disabled = false;
}

async function createSession(code, ref, data) {
    const id = ++view.seq, pc = new RTCPeerConnection(RTC_CONFIG), t = buildTile(id);
    const sess = { id, code, pc, ref, tile: t.tile, video: t.video, info: t.info, meta: {}, retry: 0, pending: [], closing: false, lastN: null, timer: null, paintSound: t.paintSound, soundOn: S.sound, emg: false };
    view.sessions.set(id, sess);
    $("multiCameraGrid").appendChild(t.tile);
    layoutGrid(); viewerState();
    t.tile.addEventListener("click", () => { view.focus = id; paintFocus(); });
    t.rm.onclick = () => removeSession(id, true);
    sess.setSound = (on) => { sess.soundOn = on; if (!sess.emg) t.video.muted = !on; sendCmd(sess, { cmd: "mic", on }); t.paintSound(); };
    t.snd.onclick = () => sess.setSound(!sess.soundOn);
    t.flip.onclick = () => { if (!sendCmd(sess, { cmd: "facing", value: sess.meta.facing === "user" ? "environment" : "user" })) notify("Camera is not connected."); };
    t.spot.onclick = () => setSpot(id);
    t.tile.addEventListener("dblclick", () => setSpot(id));
    t.more.onclick = () => { view.focus = id; paintFocus(); setSidebar(true); };
    view.focus = id;

    pc.ontrack = (e) => { t.video.srcObject = e.streams[0]; t.video.play().catch(() => {}); };
    pc.ondatachannel = (e) => {
        sess.channel = e.channel;
        e.channel.onopen = () => sendCmd(sess, { cmd: "mic", on: sess.soundOn });
        e.channel.onmessage = (m) => {
            try {
                sess.meta = JSON.parse(m.data);
                if (sess.meta.orient) t.tile.dataset.orientation = sess.meta.orient;
                t.info.textContent = `${facingLabel(sess.meta.facing)} CAMERA${sess.meta.mic ? " - MIC ON" : ""}`;
                handleEmergency(sess);
                if (view.focus === id) paintFocus();
            } catch (x) { /* ignore invalid message */ }
        };
    };
    pc.onicecandidate = (e) => { if (e.candidate) ref.child("viewerCandidates").push(JSON.stringify(e.candidate)); };
    pc.onconnectionstatechange = () => {
        const st = pc.connectionState;
        t.tile.classList.toggle("is-live", st === "connected");
        if (st === "connected") { sess.startedAt = sess.startedAt || Date.now(); sess.retry = 0; clearTimeout(sess.timer); t.info.textContent = `${facingLabel(sess.meta.facing)} CAMERA`; }
        if ((st === "failed" || st === "disconnected") && !sess.closing) scheduleRetry(sess);
        viewerState(); paintFocus();
    };
    ref.child("cameraCandidates").on("child_added", (s) => addCandidate(pc, sess.pending, s.val()));
    ref.child("offer").on("value", async (s) => {
        const o = s.val();
        if (!o || !o.n || o.n === sess.lastN || sess.closing) return;
        sess.lastN = o.n;
        await pc.setRemoteDescription({ type: o.type, sdp: o.sdp });
        const a = await pc.createAnswer(); await pc.setLocalDescription(a);
        await ref.child("answer").set(sdp(a));
    });
    ref.on("value", (s) => { if (!s.exists() && !sess.closing) { notify(`Camera ${id} disconnected.`); removeSession(id, false); } });

    await pc.setRemoteDescription(sdp(data.offer));
    await flushCandidates(pc, sess.pending);
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    await ref.update({ answer: sdp(answer), used: true });
    paintFocus();
}

function scheduleRetry(sess) {
    clearTimeout(sess.timer);
    const delays = [3000, 6000, 12000];
    if (!S.autoReconnect) { sess.info.textContent = "DISCONNECTED"; return; }
    if (sess.retry >= delays.length) { sess.info.textContent = "CONNECTION FAILED"; notify(`Camera ${sess.id}: reconnection failed.`); return; }
    sess.info.textContent = `RECONNECTING (${sess.retry + 1}/${delays.length})`;
    sess.timer = setTimeout(() => { sess.retry += 1; sess.ref.child("restart").set(Date.now()).catch(() => {}); if (sess.pc.connectionState !== "connected") scheduleRetry(sess); }, delays[sess.retry]);
}

function removeSession(id, removeNode) {
    const s = view.sessions.get(id);
    if (!s) return;
    s.closing = true; clearTimeout(s.timer);
    s.ref.off(); s.ref.child("cameraCandidates").off(); s.ref.child("offer").off();
    if (removeNode) s.ref.remove().catch(() => {});
    s.pc.close(); s.tile.remove(); view.sessions.delete(id);
    if (view.spot === id) { view.spot = null; $("multiCameraGrid").classList.remove("spotlight"); }
    if (view.focus === id) view.focus = view.sessions.size ? [...view.sessions.keys()].pop() : null;
    layoutGrid(); viewerState(); paintFocus();
}
const removeAllSessions = () => [...view.sessions.keys()].forEach((id) => removeSession(id, true));

/* ---------- navigation and display controls ---------- */
function showWorkspace(kind) {
    show("home", false); show("deviceWorkspace", true);
    show("cameraWorkspace", kind === "camera"); show("viewerWorkspace", kind === "viewer");
    $("sidebarReopenButton").classList.add("hidden");
    if (kind === "viewer") setSidebar(window.innerWidth > 1060);
    window.scrollTo(0, 0);
}
async function goHome(kind) {
    const busy = kind === "camera" ? !!cam.stream : view.sessions.size > 0;
    if (busy && !(await confirmAction("Leave this screen?", kind === "camera" ? "The camera will stop and the pairing code will be removed." : "All connected cameras will be disconnected."))) return;
    if (kind === "camera") stopCamera(); else removeAllSessions();
    exitImmersive();
    show("deviceWorkspace", false); show("home", true);
}
function setSidebar(open) {
    $("monitoringSidebar").classList.toggle("collapsed", !open);
    $("sidebarToggle").setAttribute("aria-expanded", String(open));
    $("sidebarReopenButton").classList.toggle("hidden", open);
}
function syncImmersive() {
    const clean = $("appContainer").classList.contains("clean-mode"), fs = !!document.fullscreenElement;
    show("immersiveExitBar", clean || fs);
    text("immersiveModeTag", clean && fs ? "CLEAN + FULLSCREEN" : clean ? "CLEAN MODE" : "FULLSCREEN");
    setToggle($("cleanModeButton"), clean);
}
function exitImmersive() {
    $("appContainer").classList.remove("clean-mode");
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    syncImmersive();
}

function initControls() {
    $("startSurveillance").onclick = () => showWorkspace("camera");
    $("liveMonitoring").onclick = () => showWorkspace("viewer");
    $("cameraBackButton").onclick = () => goHome("camera");
    $("viewerBackButton").onclick = () => goHome("viewer");
    $("cameraStartButton").onclick = startCamera;
    $("emergencyButton").onclick = toggleEmergency;
    document.addEventListener("visibilitychange", () => {
        if (!cam.stream || document.visibilityState !== "visible") return;
        const k = cam.stream.getVideoTracks()[0];
        if (!k || k.readyState === "ended") { stopCamera(); text("cameraPairingMessage", "Camera stopped because the screen was locked. Press START CAMERA for a new code."); notify("Camera stopped because the screen was locked."); }
        else lockScreen();
    });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && view.spot) setSpot(view.spot); });
    $("cameraStopButton").onclick = stopCamera;
    $("cameraSelect").onchange = restartStream;
    $("localVideo").addEventListener("resize", () => {
        const v = $("localVideo"), portrait = v.videoHeight > v.videoWidth;
        $("localVideoFrame").classList.toggle("portrait", portrait);
        text("cameraOrientationText", portrait ? "PORTRAIT" : "LANDSCAPE");
        sendMeta();
    });
    $("connectViewerButton").onclick = connectViewer;
    $("viewerPairingCode").addEventListener("input", (e) => { e.target.value = e.target.value.replace(/\D/g, "").slice(0, 6); });
    $("viewerPairingCode").addEventListener("keydown", (e) => { if (e.key === "Enter") connectViewer(); });
    $("addAnotherDeviceButton").onclick = () => { $("viewerPairingCode").focus(); $("viewerPairingCard").scrollIntoView({ behavior: "smooth", block: "center" }); text("viewerConnectionMessage", "Enter the code of the next camera."); };
    $("disconnectViewerButton").onclick = async () => { if (await confirmAction("Disconnect all?", "All camera connections will be closed.")) removeAllSessions(); };

    $("sidebarToggle").onclick = () => setSidebar(false);
    $("sidebarReopenButton").onclick = () => setSidebar(true);
    $("viewerSoundButton").onclick = () => {
        S.sound = !S.sound; setToggle($("viewerSoundButton"), S.sound);
        text("viewerSoundStatusLabel", S.sound ? "Sound on" : "Muted");
        view.sessions.forEach((s) => s.setSound(S.sound));
    };
    $("cleanModeButton").onclick = () => {
        const on = !$("appContainer").classList.contains("clean-mode");
        $("appContainer").classList.toggle("clean-mode", on);
        if (on && document.fullscreenEnabled) document.documentElement.requestFullscreen().catch(() => {});
        if (!on && document.fullscreenElement) document.exitFullscreen().catch(() => {});
        syncImmersive();
    };
    $("immersiveBackButton").onclick = exitImmersive;
    document.addEventListener("fullscreenchange", syncImmersive);
    $("fitModeSelect").onchange = (e) => view.sessions.forEach((s) => { s.video.style.objectFit = e.target.value; });
    $("nightModeButton").onclick = () => { const on = document.body.classList.toggle("night-mode"); setToggle($("nightModeButton"), on); };
    $("autoReconnectToggle").onclick = () => { S.autoReconnect = !S.autoReconnect; setToggle($("autoReconnectToggle"), S.autoReconnect); };

    document.addEventListener("click", (e) => {
        const b = e.target.closest("[data-info-key]");
        if (!b || !INFO[b.dataset.infoKey]) return;
        text("infoDialogTitle", INFO[b.dataset.infoKey][0]); text("infoDialogDescription", INFO[b.dataset.infoKey][1]);
        $("infoDialog").showModal();
    });
    $("infoDialogCloseButton").onclick = () => $("infoDialog").close();
    $("allowPermissionsButton").onclick = requestPermissions;
    window.addEventListener("pagehide", () => { if (cam.ref) cam.ref.remove().catch(() => {}); view.sessions.forEach((s) => s.ref.remove().catch(() => {})); });
}

/* ---------- start ---------- */
document.addEventListener("DOMContentLoaded", () => {
    initGate(); initControls(); initBattery(); tick();
    setInterval(tick, 1000);
    setInterval(() => {
        const f = view.sessions.get(view.focus);
        if (f && f.startedAt) { const s = Math.floor((Date.now() - f.startedAt) / 1000); text("connectionTimer", [s / 3600, (s % 3600) / 60, s % 60].map((x) => String(Math.floor(x)).padStart(2, "0")).join(":")); }
    }, 1000);
    setInterval(pollStats, 2000);
});
