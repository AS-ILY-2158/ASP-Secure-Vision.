/* =====================================================
   ASP SECURE VISION
   PRIVATE LIVE CAMERA MONITORING SYSTEM
   DYNAMIC PASSCODE + AUDIO + MULTI-CAMERA (1-6) +
   ADAPTIVE ORIENTATION + IMMERSIVE BACK BAR +
   FIREBASE REALTIME DATABASE SIGNALING
===================================================== */

"use strict";

const APP_CONFIG = Object.freeze({
    name: "ASP Secure Vision",
    version: "2.0.0",
    maxCameras: 6,
    minCameras: 1,
    camera: {
        width: { ideal: 1920 },
        height: { ideal: 1080 },
        frameRate: { ideal: 30, max: 30 }
    },
    notificationDuration: 3500
});

const SECURITY_CONFIG = Object.freeze({
    pairingCodeLength: 6,
    pairingCodeExpirySeconds: 120,
    maximumLocalAttempts: 8,
    localAttemptWindowMs: 60000,
    maximumNotificationLength: 250,
    allowedPairingCharacters: /^[0-9]{6}$/,
    allowedPasscodeCharacters: /^[0-9]{8}$/
});

const WEBRTC_CONFIG = Object.freeze({
    iceServers: [],
    iceCandidatePoolSize: 0,
    bundlePolicy: "max-bundle",
    rtcpMuxPolicy: "require"
});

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

const FEATURE_INFO_MAP = Object.freeze({
    dynamicPasscode: {
        title: "8-Digit Dynamic Passcode (HHMMDDMM)",
        description: "Access requires an 8-digit code formed from current 2-digit Hours, 2-digit Minutes, 2-digit Day, and 2-digit Month. It updates automatically as time progresses."
    },
    systemStatus: {
        title: "System Status & Local Telemetry",
        description: "Displays current system readiness, local city/region, and live clock so you can verify real-time operation at a glance."
    },
    surveillanceAudio: {
        title: "Surveillance Microphone Control",
        description: "Controls whether the camera device transmits live sound. Turning Mic Off mutes audio on the surveillance side immediately."
    },
    pairingLifecycle: {
        title: "One-Time & Expiring Pairing Code",
        description: "Each 6-digit pairing code counts down and automatically disappears once expired or once a monitoring device connects using it."
    },
    multiCamera: {
        title: "Multi-Camera Monitoring (1 to 6)",
        description: "Connect at least 1 and up to 6 live cameras simultaneously. Use Add Another Device to pair additional cameras into the live grid."
    },
    connectionStats: {
        title: "Connection & Duration Metrics",
        description: "Shows live connection state, number of active cameras out of 6, session timer, and WebRTC transport status."
    },
    liveTelemetry: {
        title: "Live Device, City & Local Time",
        description: "Displays camera framing mode, measured video FPS, battery availability when supported, city/location, and local date/time."
    },
    displayModes: {
        title: "Audio, Clean Mode, Fit & Fullscreen",
        description: "Control viewer sound, hide interface clutter with Clean Mode, toggle Fullscreen, fit or fill video frames, and switch Night Mode. A Back button stays accessible."
    }
});

const DOM = {
    accessGateOverlay: document.getElementById("accessGateOverlay"),
    accessGateForm: document.getElementById("accessGateForm"),
    dynamicPasscodeInput: document.getElementById("dynamicPasscodeInput"),
    togglePasscodeVisibility: document.getElementById("togglePasscodeVisibility"),
    gateErrorMessage: document.getElementById("gateErrorMessage"),
    gateClockDate: document.getElementById("gateClockDate"),
    gateClockTime: document.getElementById("gateClockTime"),
    gateHintText: document.getElementById("gateHintText"),

    immersiveExitBar: document.getElementById("immersiveExitBar"),
    immersiveBackButton: document.getElementById("immersiveBackButton"),
    immersiveModeTag: document.getElementById("immersiveModeTag"),

    appContainer: document.getElementById("appContainer"),
    mainHeader: document.getElementById("mainHeader"),
    mainContent: document.getElementById("mainContent"),
    mainFooter: document.getElementById("mainFooter"),

    headerLocationText: document.getElementById("headerLocationText"),
    headerLiveClock: document.getElementById("headerLiveClock"),

    dashboard: document.getElementById("home"),
    startSurveillance: document.getElementById("startSurveillance"),
    liveMonitoring: document.getElementById("liveMonitoring"),

    deviceWorkspace: document.getElementById("deviceWorkspace"),
    cameraWorkspace: document.getElementById("cameraWorkspace"),
    viewerWorkspace: document.getElementById("viewerWorkspace"),

    cameraStartButton: document.getElementById("cameraStartButton"),
    cameraStopButton: document.getElementById("cameraStopButton"),
    cameraMicToggleButton: document.getElementById("cameraMicToggleButton"),
    cameraMicStatusText: document.getElementById("cameraMicStatusText"),
    micPermissionHint: document.getElementById("micPermissionHint"),
    cameraOrientationText: document.getElementById("cameraOrientationText"),
    cameraLocationValue: document.getElementById("cameraLocationValue"),
    cameraLiveDateTime: document.getElementById("cameraLiveDateTime"),
    cameraSelect: document.getElementById("cameraSelect"),
    cameraFacing: document.getElementById("cameraFacing"),
    localVideo: document.getElementById("localVideo"),
    localVideoFrame: document.getElementById("localVideoFrame"),
    cameraPlaceholder: document.getElementById("cameraPlaceholder"),
    cameraLiveIndicator: document.getElementById("cameraLiveIndicator"),
    cameraPreviewMode: document.getElementById("cameraPreviewMode"),
    cameraStatus: document.getElementById("cameraStatus"),
    cameraBackButton: document.getElementById("cameraBackButton"),

    viewerBackButton: document.getElementById("viewerBackButton"),
    addAnotherDeviceButton: document.getElementById("addAnotherDeviceButton"),
    activeCameraCountBadge: document.getElementById("activeCameraCountBadge"),
    slotCounterText: document.getElementById("slotCounterText"),
    viewerPairingCard: document.getElementById("viewerPairingCard"),
    multiCameraGrid: document.getElementById("multiCameraGrid"),
    viewerPlaceholder: document.getElementById("viewerPlaceholder"),
    viewerStatus: document.getElementById("viewerStatus"),
    connectViewerButton: document.getElementById("connectViewerButton"),
    disconnectViewerButton: document.getElementById("disconnectViewerButton"),
    viewerPairingCode: document.getElementById("viewerPairingCode"),

    cameraPairingCode: document.getElementById("cameraPairingCode"),
    pairingCodeExpiry: document.getElementById("pairingCodeExpiry"),
    cameraPairingMessage: document.getElementById("cameraPairingMessage"),
    viewerConnectionMessage: document.getElementById("viewerConnectionMessage"),

    systemStatus: document.getElementById("systemStatus"),
    systemStatusText: document.querySelector(".system-status-text"),

    notificationContainer: document.getElementById("notificationContainer"),
    notificationMessage: document.getElementById("notificationMessage"),

    infoDialog: document.getElementById("infoDialog"),
    infoDialogTitle: document.getElementById("infoDialogTitle"),
    infoDialogDescription: document.getElementById("infoDialogDescription"),
    infoDialogCloseButton: document.getElementById("infoDialogCloseButton"),

    confirmationDialog: document.getElementById("confirmationDialog"),
    confirmationTitle: document.getElementById("confirmationTitle"),
    confirmationMessage: document.getElementById("confirmationMessage"),
    dialogCancelButton: document.getElementById("dialogCancelButton"),
    dialogConfirmButton: document.getElementById("dialogConfirmButton")
};

