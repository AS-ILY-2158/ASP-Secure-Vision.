/* =====================================================
   ASP SECURE VISION
   COMBINED SCRIPT.JS
   PRIMARY PRIORITY: DETAILED MODULAR ARCHITECTURE (PARTS 01-06)
   SUPPLEMENTARY FEATURES MERGED CLEANLY
===================================================== */

"use strict";


/* =====================================================
   01. APPLICATION, SECURITY, WEBRTC & FIREBASE CONFIG
===================================================== */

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


/* =====================================================
   02. DOM ELEMENT REFERENCES
===================================================== */

const DOM = {
    // Access Gate & Immersive Bar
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

    // Main application
    appContainer: document.getElementById("appContainer"),
    mainHeader: document.getElementById("mainHeader"),
    mainContent: document.getElementById("mainContent"),
    mainFooter: document.getElementById("mainFooter"),

    headerLocationText: document.getElementById("headerLocationText"),
    headerLiveClock: document.getElementById("headerLiveClock"),

    // Dashboard
    dashboard: document.getElementById("home"),
    startSurveillance: document.getElementById("startSurveillance"),
    liveMonitoring: document.getElementById("liveMonitoring"),

    // Workspace
    deviceWorkspace: document.getElementById("deviceWorkspace"),
    cameraWorkspace: document.getElementById("cameraWorkspace"),
    viewerWorkspace: document.getElementById("viewerWorkspace"),

    // Camera controls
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

    // Viewer & Multi-Camera Grid
    viewerBackButton: document.getElementById("viewerBackButton"),
    addAnotherDeviceButton: document.getElementById("addAnotherDeviceButton"),
    activeCameraCountBadge: document.getElementById("activeCameraCountBadge"),
    slotCounterText: document.getElementById("slotCounterText"),
    viewerPairingCard: document.getElementById("viewerPairingCard"),
    multiCameraGrid: document.getElementById("multiCameraGrid"),
    remoteVideo: document.getElementById("remoteVideo"),
    viewerPlaceholder: document.getElementById("viewerPlaceholder"),
    viewerStatus: document.getElementById("viewerStatus"),
    connectViewerButton: document.getElementById("connectViewerButton"),
    disconnectViewerButton: document.getElementById("disconnectViewerButton"),
    viewerPairingCode: document.getElementById("viewerPairingCode"),

    // Pairing
    cameraPairingCode: document.getElementById("cameraPairingCode"),
    pairingCodeExpiry: document.getElementById("pairingCodeExpiry"),
    cameraPairingMessage: document.getElementById("cameraPairingMessage"),
    viewerConnectionMessage: document.getElementById("viewerConnectionMessage"),

    // System status
    systemStatus: document.getElementById("systemStatus"),
    systemStatusText: document.querySelector(".system-status-text"),

    // Notifications
    notificationContainer: document.getElementById("notificationContainer"),
    notificationMessage: document.getElementById("notificationMessage"),

    // Dialogs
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
    dateTime: document.getElementById("liveDateTime"),
    viewerLiveIndicator: document.getElementById("viewerLiveIndicator")
};


/* =====================================================
   03. APPLICATION, WEBRTC, PAIRING & SIGNALING STATE
===================================================== */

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
    peerConnection: null,
    signalingConnected: false,
    detectedCity: "Peshawar, PK",
    batteryText: "UNAVAILABLE"
};

const RTC_STATE = {
    peer: null,
    role: null,
    remoteStream: null,
    localCandidates: [],
    remoteCandidates: [],
    isMakingOffer: false,
    isPolite: false,
    isConnected: false,
    statsTimer: null,
    lastFramesReceived: 0,
    lastStatsTimestamp: 0,
    currentFPS: null
};

const LOCAL_ATTEMPT_STATE = {
    attempts: [],
    blockedUntil: 0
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
    activeCode: null,
    activeRole: null,
    sessionRef: null,
    answerListener: null,
    cameraCandidatesListener: null,
    viewerCandidatesListener: null,
    addedCandidateIds: new Set(),
    cameraCode: null,
    cameraSessionRef: null,
    cameraPeer: null,
    cameraAnswerListener: null,
    cameraViewerCandidatesListener: null,
    cameraAddedCandidateKeys: new Set(),
    viewerSessions: new Map(),
    nextSlotNumber: 1
};


/* =====================================================
   04. GENERAL DOM UTILITIES & NOTIFICATIONS
===================================================== */

function showElement(element) {
    if (!element) return;
    element.classList.remove("hidden");
}

function hideElement(element) {
    if (!element) return;
    element.classList.add("hidden");
}

function setText(element, value) {
    if (!element) return;
    element.textContent = String(value);
}

function setDisabled(element, disabled) {
    if (!element) return;
    element.disabled = Boolean(disabled);
}

