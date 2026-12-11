/* =====================================================
   ASP SECURE VISION
   PRIVATE LIVE CAMERA MONITORING SYSTEM

   PHASE 02 - JAVASCRIPT
   PART 01 - APPLICATION CORE & CAMERA MANAGEMENT

   Creator: Abdullah Shah Paracha
===================================================== */

"use strict";


/* =====================================================
   01. APPLICATION CONFIGURATION
===================================================== */

const APP_CONFIG = Object.freeze({

    name: "ASP Secure Vision",

    version: "1.0.0",

    camera: {

        width: {
            ideal: 1920
        },

        height: {
            ideal: 1080
        },

        frameRate: {
            ideal: 30,
            max: 30
        }

    },

    notificationDuration: 3500

});


/* =====================================================
   02. DOM ELEMENT REFERENCES
===================================================== */

const DOM = {

    // Main application

    appContainer: document.getElementById("appContainer"),

    mainHeader: document.getElementById("mainHeader"),

    mainContent: document.getElementById("mainContent"),

    mainFooter: document.getElementById("mainFooter"),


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

    cameraSelect: document.getElementById("cameraSelect"),

    cameraFacing: document.getElementById("cameraFacing"),

    localVideo: document.getElementById("localVideo"),

    cameraPlaceholder: document.getElementById("cameraPlaceholder"),

    cameraLiveIndicator: document.getElementById("cameraLiveIndicator"),

    cameraPreviewMode: document.getElementById("cameraPreviewMode"),

    cameraStatus: document.getElementById("cameraStatus"),

    cameraBackButton: document.getElementById("cameraBackButton"),


    // Viewer

    viewerBackButton: document.getElementById("viewerBackButton"),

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


    // Dialog

    confirmationDialog: document.getElementById("confirmationDialog"),

    confirmationTitle: document.getElementById("confirmationTitle"),

    confirmationMessage: document.getElementById("confirmationMessage"),

    dialogCancelButton: document.getElementById("dialogCancelButton"),

    dialogConfirmButton: document.getElementById("dialogConfirmButton")

};


/* =====================================================
   03. APPLICATION STATE
===================================================== */

const APP_STATE = {

    currentMode: "dashboard",

    cameraStream: null,

    selectedCameraId: null,

    cameraFacingMode: "environment",

    cameraActive: false,

    cameraStarting: false,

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

    signalingConnected: false

};


/* =====================================================
   04. GENERAL DOM UTILITIES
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


/* =====================================================
   05. SYSTEM STATUS MANAGEMENT
===================================================== */

function setSystemStatus(message) {

    setText(DOM.systemStatusText, message);

}


function setCameraStatus(message) {

    setText(DOM.cameraStatus, message);

}


function setViewerStatus(message) {

    setText(DOM.viewerStatus, message);

}


/* =====================================================
   06. NOTIFICATION SYSTEM
===================================================== */

function showNotification(message, duration = APP_CONFIG.notificationDuration) {

    if (!DOM.notificationContainer || !DOM.notificationMessage) {

        console.warn(message);

        return;

    }

    clearTimeout(APP_STATE.notificationTimeout);

    setText(DOM.notificationMessage, message);

    showElement(DOM.notificationContainer);

    APP_STATE.notificationTimeout = setTimeout(() => {

        hideElement(DOM.notificationContainer);

    }, duration);

}


/* =====================================================
   07. DASHBOARD NAVIGATION
===================================================== */

function openDashboard() {

    APP_STATE.currentMode = "dashboard";

    showElement(DOM.dashboard);

    hideElement(DOM.deviceWorkspace);

    hideElement(DOM.cameraWorkspace);

    hideElement(DOM.viewerWorkspace);

    hideElement(document.getElementById("monitoringSidebar"));

    hideElement(document.getElementById("sidebarReopenButton"));

    setSystemStatus("SYSTEM READY");

}


function openCameraWorkspace() {

    if (APP_STATE.cameraActive) {

        showNotification(
            "Stop the active camera before changing workspace."
        );

        return;

    }

    APP_STATE.currentMode = "camera";

    hideElement(DOM.dashboard);

    showElement(DOM.deviceWorkspace);

    showElement(DOM.cameraWorkspace);

    hideElement(DOM.viewerWorkspace);

    hideElement(document.getElementById("monitoringSidebar"));

    setSystemStatus("CAMERA MODE");

    setCameraStatus("CAMERA OFFLINE");

    initializeCameraDevices();

}


function openViewerWorkspace() {

    APP_STATE.currentMode = "viewer";

    hideElement(DOM.dashboard);

    showElement(DOM.deviceWorkspace);

    hideElement(DOM.cameraWorkspace);

    showElement(DOM.viewerWorkspace);

    hideElement(document.getElementById("monitoringSidebar"));

    setSystemStatus("VIEWER MODE");

    setViewerStatus("DISCONNECTED");

}


/* =====================================================
   08. CAMERA API SUPPORT CHECK
===================================================== */

function isCameraSupported() {

    return Boolean(

        navigator.mediaDevices &&

        typeof navigator.mediaDevices.getUserMedia === "function"

    );

}


function isSecureCameraContext() {

    return window.isSecureContext === true;

}


/* =====================================================
   09. CAMERA ERROR HANDLING
===================================================== */