const MONITOR_DOM = {
    sidebar: document.getElementById("monitoringSidebar"),
    sidebarToggle: document.getElementById("sidebarToggle"),
    sidebarReopen: document.getElementById("sidebarReopenButton"),
    viewerSoundButton: document.getElementById("viewerSoundButton"),
    viewerSoundStatusLabel: document.getElementById("viewerSoundStatusLabel"),
    cleanMode: document.getElementById("cleanModeButton"),
    fullscreen: document.getElementById("fullscreenButton"),
    fitMode: document.getElementById("fitModeSelect"),
    nightMode: document.getElementById("nightModeButton"),
    autoReconnect: document.getElementById("autoReconnectToggle"),
    connectionStatus: document.getElementById("connectionStatus"),
    connectionStatusDot: document.getElementById("connectionStatusDot"),
    sidebarActiveCameras: document.getElementById("sidebarActiveCameras"),
    connectionTimer: document.getElementById("connectionTimer"),
    connectionType: document.getElementById("connectionType"),
    cameraMode: document.getElementById("cameraModeValue"),
    fps: document.getElementById("fpsValue"),
    battery: document.getElementById("batteryValue"),
    city: document.getElementById("cityValue"),
    dateTime: document.getElementById("liveDateTime")
};

const APP_STATE = {
    isAuthenticated: false,
    currentMode: "dashboard",
    cameraStream: null,
    selectedCameraId: null,
    cameraFacingMode: "environment",
    cameraActive: false,
    cameraStarting: false,
    surveillanceMicEnabled: false,
    viewerSoundEnabled: false,
    fitMode: "contain",
    notificationTimeout: null,
    activeDialogCallback: null,
    isCleanMode: false,
    isNightMode: false,
    isSidebarCollapsed: false,
    isAutoReconnectEnabled: false,
    isIntentionallyDisconnected: false,
    connectionStartedAt: null,
    connectionTimerInterval: null,
    clockInterval: null,
    statsInterval: null,
    detectedCity: "Peshawar, PK",
    batteryText: "UNAVAILABLE"
};

const FINAL_INTERFACE_STATE = {
    pairingExpiryTimer: null,
    pairingExpiryTimestamp: null,
    generatedPairingCode: null,
    codeConsumed: false,
    initialized: false
};

const SIGNAL_STATE = {
    db: null,
    cameraCode: null,
    cameraSessionRef: null,
    cameraAnswerListener: null,
    cameraViewerCandidatesListener: null,
    cameraAddedCandidateKeys: new Set(),
    viewerSessions: new Map(),
    nextSlotNumber: 1
};

const LOCAL_ATTEMPT_STATE = {
    attempts: [],
    blockedUntil: 0
};

/* =====================================================
   UTILITY HELPERS
===================================================== */
function showElement(el) {
    if (!el) return;
    el.classList.remove("hidden");
}

function hideElement(el) {
    if (!el) return;
    el.classList.add("hidden");
}

function setText(el, val) {
    if (!el) return;
    el.textContent = String(val);
}

function setDisabled(el, disabled) {
    if (!el) return;
    el.disabled = Boolean(disabled);
}

function showNotification(message, duration = APP_CONFIG.notificationDuration) {
    if (!DOM.notificationContainer || !DOM.notificationMessage) {
        console.warn(message);
        return;
    }
    clearTimeout(APP_STATE.notificationTimeout);
    setText(DOM.notificationMessage, String(message).slice(0, SECURITY_CONFIG.maximumNotificationLength));
    showElement(DOM.notificationContainer);
    APP_STATE.notificationTimeout = setTimeout(() => {
        hideElement(DOM.notificationContainer);
    }, duration);
}

function handleApplicationError(error, context = "Application") {
    console.error(`[${context}]`, error);
    const msg = error instanceof Error ? error.message : "An unexpected error occurred.";
    showNotification(`${context}: ${msg}`);
}

/* =====================================================
   DYNAMIC 8-DIGIT PASSCODE ENGINE (HHMMDDMM)
===================================================== */
function computeCurrentDynamicPasscode(dateObj = new Date()) {
    const rawHours = dateObj.getHours() % 12 || 12;
    const hours = String(rawHours).padStart(2, "0");
    const minutes = String(dateObj.getMinutes()).padStart(2, "0");
    const day = String(dateObj.getDate()).padStart(2, "0");
    const month = String(dateObj.getMonth() + 1).padStart(2, "0");
    return `${hours}${minutes}${day}${month}`;
}

function updateGateClockDisplay() {
    const now = new Date();
    const dateStr = new Intl.DateTimeFormat(undefined, {
        day: "2-digit",
        month: "short",
        year: "numeric"
    }).format(now);
    const timeStr = new Intl.DateTimeFormat(undefined, {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true
    }).format(now);

    setText(DOM.gateClockDate, dateStr);
    setText(DOM.gateClockTime, timeStr);
}

function unlockApplicationGate() {
    APP_STATE.isAuthenticated = true;
    hideElement(DOM.accessGateOverlay);
    setText(DOM.gateErrorMessage, "");
    showNotification("Access granted. ASP Secure Vision unlocked.");
}

function handleAccessGateSubmit(event) {
    event.preventDefault();
    if (!DOM.dynamicPasscodeInput) return;

    const entered = DOM.dynamicPasscodeInput.value.replace(/[^0-9]/g, "").trim();
    DOM.dynamicPasscodeInput.value = entered;

    if (!SECURITY_CONFIG.allowedPasscodeCharacters.test(entered)) {
        setText(DOM.gateErrorMessage, "Enter an 8-digit numeric passcode (HHMMDDMM).");
        DOM.dynamicPasscodeInput.focus();
        return;
    }

    const expectedPasscode = computeCurrentDynamicPasscode(new Date());
    if (entered === expectedPasscode) {
        unlockApplicationGate();
    } else {
        setText(DOM.gateErrorMessage, "Passcode does not match current HHMMDDMM time/date.");
        DOM.dynamicPasscodeInput.focus();
    }
}

/* =====================================================
   INFO DIALOG HANDLERS
===================================================== */
function openFeatureInfo(key) {
    const item = FEATURE_INFO_MAP[key];
    if (!item || !DOM.infoDialog) return;
    setText(DOM.infoDialogTitle, item.title);
    setText(DOM.infoDialogDescription, item.description);
    if (typeof DOM.infoDialog.showModal === "function") {
        DOM.infoDialog.showModal();
    } else {
        showNotification(`${item.title}: ${item.description}`, 5000);
    }
}