function isSupported(value) {
    return value !== null && value !== undefined;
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

function showSafeNotification(message) {
    showNotification(String(message).slice(0, SECURITY_CONFIG.maximumNotificationLength));
}

function handleApplicationError(error, context = "Application") {
    console.error(`[${context}]`, error);
    const message = error instanceof Error ? error.message : "An unexpected error occurred.";
    showSafeNotification(`${context}: ${message}`);
}


/* =====================================================
   05. DYNAMIC 8-DIGIT PASSCODE GATE (HHMMDDMM)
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
   06. SYSTEM STATUS & WORKSPACE NAVIGATION
===================================================== */

function setSystemStatus(message, isLive = false) {
    setText(DOM.systemStatusText, message);
    if (DOM.systemStatus) {
        DOM.systemStatus.classList.toggle("is-live", Boolean(isLive));
    }
}

function setCameraStatus(message) {
    setText(DOM.cameraStatus, message);
}

function setViewerStatus(message) {
    setText(DOM.viewerStatus, message);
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
   07. CAMERA API, ERROR HANDLING & MICROPHONE CONTROL
===================================================== */

function isCameraSupported() {
    return Boolean(navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === "function");
}

function isSecureCameraContext() {
    return window.isSecureContext === true;
}

function getCameraErrorMessage(error) {
    if (!error) return "An unknown camera error occurred.";
    switch (error.name) {
        case "NotAllowedError":
        case "PermissionDeniedError":
            return "Camera permission was denied. Allow camera access in your browser.";
        case "NotFoundError":
        case "DevicesNotFoundError":
            return "No available camera was detected.";
        case "NotReadableError":
        case "TrackStartError":
            return "Camera is currently unavailable or being used by another application.";
        case "OverconstrainedError":
            return "The selected camera settings are not supported by this device.";
        case "SecurityError":
            return "Camera access is blocked by browser security settings.";
        case "AbortError":
            return "Camera startup was interrupted.";
        default:
            return error.message || "Unable to access the camera.";
    }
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
            audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
            video: false
        });
        const newAudioTrack = audioStream.getAudioTracks()[0];
        if (!newAudioTrack) return;

        APP_STATE.cameraStream.getAudioTracks().forEach(t => t.stop());
        APP_STATE.cameraStream.addTrack(newAudioTrack);

        if (SIGNAL_STATE.cameraPeer) {
            const existingSender = SIGNAL_STATE.cameraPeer.getSenders().find(s => s.track && s.track.kind === "audio");
            if (existingSender) {
                await existingSender.replaceTrack(newAudioTrack);
            } else {
                SIGNAL_STATE.cameraPeer.addTrack(newAudioTrack, APP_STATE.cameraStream);
            }
        }
    } catch (_) {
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
        showNotification("This browser does not support camera access.");
        return;
    }

    if (!isSecureCameraContext()) {
        showNotification("Camera access requires HTTPS or localhost.");
        setCameraStatus("SECURE CONNECTION REQUIRED");
        return;
    }

    try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        const cameras = devices.filter(device => device.kind === "videoinput");
        DOM.cameraSelect.innerHTML = "";

        if (cameras.length === 0) {
            DOM.cameraSelect.innerHTML = `<option value="">No cameras detected</option>`;
            return;
        }

        cameras.forEach((camera, index) => {
            const option = document.createElement("option");
            option.value = camera.deviceId;
            option.textContent = camera.label || `Camera ${index + 1}`;
            DOM.cameraSelect.appendChild(option);
        });

        if (APP_STATE.selectedCameraId) {
            DOM.cameraSelect.value = APP_STATE.selectedCameraId;
        }
        setCameraStatus("CAMERA READY");
    } catch (error) {
        console.error("Camera detection error:", error);
        showNotification("Unable to detect available cameras.");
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

async function startCamera() {
    if (APP_STATE.cameraStarting || APP_STATE.cameraActive) return;

    if (!isCameraSupported()) {
        showNotification("Camera access is not supported by this browser.");
        return;
    }

    if (!isSecureCameraContext()) {
        showNotification("Open this website using HTTPS to access the camera.");
        return;
    }

    APP_STATE.cameraStarting = true;
    setDisabled(DOM.cameraStartButton, true);
    setCameraStatus("STARTING CAMERA...");

    try {
        const stream = await navigator.mediaDevices.getUserMedia(buildCameraConstraints());
        APP_STATE.cameraStream = stream;
        APP_STATE.cameraActive = true;
        APP_STATE.isIntentionallyDisconnected = false;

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
        updatePrivacyIndicator();
        createCameraPairingCode();
        startLiveClock();
        showNotification("Camera started and pairing code generated.");
    } catch (error) {
        console.error("Camera startup error:", error);
        APP_STATE.cameraActive = false;
        APP_STATE.cameraStream = null;
        setCameraStatus("CAMERA ERROR");
        showNotification(getCameraErrorMessage(error));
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
    }

    APP_STATE.cameraStream = null;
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
    updatePrivacyIndicator();
    showNotification("Camera stopped.");
}

async function changeCameraDevice() {
    if (!DOM.cameraSelect) return;
    APP_STATE.selectedCameraId = DOM.cameraSelect.value || null;
    if (APP_STATE.cameraActive) {
        stopCamera();
        await startCamera();
    }
}

async function changeCameraFacing() {
    if (!DOM.cameraFacing) return;
    APP_STATE.cameraFacingMode = DOM.cameraFacing.value;
    APP_STATE.selectedCameraId = null;
    if (APP_STATE.cameraActive) {
        stopCamera();
        await initializeCameraDevices();
        await startCamera();
    }
}

function monitorCameraTrack() {
    if (!APP_STATE.cameraStream) return;
    const videoTrack = APP_STATE.cameraStream.getVideoTracks()[0];
    if (!videoTrack) {
        stopCamera();
        return;
    }

    videoTrack.addEventListener("ended", () => {
        APP_STATE.cameraActive = false;
        APP_STATE.cameraStream = null;
        showElement(DOM.cameraPlaceholder);
        hideElement(DOM.cameraLiveIndicator);
        setCameraStatus("CAMERA INTERRUPTED");
        setDisabled(DOM.cameraStopButton, true);
        updatePrivacyIndicator();
        showNotification("Camera stream has ended.");
    });
}

function updatePrivacyIndicator() {
    const indicator = document.getElementById("privacyIndicator");
    if (!indicator) return;
    if (APP_STATE.cameraActive) {
        setText(indicator, "ACTIVE");
        indicator.classList.add("active");
    } else {
        setText(indicator, "OFF");
        indicator.classList.remove("active");
    }
}


/* =====================================================
   08. MONITORING INTERFACE, IMMERSIVE BAR & TELEMETRY
===================================================== */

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
    if (APP_STATE.isCleanMode) setCleanMode(false);
    if (APP_STATE.fitMode === "cover") setVideoFitMode("contain");
    if (document.fullscreenElement && typeof document.exitFullscreen === "function") {
        try {
            await document.exitFullscreen();
        } catch (_) {}
    }
    updateImmersiveExitBar();
    showNotification("Returned to normal view.");
}

function openMonitoringSidebar() {
    if (!MONITOR_DOM.sidebar) return;
    showElement(MONITOR_DOM.sidebar);
    MONITOR_DOM.sidebar.classList.remove("collapsed");
    APP_STATE.isSidebarCollapsed = false;
    if (MONITOR_DOM.sidebarToggle) {
        MONITOR_DOM.sidebarToggle.setAttribute("aria-expanded", "true");
        MONITOR_DOM.sidebarToggle.setAttribute("aria-label", "Collapse monitoring sidebar");
    }
    hideElement(MONITOR_DOM.sidebarReopen);
}

function collapseMonitoringSidebar() {
    if (!MONITOR_DOM.sidebar) return;
    MONITOR_DOM.sidebar.classList.add("collapsed");
    APP_STATE.isSidebarCollapsed = true;
    if (MONITOR_DOM.sidebarToggle) {
        MONITOR_DOM.sidebarToggle.setAttribute("aria-expanded", "false");
    }
    showElement(MONITOR_DOM.sidebarReopen);
}