function getCameraErrorMessage(error) {

    if (!error) {

        return "An unknown camera error occurred.";

    }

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


/* =====================================================
   10. CAMERA DEVICE DETECTION
===================================================== */

async function initializeCameraDevices() {

    if (!DOM.cameraSelect) return;

    if (!isCameraSupported()) {

        DOM.cameraSelect.innerHTML = "";

        const option = document.createElement("option");

        option.value = "";

        option.textContent = "Camera API not supported";

        DOM.cameraSelect.appendChild(option);

        showNotification(
            "This browser does not support camera access."
        );

        return;

    }

    if (!isSecureCameraContext()) {

        showNotification(
            "Camera access requires HTTPS or localhost."
        );

        setCameraStatus("SECURE CONNECTION REQUIRED");

        return;

    }

    try {

        const devices = await navigator.mediaDevices.enumerateDevices();

        const cameras = devices.filter(device => {

            return device.kind === "videoinput";

        });

        DOM.cameraSelect.innerHTML = "";

        if (cameras.length === 0) {

            const option = document.createElement("option");

            option.value = "";

            option.textContent = "No cameras detected";

            DOM.cameraSelect.appendChild(option);

            return;

        }

        cameras.forEach((camera, index) => {

            const option = document.createElement("option");

            option.value = camera.deviceId;

            option.textContent = camera.label ||

                `Camera ${index + 1}`;

            DOM.cameraSelect.appendChild(option);

        });

        if (APP_STATE.selectedCameraId) {

            DOM.cameraSelect.value = APP_STATE.selectedCameraId;

        }

        setCameraStatus("CAMERA READY");

    } catch (error) {

        console.error("Camera detection error:", error);

        showNotification(
            "Unable to detect available cameras."
        );

    }

}


/* =====================================================
   11. CAMERA CONSTRAINT BUILDER
===================================================== */

function buildCameraConstraints() {

    const constraints = {

        audio: false,

        video: {

            width: APP_CONFIG.camera.width,

            height: APP_CONFIG.camera.height,

            frameRate: APP_CONFIG.camera.frameRate

        }

    };

    if (APP_STATE.selectedCameraId) {

        constraints.video.deviceId = {

            exact: APP_STATE.selectedCameraId

        };

    } else {

        constraints.video.facingMode = {

            ideal: APP_STATE.cameraFacingMode

        };

    }

    return constraints;

}


/* =====================================================
   12. START CAMERA
===================================================== */

async function startCamera() {

    if (APP_STATE.cameraStarting || APP_STATE.cameraActive) {

        return;

    }

    if (!isCameraSupported()) {

        showNotification(
            "Camera access is not supported by this browser."
        );

        return;

    }

    if (!isSecureCameraContext()) {

        showNotification(
            "Open this website using HTTPS to access the camera."
        );

        return;

    }

    APP_STATE.cameraStarting = true;

    setDisabled(DOM.cameraStartButton, true);

    setCameraStatus("STARTING CAMERA...");

    try {

        const constraints = buildCameraConstraints();

        const stream = await navigator.mediaDevices.getUserMedia(
            constraints
        );

        APP_STATE.cameraStream = stream;

        APP_STATE.cameraActive = true;

        APP_STATE.isIntentionallyDisconnected = false;

        DOM.localVideo.srcObject = stream;

        await DOM.localVideo.play();

        hideElement(DOM.cameraPlaceholder);

        showElement(DOM.cameraLiveIndicator);

        setCameraStatus("CAMERA ACTIVE");

        setText(
            DOM.cameraPreviewMode,
            APP_STATE.cameraFacingMode === "user"
                ? "FRONT CAMERA"
                : "BACK CAMERA"
        );

        setDisabled(DOM.cameraStopButton, false);

        await initializeCameraDevices();

        updatePrivacyIndicator();

        showNotification("Camera started successfully.");

        startLiveClock();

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


/* =====================================================
   13. STOP CAMERA
===================================================== */

function stopCamera() {

    if (APP_STATE.cameraStream) {

        APP_STATE.cameraStream.getTracks().forEach(track => {

            track.stop();

        });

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

    setText(DOM.cameraPreviewMode, "CAMERA NOT SELECTED");

    setDisabled(DOM.cameraStopButton, true);

    updatePrivacyIndicator();

    showNotification("Camera stopped.");

}


/* =====================================================
   14. CAMERA DEVICE SELECTION
===================================================== */

async function changeCameraDevice() {

    if (!DOM.cameraSelect) return;

    const selectedId = DOM.cameraSelect.value;

    APP_STATE.selectedCameraId = selectedId || null;

    if (APP_STATE.cameraActive) {

        stopCamera();

        await startCamera();

    }

}


/* =====================================================
   15. CAMERA FACING MODE
===================================================== */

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


/* =====================================================
   16. CAMERA TRACK STATE MONITORING
===================================================== */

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


/* =====================================================
   17. PRIVACY INDICATOR FOUNDATION
===================================================== */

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
   18. APPLICATION EVENT LISTENERS
===================================================== */

function registerCoreEvents() {

    DOM.startSurveillance?.addEventListener("click", () => {

        openCameraWorkspace();

    });


    DOM.liveMonitoring?.addEventListener("click", () => {

        openViewerWorkspace();

    });


    DOM.cameraBackButton?.addEventListener("click", () => {

        if (APP_STATE.cameraActive) {

            showNotification(
                "Stop the camera before returning to dashboard."
            );

            return;

        }

        openDashboard();

    });


    DOM.viewerBackButton?.addEventListener("click", () => {

        openDashboard();

    });


    DOM.cameraStartButton?.addEventListener("click", () => {

        startCamera().then(() => {

            if (APP_STATE.cameraActive) {

                monitorCameraTrack();

            }

        });

    });


    DOM.cameraStopButton?.addEventListener("click", () => {

        stopCamera();

    });


    DOM.cameraSelect?.addEventListener("change", () => {

        changeCameraDevice();

    });


    DOM.cameraFacing?.addEventListener("change", () => {

        changeCameraFacing();

    });


    DOM.connectViewerButton?.addEventListener("click", () => {

        showNotification(
            "Connection service will be configured in a later development stage."
        );

    });


    DOM.disconnectViewerButton?.addEventListener("click", () => {

        showNotification(
            "No active connection to disconnect."
        );

    });

}


/* =====================================================
   19. APPLICATION INITIALIZATION
===================================================== */

function initializeApplication() {

    console.info(
        `${APP_CONFIG.name} v${APP_CONFIG.version} initializing...`
    );

    registerCoreEvents();

    openDashboard();

    setSystemStatus("SYSTEM READY");

    hideElement(DOM.notificationContainer);

    setDisabled(DOM.cameraStopButton, true);

    setDisabled(DOM.disconnectViewerButton, true);

    console.info("Application core initialized.");

}


/* =====================================================
   20. START APPLICATION
===================================================== */

document.addEventListener("DOMContentLoaded", () => {

    initializeApplication();

});


/* =====================================================
   END OF PART 01
===================================================== */

/* =====================================================
   ASP SECURE VISION
   JAVASCRIPT - PART 02

   MONITORING INTERFACE & DISPLAY MANAGEMENT
===================================================== */


/* =====================================================
   21. MONITORING DOM REFERENCES
===================================================== */

const MONITOR_DOM = {

    sidebar: document.getElementById("monitoringSidebar"),

    sidebarToggle: document.getElementById("sidebarToggle"),

    sidebarReopen: document.getElementById("sidebarReopenButton"),

    cleanMode: document.getElementById("cleanModeButton"),

    fullscreen: document.getElementById("fullscreenButton"),

    fitMode: document.getElementById("fitModeSelect"),

    nightMode: document.getElementById("nightModeButton"),

    autoReconnect: document.getElementById("autoReconnectToggle"),

    connectionStatus: document.getElementById("connectionStatus"),

    connectionStatusDot: document.getElementById("connectionStatusDot"),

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
   22. SIDEBAR VISIBILITY
===================================================== */

function openMonitoringSidebar() {

    if (!MONITOR_DOM.sidebar) return;

    showElement(MONITOR_DOM.sidebar);

    MONITOR_DOM.sidebar.classList.remove("collapsed");

    APP_STATE.isSidebarCollapsed = false;

    if (MONITOR_DOM.sidebarToggle) {

        MONITOR_DOM.sidebarToggle.setAttribute(
            "aria-expanded",
            "true"
        );

        MONITOR_DOM.sidebarToggle.setAttribute(
            "aria-label",
            "Collapse monitoring sidebar"
        );

    }

    hideElement(MONITOR_DOM.sidebarReopen);

}


function collapseMonitoringSidebar() {

    if (!MONITOR_DOM.sidebar) return;

    MONITOR_DOM.sidebar.classList.add("collapsed");

    APP_STATE.isSidebarCollapsed = true;

    if (MONITOR_DOM.sidebarToggle) {

        MONITOR_DOM.sidebarToggle.setAttribute(
            "aria-expanded",
            "false"
        );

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


/* =====================================================
   23. CLEAN MODE
===================================================== */

function setCleanMode(enabled) {

    APP_STATE.isCleanMode = Boolean(enabled);

    if (DOM.appContainer) {

        DOM.appContainer.classList.toggle(
            "clean-mode",
            APP_STATE.isCleanMode
        );

    }

    if (MONITOR_DOM.cleanMode) {

        MONITOR_DOM.cleanMode.setAttribute(
            "aria-checked",
            String(APP_STATE.isCleanMode)
        );

    }

    showNotification(

        APP_STATE.isCleanMode
            ? "Clean Mode enabled."
            : "Clean Mode disabled."

    );

}


/* =====================================================
   24. FULLSCREEN MANAGEMENT
===================================================== */

async function toggleFullscreen() {

    try {

        if (!document.fullscreenElement) {

            if (!DOM.appContainer?.requestFullscreen) {

                showNotification(
                    "Fullscreen is not supported by this browser."
                );

                return;

            }

            await DOM.appContainer.requestFullscreen();

        } else {

            await document.exitFullscreen();

        }

    } catch (error) {

        console.error("Fullscreen error:", error);

        showNotification(
            "Unable to change fullscreen mode."
        );

    }

}


function updateFullscreenButton() {

    if (!MONITOR_DOM.fullscreen) return;

    const labelSpan = MONITOR_DOM.fullscreen.querySelector("span:first-child");

    if (labelSpan) {

        setText(

            labelSpan,

            document.fullscreenElement
                ? "Exit Fullscreen"
                : "Fullscreen"

        );

    }

}


/* =====================================================
   25. VIDEO FIT MODE
===================================================== */

function setVideoFitMode(mode) {

    if (!["contain", "cover"].includes(mode)) {

        mode = "contain";

    }

    if (DOM.remoteVideo) {

        DOM.remoteVideo.style.objectFit = mode;

    }

    if (DOM.localVideo) {

        DOM.localVideo.style.objectFit = mode;

    }

    if (MONITOR_DOM.fitMode) {

        MONITOR_DOM.fitMode.value = mode;

    }

}


/* =====================================================
   26. NIGHT MODE
===================================================== */

function setNightMode(enabled) {

    APP_STATE.isNightMode = Boolean(enabled);

    if (DOM.appContainer) {

        DOM.appContainer.classList.toggle(
            "night-mode",
            APP_STATE.isNightMode
        );

    }

    if (MONITOR_DOM.nightMode) {

        MONITOR_DOM.nightMode.setAttribute(
            "aria-checked",
            String(APP_STATE.isNightMode)
        );

    }

    showNotification(

        APP_STATE.isNightMode
            ? "Night Mode enabled."
            : "Night Mode disabled."

    );

}


/* =====================================================
   27. AUTO RECONNECT SETTING
===================================================== */

function setAutoReconnect(enabled) {

    APP_STATE.isAutoReconnectEnabled = Boolean(enabled);

    if (MONITOR_DOM.autoReconnect) {

        MONITOR_DOM.autoReconnect.setAttribute(
            "aria-checked",
            String(APP_STATE.isAutoReconnectEnabled)
        );

    }

    showNotification(

        APP_STATE.isAutoReconnectEnabled
            ? "Auto Reconnect preference enabled."
            : "Auto Reconnect preference disabled."

    );

}


/* =====================================================
   28. LIVE DATE & TIME
===================================================== */

function updateLiveDateTime() {

    if (!MONITOR_DOM.dateTime) return;

    const now = new Date();

    const formatted = new Intl.DateTimeFormat(
        undefined,
        {

            year: "numeric",

            month: "short",

            day: "2-digit",

            hour: "2-digit",

            minute: "2-digit",

            second: "2-digit",

            hour12: true

        }
    ).format(now);

    setText(MONITOR_DOM.dateTime, formatted);

}


function startLiveClock() {

    if (APP_STATE.clockInterval) {

        clearInterval(APP_STATE.clockInterval);

    }

    updateLiveDateTime();

    APP_STATE.clockInterval = setInterval(() => {

        updateLiveDateTime();

    }, 1000);

}


function stopLiveClock() {

    if (APP_STATE.clockInterval) {

        clearInterval(APP_STATE.clockInterval);

        APP_STATE.clockInterval = null;

    }

}


/* =====================================================
   29. CONNECTION DURATION
===================================================== */

function formatDuration(totalSeconds) {

    const hours = Math.floor(totalSeconds / 3600);

    const minutes = Math.floor(
        (totalSeconds % 3600) / 60
    );

    const seconds = totalSeconds % 60;

    return [

        String(hours).padStart(2, "0"),

        String(minutes).padStart(2, "0"),

        String(seconds).padStart(2, "0")

    ].join(":");

}


function updateConnectionDuration() {

    if (!APP_STATE.connectionStartedAt) {

        setText(
            MONITOR_DOM.connectionTimer,
            "00:00:00"
        );

        return;

    }

    const elapsed = Math.floor(

        (Date.now() - APP_STATE.connectionStartedAt) / 1000

    );

    setText(

        MONITOR_DOM.connectionTimer,

        formatDuration(elapsed)

    );

}


function startConnectionDuration() {

    stopConnectionDuration();

    APP_STATE.connectionStartedAt = Date.now();

    updateConnectionDuration();

    APP_STATE.connectionTimerInterval = setInterval(() => {

        updateConnectionDuration();

    }, 1000);

}


function stopConnectionDuration() {

    if (APP_STATE.connectionTimerInterval) {

        clearInterval(APP_STATE.connectionTimerInterval);

        APP_STATE.connectionTimerInterval = null;

    }

    APP_STATE.connectionStartedAt = null;

    updateConnectionDuration();

}


/* =====================================================
   30. CONNECTION STATUS DISPLAY
===================================================== */

function updateConnectionStatus(status) {

    if (!MONITOR_DOM.connectionStatus) return;

    const allowedStatuses = [

        "DISCONNECTED",

        "CONNECTING",

        "CONNECTED",

        "RECONNECTING",

        "FAILED"

    ];

    if (!allowedStatuses.includes(status)) {

        return;

    }

    setText(
        MONITOR_DOM.connectionStatus,
        status
    );

    setText(
        MONITOR_DOM.connectionType,
        status === "CONNECTED"
            ? "WEBRTC"
            : "NOT CONNECTED"
    );

    if (MONITOR_DOM.connectionStatusDot) {

        MONITOR_DOM.connectionStatusDot.dataset.status = status;

    }

    if (status === "CONNECTED") {

        startConnectionDuration();

        showElement(MONITOR_DOM.viewerLiveIndicator);

    } else {

        stopConnectionDuration();

        hideElement(MONITOR_DOM.viewerLiveIndicator);

    }

}


/* =====================================================
   31. CAMERA MODE INFORMATION
===================================================== */

function updateCameraModeInformation() {

    if (!MONITOR_DOM.cameraMode) return;

    if (!APP_STATE.cameraActive) {

        setText(MONITOR_DOM.cameraMode, "UNKNOWN");

        return;

    }

    const track = APP_STATE.cameraStream
        ?.getVideoTracks()[0];

    if (!track) {

        setText(MONITOR_DOM.cameraMode, "UNKNOWN");

        return;

    }

    const settings = track.getSettings();

    let mode = "CAMERA";

    if (settings.facingMode === "user") {

        mode = "FRONT CAMERA";

    } else if (settings.facingMode === "environment") {

        mode = "BACK CAMERA";

    } else if (APP_STATE.cameraFacingMode === "user") {

        mode = "FRONT CAMERA";

    } else if (APP_STATE.cameraFacingMode === "environment") {

        mode = "BACK CAMERA";

    }

    setText(MONITOR_DOM.cameraMode, mode);

}


/* =====================================================
   32. CAMERA BATTERY INFORMATION
===================================================== */

async function updateCameraBatteryInformation() {

    if (!MONITOR_DOM.battery) return;

    setText(
        MONITOR_DOM.battery,
        "UNAVAILABLE"
    );

}


/* =====================================================
   33. LOCATION INFORMATION
===================================================== */

function updateLocationInformation() {

    if (!MONITOR_DOM.city) return;

    setText(
        MONITOR_DOM.city,
        "UNAVAILABLE"
    );

}


/* =====================================================
   34. FPS MONITORING FOUNDATION
===================================================== */

function updateFPSInformation(fps) {

    if (!MONITOR_DOM.fps) return;

    if (

        typeof fps !== "number" ||

        !Number.isFinite(fps) ||

        fps < 0

    ) {

        setText(MONITOR_DOM.fps, "--");

        return;

    }

    setText(
        MONITOR_DOM.fps,
        `${Math.round(fps)} FPS`
    );

}


/* =====================================================
   35. LIVE DEVICE INFORMATION REFRESH
===================================================== */

function refreshMonitoringInformation() {

    updateLiveDateTime();

    updateCameraModeInformation();

    updateCameraBatteryInformation();

    updateLocationInformation();

}


function startMonitoringInformationRefresh() {

    if (APP_STATE.statsInterval) {

        clearInterval(APP_STATE.statsInterval);

    }

    refreshMonitoringInformation();

    APP_STATE.statsInterval = setInterval(() => {

        refreshMonitoringInformation();

    }, 2000);

}


function stopMonitoringInformationRefresh() {

    if (APP_STATE.statsInterval) {

        clearInterval(APP_STATE.statsInterval);

        APP_STATE.statsInterval = null;

    }

}


/* =====================================================
   36. MONITORING CONTROL EVENT LISTENERS
===================================================== */

function registerMonitoringEvents() {

    MONITOR_DOM.sidebarToggle?.addEventListener(
        "click",
        toggleMonitoringSidebar
    );


    MONITOR_DOM.sidebarReopen?.addEventListener(
        "click",
        openMonitoringSidebar
    );


    MONITOR_DOM.cleanMode?.addEventListener(
        "click",
        () => {

            setCleanMode(!APP_STATE.isCleanMode);

        }
    );


    MONITOR_DOM.fullscreen?.addEventListener(
        "click",
        toggleFullscreen
    );


    MONITOR_DOM.fitMode?.addEventListener(
        "change",
        () => {

            setVideoFitMode(
                MONITOR_DOM.fitMode.value
            );

        }
    );


    MONITOR_DOM.nightMode?.addEventListener(
        "click",
        () => {

            setNightMode(!APP_STATE.isNightMode);

        }
    );


    MONITOR_DOM.autoReconnect?.addEventListener(
        "click",
        () => {

            setAutoReconnect(
                !APP_STATE.isAutoReconnectEnabled
            );

        }
    );


    document.addEventListener(
        "fullscreenchange",
        updateFullscreenButton
    );

}


/* =====================================================
   37. MONITORING INITIALIZATION
===================================================== */

function initializeMonitoringInterface() {

    registerMonitoringEvents();

    setVideoFitMode("contain");

    updateConnectionStatus("DISCONNECTED");

    updateFPSInformation(NaN);

    updateCameraBatteryInformation();

    updateLocationInformation();

    startMonitoringInformationRefresh();

    console.info(
        "Monitoring interface initialized."
    );

}


/* =====================================================
   38. EXTEND APPLICATION INITIALIZATION
===================================================== */

const originalInitializeApplication = initializeApplication;

initializeApplication = function () {

    originalInitializeApplication();

    initializeMonitoringInterface();

};


/* =====================================================
   END OF PART 02
===================================================== */

/* =====================================================
   ASP SECURE VISION
   JAVASCRIPT - PART 03

   WEBRTC CONNECTION ENGINE
===================================================== */


/* =====================================================
   39. WEBRTC CONFIGURATION
===================================================== */

const WEBRTC_CONFIG = Object.freeze({

    iceServers: [],

    iceCandidatePoolSize: 0,

    bundlePolicy: "max-bundle",

    rtcpMuxPolicy: "require"

});


/* =====================================================
   40. WEBRTC SUPPORT CHECK
===================================================== */

function isWebRTCSupported() {

    return typeof window.RTCPeerConnection === "function";

}


/* =====================================================
   41. WEBRTC STATE
===================================================== */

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


/* =====================================================
   42. CREATE REMOTE VIDEO STREAM
===================================================== */

function createRemoteVideoStream() {

    RTC_STATE.remoteStream = new MediaStream();

    if (DOM.remoteVideo) {

        DOM.remoteVideo.srcObject = RTC_STATE.remoteStream;

    }

    return RTC_STATE.remoteStream;

}


/* =====================================================
   43. WEBRTC PEER CONNECTION
===================================================== */

function createPeerConnection(role) {

    if (!isWebRTCSupported()) {

        throw new Error(
            "WebRTC is not supported by this browser."
        );

    }

    closePeerConnection();

    RTC_STATE.role = role;

    RTC_STATE.localCandidates = [];

    RTC_STATE.remoteCandidates = [];

    const peer = new RTCPeerConnection(WEBRTC_CONFIG);

    RTC_STATE.peer = peer;


    /* ---------------------------------------------
       ICE CANDIDATE COLLECTION
    --------------------------------------------- */

    peer.addEventListener("icecandidate", event => {

        if (!event.candidate) {

            return;

        }

        RTC_STATE.localCandidates.push(
            event.candidate
        );

        if (typeof pushLocalICECandidateToFirebase === "function") {

            pushLocalICECandidateToFirebase(event.candidate);

        }

    });


    /* ---------------------------------------------
       ICE GATHERING STATE
    --------------------------------------------- */

    peer.addEventListener("icegatheringstatechange", () => {

        console.info(
            "ICE gathering:",
            peer.iceGatheringState
        );

    });


    /* ---------------------------------------------
       ICE CONNECTION STATE
    --------------------------------------------- */

    peer.addEventListener("iceconnectionstatechange", () => {

        console.info(
            "ICE connection:",
            peer.iceConnectionState
        );

        handleICEConnectionState(
            peer.iceConnectionState
        );

    });


    /* ---------------------------------------------
       PEER CONNECTION STATE
    --------------------------------------------- */

    peer.addEventListener("connectionstatechange", () => {

        console.info(
            "Peer connection:",
            peer.connectionState
        );

        handlePeerConnectionState(
            peer.connectionState
        );

    });


    /* ---------------------------------------------
       REMOTE VIDEO TRACK
    --------------------------------------------- */

    peer.addEventListener("track", event => {

        handleRemoteVideoTrack(event);

    });


    console.info(
        "WebRTC PeerConnection initialized:",
        role
    );

    return peer;

}


/* =====================================================
   44. ADD LOCAL VIDEO TRACKS
===================================================== */

function addLocalVideoTracks(peer) {

    if (!APP_STATE.cameraStream) {

        throw new Error(
            "Camera stream is not available."
        );

    }

    if (!peer) {

        throw new Error(
            "Peer connection is not initialized."
        );

    }

    const videoTracks =
        APP_STATE.cameraStream.getVideoTracks();

    if (videoTracks.length === 0) {

        throw new Error(
            "No video track is available."
        );

    }

    videoTracks.forEach(track => {

        const alreadyAdded = peer.getSenders().some(sender => {

            return sender.track === track;

        });

        if (!alreadyAdded) {

            peer.addTrack(
                track,
                APP_STATE.cameraStream
            );

        }

    });

}


/* =====================================================
   45. HANDLE REMOTE VIDEO TRACK
===================================================== */

function handleRemoteVideoTrack(event) {

    if (!event.track || event.track.kind !== "video") {

        return;

    }

    if (!RTC_STATE.remoteStream) {

        createRemoteVideoStream();

    }

    const alreadyExists =
        RTC_STATE.remoteStream.getTracks().some(track => {

            return track.id === event.track.id;

        });

    if (!alreadyExists) {

        RTC_STATE.remoteStream.addTrack(event.track);

    }

    if (DOM.remoteVideo) {

        DOM.remoteVideo.srcObject = RTC_STATE.remoteStream;

        DOM.remoteVideo.play().catch(error => {

            console.warn(
                "Remote video playback requires user interaction:",
                error
            );

        });

    }

    hideElement(DOM.viewerPlaceholder);

    console.info(
        "Remote video track received."
    );

}


/* =====================================================
   46. HANDLE ICE CONNECTION STATE
===================================================== */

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


/* =====================================================
   47. HANDLE PEER CONNECTION STATE
===================================================== */

function handlePeerConnectionState(state) {

    switch (state) {

        case "connected":

            RTC_STATE.isConnected = true;

            APP_STATE.signalingConnected = true;

            updateConnectionStatus("CONNECTED");

            setViewerStatus("CONNECTED");

            setDisabled(DOM.connectViewerButton, true);

            setDisabled(DOM.disconnectViewerButton, false);

            setText(
                DOM.viewerConnectionMessage,
                "Live camera stream connected."
            );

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


/* =====================================================
   48. ADD REMOTE ICE CANDIDATE
===================================================== */

async function addRemoteICECandidate(candidate) {

    if (!RTC_STATE.peer) {

        return;

    }

    if (!candidate) {

        return;

    }

    try {

        const rtcCandidate =
            candidate instanceof RTCIceCandidate
                ? candidate
                : new RTCIceCandidate(candidate);

        await RTC_STATE.peer.addIceCandidate(rtcCandidate);

    } catch (error) {

        console.error(
            "Unable to add remote ICE candidate:",
            error
        );

    }

}


/* =====================================================
   49. CLOSE PEER CONNECTION
===================================================== */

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


/* =====================================================
   50. CREATE OFFER FOUNDATION
===================================================== */

async function createWebRTCOffer() {

    if (!RTC_STATE.peer) {

        throw new Error(
            "Initialize the peer connection first."
        );

    }

    try {

        RTC_STATE.isMakingOffer = true;

        const offer =
            await RTC_STATE.peer.createOffer();

        await RTC_STATE.peer.setLocalDescription(offer);

        return RTC_STATE.peer.localDescription;

    } finally {

        RTC_STATE.isMakingOffer = false;

    }

}


/* =====================================================
   51. ACCEPT REMOTE OFFER
===================================================== */

async function acceptWebRTCOffer(offer) {

    if (!RTC_STATE.peer) {

        throw new Error(
            "Initialize the peer connection first."
        );

    }

    if (!offer || !offer.type || !offer.sdp) {

        throw new Error(
            "Invalid WebRTC offer."
        );

    }

    await RTC_STATE.peer.setRemoteDescription(
        new RTCSessionDescription(offer)
    );

    const answer =
        await RTC_STATE.peer.createAnswer();

    await RTC_STATE.peer.setLocalDescription(answer);

    return RTC_STATE.peer.localDescription;

}


/* =====================================================
   52. ACCEPT REMOTE ANSWER
===================================================== */

async function acceptWebRTCAnswer(answer) {

    if (!RTC_STATE.peer) {

        return;

    }

    if (!answer || !answer.type || !answer.sdp) {

        return;

    }

    if (RTC_STATE.peer.signalingState === "stable") {

        return;

    }

    await RTC_STATE.peer.setRemoteDescription(
        new RTCSessionDescription(answer)
    );

}


/* =====================================================
   53. REAL FPS MONITORING
===================================================== */

async function readWebRTCStatistics() {

    if (!RTC_STATE.peer || !RTC_STATE.isConnected) {

        updateFPSInformation(NaN);

        return;

    }

    try {

        const reports =
            await RTC_STATE.peer.getStats();

        let framesReceived = null;

        let timestamp = null;

        reports.forEach(report => {

            if (

                report.type === "inbound-rtp" &&

                report.kind === "video" &&

                !report.isRemote

            ) {

                if (
                    typeof report.framesDecoded === "number"
                ) {

                    framesReceived = report.framesDecoded;

                    timestamp = report.timestamp;

                }

            }

        });

        if (

            framesReceived === null ||

            timestamp === null

        ) {

            updateFPSInformation(NaN);

            return;

        }

        if (RTC_STATE.lastStatsTimestamp > 0) {

            const frameDifference =
                framesReceived - RTC_STATE.lastFramesReceived;

            const timeDifference =
                (timestamp - RTC_STATE.lastStatsTimestamp) / 1000;

            if (timeDifference > 0) {

                const fps = frameDifference / timeDifference;

                RTC_STATE.currentFPS = fps;

                updateFPSInformation(fps);

            }

        }

        RTC_STATE.lastFramesReceived = framesReceived;

        RTC_STATE.lastStatsTimestamp = timestamp;

    } catch (error) {

        console.warn(
            "Unable to read WebRTC statistics:",
            error
        );

        updateFPSInformation(NaN);

    }

}


/* =====================================================
   54. FPS MONITORING CONTROL
===================================================== */

function startFPSMonitoring() {

    stopFPSMonitoring();

    RTC_STATE.lastFramesReceived = 0;

    RTC_STATE.lastStatsTimestamp = 0;

    RTC_STATE.currentFPS = null;

    readWebRTCStatistics();

    RTC_STATE.statsTimer = setInterval(() => {

        readWebRTCStatistics();

    }, 1000);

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


/* =====================================================
   55. VIEWER DISCONNECTION
===================================================== */

function disconnectViewer() {

    closePeerConnection();

    if (typeof cleanupViewerSignaling === "function") {

        cleanupViewerSignaling();

    }

    APP_STATE.isIntentionallyDisconnected = true;

    setViewerStatus("DISCONNECTED");

    setDisabled(DOM.connectViewerButton, false);

    setDisabled(DOM.disconnectViewerButton, true);

    setText(
        DOM.viewerConnectionMessage,
        "Disconnected."
    );

    showElement(DOM.viewerPlaceholder);

    showNotification(
        "Monitoring connection closed."
    );

}


/* =====================================================
   56. WEBRTC ENGINE INITIALIZATION
===================================================== */

function initializeWebRTCEngine() {

    if (!isWebRTCSupported()) {

        console.warn(
            "WebRTC is not supported by this browser."
        );

        return false;

    }

    console.info(
        "WebRTC engine is available."
    );

    return true;

}


/* =====================================================
   END OF PART 03
===================================================== */

/* =====================================================
   ASP SECURE VISION
   JAVASCRIPT - PART 04

   SECURITY FOUNDATION & ERROR MANAGEMENT
===================================================== */


/* =====================================================
   57. SECURITY CONFIGURATION
===================================================== */

const SECURITY_CONFIG = Object.freeze({

    pairingCodeLength: 6,

    pairingCodeExpirySeconds: 120,

    maximumLocalAttempts: 5,

    localAttemptWindowMs: 60000,

    maximumNotificationLength: 250,

    allowedPairingCharacters: /^[0-9]{6}$/

});


/* =====================================================
   58. CRYPTOGRAPHIC API SUPPORT
===================================================== */

function isSecureCryptoSupported() {

    return Boolean(

        window.crypto &&

        typeof window.crypto.getRandomValues === "function"

    );

}


/* =====================================================
   59. SECURE RANDOM CODE GENERATION
===================================================== */

function generateSecurePairingCode() {

    if (!isSecureCryptoSupported()) {

        throw new Error(
            "Secure random number generation is unavailable."
        );

    }

    const range = 900000;

    const limit = Math.floor(4294967296 / range) * range;

    const randomValues = new Uint32Array(1);

    let randomNumber;

    do {

        window.crypto.getRandomValues(randomValues);

        randomNumber = randomValues[0];

    } while (randomNumber >= limit);

    return String(
        100000 + (randomNumber % range)
    );

}


/* =====================================================
   60. PAIRING CODE VALIDATION
===================================================== */

function validatePairingCode(code) {

    if (typeof code !== "string") {

        return false;

    }

    return SECURITY_CONFIG.allowedPairingCharacters.test(code);

}


/* =====================================================
   61. PAIRING CODE EXPIRY CALCULATION
===================================================== */

function calculatePairingExpiry(createdAt = Date.now()) {

    return createdAt +
        SECURITY_CONFIG.pairingCodeExpirySeconds * 1000;

}


function isPairingCodeExpired(expiryTimestamp) {

    if (
        typeof expiryTimestamp !== "number" ||
        !Number.isFinite(expiryTimestamp)
    ) {

        return true;

    }

    return Date.now() >= expiryTimestamp;

}


/* =====================================================
   62. LOCAL ATTEMPT LIMITER
===================================================== */

const LOCAL_ATTEMPT_STATE = {

    attempts: [],

    blockedUntil: 0

};


function cleanOldLocalAttempts() {

    const currentTime = Date.now();

    LOCAL_ATTEMPT_STATE.attempts =
        LOCAL_ATTEMPT_STATE.attempts.filter(timestamp => {

            return currentTime - timestamp <
                SECURITY_CONFIG.localAttemptWindowMs;

        });

}


function canMakeLocalPairingAttempt() {

    cleanOldLocalAttempts();

    if (Date.now() < LOCAL_ATTEMPT_STATE.blockedUntil) {

        return false;

    }

    return LOCAL_ATTEMPT_STATE.attempts.length <
        SECURITY_CONFIG.maximumLocalAttempts;

}


function registerLocalPairingAttempt() {

    cleanOldLocalAttempts();

    if (!canMakeLocalPairingAttempt()) {

        LOCAL_ATTEMPT_STATE.blockedUntil =
            Date.now() + SECURITY_CONFIG.localAttemptWindowMs;

        return false;

    }

    LOCAL_ATTEMPT_STATE.attempts.push(Date.now());

    if (
        LOCAL_ATTEMPT_STATE.attempts.length >=
        SECURITY_CONFIG.maximumLocalAttempts
    ) {

        LOCAL_ATTEMPT_STATE.blockedUntil =
            Date.now() + SECURITY_CONFIG.localAttemptWindowMs;

    }

    return true;

}


function resetLocalPairingAttempts() {

    LOCAL_ATTEMPT_STATE.attempts = [];

    LOCAL_ATTEMPT_STATE.blockedUntil = 0;

}


/* =====================================================
   63. PAIRING INPUT NORMALIZATION
===================================================== */

function normalizePairingInput(value) {

    if (typeof value !== "string") {

        return "";

    }

    return value.trim();

}


function validateViewerPairingInput() {

    if (!DOM.viewerPairingCode) {

        return false;

    }

    const code = normalizePairingInput(
        DOM.viewerPairingCode.value
    );

    DOM.viewerPairingCode.value = code;

    if (!validatePairingCode(code)) {

        showNotification(
            "Enter a valid six-digit numeric pairing code."
        );

        DOM.viewerPairingCode.focus();

        return false;

    }

    return true;

}


/* =====================================================
   64. SAFE NOTIFICATION TEXT
===================================================== */

function showSafeNotification(message) {

    const safeMessage = String(message)

        .slice(
            0,
            SECURITY_CONFIG.maximumNotificationLength
        );

    showNotification(safeMessage);

}


/* =====================================================
   65. SECURE CONTEXT VALIDATION
===================================================== */

function validateApplicationSecurityContext() {

    const report = {

        secureContext: window.isSecureContext === true,

        cryptoAvailable: isSecureCryptoSupported(),

        cameraAvailable: isCameraSupported(),

        webRTCAvailable: isWebRTCSupported()

    };

    console.table(report);

    return report;

}


/* =====================================================
   66. APPLICATION SECURITY WARNINGS
===================================================== */

function displaySecurityWarnings() {

    const security = validateApplicationSecurityContext();

    if (!security.secureContext) {

        console.warn(
            "HTTPS or localhost is required for protected browser APIs."
        );

    }

    if (!security.cryptoAvailable) {

        console.warn(
            "Secure random generation is unavailable."
        );

    }

    if (!security.cameraAvailable) {

        console.warn(
            "Camera API is unavailable."
        );

    }

    if (!security.webRTCAvailable) {

        console.warn(
            "WebRTC is unavailable."
        );

    }

}


/* =====================================================
   67. CONFIRMATION DIALOG
===================================================== */

function openConfirmationDialog(
    title,
    message,
    onConfirm
) {

    const dialog = DOM.confirmationDialog;

    if (!dialog || typeof onConfirm !== "function") {

        return;

    }

    setText(DOM.confirmationTitle, title);

    setText(DOM.confirmationMessage, message);

    APP_STATE.activeDialogCallback = onConfirm;

    if (typeof dialog.showModal === "function") {

        dialog.showModal();

    } else {

        showNotification(
            "Confirmation dialog is not supported."
        );

    }

}


function closeConfirmationDialog() {

    if (
        DOM.confirmationDialog &&
        DOM.confirmationDialog.open
    ) {

        DOM.confirmationDialog.close();

    }

    APP_STATE.activeDialogCallback = null;

}


/* =====================================================
   68. CONFIRMATION DIALOG EVENTS
===================================================== */

function registerDialogEvents() {

    DOM.dialogCancelButton?.addEventListener(
        "click",
        () => {

            closeConfirmationDialog();

        }
    );


    DOM.dialogConfirmButton?.addEventListener(
        "click",
        () => {

            const callback =
                APP_STATE.activeDialogCallback;

            closeConfirmationDialog();

            if (callback) {

                try {

                    callback();

                } catch (error) {

                    handleApplicationError(
                        error,
                        "Confirmation Action"
                    );

                }

            }

        }
    );


    DOM.confirmationDialog?.addEventListener(
        "click",
        event => {

            if (event.target === DOM.confirmationDialog) {

                closeConfirmationDialog();

            }

        }
    );

}


/* =====================================================
   69. APPLICATION ERROR HANDLER
===================================================== */

function handleApplicationError(error, context = "Application") {

    console.error(
        `[${context}]`,
        error
    );

    const message = error instanceof Error

        ? error.message

        : "An unexpected error occurred.";

    showSafeNotification(
        `${context}: ${message}`
    );

}


/* =====================================================
   70. UNHANDLED PROMISE REJECTION HANDLER
===================================================== */

function registerGlobalErrorHandlers() {

    window.addEventListener(
        "unhandledrejection",
        event => {

            console.error(
                "Unhandled asynchronous error:",
                event.reason
            );

            event.preventDefault();

            handleApplicationError(
                event.reason,
                "Background Operation"
            );

        }
    );


    window.addEventListener(
        "error",
        event => {

            console.error(
                "Application runtime error:",
                event.message
            );

        }
    );

}


/* =====================================================
   71. SAFE CONNECTION CLEANUP
===================================================== */

function cleanupConnectionResources() {

    stopFPSMonitoring();

    stopConnectionDuration();

    if (RTC_STATE.peer) {

        closePeerConnection();

    }

    if (DOM.remoteVideo) {

        DOM.remoteVideo.pause();

        DOM.remoteVideo.srcObject = null;

    }

}


/* =====================================================
   72. APPLICATION CLEANUP
===================================================== */

function cleanupApplication() {

    if (typeof cleanupCameraSignaling === "function") {

        cleanupCameraSignaling();

    }

    if (typeof cleanupViewerSignaling === "function") {

        cleanupViewerSignaling();

    }

    if (APP_STATE.cameraStream) {

        APP_STATE.cameraStream.getTracks().forEach(track => {

            track.stop();

        });

        APP_STATE.cameraStream = null;

    }

    APP_STATE.cameraActive = false;

    cleanupConnectionResources();

    stopLiveClock();

    stopMonitoringInformationRefresh();

    APP_STATE.isIntentionallyDisconnected = true;

    console.info(
        "Application resources released."
    );

}


/* =====================================================
   73. PAGE LIFECYCLE EVENTS
===================================================== */

function registerLifecycleEvents() {

    window.addEventListener(
        "pagehide",
        () => {

            cleanupApplication();

        }
    );


    document.addEventListener(
        "visibilitychange",
        () => {

            if (document.visibilityState === "visible") {

                updateLiveDateTime();

            }

        }
    );

}


/* =====================================================
   74. INPUT SECURITY EVENTS
===================================================== */

function registerInputSecurityEvents() {

    DOM.viewerPairingCode?.addEventListener(
        "input",
        () => {

            const input = DOM.viewerPairingCode;

            const cleaned = input.value.replace(
                /[^0-9]/g,
                ""
            ).slice(0, 6);

            if (input.value !== cleaned) {

                input.value = cleaned;

            }

        }
    );

}


/* =====================================================
   75. EXTEND MONITORING INITIALIZATION
===================================================== */

const previousMonitoringInitialization =
    initializeMonitoringInterface;


initializeMonitoringInterface = function () {

    previousMonitoringInitialization();

    registerDialogEvents();

    registerInputSecurityEvents();

    registerGlobalErrorHandlers();

    registerLifecycleEvents();

    displaySecurityWarnings();

    initializeWebRTCEngine();

    console.info(
        "Security foundation initialized."
    );

};


/* =====================================================
   END OF PART 04
===================================================== */

/* =====================================================
   ASP SECURE VISION
   JAVASCRIPT - PART 05

   FINAL INTEGRATION & INTERFACE COMPLETION
===================================================== */


/* =====================================================
   76. FINAL INTERFACE STATE
===================================================== */

const FINAL_INTERFACE_STATE = {

    pairingExpiryTimer: null,

    pairingExpiryTimestamp: null,

    generatedPairingCode: null,

    initialized: false

};


/* =====================================================
   77. CAMERA PAIRING CODE DISPLAY
===================================================== */

function displayCameraPairingCode(code) {

    const codeElement = document.getElementById(
        "cameraPairingCode"
    );

    const messageElement = document.getElementById(
        "cameraPairingMessage"
    );

    if (codeElement) {

        codeElement.textContent = code;

    }

    if (messageElement) {

        messageElement.textContent =
            "Code active. Ready for monitoring device pairing.";

    }

}


/* =====================================================
   78. CLEAR CAMERA PAIRING CODE
===================================================== */

function clearCameraPairingCode() {

    FINAL_INTERFACE_STATE.generatedPairingCode = null;

    FINAL_INTERFACE_STATE.pairingExpiryTimestamp = null;

    if (FINAL_INTERFACE_STATE.pairingExpiryTimer) {

        clearInterval(
            FINAL_INTERFACE_STATE.pairingExpiryTimer
        );

        FINAL_INTERFACE_STATE.pairingExpiryTimer = null;

    }

    const codeElement = document.getElementById(
        "cameraPairingCode"
    );

    const expiryElement = document.getElementById(
        "pairingCodeExpiry"
    );

    const messageElement = document.getElementById(
        "cameraPairingMessage"
    );

    if (codeElement) {

        codeElement.textContent = "------";

    }

    if (expiryElement) {

        expiryElement.textContent = "WAITING FOR CAMERA";

    }

    if (messageElement) {

        messageElement.textContent =
            "No monitoring device connected.";

    }

}


/* =====================================================
   79. GENERATE CAMERA PAIRING CODE
===================================================== */

function createCameraPairingCode() {

    clearCameraPairingCode();

    try {

        const code = generateSecurePairingCode();

        const expiry = calculatePairingExpiry();

        FINAL_INTERFACE_STATE.generatedPairingCode = code;

        FINAL_INTERFACE_STATE.pairingExpiryTimestamp = expiry;

        displayCameraPairingCode(code);

        updatePairingExpiryDisplay();

        if (typeof startCameraFirebaseSignaling === "function") {

            startCameraFirebaseSignaling(code, expiry);

        }

        FINAL_INTERFACE_STATE.pairingExpiryTimer =
            setInterval(() => {

                updatePairingExpiryDisplay();

                if (isPairingCodeExpired(expiry)) {

                    if (typeof cleanupCameraSignaling === "function") {

                        cleanupCameraSignaling();

                    }

                    clearCameraPairingCode();

                    showNotification(
                        "Pairing code expired. Generate a new code when needed."
                    );

                }

            }, 1000);

        return code;

    } catch (error) {

        handleApplicationError(
            error,
            "Pairing Code Generation"
        );

        return null;

    }

}


/* =====================================================
   80. PAIRING EXPIRY DISPLAY
===================================================== */

function updatePairingExpiryDisplay() {

    const expiryElement = document.getElementById(
        "pairingCodeExpiry"
    );

    if (!expiryElement) {

        return;

    }

    const expiry =
        FINAL_INTERFACE_STATE.pairingExpiryTimestamp;

    if (!expiry || isPairingCodeExpired(expiry)) {

        expiryElement.textContent = "Expired";

        return;

    }

    const remainingSeconds = Math.max(

        0,

        Math.ceil((expiry - Date.now()) / 1000)

    );

    expiryElement.textContent =
        `Expires in ${remainingSeconds}s`;

}


/* =====================================================
   81. EXTEND CAMERA START FUNCTION
===================================================== */

const originalStartCamera = startCamera;


startCamera = async function () {

    try {

        const result = await originalStartCamera();

        if (
            APP_STATE.cameraActive ||
            APP_STATE.cameraStream
        ) {

            createCameraPairingCode();

        }

        return result;

    } catch (error) {

        if (typeof cleanupCameraSignaling === "function") {

            cleanupCameraSignaling();

        }

        clearCameraPairingCode();

        handleApplicationError(
            error,
            "Camera Startup"
        );

        throw error;

    }

};


/* =====================================================
   82. EXTEND CAMERA STOP FUNCTION
===================================================== */

const originalStopCamera = stopCamera;


stopCamera = function () {

    if (typeof cleanupCameraSignaling === "function") {

        cleanupCameraSignaling();

    }

    clearCameraPairingCode();

    if (RTC_STATE.peer) {

        closePeerConnection();

    }

    return originalStopCamera();

};


/* =====================================================
   83. VIEWER CONNECTION REQUEST
===================================================== */

function handleViewerConnectionRequest() {

    if (!validateViewerPairingInput()) {

        return;

    }

    if (!canMakeLocalPairingAttempt()) {

        showNotification(
            "Too many local attempts. Please wait before trying again."
        );

        return;

    }

    registerLocalPairingAttempt();

    const code = normalizePairingInput(DOM.viewerPairingCode.value);

    if (typeof connectViewerWithFirebase === "function") {

        connectViewerWithFirebase(code);

    }

}


/* =====================================================
   84. VIEWER DISCONNECTION
===================================================== */

function handleViewerDisconnection() {

    disconnectViewer();

}


/* =====================================================
   85. FINAL BUTTON EVENT HANDLERS
===================================================== */

function registerFinalButtonEvents() {

    const connectButton = document.getElementById(
        "connectViewerButton"
    );

    const disconnectButton = document.getElementById(
        "disconnectViewerButton"
    );

    connectButton?.addEventListener(
        "click",
        event => {

            event.stopImmediatePropagation();

            handleViewerConnectionRequest();

        },
        true
    );


    disconnectButton?.addEventListener(
        "click",
        event => {

            event.stopImmediatePropagation();

            handleViewerDisconnection();

        },
        true
    );

}


/* =====================================================
   86. FINAL CAMERA STATE CHECK
===================================================== */

function validateCameraState() {

    const stream = APP_STATE.cameraStream;

    if (!stream) {

        return false;

    }

    const videoTracks = stream.getVideoTracks();

    if (videoTracks.length === 0) {

        return false;

    }

    return videoTracks.some(track => {

        return track.readyState === "live";

    });

}


/* =====================================================
   87. CAMERA STATE MONITOR
===================================================== */

function monitorCameraState() {

    if (!APP_STATE.cameraActive) {

        return;

    }

    if (!validateCameraState()) {

        APP_STATE.cameraActive = false;

        if (typeof cleanupCameraSignaling === "function") {

            cleanupCameraSignaling();

        }

        clearCameraPairingCode();

        showNotification(
            "Camera stream is no longer available."
        );

    }

}


/* =====================================================
   88. FINAL APPLICATION VALIDATION
===================================================== */

function validateApplicationModules() {

    const checks = {

        cameraAPI: isCameraSupported(),

        webRTC: isWebRTCSupported(),

        secureCrypto: isSecureCryptoSupported(),

        secureContext: window.isSecureContext === true,

        cameraFunctions:
            typeof startCamera === "function" &&
            typeof stopCamera === "function",

        connectionFunctions:
            typeof createPeerConnection === "function" &&
            typeof closePeerConnection === "function",

        pairingFunctions:
            typeof generateSecurePairingCode === "function" &&
            typeof validatePairingCode === "function",

        firebaseDatabase:
            typeof getFirebaseDatabase === "function" &&
            Boolean(getFirebaseDatabase())

    };

    console.table(checks);

    return checks;

}


/* =====================================================
   89. FINAL INITIALIZATION
===================================================== */

const previousFinalMonitoringInitialization =
    initializeMonitoringInterface;


initializeMonitoringInterface = function () {

    previousFinalMonitoringInitialization();

    if (FINAL_INTERFACE_STATE.initialized) {

        return;

    }

    FINAL_INTERFACE_STATE.initialized = true;

    registerFinalButtonEvents();

    validateApplicationModules();

    console.info(
        "ASP Secure Vision JavaScript modules initialized."
    );

};


/* =====================================================
   END OF PART 05
===================================================== */

/* =====================================================
   ASP SECURE VISION
   JAVASCRIPT - PART 06

   FIREBASE REALTIME DATABASE SIGNALING ADAPTER
===================================================== */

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

const SIGNAL_STATE = {

    db: null,

    activeCode: null,

    activeRole: null,

    sessionRef: null,

    answerListener: null,

    cameraCandidatesListener: null,

    viewerCandidatesListener: null,

    addedCandidateIds: new Set()

};

function getFirebaseDatabase() {

    if (SIGNAL_STATE.db) {

        return SIGNAL_STATE.db;

    }

    if (typeof window.firebase === "undefined") {

        return null;

    }

    if (!window.firebase.apps.length) {

        window.firebase.initializeApp(FIREBASE_SIGNAL_CONFIG);

    }

    SIGNAL_STATE.db = window.firebase.database();

    return SIGNAL_STATE.db;

}

function cleanupCameraSignaling() {

    if (SIGNAL_STATE.sessionRef && SIGNAL_STATE.answerListener) {

        SIGNAL_STATE.sessionRef.child("answer").off("value", SIGNAL_STATE.answerListener);

    }

    if (SIGNAL_STATE.sessionRef && SIGNAL_STATE.viewerCandidatesListener) {

        SIGNAL_STATE.sessionRef.child("viewerCandidates").off("child_added", SIGNAL_STATE.viewerCandidatesListener);

    }

    if (SIGNAL_STATE.activeRole === "camera" && SIGNAL_STATE.sessionRef) {

        SIGNAL_STATE.sessionRef.remove().catch(() => {});

    }

    if (SIGNAL_STATE.activeRole === "camera") {

        SIGNAL_STATE.sessionRef = null;

        SIGNAL_STATE.activeCode = null;

        SIGNAL_STATE.activeRole = null;

        SIGNAL_STATE.addedCandidateIds.clear();

    }

}

function cleanupViewerSignaling() {

    if (SIGNAL_STATE.sessionRef && SIGNAL_STATE.cameraCandidatesListener) {

        SIGNAL_STATE.sessionRef.child("cameraCandidates").off("child_added", SIGNAL_STATE.cameraCandidatesListener);

    }

    if (SIGNAL_STATE.activeRole === "viewer") {

        SIGNAL_STATE.sessionRef = null;

        SIGNAL_STATE.activeCode = null;

        SIGNAL_STATE.activeRole = null;

        SIGNAL_STATE.addedCandidateIds.clear();

    }

}

function pushLocalICECandidateToFirebase(candidate) {

    const db = getFirebaseDatabase();

    if (!db || !SIGNAL_STATE.activeCode || !SIGNAL_STATE.activeRole) {

        return;

    }

    const payload = {

        candidate: candidate.candidate,

        sdpMid: candidate.sdpMid,

        sdpMLineIndex: candidate.sdpMLineIndex

    };

    const targetChild =
        SIGNAL_STATE.activeRole === "camera"
            ? "cameraCandidates"
            : "viewerCandidates";

    db.ref(`signals/${SIGNAL_STATE.activeCode}/${targetChild}`)
        .push(payload)
        .catch(err => console.warn("ICE push error:", err));

}

async function startCameraFirebaseSignaling(code, expiryTimestamp) {

    const db = getFirebaseDatabase();

    if (!db) {

        showNotification("Firebase SDK not loaded yet.");

        return;

    }

    cleanupCameraSignaling();

    SIGNAL_STATE.activeCode = code;

    SIGNAL_STATE.activeRole = "camera";

    SIGNAL_STATE.addedCandidateIds.clear();

    const sessionRef = db.ref(`signals/${code}`);

    SIGNAL_STATE.sessionRef = sessionRef;

    try {

        const peer = createPeerConnection("camera");

        addLocalVideoTracks(peer);

        const offer = await createWebRTCOffer();

        await sessionRef.set({

            createdAt: Date.now(),

            expiresAt: expiryTimestamp,

            offer: {

                type: offer.type,

                sdp: offer.sdp

            },

            answer: null

        });

        setText(
            DOM.cameraPairingMessage,
            "Pairing code published. Enter this code on the monitoring device."
        );

        SIGNAL_STATE.answerListener = sessionRef
            .child("answer")
            .on("value", async snapshot => {

                const answer = snapshot.val();

                if (answer && answer.type && answer.sdp) {

                    await acceptWebRTCAnswer(answer);

                    setText(
                        DOM.cameraPairingMessage,
                        "Monitoring device answer received."
                    );

                }

            });

        SIGNAL_STATE.viewerCandidatesListener = sessionRef
            .child("viewerCandidates")
            .on("child_added", async snapshot => {

                const data = snapshot.val();

                const key = `viewer-${snapshot.key}`;

                if (data && !SIGNAL_STATE.addedCandidateIds.has(key)) {

                    SIGNAL_STATE.addedCandidateIds.add(key);

                    await addRemoteICECandidate(data);

                }

            });

    } catch (error) {

        handleApplicationError(error, "Camera Signaling");

    }

}

async function connectViewerWithFirebase(code) {

    const db = getFirebaseDatabase();

    if (!db) {

        showNotification("Firebase SDK not loaded yet.");

        return;

    }

    cleanupViewerSignaling();

    SIGNAL_STATE.activeCode = code;

    SIGNAL_STATE.activeRole = "viewer";

    SIGNAL_STATE.addedCandidateIds.clear();

    const sessionRef = db.ref(`signals/${code}`);

    SIGNAL_STATE.sessionRef = sessionRef;

    setViewerStatus("CONNECTING");

    updateConnectionStatus("CONNECTING");

    setDisabled(DOM.connectViewerButton, true);

    setDisabled(DOM.disconnectViewerButton, false);

    setText(
        DOM.viewerConnectionMessage,
        "Checking pairing code..."
    );

    try {

        const snapshot = await sessionRef.get();

        const sessionData = snapshot.val();

        if (!sessionData || !sessionData.offer) {

            setViewerStatus("DISCONNECTED");

            updateConnectionStatus("DISCONNECTED");

            setDisabled(DOM.connectViewerButton, false);

            setDisabled(DOM.disconnectViewerButton, true);

            setText(
                DOM.viewerConnectionMessage,
                "Invalid or expired pairing code."
            );

            showNotification("No active camera found for this code.");

            return;

        }

        if (
            typeof sessionData.expiresAt === "number" &&
            Date.now() >= sessionData.expiresAt
        ) {

            setViewerStatus("DISCONNECTED");

            updateConnectionStatus("DISCONNECTED");

            setDisabled(DOM.connectViewerButton, false);

            setDisabled(DOM.disconnectViewerButton, true);

            setText(
                DOM.viewerConnectionMessage,
                "This pairing code has expired."
            );

            showNotification("Pairing code expired.");

            return;

        }

        const peer = createPeerConnection("viewer");

        peer.addTransceiver("video", { direction: "recvonly" });

        const answer = await acceptWebRTCOffer(sessionData.offer);

        await sessionRef.child("answer").set({

            type: answer.type,

            sdp: answer.sdp

        });

        setText(
            DOM.viewerConnectionMessage,
            "Establishing connection..."
        );

        SIGNAL_STATE.cameraCandidatesListener = sessionRef
            .child("cameraCandidates")
            .on("child_added", async candSnap => {

                const candData = candSnap.val();

                const key = `cam-${candSnap.key}`;

                if (candData && !SIGNAL_STATE.addedCandidateIds.has(key)) {

                    SIGNAL_STATE.addedCandidateIds.add(key);

                    await addRemoteICECandidate(candData);

                }

            });

    } catch (error) {

        setViewerStatus("FAILED");

        updateConnectionStatus("FAILED");

        setDisabled(DOM.connectViewerButton, false);

        setDisabled(DOM.disconnectViewerButton, true);

        setText(
            DOM.viewerConnectionMessage,
            "Connection failed."
        );

        handleApplicationError(error, "Viewer Signaling");

    }

}

console.info("Firebase signaling module loaded.");


/* =====================================================
   END OF SCRIPT.JS
===================================================== */