/* =====================================================
   LIVE CLOCK, LOCATION & BATTERY TELEMETRY
===================================================== */
function formatCurrentDateTime() {
    return new Intl.DateTimeFormat(undefined, {
        year: "numeric",
        month: "short",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true
    }).format(new Date());
}

function updateAllClocksAndTelemetry() {
    updateGateClockDisplay();
    const formatted = formatCurrentDateTime();
    const shortClock = new Intl.DateTimeFormat(undefined, {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true
    }).format(new Date());

    setText(DOM.headerLiveClock, shortClock);
    setText(DOM.cameraLiveDateTime, formatted);
    setText(MONITOR_DOM.dateTime, formatted);

    setText(DOM.headerLocationText, APP_STATE.detectedCity);
    setText(DOM.cameraLocationValue, APP_STATE.detectedCity);
    setText(MONITOR_DOM.city, APP_STATE.detectedCity);
    setText(MONITOR_DOM.battery, APP_STATE.batteryText);
}

async function detectDeviceLocationAndBattery() {
    // Location detection with graceful fallback to current city
    if ("geolocation" in navigator) {
        navigator.geolocation.getCurrentPosition(
            async pos => {
                try {
                    const { latitude, longitude } = pos.coords;
                    const res = await fetch(
                        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${encodeURIComponent(latitude)}&lon=${encodeURIComponent(longitude)}`,
                        { headers: { Accept: "application/json" } }
                    );
                    if (res.ok) {
                        const data = await res.json();
                        const addr = data.address || {};
                        const city = addr.city || addr.town || addr.village || addr.county || "Peshawar";
                        const countryCode = (addr.country_code || "PK").toUpperCase();
                        APP_STATE.detectedCity = `${city}, ${countryCode}`;
                        updateAllClocksAndTelemetry();
                    }
                } catch (_) {
                    // Keep fallback city
                }
            },
            () => {
                // Keep fallback city on permission denial or timeout
            },
            { timeout: 5000, maximumAge: 600000 }
        );
    }

    // Battery API when exposed by browser
    if (typeof navigator.getBattery === "function") {
        try {
            const battery = await navigator.getBattery();
            const syncBattery = () => {
                const pct = Math.round(battery.level * 100);
                APP_STATE.batteryText = battery.charging ? `${pct}% (Charging)` : `${pct}%`;
                setText(MONITOR_DOM.battery, APP_STATE.batteryText);
            };
            syncBattery();
            battery.addEventListener("levelchange", syncBattery);
            battery.addEventListener("chargingchange", syncBattery);
        } catch (_) {
            APP_STATE.batteryText = "UNAVAILABLE";
        }
    }
}

/* =====================================================
   ORIENTATION & IMMERSIVE VIEW MANAGEMENT
===================================================== */
function syncFrameOrientation(frameEl, videoEl, badgeEl) {
    if (!frameEl || !videoEl) return;
    const vw = videoEl.videoWidth;
    const vh = videoEl.videoHeight;

    let mode = "landscape";
    if (vw > 0 && vh > 0) {
        mode = vh > vw ? "portrait" : "landscape";
    } else if (window.matchMedia && window.matchMedia("(orientation: portrait)").matches) {
        mode = "portrait";
    }

    frameEl.dataset.orientation = mode;
    if (badgeEl) {
        setText(badgeEl, mode === "portrait" ? "VERTICAL" : "HORIZONTAL");
    }
}

function updateImmersiveExitBar() {
    const isFullscreen = Boolean(document.fullscreenElement);
    const isClean = Boolean(APP_STATE.isCleanMode);
    const isCoverFit = APP_STATE.fitMode === "cover" && APP_STATE.currentMode === "viewer";

    if (isFullscreen || isClean || isCoverFit) {
        const labels = [];
        if (isClean) labels.push("CLEAN MODE");
        if (isFullscreen) labels.push("FULLSCREEN");
        if (isCoverFit) labels.push("FIT / COVER");
        setText(DOM.immersiveModeTag, labels.join(" • "));
        showElement(DOM.immersiveExitBar);
    } else {
        hideElement(DOM.immersiveExitBar);
    }
}

async function exitAllImmersiveModes() {
    if (APP_STATE.isCleanMode) {
        setCleanMode(false);
    }
    if (APP_STATE.fitMode === "cover") {
        setVideoFitMode("contain");
    }
    if (document.fullscreenElement && typeof document.exitFullscreen === "function") {
        try {
            await document.exitFullscreen();
        } catch (_) {
            // Ignore exit errors
        }
    }
    updateImmersiveExitBar();
    showNotification("Returned to normal view.");
}

/* =====================================================
   WORKSPACE NAVIGATION (SIDEBAR ONLY IN VIEWER)
===================================================== */
function setSystemStatus(msg, isLive = false) {
    setText(DOM.systemStatusText, msg);
    if (DOM.systemStatus) {
        DOM.systemStatus.classList.toggle("is-live", Boolean(isLive));
    }
}

function setCameraStatus(msg) {
    setText(DOM.cameraStatus, msg);
}

function setViewerStatus(msg) {
    setText(DOM.viewerStatus, msg);
}

function openDashboard() {
    APP_STATE.currentMode = "dashboard";
    showElement(DOM.dashboard);
    hideElement(DOM.deviceWorkspace);
    hideElement(DOM.cameraWorkspace);
    hideElement(DOM.viewerWorkspace);
    hideElement(MONITOR_DOM.sidebar);
    hideElement(MONITOR_DOM.sidebarReopen);
    setSystemStatus("SYSTEM READY", false);
    updateImmersiveExitBar();
}

function openCameraWorkspace() {
    if (APP_STATE.cameraActive) {
        showNotification("Stop the active camera before changing workspace.");
        return;
    }

    if (SIGNAL_STATE.viewerSessions.size > 0) {
        disconnectAllViewerCameras();
    }

    APP_STATE.currentMode = "camera";
    hideElement(DOM.dashboard);
    showElement(DOM.deviceWorkspace);
    showElement(DOM.cameraWorkspace);
    hideElement(DOM.viewerWorkspace);

    // Sidebar is strictly for Live Monitoring, never Camera Surveillance
    hideElement(MONITOR_DOM.sidebar);
    hideElement(MONITOR_DOM.sidebarReopen);

    setSystemStatus("SURVEILLANCE LIVE", false);
    setCameraStatus("CAMERA OFFLINE");
    initializeCameraDevices();
    updateImmersiveExitBar();
}

function openViewerWorkspace() {
    APP_STATE.currentMode = "viewer";
    hideElement(DOM.dashboard);
    showElement(DOM.deviceWorkspace);
    hideElement(DOM.cameraWorkspace);
    showElement(DOM.viewerWorkspace);

    if (!APP_STATE.isSidebarCollapsed) {
        showElement(MONITOR_DOM.sidebar);
        hideElement(MONITOR_DOM.sidebarReopen);
    } else {
        hideElement(MONITOR_DOM.sidebar);
        showElement(MONITOR_DOM.sidebarReopen);
    }

    setSystemStatus("MONITORING MODE", SIGNAL_STATE.viewerSessions.size > 0);
    setViewerStatus(SIGNAL_STATE.viewerSessions.size > 0 ? "CONNECTED" : "DISCONNECTED");
    updateMultiCameraGridLayout();
    updateImmersiveExitBar();
}

/* =====================================================
   SURVEILLANCE CAMERA & MICROPHONE MANAGEMENT
===================================================== */
function isCameraSupported() {
    return Boolean(navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === "function");
}

function isWebRTCSupported() {
    return typeof window.RTCPeerConnection === "function";
}

function isSecureCryptoSupported() {
    return Boolean(window.crypto && typeof window.crypto.getRandomValues === "function");
}

function updateMicUI() {
    const enabled = Boolean(APP_STATE.surveillanceMicEnabled);
    setText(DOM.cameraMicStatusText, enabled ? "ON (LIVE)" : "OFF");
    if (DOM.cameraMicToggleButton) {
        DOM.cameraMicToggleButton.textContent = enabled ? "MIC ON" : "MIC OFF";
        DOM.cameraMicToggleButton.setAttribute("aria-pressed", String(enabled));
        DOM.cameraMicToggleButton.classList.toggle("active", enabled);
    }
    if (DOM.micPermissionHint) {
        setText(
            DOM.micPermissionHint,
            enabled
                ? "Microphone is active and streaming sound to connected viewer."
                : "Microphone is muted. Turn ON to allow live sound."
        );
    }
}

async function applyAudioTrackToStream(enableAudio) {
    if (!APP_STATE.cameraStream) return;

    if (!enableAudio) {
        APP_STATE.cameraStream.getAudioTracks().forEach(track => {
            track.enabled = false;
            track.stop();
            APP_STATE.cameraStream.removeTrack(track);
        });
        return;
    }

    try {
        const audioStream = await navigator.mediaDevices.getUserMedia({
            audio: {
                echoCancellation: true,
                noiseSuppression: true,
                autoGainControl: true
            },
            video: false
        });
        const newAudioTrack = audioStream.getAudioTracks()[0];
        if (!newAudioTrack) return;

        APP_STATE.cameraStream.getAudioTracks().forEach(t => t.stop());
        APP_STATE.cameraStream.addTrack(newAudioTrack);

        // Attach audio track to active peer connection if already created
        if (SIGNAL_STATE.cameraPeer) {
            const existingSender = SIGNAL_STATE.cameraPeer.getSenders().find(s => s.track && s.track.kind === "audio");
            if (existingSender) {
                await existingSender.replaceTrack(newAudioTrack);
            } else {
                SIGNAL_STATE.cameraPeer.addTrack(newAudioTrack, APP_STATE.cameraStream);
            }
        }
    } catch (err) {
        APP_STATE.surveillanceMicEnabled = false;
        updateMicUI();
        showNotification("Microphone permission denied or unavailable.");
    }
}

async function toggleSurveillanceMicrophone() {
    APP_STATE.surveillanceMicEnabled = !APP_STATE.surveillanceMicEnabled;
    updateMicUI();

    if (APP_STATE.cameraActive && APP_STATE.cameraStream) {
        await applyAudioTrackToStream(APP_STATE.surveillanceMicEnabled);
        showNotification(
            APP_STATE.surveillanceMicEnabled
                ? "Surveillance microphone ON."
                : "Surveillance microphone OFF."
        );
    }
}

async function initializeCameraDevices() {
    if (!DOM.cameraSelect) return;
    if (!isCameraSupported()) {
        DOM.cameraSelect.innerHTML = `<option value="">Camera API not supported</option>`;
        return;
    }

    try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        const cameras = devices.filter(d => d.kind === "videoinput");
        DOM.cameraSelect.innerHTML = "";

        if (cameras.length === 0) {
            DOM.cameraSelect.innerHTML = `<option value="">No cameras detected</option>`;
            return;
        }

        cameras.forEach((cam, idx) => {
            const opt = document.createElement("option");
            opt.value = cam.deviceId;
            opt.textContent = cam.label || `Camera ${idx + 1}`;
            DOM.cameraSelect.appendChild(opt);
        });

        if (APP_STATE.selectedCameraId) {
            DOM.cameraSelect.value = APP_STATE.selectedCameraId;
        }
        setCameraStatus("CAMERA READY");
    } catch (err) {
        console.error("Camera enumeration error:", err);
    }
}

function buildCameraConstraints() {
    const videoConstraints = {
        width: APP_CONFIG.camera.width,
        height: APP_CONFIG.camera.height,
        frameRate: APP_CONFIG.camera.frameRate
    };

    if (APP_STATE.selectedCameraId) {
        videoConstraints.deviceId = { exact: APP_STATE.selectedCameraId };
    } else {
        videoConstraints.facingMode = { ideal: APP_STATE.cameraFacingMode };
    }

    return {
        video: videoConstraints,
        audio: APP_STATE.surveillanceMicEnabled
            ? { echoCancellation: true, noiseSuppression: true, autoGainControl: true }
            : false
    };
}

async function startCamera() {
    if (APP_STATE.cameraStarting || APP_STATE.cameraActive) return;
    if (!isCameraSupported()) {
        showNotification("Camera access is not supported by this browser.");
        return;
    }
    if (!window.isSecureContext) {
        showNotification("HTTPS or localhost is required for camera access.");
        return;
    }

    APP_STATE.cameraStarting = true;
    setDisabled(DOM.cameraStartButton, true);
    setCameraStatus("STARTING CAMERA...");

    try {
        const stream = await navigator.mediaDevices.getUserMedia(buildCameraConstraints());
        APP_STATE.cameraStream = stream;
        APP_STATE.cameraActive = true;

        DOM.localVideo.srcObject = stream;
        DOM.localVideo.addEventListener("loadedmetadata", () => {
            syncFrameOrientation(DOM.localVideoFrame, DOM.localVideo, DOM.cameraOrientationText);
        }, { once: true });

        await DOM.localVideo.play();
        syncFrameOrientation(DOM.localVideoFrame, DOM.localVideo, DOM.cameraOrientationText);

        hideElement(DOM.cameraPlaceholder);
        showElement(DOM.cameraLiveIndicator);
        setCameraStatus("CAMERA LIVE");
        setSystemStatus("SURVEILLANCE LIVE", true);
        setText(
            DOM.cameraPreviewMode,
            APP_STATE.cameraFacingMode === "user" ? "FRONT CAMERA" : "BACK CAMERA"
        );
        setDisabled(DOM.cameraStopButton, false);

        await initializeCameraDevices();
        createCameraPairingCode();
        showNotification("Camera started and pairing code generated.");
    } catch (error) {
        APP_STATE.cameraActive = false;
        APP_STATE.cameraStream = null;
        setCameraStatus("CAMERA ERROR");
        handleApplicationError(error, "Camera Startup");
    } finally {
        APP_STATE.cameraStarting = false;
        setDisabled(DOM.cameraStartButton, false);
    }
}

function stopCamera() {
    cleanupCameraSignaling();
    clearCameraPairingCode(true);

    if (APP_STATE.cameraStream) {
        APP_STATE.cameraStream.getTracks().forEach(track => track.stop());
        APP_STATE.cameraStream = null;
    }

    APP_STATE.cameraActive = false;

    if (DOM.localVideo) {
        DOM.localVideo.pause();
        DOM.localVideo.srcObject = null;
    }

    showElement(DOM.cameraPlaceholder);
    hideElement(DOM.cameraLiveIndicator);
    setCameraStatus("CAMERA OFFLINE");
    setSystemStatus("SYSTEM READY", false);
    setText(DOM.cameraPreviewMode, "CAMERA NOT SELECTED");
    setText(DOM.cameraOrientationText, "AUTO");
    setDisabled(DOM.cameraStopButton, true);
    showNotification("Camera stopped.");
}

/* =====================================================
   PAIRING CODE GENERATION, EXPIRY & AUTO-DISAPPEAR
===================================================== */
function generateSecurePairingCode() {
    const range = 900000;
    const limit = Math.floor(4294967296 / range) * range;
    const arr = new Uint32Array(1);
    let num;
    do {
        window.crypto.getRandomValues(arr);
        num = arr[0];
    } while (num >= limit);
    return String(100000 + (num % range));
}

function clearCameraPairingCode(resetToWaiting = true) {
    FINAL_INTERFACE_STATE.generatedPairingCode = null;
    FINAL_INTERFACE_STATE.pairingExpiryTimestamp = null;
    FINAL_INTERFACE_STATE.codeConsumed = false;

    if (FINAL_INTERFACE_STATE.pairingExpiryTimer) {
        clearInterval(FINAL_INTERFACE_STATE.pairingExpiryTimer);
        FINAL_INTERFACE_STATE.pairingExpiryTimer = null;
    }

    if (resetToWaiting) {
        setText(DOM.cameraPairingCode, "------");
        setText(DOM.pairingCodeExpiry, "WAITING FOR CAMERA");
        setText(DOM.cameraPairingMessage, "No active pairing code.");
    } else {
        // Code used or expired: remove code visually
        setText(DOM.cameraPairingCode, "------");
    }
}

function consumeAndHideCameraCode(reasonText) {
    if (FINAL_INTERFACE_STATE.pairingExpiryTimer) {
        clearInterval(FINAL_INTERFACE_STATE.pairingExpiryTimer);
        FINAL_INTERFACE_STATE.pairingExpiryTimer = null;
    }
    FINAL_INTERFACE_STATE.codeConsumed = true;
    FINAL_INTERFACE_STATE.generatedPairingCode = null;
    FINAL_INTERFACE_STATE.pairingExpiryTimestamp = null;

    setText(DOM.cameraPairingCode, "------");
    setText(DOM.pairingCodeExpiry, reasonText.toUpperCase());
    setText(DOM.cameraPairingMessage, reasonText);
}

function updatePairingExpiryDisplay() {
    const expiry = FINAL_INTERFACE_STATE.pairingExpiryTimestamp;
    if (!expiry) return;

    const remaining = Math.max(0, Math.ceil((expiry - Date.now()) / 1000));
    if (remaining <= 0) {
        cleanupCameraSignaling();
        consumeAndHideCameraCode("Code expired and removed");
        showNotification("Pairing code expired and was removed.");
        return;
    }
    setText(DOM.pairingCodeExpiry, `Expires in ${remaining}s`);
}

function createCameraPairingCode() {
    clearCameraPairingCode(true);
    const code = generateSecurePairingCode();
    const expiry = Date.now() + SECURITY_CONFIG.pairingCodeExpirySeconds * 1000;

    FINAL_INTERFACE_STATE.generatedPairingCode = code;
    FINAL_INTERFACE_STATE.pairingExpiryTimestamp = expiry;
    FINAL_INTERFACE_STATE.codeConsumed = false;

    setText(DOM.cameraPairingCode, code);
    setText(DOM.cameraPairingMessage, "Code active. It will disappear once used or expired.");
    updatePairingExpiryDisplay();

    startCameraFirebaseSignaling(code, expiry);

    FINAL_INTERFACE_STATE.pairingExpiryTimer = setInterval(() => {
        updatePairingExpiryDisplay();
    }, 1000);
}

/* =====================================================
   FIREBASE REALTIME DATABASE SIGNALING (CAMERA + MULTI-VIEWER)
===================================================== */
function getFirebaseDatabase() {
    if (SIGNAL_STATE.db) return SIGNAL_STATE.db;
    if (typeof window.firebase === "undefined") return null;
    if (!window.firebase.apps.length) {
        window.firebase.initializeApp(FIREBASE_SIGNAL_CONFIG);
    }
    SIGNAL_STATE.db = window.firebase.database();
    return SIGNAL_STATE.db;
}

function cleanupCameraSignaling() {
    if (SIGNAL_STATE.cameraSessionRef) {
        if (SIGNAL_STATE.cameraAnswerListener) {
            SIGNAL_STATE.cameraSessionRef.child("answer").off("value", SIGNAL_STATE.cameraAnswerListener);
        }
        if (SIGNAL_STATE.cameraViewerCandidatesListener) {
            SIGNAL_STATE.cameraSessionRef.child("viewerCandidates").off("child_added", SIGNAL_STATE.cameraViewerCandidatesListener);
        }
        SIGNAL_STATE.cameraSessionRef.remove().catch(() => {});
    }

    if (SIGNAL_STATE.cameraPeer) {
        SIGNAL_STATE.cameraPeer.close();
        SIGNAL_STATE.cameraPeer = null;
    }

    SIGNAL_STATE.cameraSessionRef = null;
    SIGNAL_STATE.cameraCode = null;
    SIGNAL_STATE.cameraAnswerListener = null;
    SIGNAL_STATE.cameraViewerCandidatesListener = null;
    SIGNAL_STATE.cameraAddedCandidateKeys.clear();
}

async function startCameraFirebaseSignaling(code, expiryTimestamp) {
    const db = getFirebaseDatabase();
    if (!db) {
        showNotification("Firebase SDK not loaded.");
        return;
    }

    cleanupCameraSignaling();

    const sessionRef = db.ref(`signals/${code}`);
    SIGNAL_STATE.cameraCode = code;
    SIGNAL_STATE.cameraSessionRef = sessionRef;
    SIGNAL_STATE.cameraAddedCandidateKeys.clear();

    const peer = new RTCPeerConnection(WEBRTC_CONFIG);
    SIGNAL_STATE.cameraPeer = peer;

    if (APP_STATE.cameraStream) {
        APP_STATE.cameraStream.getTracks().forEach(track => {
            peer.addTrack(track, APP_STATE.cameraStream);
        });
    }

    peer.addEventListener("icecandidate", event => {
        if (!event.candidate || !SIGNAL_STATE.cameraSessionRef) return;
        SIGNAL_STATE.cameraSessionRef.child("cameraCandidates").push({
            candidate: event.candidate.candidate,
            sdpMid: event.candidate.sdpMid,
            sdpMLineIndex: event.candidate.sdpMLineIndex
        }).catch(() => {});
    });

    const offer = await peer.createOffer();
    await peer.setLocalDescription(offer);

    await sessionRef.set({
        createdAt: Date.now(),
        expiresAt: expiryTimestamp,
        used: false,
        micEnabled: Boolean(APP_STATE.surveillanceMicEnabled),
        offer: { type: offer.type, sdp: offer.sdp },
        answer: null
    });

    SIGNAL_STATE.cameraAnswerListener = sessionRef.child("answer").on("value", async snapshot => {
        const answer = snapshot.val();
        if (!answer || !answer.type || !answer.sdp) return;

        if (peer.signalingState !== "stable") {
            await peer.setRemoteDescription(new RTCSessionDescription(answer));
        }

        // Mark code as consumed and automatically hide it from camera screen
        sessionRef.child("used").set(true).catch(() => {});
        consumeAndHideCameraCode("Code used & removed after pairing");
    });

    SIGNAL_STATE.cameraViewerCandidatesListener = sessionRef.child("viewerCandidates").on("child_added", async snap => {
        const cand = snap.val();
        if (!cand || SIGNAL_STATE.cameraAddedCandidateKeys.has(snap.key)) return;
        SIGNAL_STATE.cameraAddedCandidateKeys.add(snap.key);
        try {
            await peer.addIceCandidate(new RTCIceCandidate(cand));
        } catch (_) {}
    });
}

/* =====================================================
   MULTI-CAMERA VIEWER ENGINE (1 TO 6 CAMERAS)
===================================================== */
function updateMultiCameraGridLayout() {
    const count = SIGNAL_STATE.viewerSessions.size;
    setText(DOM.activeCameraCountBadge, String(count));
    setText(MONITOR_DOM.sidebarActiveCameras, `${count} / ${APP_CONFIG.maxCameras}`);
    setText(DOM.slotCounterText, count === 0 ? "Min 1 / Max 6 Cameras" : `${count} of 6 Active`);

    if (DOM.multiCameraGrid) {
        DOM.multiCameraGrid.className = `multi-camera-grid cameras-count-${count}`;
    }

    if (count > 0) {
        hideElement(DOM.viewerPlaceholder);
        setDisabled(DOM.disconnectViewerButton, false);
        setSystemStatus("MONITORING LIVE", true);
        if (!APP_STATE.connectionStartedAt) {
            APP_STATE.connectionStartedAt = Date.now();
            startConnectionDurationTimer();
        }
    } else {
        showElement(DOM.viewerPlaceholder);
        setDisabled(DOM.disconnectViewerButton, true);
        setSystemStatus("MONITORING MODE", false);
        stopConnectionDurationTimer();
    }

    setDisabled(DOM.addAnotherDeviceButton, count >= APP_CONFIG.maxCameras);
}

function createCameraTileElement(slotId, code) {
    const tile = document.createElement("div");
    tile.className = "camera-feed-tile";
    tile.dataset.slotId = slotId;
    tile.dataset.orientation = "landscape";

    tile.innerHTML = `
        <div class="tile-header">
            <span class="tile-badge">CAM #${code}</span>
            <span class="tile-status" data-role="status">CONNECTING</span>
            <button type="button" class="tile-remove-btn" data-role="remove" title="Remove Camera">✕</button>
        </div>
        <div class="tile-video-wrapper">
            <video autoplay playsinline ${APP_STATE.viewerSoundEnabled ? "" : "muted"}></video>
        </div>
        <div class="tile-footer">
            <span data-role="orientation">AUTO</span>
            <span data-role="audio">AUDIO: CHECKING</span>
        </div>
    `;

    const removeBtn = tile.querySelector('[data-role="remove"]');
    removeBtn?.addEventListener("click", () => {
        removeViewerSession(slotId);
    });

    DOM.multiCameraGrid?.appendChild(tile);
    return tile;
}

function removeViewerSession(slotId) {
    const session = SIGNAL_STATE.viewerSessions.get(slotId);
    if (!session) return;

    if (session.cameraCandidatesListener && session.sessionRef) {
        session.sessionRef.child("cameraCandidates").off("child_added", session.cameraCandidatesListener);
    }
    if (session.peer) {
        session.peer.close();
    }
    if (session.tileEl && session.tileEl.parentNode) {
        session.tileEl.parentNode.removeChild(session.tileEl);
    }

    SIGNAL_STATE.viewerSessions.delete(slotId);
    updateMultiCameraGridLayout();

    if (SIGNAL_STATE.viewerSessions.size === 0) {
        setViewerStatus("DISCONNECTED");
        updateConnectionStatusDisplay("DISCONNECTED");
        setText(DOM.viewerConnectionMessage, "All cameras disconnected.");
    }
}

function disconnectAllViewerCameras() {
    Array.from(SIGNAL_STATE.viewerSessions.keys()).forEach(id => removeViewerSession(id));
    showNotification("All camera connections closed.");
}

async function connectViewerWithFirebase(code) {
    if (SIGNAL_STATE.viewerSessions.size >= APP_CONFIG.maxCameras) {
        showNotification(`Maximum ${APP_CONFIG.maxCameras} cameras can be monitored at once.`);
        return;
    }

    const db = getFirebaseDatabase();
    if (!db) {
        showNotification("Firebase SDK not loaded.");
        return;
    }

    setViewerStatus("CONNECTING");
    updateConnectionStatusDisplay("CONNECTING");
    setText(DOM.viewerConnectionMessage, `Pairing code ${code}...`);

    try {
        const sessionRef = db.ref(`signals/${code}`);
        const snap = await sessionRef.get();
        const data = snap.val();

        if (!data || !data.offer) {
            setText(DOM.viewerConnectionMessage, "Invalid or already used pairing code.");
            setViewerStatus(SIGNAL_STATE.viewerSessions.size > 0 ? "CONNECTED" : "DISCONNECTED");
            showNotification("Pairing code not found or already used.");
            return;
        }

        if (typeof data.expiresAt === "number" && Date.now() >= data.expiresAt) {
            setText(DOM.viewerConnectionMessage, "Pairing code has expired.");
            setViewerStatus(SIGNAL_STATE.viewerSessions.size > 0 ? "CONNECTED" : "DISCONNECTED");
            showNotification("Pairing code expired.");
            return;
        }

        const slotId = `cam-${SIGNAL_STATE.nextSlotNumber++}`;
        const tileEl = createCameraTileElement(slotId, code);
        const videoEl = tileEl.querySelector("video");
        const statusEl = tileEl.querySelector('[data-role="status"]');
        const orientEl = tileEl.querySelector('[data-role="orientation"]');
        const audioEl = tileEl.querySelector('[data-role="audio"]');

        const remoteStream = new MediaStream();
        if (videoEl) {
            videoEl.srcObject = remoteStream;
            videoEl.style.objectFit = APP_STATE.fitMode;
            videoEl.muted = !APP_STATE.viewerSoundEnabled;
        }

        const peer = new RTCPeerConnection(WEBRTC_CONFIG);
        const addedKeys = new Set();

        const sessionObj = {
            slotId,
            code,
            peer,
            sessionRef,
            tileEl,
            videoEl,
            remoteStream,
            cameraCandidatesListener: null
        };
        SIGNAL_STATE.viewerSessions.set(slotId, sessionObj);
        updateMultiCameraGridLayout();

        peer.addTransceiver("video", { direction: "recvonly" });
        peer.addTransceiver("audio", { direction: "recvonly" });

        peer.addEventListener("icecandidate", event => {
            if (!event.candidate) return;
            sessionRef.child("viewerCandidates").push({
                candidate: event.candidate.candidate,
                sdpMid: event.candidate.sdpMid,
                sdpMLineIndex: event.candidate.sdpMLineIndex
            }).catch(() => {});
        });

        peer.addEventListener("track", event => {
            remoteStream.addTrack(event.track);
            if (event.track.kind === "audio" && audioEl) {
                setText(audioEl, "AUDIO: STREAMING");
            }
            if (videoEl) {
                videoEl.play().catch(() => {});
                videoEl.addEventListener("loadedmetadata", () => {
                    syncFrameOrientation(tileEl, videoEl, orientEl);
                });
                syncFrameOrientation(tileEl, videoEl, orientEl);
            }
        });

        peer.addEventListener("connectionstatechange", () => {
            const state = peer.connectionState;
            if (statusEl) setText(statusEl, state.toUpperCase());
            if (state === "connected") {
                setViewerStatus("CONNECTED");
                updateConnectionStatusDisplay("CONNECTED");
                setText(DOM.viewerConnectionMessage, `Camera #${code} connected.`);
                startFPSCounter(videoEl);
            } else if (state === "failed" || state === "closed") {
                removeViewerSession(slotId);
            }
        });

        await peer.setRemoteDescription(new RTCSessionDescription(data.offer));
        const answer = await peer.createAnswer();
        await peer.setLocalDescription(answer);

        await sessionRef.child("answer").set({
            type: answer.type,
            sdp: answer.sdp
        });

        sessionObj.cameraCandidatesListener = sessionRef.child("cameraCandidates").on("child_added", async cSnap => {
            const cVal = cSnap.val();
            if (!cVal || addedKeys.has(cSnap.key)) return;
            addedKeys.add(cSnap.key);
            try {
                await peer.addIceCandidate(new RTCIceCandidate(cVal));
            } catch (_) {}
        });

        DOM.viewerPairingCode.value = "";
        showNotification(`Connected camera #${code}.`);
    } catch (error) {
        handleApplicationError(error, "Viewer Signaling");
    }
}

/* =====================================================
   SIDEBAR CONTROLS, SOUND, FIT MODE, CLEAN & NIGHT MODE
===================================================== */
function startConnectionDurationTimer() {
    stopConnectionDurationTimer();
    const render = () => {
        if (!APP_STATE.connectionStartedAt || !MONITOR_DOM.connectionTimer) return;
        const sec = Math.floor((Date.now() - APP_STATE.connectionStartedAt) / 1000);
        const h = String(Math.floor(sec / 3600)).padStart(2, "0");
        const m = String(Math.floor((sec % 3600) / 60)).padStart(2, "0");
        const s = String(sec % 60).padStart(2, "0");
        setText(MONITOR_DOM.connectionTimer, `${h}:${m}:${s}`);
    };
    render();
    APP_STATE.connectionTimerInterval = setInterval(render, 1000);
}

function stopConnectionDurationTimer() {
    if (APP_STATE.connectionTimerInterval) {
        clearInterval(APP_STATE.connectionTimerInterval);
        APP_STATE.connectionTimerInterval = null;
    }
    APP_STATE.connectionStartedAt = null;
    setText(MONITOR_DOM.connectionTimer, "00:00:00");
}

function updateConnectionStatusDisplay(status) {
    setText(MONITOR_DOM.connectionStatus, status);
    setText(MONITOR_DOM.connectionType, status === "CONNECTED" ? "WEBRTC LAN" : "NOT CONNECTED");
    if (MONITOR_DOM.connectionStatusDot) {
        MONITOR_DOM.connectionStatusDot.dataset.status = status;
    }
}

let fpsInterval = null;
function startFPSCounter(videoEl) {
    if (fpsInterval) clearInterval(fpsInterval);
    if (!videoEl || typeof videoEl.getVideoPlaybackQuality !== "function") return;
    let prev = videoEl.getVideoPlaybackQuality().totalVideoFrames || 0;
    fpsInterval = setInterval(() => {
        if (SIGNAL_STATE.viewerSessions.size === 0) {
            setText(MONITOR_DOM.fps, "--");
            return;
        }
        const curr = videoEl.getVideoPlaybackQuality().totalVideoFrames || 0;
        const diff = Math.max(0, curr - prev);
        prev = curr;
        setText(MONITOR_DOM.fps, `${diff} FPS`);
    }, 1000);
}

function setViewerSoundEnabled(enabled) {
    APP_STATE.viewerSoundEnabled = Boolean(enabled);
    if (MONITOR_DOM.viewerSoundButton) {
        MONITOR_DOM.viewerSoundButton.setAttribute("aria-checked", String(APP_STATE.viewerSoundEnabled));
    }
    setText(
        MONITOR_DOM.viewerSoundStatusLabel,
        APP_STATE.viewerSoundEnabled ? "Sound Unmuted" : "Sound Muted"
    );
    SIGNAL_STATE.viewerSessions.forEach(sess => {
        if (sess.videoEl) {
            sess.videoEl.muted = !APP_STATE.viewerSoundEnabled;
            if (APP_STATE.viewerSoundEnabled) {
                sess.videoEl.play().catch(() => {});
            }
        }
    });
    showNotification(APP_STATE.viewerSoundEnabled ? "Viewer sound enabled." : "Viewer sound muted.");
}

function setCleanMode(enabled) {
    APP_STATE.isCleanMode = Boolean(enabled);
    DOM.appContainer?.classList.toggle("clean-mode", APP_STATE.isCleanMode);
    if (MONITOR_DOM.cleanMode) {
        MONITOR_DOM.cleanMode.setAttribute("aria-checked", String(APP_STATE.isCleanMode));
    }
    updateImmersiveExitBar();
}

function setNightMode(enabled) {
    APP_STATE.isNightMode = Boolean(enabled);
    DOM.appContainer?.classList.toggle("night-mode", APP_STATE.isNightMode);
    if (MONITOR_DOM.nightMode) {
        MONITOR_DOM.nightMode.setAttribute("aria-checked", String(APP_STATE.isNightMode));
    }
}

function setVideoFitMode(mode) {
    APP_STATE.fitMode = mode === "cover" ? "cover" : "contain";
    if (MONITOR_DOM.fitMode) MONITOR_DOM.fitMode.value = APP_STATE.fitMode;
    if (DOM.localVideo) DOM.localVideo.style.objectFit = APP_STATE.fitMode;
    SIGNAL_STATE.viewerSessions.forEach(sess => {
        if (sess.videoEl) sess.videoEl.style.objectFit = APP_STATE.fitMode;
    });
    updateImmersiveExitBar();
}

async function toggleFullscreen() {
    try {
        if (!document.fullscreenElement) {
            await (DOM.appContainer || document.documentElement).requestFullscreen();
        } else {
            await document.exitFullscreen();
        }
    } catch (err) {
        handleApplicationError(err, "Fullscreen");
    } finally {
        updateImmersiveExitBar();
    }
}

/* =====================================================
   EVENT BINDINGS & INITIALIZATION
===================================================== */
function registerAllEvents() {
    DOM.accessGateForm?.addEventListener("submit", handleAccessGateSubmit);
    DOM.dynamicPasscodeInput?.addEventListener("input", () => {
        DOM.dynamicPasscodeInput.value = DOM.dynamicPasscodeInput.value.replace(/[^0-9]/g, "").slice(0, 8);
        setText(DOM.gateErrorMessage, "");
    });
    DOM.togglePasscodeVisibility?.addEventListener("click", () => {
        if (!DOM.dynamicPasscodeInput) return;
        const isPass = DOM.dynamicPasscodeInput.type === "password";
        DOM.dynamicPasscodeInput.type = isPass ? "text" : "password";
        setText(DOM.togglePasscodeVisibility, isPass ? "HIDE" : "SHOW");
    });

    document.querySelectorAll("[data-info-key]").forEach(btn => {
        btn.addEventListener("click", () => openFeatureInfo(btn.dataset.infoKey));
    });
    DOM.infoDialogCloseButton?.addEventListener("click", () => DOM.infoDialog?.close());

    DOM.immersiveBackButton?.addEventListener("click", exitAllImmersiveModes);
    document.addEventListener("fullscreenchange", updateImmersiveExitBar);

    DOM.startSurveillance?.addEventListener("click", openCameraWorkspace);
    DOM.liveMonitoring?.addEventListener("click", openViewerWorkspace);

    DOM.cameraBackButton?.addEventListener("click", () => {
        if (APP_STATE.cameraActive) {
            showNotification("Stop the camera before going back.");
            return;
        }
        openDashboard();
    });

    DOM.viewerBackButton?.addEventListener("click", openDashboard);

    DOM.cameraStartButton?.addEventListener("click", startCamera);
    DOM.cameraStopButton?.addEventListener("click", stopCamera);
    DOM.cameraMicToggleButton?.addEventListener("click", toggleSurveillanceMicrophone);

    DOM.cameraSelect?.addEventListener("change", async () => {
        APP_STATE.selectedCameraId = DOM.cameraSelect.value || null;
        if (APP_STATE.cameraActive) {
            stopCamera();
            await startCamera();
        }
    });

    DOM.cameraFacing?.addEventListener("change", async () => {
        APP_STATE.cameraFacingMode = DOM.cameraFacing.value;
        APP_STATE.selectedCameraId = null;
        if (APP_STATE.cameraActive) {
            stopCamera();
            await initializeCameraDevices();
            await startCamera();
        }
    });

    DOM.viewerPairingCode?.addEventListener("input", () => {
        DOM.viewerPairingCode.value = DOM.viewerPairingCode.value.replace(/[^0-9]/g, "").slice(0, 6);
    });

    DOM.connectViewerButton?.addEventListener("click", () => {
        const code = (DOM.viewerPairingCode?.value || "").trim();
        if (!SECURITY_CONFIG.allowedPairingCharacters.test(code)) {
            showNotification("Enter a valid 6-digit pairing code.");
            return;
        }
        connectViewerWithFirebase(code);
    });

    DOM.addAnotherDeviceButton?.addEventListener("click", () => {
        if (SIGNAL_STATE.viewerSessions.size >= APP_CONFIG.maxCameras) {
            showNotification(`Maximum ${APP_CONFIG.maxCameras} cameras reached.`);
            return;
        }
        DOM.viewerPairingCard?.scrollIntoView({ behavior: "smooth", block: "center" });
        DOM.viewerPairingCode?.focus();
        showNotification("Enter the next camera's 6-digit pairing code.");
    });

    DOM.disconnectViewerButton?.addEventListener("click", disconnectAllViewerCameras);

    MONITOR_DOM.sidebarToggle?.addEventListener("click", () => {
        APP_STATE.isSidebarCollapsed = true;
        hideElement(MONITOR_DOM.sidebar);
        showElement(MONITOR_DOM.sidebarReopen);
    });

    MONITOR_DOM.sidebarReopen?.addEventListener("click", () => {
        APP_STATE.isSidebarCollapsed = false;
        showElement(MONITOR_DOM.sidebar);
        hideElement(MONITOR_DOM.sidebarReopen);
    });

    MONITOR_DOM.viewerSoundButton?.addEventListener("click", () => {
        setViewerSoundEnabled(!APP_STATE.viewerSoundEnabled);
    });

    MONITOR_DOM.cleanMode?.addEventListener("click", () => {
        setCleanMode(!APP_STATE.isCleanMode);
    });

    MONITOR_DOM.nightMode?.addEventListener("click", () => {
        setNightMode(!APP_STATE.isNightMode);
    });

    MONITOR_DOM.fitMode?.addEventListener("change", () => {
        setVideoFitMode(MONITOR_DOM.fitMode.value);
    });

    MONITOR_DOM.fullscreen?.addEventListener("click", toggleFullscreen);

    window.addEventListener("resize", () => {
        if (APP_STATE.cameraActive) {
            syncFrameOrientation(DOM.localVideoFrame, DOM.localVideo, DOM.cameraOrientationText);
        }
        SIGNAL_STATE.viewerSessions.forEach(sess => {
            if (sess.videoEl) {
                const orientEl = sess.tileEl?.querySelector('[data-role="orientation"]');
                syncFrameOrientation(sess.tileEl, sess.videoEl, orientEl);
            }
        });
    });

    window.addEventListener("pagehide", () => {
        cleanupCameraSignaling();
        disconnectAllViewerCameras();
        if (APP_STATE.cameraStream) {
            APP_STATE.cameraStream.getTracks().forEach(t => t.stop());
        }
    });
}

function initializeApplication() {
    registerAllEvents();
    updateMicUI();
    openDashboard();
    updateAllClocksAndTelemetry();
    detectDeviceLocationAndBattery();

    APP_STATE.clockInterval = setInterval(updateAllClocksAndTelemetry, 1000);
    console.info(`${APP_CONFIG.name} v${APP_CONFIG.version} initialized.`);
}

document.addEventListener("DOMContentLoaded", initializeApplication);