function toggleMonitoringSidebar() {
    if (APP_STATE.isSidebarCollapsed) {
        openMonitoringSidebar();
    } else {
        collapseMonitoringSidebar();
    }
}

function setCleanMode(enabled) {
    APP_STATE.isCleanMode = Boolean(enabled);
    DOM.appContainer?.classList.toggle("clean-mode", APP_STATE.isCleanMode);
    if (MONITOR_DOM.cleanMode) {
        MONITOR_DOM.cleanMode.setAttribute("aria-checked", String(APP_STATE.isCleanMode));
    }
    updateImmersiveExitBar();
    showNotification(APP_STATE.isCleanMode ? "Clean Mode enabled." : "Clean Mode disabled.");
}

async function toggleFullscreen() {
    try {
        if (!document.fullscreenElement) {
            if (!DOM.appContainer?.requestFullscreen) {
                showNotification("Fullscreen is not supported by this browser.");
                return;
            }
            await DOM.appContainer.requestFullscreen();
        } else {
            await document.exitFullscreen();
        }
    } catch (error) {
        console.error("Fullscreen error:", error);
        showNotification("Unable to change fullscreen mode.");
    } finally {
        updateImmersiveExitBar();
    }
}

function updateFullscreenButton() {
    if (!MONITOR_DOM.fullscreen) return;
    const labelSpan = MONITOR_DOM.fullscreen.querySelector("span:first-child");
    if (labelSpan) {
        setText(labelSpan, document.fullscreenElement ? "Exit Fullscreen" : "Fullscreen");
    }
    updateImmersiveExitBar();
}

function setVideoFitMode(mode) {
    APP_STATE.fitMode = mode === "cover" ? "cover" : "contain";
    if (MONITOR_DOM.fitMode) MONITOR_DOM.fitMode.value = APP_STATE.fitMode;
    if (DOM.localVideo) DOM.localVideo.style.objectFit = APP_STATE.fitMode;
    if (DOM.remoteVideo) DOM.remoteVideo.style.objectFit = APP_STATE.fitMode;
    SIGNAL_STATE.viewerSessions.forEach(sess => {
        if (sess.videoEl) sess.videoEl.style.objectFit = APP_STATE.fitMode;
    });
    updateImmersiveExitBar();
}

function setNightMode(enabled) {
    APP_STATE.isNightMode = Boolean(enabled);
    DOM.appContainer?.classList.toggle("night-mode", APP_STATE.isNightMode);
    if (MONITOR_DOM.nightMode) {
        MONITOR_DOM.nightMode.setAttribute("aria-checked", String(APP_STATE.isNightMode));
    }
    showNotification(APP_STATE.isNightMode ? "Night Mode enabled." : "Night Mode disabled.");
}

function setAutoReconnect(enabled) {
    APP_STATE.isAutoReconnectEnabled = Boolean(enabled);
    if (MONITOR_DOM.autoReconnect) {
        MONITOR_DOM.autoReconnect.setAttribute("aria-checked", String(APP_STATE.isAutoReconnectEnabled));
    }
    showNotification(
        APP_STATE.isAutoReconnectEnabled
            ? "Auto Reconnect preference enabled."
            : "Auto Reconnect preference disabled."
    );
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

function updateLiveDateTime() {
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
}

function startLiveClock() {
    if (APP_STATE.clockInterval) clearInterval(APP_STATE.clockInterval);
    updateLiveDateTime();
    APP_STATE.clockInterval = setInterval(updateLiveDateTime, 1000);
}

function stopLiveClock() {
    if (APP_STATE.clockInterval) {
        clearInterval(APP_STATE.clockInterval);
        APP_STATE.clockInterval = null;
    }
}

function formatDuration(totalSeconds) {
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return [hours, minutes, seconds].map(v => String(v).padStart(2, "0")).join(":");
}

function updateConnectionDuration() {
    if (!APP_STATE.connectionStartedAt) {
        setText(MONITOR_DOM.connectionTimer, "00:00:00");
        return;
    }
    const elapsed = Math.floor((Date.now() - APP_STATE.connectionStartedAt) / 1000);
    setText(MONITOR_DOM.connectionTimer, formatDuration(elapsed));
}

function startConnectionDuration() {
    stopConnectionDuration();
    APP_STATE.connectionStartedAt = Date.now();
    updateConnectionDuration();
    APP_STATE.connectionTimerInterval = setInterval(updateConnectionDuration, 1000);
}

function stopConnectionDuration() {
    if (APP_STATE.connectionTimerInterval) {
        clearInterval(APP_STATE.connectionTimerInterval);
        APP_STATE.connectionTimerInterval = null;
    }
    APP_STATE.connectionStartedAt = null;
    updateConnectionDuration();
}

function updateConnectionStatus(status) {
    if (!MONITOR_DOM.connectionStatus) return;
    const allowedStatuses = ["DISCONNECTED", "CONNECTING", "CONNECTED", "RECONNECTING", "FAILED"];
    if (!allowedStatuses.includes(status)) return;

    setText(MONITOR_DOM.connectionStatus, status);
    setText(MONITOR_DOM.connectionType, status === "CONNECTED" ? "WEBRTC" : "NOT CONNECTED");
    if (MONITOR_DOM.connectionStatusDot) {
        MONITOR_DOM.connectionStatusDot.dataset.status = status;
    }

    if (status === "CONNECTED") {
        startConnectionDuration();
        showElement(MONITOR_DOM.viewerLiveIndicator);
    } else if (SIGNAL_STATE.viewerSessions.size === 0) {
        stopConnectionDuration();
        hideElement(MONITOR_DOM.viewerLiveIndicator);
    }
}

function updateCameraModeInformation() {
    if (!MONITOR_DOM.cameraMode) return;
    if (!APP_STATE.cameraActive) {
        setText(MONITOR_DOM.cameraMode, "UNKNOWN");
        return;
    }
    const track = APP_STATE.cameraStream?.getVideoTracks()[0];
    if (!track) {
        setText(MONITOR_DOM.cameraMode, "UNKNOWN");
        return;
    }
    const settings = track.getSettings();
    let mode = "CAMERA";
    if (settings.facingMode === "user" || APP_STATE.cameraFacingMode === "user") {
        mode = "FRONT CAMERA";
    } else if (settings.facingMode === "environment" || APP_STATE.cameraFacingMode === "environment") {
        mode = "BACK CAMERA";
    }
    setText(MONITOR_DOM.cameraMode, mode);
}

async function updateCameraBatteryInformation() {
    if (!MONITOR_DOM.battery) return;
    setText(MONITOR_DOM.battery, APP_STATE.batteryText || "UNAVAILABLE");
}

function updateLocationInformation() {
    const city = APP_STATE.detectedCity || "Peshawar, PK";
    setText(DOM.headerLocationText, city);
    setText(DOM.cameraLocationValue, city);
    setText(MONITOR_DOM.city, city);
}

async function detectDeviceLocationAndBattery() {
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
                        updateLocationInformation();
                    }
                } catch (_) {}
            },
            () => {},
            { timeout: 5000, maximumAge: 600000 }
        );
    }

    if (typeof navigator.getBattery === "function") {
        try {
            const battery = await navigator.getBattery();
            const syncBattery = () => {
                const pct = Math.round(battery.level * 100);
                APP_STATE.batteryText = battery.charging ? `${pct}% (Charging)` : `${pct}%`;
                updateCameraBatteryInformation();
            };
            syncBattery();
            battery.addEventListener("levelchange", syncBattery);
            battery.addEventListener("chargingchange", syncBattery);
        } catch (_) {
            APP_STATE.batteryText = "UNAVAILABLE";
        }
    }
}

function updateFPSInformation(fps) {
    if (!MONITOR_DOM.fps) return;
    if (typeof fps !== "number" || !Number.isFinite(fps) || fps < 0) {
        setText(MONITOR_DOM.fps, "--");
        return;
    }
    setText(MONITOR_DOM.fps, `${Math.round(fps)} FPS`);
}

function refreshMonitoringInformation() {
    updateLiveDateTime();
    updateCameraModeInformation();
    updateCameraBatteryInformation();
    updateLocationInformation();
}

function startMonitoringInformationRefresh() {
    if (APP_STATE.statsInterval) clearInterval(APP_STATE.statsInterval);
    refreshMonitoringInformation();
    APP_STATE.statsInterval = setInterval(refreshMonitoringInformation, 2000);
}

function stopMonitoringInformationRefresh() {
    if (APP_STATE.statsInterval) {
        clearInterval(APP_STATE.statsInterval);
        APP_STATE.statsInterval = null;
    }
}


/* =====================================================
   09. WEBRTC ENGINE & MULTI-CAMERA VIEWER (1 TO 6)
===================================================== */

function isWebRTCSupported() {
    return typeof window.RTCPeerConnection === "function";
}

function createRemoteVideoStream() {
    RTC_STATE.remoteStream = new MediaStream();
    if (DOM.remoteVideo) {
        DOM.remoteVideo.srcObject = RTC_STATE.remoteStream;
    }
    return RTC_STATE.remoteStream;
}

function createPeerConnection(role) {
    if (!isWebRTCSupported()) {
        throw new Error("WebRTC is not supported by this browser.");
    }

    closePeerConnection();
    RTC_STATE.role = role;
    RTC_STATE.localCandidates = [];
    RTC_STATE.remoteCandidates = [];

    const peer = new RTCPeerConnection(WEBRTC_CONFIG);
    RTC_STATE.peer = peer;

    peer.addEventListener("icecandidate", event => {
        if (!event.candidate) return;
        RTC_STATE.localCandidates.push(event.candidate);
        if (typeof pushLocalICECandidateToFirebase === "function") {
            pushLocalICECandidateToFirebase(event.candidate);
        }
    });

    peer.addEventListener("icegatheringstatechange", () => {
        console.info("ICE gathering:", peer.iceGatheringState);
    });

    peer.addEventListener("iceconnectionstatechange", () => {
        console.info("ICE connection:", peer.iceConnectionState);
        handleICEConnectionState(peer.iceConnectionState);
    });

    peer.addEventListener("connectionstatechange", () => {
        console.info("Peer connection:", peer.connectionState);
        handlePeerConnectionState(peer.connectionState);
    });

    peer.addEventListener("track", event => {
        handleRemoteVideoTrack(event);
    });

    return peer;
}

function addLocalVideoTracks(peer) {
    if (!APP_STATE.cameraStream) throw new Error("Camera stream is not available.");
    if (!peer) throw new Error("Peer connection is not initialized.");

    const tracks = APP_STATE.cameraStream.getTracks();
    if (tracks.length === 0) throw new Error("No media track is available.");

    tracks.forEach(track => {
        const alreadyAdded = peer.getSenders().some(sender => sender.track === track);
        if (!alreadyAdded) {
            peer.addTrack(track, APP_STATE.cameraStream);
        }
    });
}

function handleRemoteVideoTrack(event) {
    if (!event.track || (event.track.kind !== "video" && event.track.kind !== "audio")) return;
    if (!RTC_STATE.remoteStream) createRemoteVideoStream();

    const exists = RTC_STATE.remoteStream.getTracks().some(track => track.id === event.track.id);
    if (!exists) RTC_STATE.remoteStream.addTrack(event.track);

    if (DOM.remoteVideo) {
        DOM.remoteVideo.srcObject = RTC_STATE.remoteStream;
        DOM.remoteVideo.muted = !APP_STATE.viewerSoundEnabled;
        DOM.remoteVideo.play().catch(() => {});
    }
    hideElement(DOM.viewerPlaceholder);
}

function handleICEConnectionState(state) {
    switch (state) {
        case "checking":
            updateConnectionStatus("CONNECTING");
            break;
        case "connected":
        case "completed":
            updateConnectionStatus("CONNECTED");
            break;
        case "disconnected":
            updateConnectionStatus("RECONNECTING");
            break;
        case "failed":
            updateConnectionStatus("FAILED");
            break;
        case "closed":
            updateConnectionStatus("DISCONNECTED");
            break;
    }
}

function handlePeerConnectionState(state) {
    switch (state) {
        case "connected":
            RTC_STATE.isConnected = true;
            APP_STATE.signalingConnected = true;
            updateConnectionStatus("CONNECTED");
            setViewerStatus("CONNECTED");
            setDisabled(DOM.connectViewerButton, true);
            setDisabled(DOM.disconnectViewerButton, false);
            setText(DOM.viewerConnectionMessage, "Live camera stream connected.");
            startFPSMonitoring();
            openMonitoringSidebar();
            break;
        case "connecting":
            RTC_STATE.isConnected = false;
            updateConnectionStatus("CONNECTING");
            setViewerStatus("CONNECTING");
            break;
        case "disconnected":
            RTC_STATE.isConnected = false;
            updateConnectionStatus("RECONNECTING");
            setViewerStatus("RECONNECTING");
            stopFPSMonitoring();
            break;
        case "failed":
            RTC_STATE.isConnected = false;
            updateConnectionStatus("FAILED");
            setViewerStatus("FAILED");
            setDisabled(DOM.connectViewerButton, false);
            setDisabled(DOM.disconnectViewerButton, true);
            stopFPSMonitoring();
            break;
        case "closed":
            RTC_STATE.isConnected = false;
            APP_STATE.signalingConnected = false;
            updateConnectionStatus("DISCONNECTED");
            setViewerStatus("DISCONNECTED");
            setDisabled(DOM.connectViewerButton, false);
            setDisabled(DOM.disconnectViewerButton, true);
            stopFPSMonitoring();
            break;
    }
}

async function addRemoteICECandidate(candidate) {
    if (!RTC_STATE.peer || !candidate) return;
    try {
        const rtcCandidate = candidate instanceof RTCIceCandidate ? candidate : new RTCIceCandidate(candidate);
        await RTC_STATE.peer.addIceCandidate(rtcCandidate);
    } catch (error) {
        console.error("Unable to add remote ICE candidate:", error);
    }
}

function closePeerConnection() {
    stopFPSMonitoring();
    if (RTC_STATE.peer) {
        RTC_STATE.peer.ontrack = null;
        RTC_STATE.peer.onicecandidate = null;
        RTC_STATE.peer.close();
    }
    RTC_STATE.peer = null;
    RTC_STATE.remoteStream = null;
    RTC_STATE.localCandidates = [];
    RTC_STATE.remoteCandidates = [];
    RTC_STATE.isConnected = false;
    APP_STATE.signalingConnected = false;

    if (DOM.remoteVideo) {
        DOM.remoteVideo.pause();
        DOM.remoteVideo.srcObject = null;
    }
    showElement(DOM.viewerPlaceholder);
    hideElement(MONITOR_DOM.viewerLiveIndicator);
    updateConnectionStatus("DISCONNECTED");
}

async function createWebRTCOffer() {
    if (!RTC_STATE.peer) throw new Error("Initialize the peer connection first.");
    try {
        RTC_STATE.isMakingOffer = true;
        const offer = await RTC_STATE.peer.createOffer();
        await RTC_STATE.peer.setLocalDescription(offer);
        return RTC_STATE.peer.localDescription;
    } finally {
        RTC_STATE.isMakingOffer = false;
    }
}

async function acceptWebRTCOffer(offer) {
    if (!RTC_STATE.peer) throw new Error("Initialize the peer connection first.");
    if (!offer || !offer.type || !offer.sdp) throw new Error("Invalid WebRTC offer.");

    await RTC_STATE.peer.setRemoteDescription(new RTCSessionDescription(offer));
    const answer = await RTC_STATE.peer.createAnswer();
    await RTC_STATE.peer.setLocalDescription(answer);
    return RTC_STATE.peer.localDescription;
}

async function acceptWebRTCAnswer(answer) {
    if (!RTC_STATE.peer || !answer || !answer.type || !answer.sdp) return;
    if (RTC_STATE.peer.signalingState === "stable") return;
    await RTC_STATE.peer.setRemoteDescription(new RTCSessionDescription(answer));
}

async function readWebRTCStatistics() {
    if (!RTC_STATE.peer || !RTC_STATE.isConnected) {
        updateFPSInformation(NaN);
        return;
    }

    try {
        const reports = await RTC_STATE.peer.getStats();
        let framesReceived = null;
        let timestamp = null;

        reports.forEach(report => {
            if (report.type === "inbound-rtp" && report.kind === "video" && !report.isRemote) {
                if (typeof report.framesDecoded === "number") {
                    framesReceived = report.framesDecoded;
                    timestamp = report.timestamp;
                }
            }
        });

        if (framesReceived === null || timestamp === null) {
            updateFPSInformation(NaN);
            return;
        }

        if (RTC_STATE.lastStatsTimestamp > 0) {
            const frameDiff = framesReceived - RTC_STATE.lastFramesReceived;
            const timeDiff = (timestamp - RTC_STATE.lastStatsTimestamp) / 1000;
            if (timeDiff > 0) {
                const fps = frameDiff / timeDiff;
                RTC_STATE.currentFPS = fps;
                updateFPSInformation(fps);
            }
        }

        RTC_STATE.lastFramesReceived = framesReceived;
        RTC_STATE.lastStatsTimestamp = timestamp;
    } catch (_) {
        updateFPSInformation(NaN);
    }
}

function startFPSMonitoring() {
    stopFPSMonitoring();
    RTC_STATE.lastFramesReceived = 0;
    RTC_STATE.lastStatsTimestamp = 0;
    RTC_STATE.currentFPS = null;
    readWebRTCStatistics();
    RTC_STATE.statsTimer = setInterval(readWebRTCStatistics, 1000);
}

function stopFPSMonitoring() {
    if (RTC_STATE.statsTimer) {
        clearInterval(RTC_STATE.statsTimer);
        RTC_STATE.statsTimer = null;
    }
    RTC_STATE.lastFramesReceived = 0;
    RTC_STATE.lastStatsTimestamp = 0;
    RTC_STATE.currentFPS = null;
    updateFPSInformation(NaN);
}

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
            startConnectionDuration();
        }
    } else {
        showElement(DOM.viewerPlaceholder);
        setDisabled(DOM.disconnectViewerButton, true);
        setSystemStatus("MONITORING MODE", false);
        stopConnectionDuration();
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

    tile.querySelector('[data-role="remove"]')?.addEventListener("click", () => {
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
    if (session.peer) session.peer.close();
    if (session.tileEl && session.tileEl.parentNode) {
        session.tileEl.parentNode.removeChild(session.tileEl);
    }

    SIGNAL_STATE.viewerSessions.delete(slotId);
    updateMultiCameraGridLayout();

    if (SIGNAL_STATE.viewerSessions.size === 0) {
        setViewerStatus("DISCONNECTED");
        updateConnectionStatus("DISCONNECTED");
        setText(DOM.viewerConnectionMessage, "All cameras disconnected.");
    }
}

function disconnectAllViewerCameras() {
    Array.from(SIGNAL_STATE.viewerSessions.keys()).forEach(id => removeViewerSession(id));
    closePeerConnection();
    APP_STATE.isIntentionallyDisconnected = true;
    setViewerStatus("DISCONNECTED");
    setDisabled(DOM.connectViewerButton, false);
    setDisabled(DOM.disconnectViewerButton, true);
    setText(DOM.viewerConnectionMessage, "Disconnected.");
    showElement(DOM.viewerPlaceholder);
    showNotification("Monitoring connection closed.");
}

function disconnectViewer() {
    disconnectAllViewerCameras();
}

function initializeWebRTCEngine() {
    if (!isWebRTCSupported()) {
        console.warn("WebRTC is not supported by this browser.");
        return false;
    }
    console.info("WebRTC engine is available.");
    return true;
}


/* =====================================================
   10. SECURITY, RATE LIMITING & PAIRING CODE LIFECYCLE
===================================================== */

function isSecureCryptoSupported() {
    return Boolean(window.crypto && typeof window.crypto.getRandomValues === "function");
}

function generateSecurePairingCode() {
    if (!isSecureCryptoSupported()) {
        throw new Error("Secure random number generation is unavailable.");
    }
    const range = 900000;
    const limit = Math.floor(4294967296 / range) * range;
    const randomValues = new Uint32Array(1);
    let randomNumber;
    do {
        window.crypto.getRandomValues(randomValues);
        randomNumber = randomValues[0];
    } while (randomNumber >= limit);
    return String(100000 + (randomNumber % range));
}

function validatePairingCode(code) {
    return typeof code === "string" && SECURITY_CONFIG.allowedPairingCharacters.test(code);
}

function calculatePairingExpiry(createdAt = Date.now()) {
    return createdAt + SECURITY_CONFIG.pairingCodeExpirySeconds * 1000;
}

function isPairingCodeExpired(expiryTimestamp) {
    if (typeof expiryTimestamp !== "number" || !Number.isFinite(expiryTimestamp)) return true;
    return Date.now() >= expiryTimestamp;
}

function cleanOldLocalAttempts() {
    const now = Date.now();
    LOCAL_ATTEMPT_STATE.attempts = LOCAL_ATTEMPT_STATE.attempts.filter(
        ts => now - ts < SECURITY_CONFIG.localAttemptWindowMs
    );
}

function canMakeLocalPairingAttempt() {
    cleanOldLocalAttempts();
    if (Date.now() < LOCAL_ATTEMPT_STATE.blockedUntil) return false;
    return LOCAL_ATTEMPT_STATE.attempts.length < SECURITY_CONFIG.maximumLocalAttempts;
}

function registerLocalPairingAttempt() {
    cleanOldLocalAttempts();
    if (!canMakeLocalPairingAttempt()) {
        LOCAL_ATTEMPT_STATE.blockedUntil = Date.now() + SECURITY_CONFIG.localAttemptWindowMs;
        return false;
    }
    LOCAL_ATTEMPT_STATE.attempts.push(Date.now());
    if (LOCAL_ATTEMPT_STATE.attempts.length >= SECURITY_CONFIG.maximumLocalAttempts) {
        LOCAL_ATTEMPT_STATE.blockedUntil = Date.now() + SECURITY_CONFIG.localAttemptWindowMs;
    }
    return true;
}

function normalizePairingInput(value) {
    return typeof value === "string" ? value.trim() : "";
}

function validateViewerPairingInput() {
    if (!DOM.viewerPairingCode) return false;
    const code = normalizePairingInput(DOM.viewerPairingCode.value);
    DOM.viewerPairingCode.value = code;
    if (!validatePairingCode(code)) {
        showNotification("Enter a valid six-digit numeric pairing code.");
        DOM.viewerPairingCode.focus();
        return false;
    }
    return true;
}

function displayCameraPairingCode(code) {
    setText(DOM.cameraPairingCode, code);
    setText(DOM.cameraPairingMessage, "Code active. It will disappear once used or expired.");
}

function clearCameraPairingCode(resetToWaiting = true) {
    FINAL_INTERFACE_STATE.generatedPairingCode = null;
    FINAL_INTERFACE_STATE.pairingExpiryTimestamp = null;
    FINAL_INTERFACE_STATE.codeConsumed = false;

    if (FINAL_INTERFACE_STATE.pairingExpiryTimer) {
        clearInterval(FINAL_INTERFACE_STATE.pairingExpiryTimer);
        FINAL_INTERFACE_STATE.pairingExpiryTimer = null;
    }

    setText(DOM.cameraPairingCode, "------");
    if (resetToWaiting) {
        setText(DOM.pairingCodeExpiry, "WAITING FOR CAMERA");
        setText(DOM.cameraPairingMessage, "No monitoring device connected.");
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
    try {
        const code = generateSecurePairingCode();
        const expiry = calculatePairingExpiry();

        FINAL_INTERFACE_STATE.generatedPairingCode = code;
        FINAL_INTERFACE_STATE.pairingExpiryTimestamp = expiry;
        FINAL_INTERFACE_STATE.codeConsumed = false;

        displayCameraPairingCode(code);
        updatePairingExpiryDisplay();
        startCameraFirebaseSignaling(code, expiry);

        FINAL_INTERFACE_STATE.pairingExpiryTimer = setInterval(updatePairingExpiryDisplay, 1000);
        return code;
    } catch (error) {
        handleApplicationError(error, "Pairing Code Generation");
        return null;
    }
}

function validateApplicationSecurityContext() {
    const report = {
        secureContext: isSecureCameraContext(),
        cryptoAvailable: isSecureCryptoSupported(),
        cameraAvailable: isCameraSupported(),
        webRTCAvailable: isWebRTCSupported()
    };
    console.table(report);
    return report;
}

function displaySecurityWarnings() {
    const security = validateApplicationSecurityContext();
    if (!security.secureContext) console.warn("HTTPS or localhost is required for protected browser APIs.");
    if (!security.cryptoAvailable) console.warn("Secure random generation is unavailable.");
    if (!security.cameraAvailable) console.warn("Camera API is unavailable.");
    if (!security.webRTCAvailable) console.warn("WebRTC is unavailable.");
}

function openConfirmationDialog(title, message, onConfirm) {
    const dialog = DOM.confirmationDialog;
    if (!dialog || typeof onConfirm !== "function") return;
    setText(DOM.confirmationTitle, title);
    setText(DOM.confirmationMessage, message);
    APP_STATE.activeDialogCallback = onConfirm;
    if (typeof dialog.showModal === "function") {
        dialog.showModal();
    } else {
        showNotification("Confirmation dialog is not supported.");
    }
}

function closeConfirmationDialog() {
    if (DOM.confirmationDialog && DOM.confirmationDialog.open) {
        DOM.confirmationDialog.close();
    }
    APP_STATE.activeDialogCallback = null;
}

function cleanupConnectionResources() {
    stopFPSMonitoring();
    stopConnectionDuration();
    if (RTC_STATE.peer) closePeerConnection();
    if (DOM.remoteVideo) {
        DOM.remoteVideo.pause();
        DOM.remoteVideo.srcObject = null;
    }
}

function cleanupApplication() {
    cleanupCameraSignaling();
    disconnectAllViewerCameras();
    if (APP_STATE.cameraStream) {
        APP_STATE.cameraStream.getTracks().forEach(track => track.stop());
        APP_STATE.cameraStream = null;
    }
    APP_STATE.cameraActive = false;
    cleanupConnectionResources();
    stopLiveClock();
    stopMonitoringInformationRefresh();
    APP_STATE.isIntentionallyDisconnected = true;
}


/* =====================================================
   11. FIREBASE REALTIME DATABASE SIGNALING ADAPTER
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
    SIGNAL_STATE.activeCode = null;
    SIGNAL_STATE.activeRole = null;
    SIGNAL_STATE.cameraAnswerListener = null;
    SIGNAL_STATE.cameraViewerCandidatesListener = null;
    SIGNAL_STATE.cameraAddedCandidateKeys.clear();
}

async function startCameraFirebaseSignaling(code, expiryTimestamp) {
    const db = getFirebaseDatabase();
    if (!db) {
        showNotification("Firebase SDK not loaded yet.");
        return;
    }

    cleanupCameraSignaling();

    const sessionRef = db.ref(`signals/${code}`);
    SIGNAL_STATE.cameraCode = code;
    SIGNAL_STATE.activeCode = code;
    SIGNAL_STATE.activeRole = "camera";
    SIGNAL_STATE.cameraSessionRef = sessionRef;
    SIGNAL_STATE.sessionRef = sessionRef;
    SIGNAL_STATE.cameraAddedCandidateKeys.clear();

    try {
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
            }).catch(err => console.warn("ICE push error:", err));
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

        setText(DOM.cameraPairingMessage, "Pairing code published. Enter this code on the monitoring device.");

        SIGNAL_STATE.cameraAnswerListener = sessionRef.child("answer").on("value", async snapshot => {
            const answer = snapshot.val();
            if (!answer || !answer.type || !answer.sdp) return;

            if (peer.signalingState !== "stable") {
                await peer.setRemoteDescription(new RTCSessionDescription(answer));
            }

            sessionRef.child("used").set(true).catch(() => {});
            consumeAndHideCameraCode("Code used & removed after pairing");
        });

        SIGNAL_STATE.cameraViewerCandidatesListener = sessionRef.child("viewerCandidates").on("child_added", async snap => {
            const cand = snap.val();
            if (!cand || SIGNAL_STATE.cameraAddedCandidateKeys.has(snap.key)) return;
            SIGNAL_STATE.cameraAddedCandidateKeys.add(snap.key);
            try {
                await peer.addIceCandidate(new RTCIceCandidate(cand));
            } catch (err) {
                console.error("Unable to add remote ICE candidate:", err);
            }
        });
    } catch (error) {
        handleApplicationError(error, "Camera Signaling");
    }
}

async function connectViewerWithFirebase(code) {
    if (SIGNAL_STATE.viewerSessions.size >= APP_CONFIG.maxCameras) {
        showNotification(`Maximum ${APP_CONFIG.maxCameras} cameras can be monitored at once.`);
        return;
    }

    const db = getFirebaseDatabase();
    if (!db) {
        showNotification("Firebase SDK not loaded yet.");
        return;
    }

    setViewerStatus("CONNECTING");
    updateConnectionStatus("CONNECTING");
    setText(DOM.viewerConnectionMessage, `Pairing code ${code}...`);

    try {
        const sessionRef = db.ref(`signals/${code}`);
        const snap = await sessionRef.get();
        const data = snap.val();

        if (!data || !data.offer) {
            setText(DOM.viewerConnectionMessage, "Invalid or already used pairing code.");
            setViewerStatus(SIGNAL_STATE.viewerSessions.size > 0 ? "CONNECTED" : "DISCONNECTED");
            updateConnectionStatus(SIGNAL_STATE.viewerSessions.size > 0 ? "CONNECTED" : "DISCONNECTED");
            showNotification("Pairing code not found or already used.");
            return;
        }

        if (typeof data.expiresAt === "number" && Date.now() >= data.expiresAt) {
            setText(DOM.viewerConnectionMessage, "Pairing code has expired.");
            setViewerStatus(SIGNAL_STATE.viewerSessions.size > 0 ? "CONNECTED" : "DISCONNECTED");
            updateConnectionStatus(SIGNAL_STATE.viewerSessions.size > 0 ? "CONNECTED" : "DISCONNECTED");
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
            }).catch(err => console.warn("ICE push error:", err));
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
                updateConnectionStatus("CONNECTED");
                setText(DOM.viewerConnectionMessage, `Camera #${code} connected.`);
                openMonitoringSidebar();
                if (videoEl && typeof videoEl.getVideoPlaybackQuality === "function") {
                    let prev = videoEl.getVideoPlaybackQuality().totalVideoFrames || 0;
                    setInterval(() => {
                        if (!SIGNAL_STATE.viewerSessions.has(slotId)) return;
                        const curr = videoEl.getVideoPlaybackQuality().totalVideoFrames || 0;
                        updateFPSInformation(Math.max(0, curr - prev));
                        prev = curr;
                    }, 1000);
                }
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
            } catch (err) {
                console.error("Unable to add remote ICE candidate:", err);
            }
        });

        if (DOM.viewerPairingCode) DOM.viewerPairingCode.value = "";
        showNotification(`Connected camera #${code}.`);
    } catch (error) {
        setViewerStatus(SIGNAL_STATE.viewerSessions.size > 0 ? "CONNECTED" : "FAILED");
        updateConnectionStatus(SIGNAL_STATE.viewerSessions.size > 0 ? "CONNECTED" : "FAILED");
        setText(DOM.viewerConnectionMessage, "Connection failed.");
        handleApplicationError(error, "Viewer Signaling");
    }
}

function handleViewerConnectionRequest() {
    if (!validateViewerPairingInput()) return;
    if (!canMakeLocalPairingAttempt()) {
        showNotification("Too many local attempts. Please wait before trying again.");
        return;
    }
    registerLocalPairingAttempt();
    const code = normalizePairingInput(DOM.viewerPairingCode.value);
    connectViewerWithFirebase(code);
}


/* =====================================================
   12. EVENT LISTENERS & APPLICATION BOOTSTRAP
===================================================== */

function registerAllEvents() {
    // 8-Digit Dynamic Passcode Gate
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

    // Feature Info Dialog & Immersive Exit Bar
    document.querySelectorAll("[data-info-key]").forEach(btn => {
        btn.addEventListener("click", () => openFeatureInfo(btn.dataset.infoKey));
    });
    DOM.infoDialogCloseButton?.addEventListener("click", () => DOM.infoDialog?.close());
    DOM.immersiveBackButton?.addEventListener("click", exitAllImmersiveModes);
    document.addEventListener("fullscreenchange", updateFullscreenButton);

    // Navigation
    DOM.startSurveillance?.addEventListener("click", openCameraWorkspace);
    DOM.liveMonitoring?.addEventListener("click", openViewerWorkspace);

    DOM.cameraBackButton?.addEventListener("click", () => {
        if (APP_STATE.cameraActive) {
            showNotification("Stop the camera before returning to dashboard.");
            return;
        }
        openDashboard();
    });

    DOM.viewerBackButton?.addEventListener("click", openDashboard);

    // Camera & Mic Controls
    DOM.cameraStartButton?.addEventListener("click", () => {
        startCamera().then(() => {
            if (APP_STATE.cameraActive) monitorCameraTrack();
        });
    });
    DOM.cameraStopButton?.addEventListener("click", stopCamera);
    DOM.cameraMicToggleButton?.addEventListener("click", toggleSurveillanceMicrophone);
    DOM.cameraSelect?.addEventListener("change", changeCameraDevice);
    DOM.cameraFacing?.addEventListener("change", changeCameraFacing);

    // Viewer Pairing & Multi-Camera Controls
    DOM.viewerPairingCode?.addEventListener("input", () => {
        DOM.viewerPairingCode.value = DOM.viewerPairingCode.value.replace(/[^0-9]/g, "").slice(0, 6);
    });
    DOM.connectViewerButton?.addEventListener("click", handleViewerConnectionRequest);
    DOM.disconnectViewerButton?.addEventListener("click", disconnectAllViewerCameras);
    DOM.addAnotherDeviceButton?.addEventListener("click", () => {
        if (SIGNAL_STATE.viewerSessions.size >= APP_CONFIG.maxCameras) {
            showNotification(`Maximum ${APP_CONFIG.maxCameras} cameras reached.`);
            return;
        }
        DOM.viewerPairingCard?.scrollIntoView({ behavior: "smooth", block: "center" });
        DOM.viewerPairingCode?.focus();
        showNotification("Enter the next camera's 6-digit pairing code.");
    });

    // Monitoring Sidebar Controls
    MONITOR_DOM.sidebarToggle?.addEventListener("click", toggleMonitoringSidebar);
    MONITOR_DOM.sidebarReopen?.addEventListener("click", openMonitoringSidebar);
    MONITOR_DOM.viewerSoundButton?.addEventListener("click", () => setViewerSoundEnabled(!APP_STATE.viewerSoundEnabled));
    MONITOR_DOM.cleanMode?.addEventListener("click", () => setCleanMode(!APP_STATE.isCleanMode));
    MONITOR_DOM.fullscreen?.addEventListener("click", toggleFullscreen);
    MONITOR_DOM.fitMode?.addEventListener("change", () => setVideoFitMode(MONITOR_DOM.fitMode.value));
    MONITOR_DOM.nightMode?.addEventListener("click", () => setNightMode(!APP_STATE.isNightMode));
    MONITOR_DOM.autoReconnect?.addEventListener("click", () => setAutoReconnect(!APP_STATE.isAutoReconnectEnabled));

    // Confirmation Dialog
    DOM.dialogCancelButton?.addEventListener("click", closeConfirmationDialog);
    DOM.dialogConfirmButton?.addEventListener("click", () => {
        const callback = APP_STATE.activeDialogCallback;
        closeConfirmationDialog();
        if (callback) {
            try {
                callback();
            } catch (error) {
                handleApplicationError(error, "Confirmation Action");
            }
        }
    });
    DOM.confirmationDialog?.addEventListener("click", event => {
        if (event.target === DOM.confirmationDialog) closeConfirmationDialog();
    });

    // Global Error & Lifecycle Events
    window.addEventListener("unhandledrejection", event => {
        event.preventDefault();
        handleApplicationError(event.reason, "Background Operation");
    });
    window.addEventListener("error", event => {
        console.error("Application runtime error:", event.message);
    });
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
    window.addEventListener("pagehide", cleanupApplication);
    document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") updateLiveDateTime();
    });
}

function initializeApplication() {
    console.info(`${APP_CONFIG.name} v${APP_CONFIG.version} initializing...`);

    registerAllEvents();
    updateMicUI();
    setVideoFitMode("contain");
    updateConnectionStatus("DISCONNECTED");
    updateFPSInformation(NaN);
    openDashboard();

    hideElement(DOM.notificationContainer);
    setDisabled(DOM.cameraStopButton, true);
    setDisabled(DOM.disconnectViewerButton, true);

    updateLiveDateTime();
    updateLocationInformation();
    updateCameraBatteryInformation();
    detectDeviceLocationAndBattery();
    startLiveClock();
    startMonitoringInformationRefresh();
    displaySecurityWarnings();
    initializeWebRTCEngine();

    FINAL_INTERFACE_STATE.initialized = true;
    console.info(`${APP_CONFIG.name} v${APP_CONFIG.version} initialized.`);
}

document.addEventListener("DOMContentLoaded", initializeApplication);
```[cite: 4]

اب آپ کے پاس `style.css` اور `script.js` دونوں کا مکمل کمبائنڈ ورژن موجود ہے؛ اگر `index.html` میں کوئی آئی ڈی یا بٹن مختلف ہو تو میں اسے بھی فورا ایڈجسٹ کر سکتا ہوں۔
