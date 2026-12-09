(() => {
  const POLL_FAST_MS = 1000;
  const POLL_MOTION_PRODUCT_FAST_MS = 120;
  const POLL_SLOW_MS = 5000;

  const statusOutput = document.getElementById('status-output');
  const wifiStatusOutput = document.getElementById('wifi-status-output');
  const mqttStatusOutput = document.getElementById('mqtt-status-output');
  const mqttPanelLine = document.getElementById('mqtt-status-line');
  const mqttPage = document.getElementById('mqtt-page');
  const syncStatusOutput = document.getElementById('sync-status-output');
  const chargerSummaryOutput = document.getElementById('charger-summary-output');
  const headerBatteryOutput = document.getElementById('header-battery-output');
  const fuelGaugeOutput = document.getElementById('fuel-gauge-output');
  const statusMessageOutput = document.getElementById('status-message-output');
  const messageInput = document.getElementById('message-input');
  const sendMessageButton = document.getElementById('send-message');
  const testMessageButton = document.getElementById('test-message');
  const messageStatus = document.getElementById('message-status');
  const bareboneCorePanel = document.getElementById('barebone-core-panel');
  const bareboneMessagePanel = document.getElementById('barebone-message-panel');

  const lightUiPanel = document.getElementById('light-ui-panel');
  const lightStatusOutput = document.getElementById('light-status-output');
  const lightBrightnessOutput = document.getElementById('light-brightness-output');
  const lightModeOutput = document.getElementById('light-mode-output');
  const lightAnimation = document.getElementById('light-animation');
  const controlSlider = document.getElementById('control-slider');
  const channel2Slider = document.getElementById('channel2-slider');
  const warmthSlider = document.getElementById('warmth-slider');
  const channel2Group = document.getElementById('channel2-group');
  const warmthGroup = document.getElementById('warmth-group');
  const mainSliderTitle = document.getElementById('main-slider-title');
  const presetButtons = document.querySelectorAll('#preset-buttons button[data-preset]');
  const presetLabel = document.getElementById('light-preset-display');
  const lightPresetsSection = document.getElementById('light-presets-section');
  const fanUiPanel = document.getElementById('fan-ui-panel');
  const fanAnimation = document.getElementById('fan-animation');
  const fanStatusOutput = document.getElementById('fan-status-output');
  const fanSpeedOutput = document.getElementById('fan-speed-output');
  const fanDirectionOutput = document.getElementById('fan-direction-output');
  const fanPowerLimitLine = document.getElementById('fan-power-limit-line');
  const fanPowerLimitOutput = document.getElementById('fan-power-limit-output');
  const fanSafetyLockLine = document.getElementById('fan-safety-lock-line');
  const fanSafetyLockOutput = document.getElementById('fan-safety-lock-output');
  const fanControlSlider = document.getElementById('fan-control-slider');
  const fanTimerSection = document.getElementById('fan-timer-section');
  const fanTimerButtons = document.querySelectorAll('.fan-timer-btn[data-minutes]');
  const fanCustomTimerInput = document.getElementById('fan-custom-timer-minutes');
  const fanSetCustomTimerButton = document.getElementById('fan-set-custom-timer');
  const fanTimerDisplay = document.getElementById('fan-timer-display');
  const solarUiPanel = document.getElementById('solar-ui-panel');
  const solarInputStatusOutput = document.getElementById('solar-input-status-output');
  const solarVoltageOutput = document.getElementById('solar-voltage-output');
  const solarCurrentOutput = document.getElementById('solar-current-output');
  const solarPowerOutput = document.getElementById('solar-power-output');
  const batteryVoltageOutput = document.getElementById('battery-voltage-output');
  const batteryCurrentOutput = document.getElementById('battery-current-output');
  const batteryFlowOutput = document.getElementById('battery-flow-output');
  const producedWhOutput = document.getElementById('produced-wh-output');
  const segSolarVoltage = document.getElementById('seg-solar-voltage');
  const segSolarCurrent = document.getElementById('seg-solar-current');
  const segSolarPower = document.getElementById('seg-solar-power');
  const segBatteryVoltage = document.getElementById('seg-battery-voltage');
  const segBatteryCurrent = document.getElementById('seg-battery-current');
  const segProducedWh = document.getElementById('seg-produced-wh');
  const lampPage = document.getElementById('lamp-page');
  const solarConfigPage = document.getElementById('solar-config-page');
  const chargerConfigPage = document.getElementById('charger-config-page');
  const fanConfigPage = document.getElementById('fan-config-page');
  const touchConfigPage = document.getElementById('touch-config-page');
  const fanBtsSettingsPage = document.getElementById('fan-bts-settings-page');
  const lampModeSelect = document.getElementById('lamp-mode-select');
  const lampGainCh1Input = document.getElementById('lamp-gain-ch1');
  const lampGainCh2Input = document.getElementById('lamp-gain-ch2');
  const lampMinCh1Input = document.getElementById('lamp-min-ch1');
  const lampMinCh2Input = document.getElementById('lamp-min-ch2');
  const lampSwapChannelsInput = document.getElementById('lamp-swap-channels');
  const lampConfigSaveButton = document.getElementById('lamp-config-save');
  const lampConfigStatus = document.getElementById('lamp-config-status');
  const solarSleepEnabledInput = document.getElementById('solar-sleep-enabled');
  const solarConfigSaveButton = document.getElementById('solar-config-save');
  const solarConfigStatus = document.getElementById('solar-config-status');
  const chargerChargeCurrentMaInput = document.getElementById('charger-charge-current-ma');
  const chargerChargeVoltageMvInput = document.getElementById('charger-charge-voltage-mv');
  const chargerInputCurrentLimitMaInput = document.getElementById('charger-input-current-limit-ma');
  const chargerInputVoltageLimitMvInput = document.getElementById('charger-input-voltage-limit-mv');
  const chargerMinimalSystemVoltageMvInput = document.getElementById('charger-minimal-system-voltage-mv');
  const chargerTerminationCurrentMaInput = document.getElementById('charger-termination-current-ma');
  const chargerConfigSaveButton = document.getElementById('charger-config-save');
  const chargerConfigStatus = document.getElementById('charger-config-status');
  const fanCfgSlewRateLevelInput = document.getElementById('fan-cfg-slew-rate-level');
  const fanCfgItripLevelInput = document.getElementById('fan-cfg-itrip-level');
  const fanCfgDiagModeInput = document.getElementById('fan-cfg-diag-mode');
  const fanCfgToffLevelInput = document.getElementById('fan-cfg-toff-level');
  const fanCfgOcpThresholdLevelInput = document.getElementById('fan-cfg-ocp-threshold-level');
  const fanCfgOcpDeglitchLevelInput = document.getElementById('fan-cfg-ocp-deglitch-level');
  const fanCfgVmovLevelInput = document.getElementById('fan-cfg-vmov-level');
  const fanCfgDirectionPolarityInvertedInput =
    document.getElementById('fan-cfg-direction-polarity-inverted');
  const fanCfgSpreadSpectrumEnabledInput = document.getElementById('fan-cfg-spread-spectrum-enabled');
  const fanCfgPwmExtendInput = document.getElementById('fan-cfg-pwm-extend');
  const fanCfgEnableOlaInput = document.getElementById('fan-cfg-enable-ola');
  const fanCfgRetryOcpInput = document.getElementById('fan-cfg-retry-ocp');
  const fanCfgRetryTsdInput = document.getElementById('fan-cfg-retry-tsd');
  const fanCfgRetryVmovInput = document.getElementById('fan-cfg-retry-vmov');
  const fanCfgRetryOlaInput = document.getElementById('fan-cfg-retry-ola');
  const fanConfigSaveButton = document.getElementById('fan-config-save');
  const fanConfigStatus = document.getElementById('fan-config-status');
  const touchCalibratedOutput = document.getElementById('touch-calibrated');
  const touchRunningCalibratedOutput = document.getElementById('touch-running-calibrated');
  const touchActiveOutput = document.getElementById('touch-active');
  const touchRawValueOutput = document.getElementById('touch-raw-value');
  const touchBaselineValueOutput = document.getElementById('touch-baseline-value');
  const touchTouchedValueOutput = document.getElementById('touch-touched-value');
  const touchRunningBaselineValueOutput = document.getElementById('touch-running-baseline-value');
  const touchRunningTouchedValueOutput = document.getElementById('touch-running-touched-value');
  const touchThresholdValueOutput = document.getElementById('touch-threshold-value');
  const touchReleaseValueOutput = document.getElementById('touch-release-value');
  const touchActiveThresholdValueOutput = document.getElementById('touch-active-threshold-value');
  const touchActiveReleaseValueOutput = document.getElementById('touch-active-release-value');
  const touchSignalDeltaOutput = document.getElementById('touch-signal-delta');
  const touchRunningSignalDeltaOutput = document.getElementById('touch-running-signal-delta');
  const touchRequiredSignalDeltaOutput = document.getElementById('touch-required-signal-delta');
  const touchCaptureSpanOutput = document.getElementById('touch-capture-span');
  const touchCaptureBaselineButton = document.getElementById('touch-capture-baseline');
  const touchCaptureTouchedButton = document.getElementById('touch-capture-touched');
  const touchCaptureRunningButton = document.getElementById('touch-capture-running');
  const touchCaptureRunningTouchButton = document.getElementById('touch-capture-running-touch');
  const touchResetCalibrationButton = document.getElementById('touch-reset-calibration');
  const touchGuidePanel = document.getElementById('touch-guide-panel');
  const touchGuideStepOutput = document.getElementById('touch-guide-step');
  const touchGuideTitleOutput = document.getElementById('touch-guide-title');
  const touchGuideInstructionOutput = document.getElementById('touch-guide-instruction');
  const touchGuideDetailOutput = document.getElementById('touch-guide-detail');
  const touchGuideVisualLabelOutput = document.getElementById('touch-guide-visual-label');
  const touchGuideNodes = document.querySelectorAll('.touch-guide-node[data-touch-stage]');
  const touchGuidePrimaryButton = document.getElementById('touch-guide-primary');
  const touchGuideResetButton = document.getElementById('touch-guide-reset');
  const touchConfigStatus = document.getElementById('touch-config-status');
  const fanBtsPwmMinPercentInput = document.getElementById('fan-bts-pwm-min-percent');
  const fanBtsPwmMaxPercentInput = document.getElementById('fan-bts-pwm-max-percent');
  const fanBtsDirectionInvertedInput = document.getElementById('fan-bts-direction-inverted');
  const fanBtsSettingsSaveButton = document.getElementById('fan-bts-settings-save');
  const fanBtsSettingsReloadButton = document.getElementById('fan-bts-settings-reload');
  const fanBtsSettingsStatus = document.getElementById('fan-bts-settings-status');

  const statusSyncIndicator = document.querySelector('.sync-indicator');
  const statusSyncToggle = document.getElementById('status-sync-toggle');
  const devicesSyncToggle = document.getElementById('devices-sync-toggle');
  const startPairingButton = document.getElementById('start-pairing');
  const stopPairingButton = document.getElementById('stop-pairing');
  const pairingStatus = document.getElementById('pairing-status');
  const refreshBoundDevicesButton = document.getElementById('refresh-bound-devices');
  const clearBoundDevicesButton = document.getElementById('clear-bound-devices');
  const boundDevicesList = document.getElementById('bound-devices-list');

  const wifiConnectionStatus = document.getElementById('wifi-connection-status');
  const wifiSsid = document.getElementById('wifi-ssid');
  const wifiIp = document.getElementById('wifi-ip');
  const wifiSignal = document.getElementById('wifi-signal');
  const disconnectWifiButton = document.getElementById('disconnect-wifi');
  const startApButton = document.getElementById('start-ap-mode');
  const stopApButton = document.getElementById('stop-ap-mode');
  const scanNetworksButton = document.getElementById('scan-networks');
  const scanWifiStatus = document.getElementById('scan-wifi-status');
  const wifiNetworksList = document.getElementById('wifi-networks-list');
  const manualSsid = document.getElementById('manual-ssid');
  const manualPassword = document.getElementById('manual-password');
  const manualConnectButton = document.getElementById('manual-connect');
  const forgetWifiButton = document.getElementById('forget-wifi');
  const wifiPasswordPrompt = document.getElementById('wifi-password-prompt');
  const wifiPasswordTitle = document.getElementById('wifi-password-title');
  const wifiPasswordInput = document.getElementById('wifi-password-input');
  const wifiPasswordCancelButton = document.getElementById('wifi-password-cancel');
  const wifiPasswordConnectButton = document.getElementById('wifi-password-connect');
  const matterPage = document.getElementById('matter-page');
  const matterReadyStatus = document.getElementById('matter-ready-status');
  const matterCommissioningStatus = document.getElementById('matter-commissioning-status');
  const matterFabricCount = document.getElementById('matter-fabric-count');
  const matterManualCode = document.getElementById('matter-manual-code');
  const matterQrPayload = document.getElementById('matter-qr-payload');
  const matterQrLink = document.getElementById('matter-qr-link');
  const matterRefreshButton = document.getElementById('matter-refresh');
  const matterResetButton = document.getElementById('matter-reset');
  const matterStatusLine = document.getElementById('matter-status-line');

  const mqttEnabled = document.getElementById('mqtt-enabled');
  const mqttHost = document.getElementById('mqtt-host');
  const mqttPort = document.getElementById('mqtt-port');
  const mqttUsername = document.getElementById('mqtt-username');
  const mqttPassword = document.getElementById('mqtt-password');
  const mqttBaseTopic = document.getElementById('mqtt-base-topic');
  const mqttDiscoveryPrefix = document.getElementById('mqtt-discovery-prefix');
  const mqttDiscoveryEnabled = document.getElementById('mqtt-discovery-enabled');
  const mqttSaveButton = document.getElementById('mqtt-save');
  const mqttReconnectButton = document.getElementById('mqtt-reconnect');
  const mqttStatusLine = document.getElementById('mqtt-status');

  const otaState = document.getElementById('ota-state');
  const otaFileLabel = document.getElementById('ota-file-label');
  const otaBytesLabel = document.getElementById('ota-bytes-label');
  const otaToken = document.getElementById('ota-token');
  const otaFile = document.getElementById('ota-file');
  const otaSpiffsFile = document.getElementById('ota-spiffs-file');
  const otaProgressBar = document.getElementById('ota-progress-bar');
  const otaUploadButton = document.getElementById('ota-upload');
  const otaRefreshButton = document.getElementById('ota-refresh');
  const otaStatusLine = document.getElementById('ota-status');

  const connectionStatus = document.getElementById('connection-status');
  const deviceTitle = document.getElementById('device-title');
  const deviceIp = document.getElementById('device-ip');
  const statusPanelTitle = document.getElementById('status-panel-title');
  const statusPanelSection = statusPanelTitle?.closest('.terminal-section') || null;
  const statusPanelContent = document.getElementById('status-content');
  const statusPanelWindowControl = document.querySelector('.window-control[data-target="status-content"]');
  const menuCheckbox = document.getElementById('menu-checkbox');
  const submenuPages = document.getElementById('submenu-pages');
  const pageHeader = document.querySelector('header');
  const openSubmenuButton = document.getElementById('open-submenu');
  const devPage = document.getElementById('dev-page');
  const devRefreshButton = document.getElementById('dev-refresh');
  const devUnlockStatus = document.getElementById('dev-unlock-status');
  const devStatusOutput = document.getElementById('dev-status-output');

  const LIGHT_SLIDER_SEND_INTERVAL_MS = 90;
  const LIGHT_SLIDER_MIN = 5;
  const FAN_DEADZONE = 10;
  const FAN_TAP_PERCENT = 60;
  const ICON_HOLD_START_MS = 320;
  const PRESET_HOLD_SAVE_MS = 700;
  const HOLD_HEARTBEAT_MS = 250;
  const DEV_MODE_UNLOCK_TAPS = 10;
  const DEV_MODE_UNLOCK_WINDOW_MS = 6000;
  const LAMP_MODE_LINKED = 'linked';
  const LAMP_MODE_SPLIT = 'split';
  const LAMP_MODE_TUNABLE_WHITE = 'tunable_white';
  const BTS_PWM_MAX_DUTY = 255;
  const WIFI_SCAN_POLL_INTERVAL_MS = 750;
  const WIFI_SCAN_TIMEOUT_MS = 15000;

  let busySyncToggle = false;
  let mqttFormDirty = false;
  let lightSliderDragging = false;
  let channel2Dragging = false;
  let warmthDragging = false;
  let lightSendTimer = null;
  let lightSendInFlight = false;
  let lightSendQueued = null;
  let lightSendQueuedErrorLabel = '';
  let lightLastSendMs = 0;
  let currentLampMode = LAMP_MODE_LINKED;
  let iconPointerDown = false;
  let iconPointerId = null;
  let iconHoldArmTimer = null;
  let iconHoldActive = false;
  let presetPointerId = null;
  let presetPointerButton = null;
  let presetHoldTimer = null;
  let presetHoldActive = false;
  let holdTimer = null;
  let lightFeatureEnabled = false;
  let fanFeatureEnabled = false;
  let solarModuleFeatureEnabled = false;
  let lightControllerFeatureEnabled = false;
  let hubFeatureEnabled = false;
  let fanSliderDragging = false;
  let lastStatusSnapshot = null;
  let lastPresetIndex = -1;
  let devTapCount = 0;
  let devTapWindowStartMs = 0;
  let devModeUnlocked = false;
  let fanDriverMode = 'unknown';
  let touchGuideStage = 'baseline';
  let touchGuideManualRestart = false;
  let touchConfigStatusHoldUntilMs = 0;
  let wifiPasswordPromptResolver = null;
  let matterFeatureEnabled = false;
  let matterCommissioningState = 'unknown';
  let wifiScanInProgress = false;
  let fastPollInFlight = false;
  let slowPollInFlight = false;
  let controllerParticleFrameHandle = 0;
  let controllerParticleLastFrameMs = 0;
  let controllerParticlePalette = null;
  let controllerLastTapCount = 0;
  let controllerTapPulse = 0;
  const controllerParticles = [];
  const controllerParticleState = {
    targetGyroX: 0,
    targetGyroY: 0,
    targetGyroZ: 0,
    gyroX: 0,
    gyroY: 0,
    gyroZ: 0,
    gyroBiasX: 0,
    gyroBiasY: 0,
    gyroBiasZ: 0,
    orientationW: 1,
    orientationX: 0,
    orientationY: 0,
    orientationZ: 0,
    targetMotionEnergy: 0,
    motionEnergy: 0,
    targetChargeMix: 0,
    chargeMix: 0,
    heartbeatPhase: 0
  };

  async function requestJson(url, options = {}) {
    const response = await fetch(url, options);
    const text = await response.text();
    let data = {};
    try {
      data = text ? JSON.parse(text) : {};
    } catch (err) {
      throw new Error(text || response.statusText || 'invalid_json');
    }
    if (!response.ok || data.success === false) {
      throw new Error(data.error || data.message || response.statusText || 'request_failed');
    }
    return data;
  }

  async function postForm(url, params) {
    const body = new URLSearchParams(params);
    return requestJson(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
      body
    });
  }

  async function runTaskQueue(tasks, continueOnError = false) {
    for (const task of tasks) {
      try {
        await task();
      } catch (err) {
        if (!continueOnError) {
          throw err;
        }
      }
    }
  }

  let productManifest = {
    id: 'generic',
    statusPanelTitle: 'system.cbl.core',
    fastPollMs: POLL_FAST_MS,
    shelllessStatusPanel: false,
    hideSyncIndicator: false,
    motionProductKey: null,
    featureEnabled: false,
    initialTasks: [],
    slowPollTasks: [],
    activeSections: [],
    hideCorePanelWhenActive: false,
    hideMessagePanelWhenActive: false
  };

  function resolveProductManifestValue(value, fallback, ...args) {
    if (typeof value === 'function') {
      try {
        return value(...args);
      } catch (_) {
        return fallback;
      }
    }
    return value === undefined ? fallback : value;
  }

  function normalizeLampMode(modeRaw) {
    return modeRaw ? String(modeRaw).trim().toLowerCase() : LAMP_MODE_LINKED;
  }

  function getProductStatusPanelTitle(status) {
    return resolveProductManifestValue(
      productManifest.statusPanelTitle,
      'system.cbl.core',
      status
    ) || 'system.cbl.core';
  }

  function getProductFeatureEnabled(status) {
    return !!resolveProductManifestValue(productManifest.featureEnabled, false, status);
  }

  function getProductInitialTasks(status) {
    const tasks = resolveProductManifestValue(productManifest.initialTasks, [], status);
    return Array.isArray(tasks) ? tasks : [];
  }

  function getProductSlowPollTasks(status) {
    const tasks = resolveProductManifestValue(productManifest.slowPollTasks, [], status);
    return Array.isArray(tasks) ? tasks : [];
  }

  function getProductActiveSections(status) {
    const sections = resolveProductManifestValue(productManifest.activeSections, [], status);
    return Array.isArray(sections) ? sections : [];
  }

  function getProductHideCorePanelWhenActive(status) {
    return !!resolveProductManifestValue(
      productManifest.hideCorePanelWhenActive,
      false,
      status
    );
  }

  function getProductHideMessagePanelWhenActive(status) {
    return !!resolveProductManifestValue(
      productManifest.hideMessagePanelWhenActive,
      false,
      status
    );
  }

  function getProductHideSyncIndicator(status) {
    return !!resolveProductManifestValue(
      productManifest.hideSyncIndicator,
      false,
      status
    );
  }

  function getProductShelllessStatusPanel(status) {
    return !!resolveProductManifestValue(
      productManifest.shelllessStatusPanel,
      false,
      status
    );
  }
  function renderLampModeUi() {}
  function renderLampConfig() {}
  async function loadLampConfig() { return null; }
  function renderSolarConfig() {}
  async function loadSolarConfig() { return null; }
  function renderFanConfig() {}
  async function loadFanConfig() { return null; }
  function renderFanBtsSettings() {}
  async function loadFanBtsSettings() { return null; }
  async function saveFanBtsSettings() { return null; }
  function renderTouchConfig() {}
  async function loadTouchConfig() { return null; }
  async function runTouchCalibrationAction() { return null; }
  async function runTouchGuidePrimaryAction() { return null; }
  function setHoldDim() {}
  function startHoldDim() {}
  function stopHoldDim() {}
  function renderLight() {}
  function formatFanTimerSeconds() { return 'Timer: OFF'; }
  function renderFan() {}
  function renderSolar() {}
  function ensureControllerParticles() {}
  function resizeControllerParticleCanvas() {}
  function controllerParticleColor() { return 'rgb(255,255,255)'; }
  function controllerChargeTelemetry() {
    return {
      chargerReady: false,
      vbusStatusCode: 0,
      chargeStatusCode: 0,
      ibatMa: 0,
      vbusMv: 0,
      externalPowerPresent: false,
      chargeActive: false
    };
  }
  function hubChargeTelemetry() {
    return {
      pmicReady: false,
      batteryPercent: null,
      batteryVoltageMv: 0,
      systemVoltageMv: 0,
      vbusMv: 0,
      externalPowerPresent: false,
      chargeActive: false
    };
  }
  function activeMotionProductKey() { return null; }
  function activeMotionProductUi() { return null; }
  function renderMotionDiagnostics() {}
  function renderController() {}
  function animateControllerParticles() {}
  function ensureControllerParticleLoop() {}
  async function setFanTimer() { return null; }
  async function sendFanSliderValue() { return null; }
  async function applyLightSet() { return null; }
  async function loadLightStatus() { return null; }
  async function sendLightBrightness() { return null; }
  async function sendChannel2() { return null; }
  async function sendWarmth() { return null; }
  function scheduleLightSliderSend() {}
  async function runQueuedLightSliderSend() { return null; }

  function sleep(ms) {
    return new Promise((resolve) => window.setTimeout(resolve, ms));
  }

  function setStatusText(el, text, colorVar) {
    if (!el) return;
    el.textContent = text;
    if (colorVar) {
      el.style.color = `var(${colorVar})`;
    }
  }

  function isFocusedElement(el) {
    return !!el && document.activeElement === el;
  }

  function setValueIfNotFocused(el, value) {
    if (!el || isFocusedElement(el)) return;
    el.value = value;
  }

  function setCheckedIfNotFocused(el, checked) {
    if (!el || isFocusedElement(el)) return;
    el.checked = !!checked;
  }

  function setMessageStatus(text, colorVar = '--text-secondary') {
    setStatusText(messageStatus, text, colorVar);
  }

  function setMqttStatus(text, colorVar = '--text-secondary') {
    setStatusText(mqttStatusLine, text, colorVar);
  }

  function setOtaStatus(text, colorVar = '--text-secondary') {
    setStatusText(otaStatusLine, text, colorVar);
  }

  function formatUploadBytes(value) {
    const n = Number(value);
    if (!Number.isFinite(n) || n < 0) {
      return '0';
    }
    return String(Math.round(n));
  }

  function setPairingStatus(active) {
    setStatusText(pairingStatus, active ? 'PAIRING' : 'IDLE',
      active ? '--primary-color' : '--text-secondary');
    if (pairingStatus) {
      pairingStatus.classList.toggle('scanning-animation', !!active);
    }
  }

  function markMqttDirty() {
    mqttFormDirty = true;
  }

  function boolText(value) {
    return value ? 'ON' : 'OFF';
  }

  function clampNumber(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function degreesToRadians(value) {
    return value * (Math.PI / 180);
  }

  function applySymmetricDeadband(value, threshold) {
    if (Math.abs(value) <= threshold) {
      return 0;
    }
    return value - (Math.sign(value) * threshold);
  }

  function normalizeQuaternion(quaternion) {
    const length = Math.hypot(
      quaternion.w,
      quaternion.x,
      quaternion.y,
      quaternion.z
    );
    if (length <= 0.000001) {
      return { w: 1, x: 0, y: 0, z: 0 };
    }
    return {
      w: quaternion.w / length,
      x: quaternion.x / length,
      y: quaternion.y / length,
      z: quaternion.z / length
    };
  }

  function multiplyQuaternion(left, right) {
    return {
      w: (left.w * right.w) - (left.x * right.x) - (left.y * right.y) - (left.z * right.z),
      x: (left.w * right.x) + (left.x * right.w) + (left.y * right.z) - (left.z * right.y),
      y: (left.w * right.y) - (left.x * right.z) + (left.y * right.w) + (left.z * right.x),
      z: (left.w * right.z) + (left.x * right.y) - (left.y * right.x) + (left.z * right.w)
    };
  }

  function deltaQuaternionFromAngularVelocity(wx, wy, wz, dt) {
    const angularSpeed = Math.hypot(wx, wy, wz);
    if (angularSpeed <= 0.000001 || dt <= 0) {
      return { w: 1, x: 0, y: 0, z: 0 };
    }

    const angle = angularSpeed * dt;
    if (angle <= 0.000001) {
      return normalizeQuaternion({
        w: 1,
        x: wx * dt * 0.5,
        y: wy * dt * 0.5,
        z: wz * dt * 0.5
      });
    }

    const axisX = wx / angularSpeed;
    const axisY = wy / angularSpeed;
    const axisZ = wz / angularSpeed;
    const halfAngle = angle * 0.5;
    const sinHalfAngle = Math.sin(halfAngle);
    return {
      w: Math.cos(halfAngle),
      x: axisX * sinHalfAngle,
      y: axisY * sinHalfAngle,
      z: axisZ * sinHalfAngle
    };
  }

  function parseCssRgbTriplet(value, fallback) {
    const color = String(value || '').trim();
    const shortHexMatch = color.match(/^#([0-9a-f]{3})$/i);
    if (shortHexMatch) {
      const hex = shortHexMatch[1];
      return [
        parseInt(hex[0] + hex[0], 16),
        parseInt(hex[1] + hex[1], 16),
        parseInt(hex[2] + hex[2], 16)
      ];
    }
    const fullHexMatch = color.match(/^#([0-9a-f]{6})$/i);
    if (fullHexMatch) {
      const hex = fullHexMatch[1];
      return [
        parseInt(hex.slice(0, 2), 16),
        parseInt(hex.slice(2, 4), 16),
        parseInt(hex.slice(4, 6), 16)
      ];
    }
    const rgbMatch = color.match(/^rgba?\(([^)]+)\)$/i);
    if (rgbMatch) {
      const parts = rgbMatch[1].split(',').map((part) => Number(part.trim()));
      if (parts.length >= 3 && Number.isFinite(parts[0]) && Number.isFinite(parts[1]) && Number.isFinite(parts[2])) {
        return [
          clampNumber(Math.round(parts[0]), 0, 255),
          clampNumber(Math.round(parts[1]), 0, 255),
          clampNumber(Math.round(parts[2]), 0, 255)
        ];
      }
    }
    return fallback;
  }

  function getControllerParticlePalette() {
    if (controllerParticlePalette) {
      return controllerParticlePalette;
    }
    const styles = window.getComputedStyle(document.documentElement);
    controllerParticlePalette = {
      base: parseCssRgbTriplet(styles.getPropertyValue('--text-primary'), [255, 255, 255]),
      accent: parseCssRgbTriplet(styles.getPropertyValue('--success-color'), [0, 255, 0])
    };
    return controllerParticlePalette;
  }

  function toBrightnessPercent(value) {
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) {
      return 0;
    }
    return clampNumber(Math.round(numeric * 100), 0, 100);
  }

  function toFixedValue(value, digits = 2) {
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) {
      return (0).toFixed(digits);
    }
    return numeric.toFixed(digits);
  }

  function toSignedFixedValue(value, digits = 2) {
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) {
      return `+${(0).toFixed(digits)}`;
    }
    return `${numeric >= 0 ? '+' : ''}${numeric.toFixed(digits)}`;
  }

  const SEGMENT_MAP = Object.freeze({
    '0': ['a', 'b', 'c', 'd', 'e', 'f'],
    '1': ['b', 'c'],
    '2': ['a', 'b', 'd', 'e', 'g'],
    '3': ['a', 'b', 'c', 'd', 'g'],
    '4': ['b', 'c', 'f', 'g'],
    '5': ['a', 'c', 'd', 'f', 'g'],
    '6': ['a', 'c', 'd', 'e', 'f', 'g'],
    '7': ['a', 'b', 'c'],
    '8': ['a', 'b', 'c', 'd', 'e', 'f', 'g'],
    '9': ['a', 'b', 'c', 'd', 'f', 'g'],
    '-': ['g'],
    '_': ['d'],
    ' ': [],
    'A': ['a', 'b', 'c', 'e', 'f', 'g'],
    'C': ['a', 'd', 'e', 'f'],
    'D': ['b', 'c', 'd', 'e', 'g'],
    'E': ['a', 'd', 'e', 'f', 'g'],
    'F': ['a', 'e', 'f', 'g'],
    'G': ['a', 'c', 'd', 'e', 'f', 'g'],
    'H': ['b', 'c', 'e', 'f', 'g'],
    'I': ['b', 'c'],
    'L': ['d', 'e', 'f'],
    'N': ['c', 'e', 'g'],
    'O': ['a', 'b', 'c', 'd', 'e', 'f'],
    'P': ['a', 'b', 'e', 'f', 'g'],
    'R': ['e', 'g'],
    'S': ['a', 'c', 'd', 'f', 'g'],
    'U': ['b', 'c', 'd', 'e', 'f']
  });

  function tokenizeSegmentText(text) {
    const raw = String(text ?? '');
    const tokens = [];
    for (let i = 0; i < raw.length; i += 1) {
      const ch = raw[i];
      if (ch === ',') {
        continue;
      }
      if (ch === '.') {
        tokens.push({ char: '.', dp: false });
        continue;
      }
      tokens.push({ char: ch.toUpperCase(), dp: false });
    }
    return tokens;
  }

  function buildSegmentDigitMarkup(char, decimalPoint = false) {
    if (char === '.') {
      return '<span class="seg-dot"></span>';
    }
    const segments = SEGMENT_MAP[char] || SEGMENT_MAP[' '];
    const active = new Set(segments);
    if (decimalPoint) {
      active.add('dp');
    }
    const keys = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'dp'];
    return `<span class="seg-digit">${
      keys.map((key) => `<span class="seg ${key}${active.has(key) ? ' on' : ''}"></span>`).join('')
    }</span>`;
  }

  function setSegmentDisplay(el, text, width = 5, align = 'right') {
    if (!el) return;
    let tokens = tokenizeSegmentText(text);
    const clampedWidth = Math.max(1, Math.round(width));
    if (tokens.length > clampedWidth) {
      tokens = tokens.slice(tokens.length - clampedWidth);
    }
    const pad = clampedWidth - tokens.length;
    if (pad > 0) {
      const blanks = Array.from({ length: pad }, () => ({ char: ' ', dp: false }));
      if (align === 'left') {
        tokens = tokens.concat(blanks);
      } else if (align === 'center') {
        const left = Math.floor(pad / 2);
        const right = pad - left;
        tokens = Array.from({ length: left }, () => ({ char: ' ', dp: false }))
          .concat(tokens)
          .concat(Array.from({ length: right }, () => ({ char: ' ', dp: false })));
      } else {
        tokens = blanks.concat(tokens);
      }
    }
    el.innerHTML = tokens.map((token) => buildSegmentDigitMarkup(token.char, token.dp)).join('');
  }

  function setLampConfigStatus(text, colorVar = '--text-secondary') {
    setStatusText(lampConfigStatus, text, colorVar);
  }

  function setSolarConfigStatus(text, colorVar = '--text-secondary') {
    setStatusText(solarConfigStatus, text, colorVar);
  }

  function setChargerConfigStatus(text, colorVar = '--text-secondary') {
    setStatusText(chargerConfigStatus, text, colorVar);
  }

  function setFanConfigStatus(text, colorVar = '--text-secondary') {
    setStatusText(fanConfigStatus, text, colorVar);
  }

  function setTouchConfigStatus(text, colorVar = '--text-secondary') {
    setStatusText(touchConfigStatus, text, colorVar);
  }

  function setFanBtsSettingsStatus(text, colorVar = '--text-secondary') {
    setStatusText(fanBtsSettingsStatus, text, colorVar);
  }

  function fanIsBts7960() {
    return fanDriverMode === 'bts7960';
  }

  function dutyToPercent(duty) {
    const n = Number(duty);
    if (!Number.isFinite(n) || n <= 0) return 0;
    return clampNumber(Math.round((n * 100) / BTS_PWM_MAX_DUTY), 0, 100);
  }

  function percentToDuty(percent) {
    const n = Number(percent);
    if (!Number.isFinite(n) || n <= 0) return 0;
    return clampNumber(Math.round((n * BTS_PWM_MAX_DUTY) / 100), 0, BTS_PWM_MAX_DUTY);
  }

  function updateTouchGuideUi() {
    if (!touchGuidePrimaryButton || !touchGuideInstructionOutput || !touchGuideStepOutput) {
      return;
    }
    const guideStages = ['baseline', 'touched', 'running', 'runningTouch'];
    const activeIndex = guideStages.indexOf(touchGuideStage);
    const slides = {
      baseline: {
        step: 'Step 1 of 4',
        title: 'Meet the pad',
        instruction: 'Keep hands clear and let the quiet heatsink value settle.',
        detail: 'The fan stays stopped while it learns the no-touch value.',
        button: 'Capture Quiet Pad',
        visual: 'Hands clear'
      },
      touched: {
        step: 'Step 2 of 4',
        title: 'Say hello',
        instruction: 'Press one steady finger on the heatsink pad and keep holding.',
        detail: 'This teaches the stopped touch value before the fan ever moves.',
        button: 'Capture Touch',
        visual: 'Finger on pad'
      },
      running: {
        step: 'Step 3 of 4',
        title: 'Let it spin alone',
        instruction: 'Hands clear. The fan spins for 5 seconds, then captures running idle.',
        detail: 'When this finishes, the next slide asks for your hand. Do not touch during this step.',
        button: 'Spin 5s Hands Clear',
        visual: 'Spinning, no touch'
      },
      runningTouch: {
        step: 'Step 4 of 4',
        title: 'Teach the stop gesture',
        instruction: 'Put one steady finger on the heatsink pad, then start the spin-touch capture.',
        detail: 'The fan spins for 5 seconds before saving the touched value used while running.',
        button: 'Spin 5s With Touch',
        visual: 'Spinning touch'
      },
      done: {
        step: 'Calibration Complete',
        title: 'Handshake complete',
        instruction: 'Touch control is ready.',
        detail: 'Re-run this story after hardware changes or odd touch behavior.',
        button: 'Run Again',
        visual: 'Ready'
      }
    };
    const slideStage = slides[touchGuideStage] ? touchGuideStage : 'baseline';
    const slide = slides[slideStage];
    if (touchGuidePanel) {
      touchGuidePanel.dataset.guideStage = slideStage;
    }
    touchGuideNodes?.forEach((node) => {
      const nodeStage = node.dataset.touchStage;
      const nodeIndex = guideStages.indexOf(nodeStage);
      const isDone = touchGuideStage === 'done' || (nodeIndex >= 0 && nodeIndex < activeIndex);
      node.classList.toggle('active', nodeStage === touchGuideStage);
      node.classList.toggle('done', isDone);
    });
    touchGuideStepOutput.textContent = slide.step;
    touchGuideInstructionOutput.textContent = slide.instruction;
    touchGuidePrimaryButton.textContent = slide.button;
    if (touchGuideTitleOutput) {
      touchGuideTitleOutput.textContent = slide.title;
    }
    if (touchGuideDetailOutput) {
      touchGuideDetailOutput.textContent = slide.detail;
    }
    if (touchGuideVisualLabelOutput) {
      touchGuideVisualLabelOutput.textContent = slide.visual;
    }
  }

  function updateFanSubmenuVisibility() {
    const showFanConfig =
      fanFeatureEnabled && devModeUnlocked && fanDriverMode === 'drv8244';
    const showTouchConfig =
      fanFeatureEnabled && fanDriverMode === 'bts7960';
    const showFanBtsSettings =
      fanFeatureEnabled && fanDriverMode === 'bts7960';
    if (fanConfigPage) {
      fanConfigPage.style.display = showFanConfig ? 'block' : 'none';
    }
    if (touchConfigPage) {
      touchConfigPage.style.display = showTouchConfig ? 'block' : 'none';
    }
    if (fanBtsSettingsPage) {
      fanBtsSettingsPage.style.display = showFanBtsSettings ? 'block' : 'none';
    }
  }

  function setTouchButtonsDisabled(disabled) {
    if (touchCaptureBaselineButton) {
      touchCaptureBaselineButton.disabled = !!disabled;
    }
    if (touchCaptureTouchedButton) {
      touchCaptureTouchedButton.disabled = !!disabled;
    }
    if (touchCaptureRunningButton) {
      touchCaptureRunningButton.disabled = !!disabled;
    }
    if (touchCaptureRunningTouchButton) {
      touchCaptureRunningTouchButton.disabled = !!disabled;
    }
    if (touchResetCalibrationButton) {
      touchResetCalibrationButton.disabled = !!disabled;
    }
    if (touchGuidePrimaryButton) {
      touchGuidePrimaryButton.disabled = !!disabled;
    }
    if (touchGuideResetButton) {
      touchGuideResetButton.disabled = !!disabled;
    }
  }

  function setNumberInputBounds(input, minValue, maxValue) {
    if (!input) return;
    if (Number.isFinite(minValue)) {
      input.min = String(minValue);
    }
    if (Number.isFinite(maxValue)) {
      input.max = String(maxValue);
    }
  }

  function renderChargerConfig(data) {
    if (!data) return;
    const ranges = data.ranges || {};

    setValueIfNotFocused(chargerChargeCurrentMaInput, String(data.chargeCurrentMa ?? 1000));
    setValueIfNotFocused(chargerChargeVoltageMvInput, String(data.chargeVoltageMv ?? 4200));
    setValueIfNotFocused(chargerInputCurrentLimitMaInput, String(data.inputCurrentLimitMa ?? 3000));
    setValueIfNotFocused(chargerInputVoltageLimitMvInput, String(data.inputVoltageLimitMv ?? 4200));
    setValueIfNotFocused(chargerMinimalSystemVoltageMvInput, String(data.minimalSystemVoltageMv ?? 3300));
    setValueIfNotFocused(chargerTerminationCurrentMaInput, String(data.terminationCurrentMa ?? 20));

    setNumberInputBounds(
      chargerChargeCurrentMaInput,
      Number(ranges.chargeCurrentMaMin),
      Number(ranges.chargeCurrentMaMax)
    );
    setNumberInputBounds(
      chargerChargeVoltageMvInput,
      Number(ranges.chargeVoltageMvMin),
      Number(ranges.chargeVoltageMvMax)
    );
    setNumberInputBounds(
      chargerInputCurrentLimitMaInput,
      Number(ranges.inputCurrentLimitMaMin),
      Number(ranges.inputCurrentLimitMaMax)
    );
    setNumberInputBounds(
      chargerInputVoltageLimitMvInput,
      Number(ranges.inputVoltageLimitMvMin),
      Number(ranges.inputVoltageLimitMvMax)
    );
    setNumberInputBounds(
      chargerMinimalSystemVoltageMvInput,
      Number(ranges.minimalSystemVoltageMvMin),
      Number(ranges.minimalSystemVoltageMvMax)
    );
    setNumberInputBounds(
      chargerTerminationCurrentMaInput,
      Number(ranges.terminationCurrentMaMin),
      Number(ranges.terminationCurrentMaMax)
    );

    const ready = !!data.ready;
    const statusValid = !!data.statusValid;
    if (!data.featureEnabled) {
      setChargerConfigStatus('Charger feature disabled', '--error-color');
      return;
    }
    if (!ready || !statusValid) {
      setChargerConfigStatus(`Charger not ready (${data.lastError || 'unknown'})`, '--text-secondary');
      return;
    }
    setChargerConfigStatus('Charger ready', '--success-color');
  }

  async function loadChargerConfig() {
    const data = await requestJson('/api/charger/config');
    renderChargerConfig(data);
    return data;
  }

  productManifest = {
    id: 'speaker',
    statusPanelTitle: 'system.spk.core',
    fastPollMs: 15000,
    speakerStatusPollMs: 2000,
    shelllessStatusPanel: true,
    hideSyncIndicator: true,
    motionProductKey: null,
    featureEnabled: (status) => !!(status?.speakerFeatureEnabled),
    initialTasks: [
      () => { spkInitStage(); spkInitInputPanel(); spkInitEqPanel(); spkSchedulePoll(); return spkPollStatus(); },
      loadSpeakerEq
    ],
    slowPollTasks: [],
    activeSections: [
      { elementId: 'spk-ui-panel', display: 'block' },
      { elementId: 'spk-inputs-page', display: 'block' },
      { elementId: 'spk-bluetooth-page', display: 'block' },
      { elementId: 'spk-config-page', display: 'block' }
    ],
    hideCorePanelWhenActive: true,
    hideMessagePanelWhenActive: true
  };

  // ---- stage engine: hubscene GrainRing/drawSun/NumeralCloud + SpeakerHomeFeature
  // carousel, ported from the owner-approved prototype. Closure-scope no-ops so
  // Task 6's wiring (outside spkInitStage) can call/read them before/without the
  // stage existing; spkInitStage() overwrites the four functions in place and
  // mutates spkState directly (never reassigned, so the outer binding stays live).
  let spkSetVolumeDisplay = () => {};
  let spkOnCoverLoaded = () => {};
  let spkEnterSession = () => {};
  let spkEnterIdle = () => {};
  let spkState = { session: false, playing: false, volume: 0, title: '', scrubbing: false };
  let spkStageInited = false;

  function spkInitStage() {
    const canvas = document.getElementById('spk-ring');
    if (!canvas) return;                                 // no-op on any page missing the stage
    if (spkStageInited) return;
    spkStageInited = true;
    const stage = document.getElementById('spk-stage');
    const overlay = document.getElementById('spk-overlay');
    const cover = document.getElementById('spk-cover');
    const flash = document.getElementById('spk-flash');

    // ---- particle ring: hubscene GrainRing::build + drawValueArc port ----
    const SIZE = 352, RADIUS = 158, BAND_SIGMA = 7, GRAINS = 560, GAP_RAD = 0.10;
    const TAU = Math.PI * 2;
    let seed = 20260717;
    const rng = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    const gauss = () => (rng() + rng() + rng() + rng() - 2) * 1.732;

    const grains = [];
    const a0 = -Math.PI / 2 + GAP_RAD * 0.5;
    for (let i = 0; i < GRAINS; i++) {
      grains.push({
        angle: a0 + rng() * (TAU - GAP_RAD),
        radius: RADIUS + gauss() * BAND_SIGMA,
        size: 1.2 + rng() * 1.6,
        baseAlpha: 0.08 + rng() * 0.45,
        twinkleHz: 0.5 + rng() * 1.2,
        phase: rng() * TAU,
      });
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    for (const c of [canvas, overlay]) {
      c.width = SIZE * dpr; c.height = SIZE * dpr;
      c.style.width = SIZE + 'px'; c.style.height = SIZE + 'px';
    }
    const ctx = canvas.getContext('2d');
    const octx = overlay.getContext('2d');
    ctx.scale(dpr, dpr);
    octx.scale(dpr, dpr);
    const CX = SIZE / 2, CY = SIZE / 2;

    // ---- orb: hubscene drawSun port (idle / no-session state) ----
    // sunParticles(): Fibonacci sphere + jitter, shell bias, flare grains
    // (HubSceneRenderer.cpp, seed 0xD1A7C0DE); theme: 360 white grains.
    const SUN_N = 360, SUN_R = 72;
    const sun = [];
    {
      let s = 0xD1A7C0DE;
      const lcg = () => { s = (s * 1664525 + 1013904223) >>> 0; return (s >>> 8) / 16777216; };
      const golden = Math.PI * (3 - Math.sqrt(5));
      for (let i = 0; i < SUN_N; i++) {
        const t = (i + 0.5) / SUN_N;
        let y = 1 - t * 2 + (lcg() - 0.5) * 0.06;
        const radial = Math.sqrt(Math.max(0, 1 - y * y));
        const theta = i * golden + (lcg() - 0.5) * 0.28;
        const shellBias = lcg() < 0.78 ? 0.8 + lcg() * 0.2 : 0.56 + lcg() * 0.24;
        y = Math.max(-1, Math.min(1, y));
        sun.push({
          x: Math.cos(theta) * radial * shellBias,
          y: y * shellBias,
          z: Math.sin(theta) * radial * shellBias,
          size: 0.75 + lcg() * 1.7,
          twinkle: lcg() * TAU,
          shell: shellBias > 0.86,
          flare: lcg() < 0.14 ? 1.35 + lcg() * 1.7 : 1.0,
        });
      }
    }
    const sunDraw = [];
    // Numeral focus: while scrubbing (and for 1s after release) the center
    // art recedes so the particle percentage reads clean over black --
    // mirrors the device, where the orb is hidden outright during the rim
    // scrub. Cover fades via CSS opacity; the orb via visMul in drawOrb.
    let scrubHideUntil = 0;
    let scrubVis = 1;
    let coverFocusHidden = false;
    function drawOrb(nowMs, visMul) {
      const drift = (nowMs * 0.00012) % TAU;
      const twinklePhase = (nowMs * 0.00042) % TAU;
      const dc = Math.cos(drift), ds = Math.sin(drift);
      sunDraw.length = 0;
      for (let i = 0; i < SUN_N; i++) {
        const p = sun[i];
        const tw = 1 + Math.sin(twinklePhase + p.twinkle + i * 0.09) * 0.03;
        const x = p.x * tw, y = p.y * tw, z = p.z * tw;
        const x3 = x * dc + z * ds, z3 = -x * ds + z * dc;   // idle Y-drift, identity gyro
        const persp = 0.66 + (z3 + 1) * 0.34;
        let a = 0.30 + (z3 + 1) * 0.32;
        if (p.shell) a += 0.06;
        if (a > 0.95) a = 0.95;
        sunDraw.push({
          sx: CX + x3 * SUN_R * persp, sy: CY + y * SUN_R * persp,
          size: Math.max(1, p.size * p.flare * 1.5 * persp * 0.8),
          a, z: z3,
        });
      }
      sunDraw.sort((l, r) => l.z - r.z);                     // back to front
      ctx.fillStyle = '#fff';
      for (const it of sunDraw) {
        ctx.globalAlpha = it.a * visMul;
        ctx.fillRect(it.sx - it.size / 2, it.sy - it.size / 2, it.size, it.size);
      }
      ctx.globalAlpha = 1;
    }

    // ---- carousel: SpeakerHomeFeature Anim port (SlideOut/Waiting/SlideIn) ----
    const ease = (t) => t * t * (3 - 2 * t);            // smoothstep, as on device
    const SLIDE_MS = 250, SLIDE_W = 380;                 // device: 250ms slide, full-width exit
    const anim = { state: 'idle', start: 0, dir: 0, coverReady: false };

    function startCarousel(next) {
      anim.state = 'slideout';                           // coalesce: always restart at SlideOut
      anim.start = performance.now();
      anim.dir = next ? -1 : +1;                         // Next slides toward -x, like the device
    }

    function drawShimmer(nowMs) {
      // drawLoadingShimmer port: dashed 120px square outline, marching ants,
      // dim (alpha 70/255), drifting at 40ms/px.
      const HALF = 60, DASH_ON = 10, DASH_PERIOD = 18;
      const phase = Math.floor(nowMs / 40) % DASH_PERIOD;
      octx.globalAlpha = 70 / 255;
      octx.fillStyle = '#fff';
      const lit = (pos) => ((pos + phase) % DASH_PERIOD) < DASH_ON;
      for (let i = 0; i <= HALF * 2; i++) {
        if (!lit(i)) continue;
        octx.fillRect(CX - HALF + i, CY - HALF, 1, 1);
        octx.fillRect(CX - HALF + i, CY + HALF, 1, 1);
        octx.fillRect(CX - HALF, CY - HALF + i, 1, 1);
        octx.fillRect(CX + HALF, CY - HALF + i, 1, 1);
      }
      octx.globalAlpha = 1;
    }

    function tickCarousel(nowMs) {
      if (anim.state === 'idle') { cover.style.transform = ''; return; }
      if (anim.state === 'slideout') {
        const t = Math.min(1, (nowMs - anim.start) / SLIDE_MS);
        cover.style.transform = `translateX(${anim.dir * ease(t) * SLIDE_W}px)`;
        if (t >= 1) {
          cover.style.display = 'none';                  // art still "decoding"; product img has no src yet
          anim.state = 'waiting';
          anim.start = nowMs;
        }
      } else if (anim.state === 'waiting') {
        drawShimmer(nowMs);
        if (anim.coverReady) {
          anim.coverReady = false;
          cover.style.display = 'block';   // NOT '': base CSS hides .spk-cover
          anim.state = 'slidein';
          anim.start = nowMs;
        } else if (nowMs - anim.start >= 4000) {
          anim.state = 'idle';
          cover.style.display = spkState.session ? 'block' : 'none';
        }
      } else if (anim.state === 'slidein') {
        const t = Math.min(1, (nowMs - anim.start) / SLIDE_MS);
        cover.style.transform = `translateX(${-anim.dir * (1 - ease(t)) * SLIDE_W}px)`;
        if (t >= 1) { anim.state = 'idle'; cover.style.transform = ''; }
      }
    }

    // ---- NumeralCloud port: centered on the DIGITS, % baseline-aligned ----
    const cloud = { grains: [], alpha: 0, active: false, lastText: '' };
    const glyphCanvas = document.createElement('canvas');
    glyphCanvas.width = 280; glyphCanvas.height = 100;
    const gctx = glyphCanvas.getContext('2d', { willReadFrequently: true });

    function ringSpawn() {
      const a = rng() * TAU;
      return [CX + Math.cos(a) * RADIUS, CY + Math.sin(a) * RADIUS];
    }

    function cloudSetText(text) {
      if (text === cloud.lastText) return;
      cloud.lastText = text;
      const W = glyphCanvas.width, H = glyphCanvas.height;
      gctx.clearRect(0, 0, W, H);
      gctx.fillStyle = '#fff';
      gctx.textBaseline = 'alphabetic';
      const digits = text.replace('%', '');
      gctx.font = '700 64px "IBM Plex Mono", monospace';
      const dw = gctx.measureText(digits).width;
      const x0 = (W - dw) / 2;
      const baseY = H / 2 + 23;
      gctx.fillText(digits, x0, baseY);
      gctx.font = '700 30px "IBM Plex Mono", monospace';
      gctx.fillText('%', x0 + dw + 6, baseY);

      const img = gctx.getImageData(0, 0, W, H).data;
      const STEP = 3;
      const targets = [];
      for (let y = 0; y < H; y += STEP) {
        for (let x = 0; x < W; x += STEP) {
          if (img[(y * W + x) * 4 + 3] > 128) {
            targets.push([CX + (x - W / 2), CY + (y - H / 2)]);
          }
        }
      }
      const old = cloud.grains.length;
      for (let i = 0; i < targets.length; i++) {
        if (i < old) {
          cloud.grains[i].tx = targets[i][0];
          cloud.grains[i].ty = targets[i][1];
        } else {
          const [sx, sy] = ringSpawn();
          cloud.grains.push({ x: sx, y: sy, sx, sy, tx: targets[i][0], ty: targets[i][1],
                              phase: rng() * TAU, size: 1.4 + rng() * 1.2 });
        }
      }
      cloud.grains.length = targets.length;
    }

    function cloudRelease() {
      for (const g of cloud.grains) { g.tx = g.sx; g.ty = g.sy; }
      cloud.active = false;
      cloud.lastText = '';
    }

    // ---- main draw loop ----
    let prevMs = 0;
    function draw(nowMs) {
      const dt = Math.min(50, nowMs - prevMs || 16);
      prevMs = nowMs;
      ctx.clearRect(0, 0, SIZE, SIZE);
      octx.clearRect(0, 0, SIZE, SIZE);
      const t = nowMs * 0.001;
      const fillRad = (spkState.volume / 100) * TAU;

      // numeral focus window: scrubbing, plus 1s linger after release
      const numeralFocus = spkState.scrubbing || nowMs < scrubHideUntil;
      scrubVis += ((numeralFocus ? 0 : 1) - scrubVis) * Math.min(1, dt / 150);
      if (numeralFocus !== coverFocusHidden) {
        coverFocusHidden = numeralFocus;
        cover.style.opacity = numeralFocus ? '0' : '';
        cover.style.pointerEvents = numeralFocus ? 'none' : '';
        if (!numeralFocus) cloudRelease();   // linger over: digits fly back to the ring
      }

      for (const g of grains) {
        let rel = g.angle + Math.PI / 2;
        while (rel < 0) rel += TAU;
        while (rel >= TAU) rel -= TAU;
        const lit = rel <= fillRad;
        let a = g.baseAlpha * (0.55 + 0.45 * Math.sin(t * g.twinkleHz * TAU + g.phase));
        a *= lit ? 1.6 : 0.35;
        if (spkState.session && !spkState.playing && !spkState.scrubbing) a *= 0.45;
        if (a <= 0) continue;
        if (a > 1) a = 1;
        ctx.globalAlpha = a;
        ctx.fillStyle = '#fff';
        const s = g.size;
        ctx.fillRect(CX + Math.cos(g.angle) * g.radius - s / 2,
                     CY + Math.sin(g.angle) * g.radius - s / 2, s, s);
      }
      ctx.globalAlpha = 1;

      // Orb whenever no art is on screen (device semantics): idle, OR a
      // session whose cover is hidden outside a carousel transition (art
      // missing / failed to load). Yields to the numeral while scrubbing.
      const artShowing = spkState.session &&
        (cover.style.display !== 'none' || anim.state !== 'idle');
      if (!artShowing && scrubVis > 0.02) drawOrb(nowMs, scrubVis);

      tickCarousel(nowMs);

      cloud.alpha += ((cloud.active ? 1 : 0) - cloud.alpha) * Math.min(1, dt / 140);
      if (cloud.alpha > 0.01) {
        const k = 1 - Math.exp(-dt * 3 / 260);
        octx.fillStyle = '#fff';
        octx.shadowColor = 'rgba(255,255,255,0.8)';
        octx.shadowBlur = 4;
        for (const g of cloud.grains) {
          g.x += (g.tx - g.x) * k;
          g.y += (g.ty - g.y) * k;
          let a = (0.55 + 0.45 * Math.sin(t * 6.2 + g.phase)) * cloud.alpha;
          if (a > 1) a = 1;
          octx.globalAlpha = a;
          octx.fillRect(g.x - g.size / 2, g.y - g.size / 2, g.size, g.size);
        }
        octx.globalAlpha = 1;
        octx.shadowBlur = 0;
      } else if (!cloud.active && cloud.grains.length) {
        cloud.grains.length = 0;
      }

      requestAnimationFrame(draw);
    }
    requestAnimationFrame(draw);

    // ---- volume scrub on the ring ----
    const volJson = document.getElementById('spk-json-vol');
    spkSetVolumeDisplay = (v) => {
      spkState.volume = Math.max(0, Math.min(100, Math.round(v)));
      if (volJson) volJson.textContent = spkState.volume;
      if (spkState.scrubbing) cloudSetText(spkState.volume + '%');
    };
    function angleToFrac(x, y) {
      let rel = Math.atan2(y - CY, x - CX) + Math.PI / 2;
      while (rel < 0) rel += TAU;
      return rel / TAU;
    }
    function annulusHit(x, y) {
      const d = Math.hypot(x - CX, y - CY);
      return d >= RADIUS - 32 && d <= RADIUS + 32;
    }
    function stagePoint(ev) {
      const r = stage.getBoundingClientRect();
      return [ev.clientX - r.left, ev.clientY - r.top];
    }
    let lastFrac = null;
    canvas.addEventListener('pointerdown', (ev) => {
      const [x, y] = stagePoint(ev);
      if (!annulusHit(x, y)) return;
      canvas.setPointerCapture(ev.pointerId);
      spkState.scrubbing = true;
      cloud.active = true;
      lastFrac = angleToFrac(x, y);
      spkSetVolumeDisplay(lastFrac * 100);
    });
    canvas.addEventListener('pointermove', (ev) => {
      if (!spkState.scrubbing) return;
      const [x, y] = stagePoint(ev);
      let f = angleToFrac(x, y);
      if (lastFrac !== null && Math.abs(f - lastFrac) > 0.5) f = f > lastFrac ? 0 : 1;
      lastFrac = f;
      spkSetVolumeDisplay(f * 100);
      spkQueueVolumeSend(f * 100);
    });
    const endScrub = () => {
      if (!spkState.scrubbing) return;
      spkState.scrubbing = false;
      // Art stays clear AND the numeral stays assembled for 1s post-release
      // (the whole point is reading the number); the draw loop releases the
      // cloud when the focus window expires.
      scrubHideUntil = performance.now() + 1000;
      if (spkVolumeSendTimer) window.clearTimeout(spkVolumeSendTimer);
      fetch('/api/speaker/set', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: 'volume=' + Math.round(spkState.volume)
      }).then(() => spkForcePoll()).catch(() => {});
    };
    canvas.addEventListener('pointerup', endScrub);
    canvas.addEventListener('pointercancel', endScrub);

    // ---- cover gestures: tap = play/pause (flash kept), swipe = carousel skip ----
    function showFlash(glyph) {
      flash.textContent = glyph;
      flash.classList.remove('show');
      void flash.offsetWidth;
      flash.classList.add('show');
    }
    let downX = null, downY = null, downT = 0;
    cover.addEventListener('pointerdown', (ev) => {
      cover.setPointerCapture(ev.pointerId);
      downX = ev.clientX; downY = ev.clientY; downT = performance.now();
    });
    cover.addEventListener('pointerup', (ev) => {
      if (downX === null) return;
      const dx = ev.clientX - downX, dy = ev.clientY - downY;
      const dt = performance.now() - downT;
      downX = null;
      if (!spkState.session) return;                     // no session: carousel/gate inert, like the device
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) {
        const next = dx < 0;
        startCarousel(next);                             // no glyph flash: the slide IS the feedback
        spkOnSwipeSkip(next);
      } else if (dt < 450 && Math.abs(dx) < 12 && Math.abs(dy) < 12) {
        spkState.playing = !spkState.playing;
        document.getElementById('spk-ui-panel')?.classList.toggle('spk-paused', !spkState.playing);
        showFlash(spkState.playing ? '>' : '||');
        spkOnTapPlayPause();
      }
    });
    cover.addEventListener('pointercancel', () => { downX = null; });

    spkEnterSession = () => {
      spkState.session = true;
    };
    spkEnterIdle = () => {
      spkState.session = false;
      spkState.playing = false;
      cover.style.display = 'none';
      cover.removeAttribute('src');
      // Force a refetch when the session comes back: a momentary idle blip
      // between tracks otherwise leaves the SAME coverKey on resume, the
      // refetch check says "unchanged", and the cover (= the whole tap
      // target) stays hidden forever (bench 2026-07-18: "pause stopped
      // working" = invisible cover).
      spkCoverKey = '';
      document.getElementById('spk-ui-panel')?.classList.remove('spk-paused');
    };
    spkOnCoverLoaded = () => {
      if (anim.state === 'waiting') { anim.coverReady = true; return; }
      cover.style.display = 'block';   // NOT '': base CSS hides .spk-cover
    };
  }

  // Gesture hooks: tap toggles the output gate, swipe skips via DACP; both
  // force an immediate status re-poll after the POST lands.
  function spkOnTapPlayPause() {
    fetch('/api/speaker/set', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'play=' + (spkState.playing ? '0' : '1')
    }).then(() => spkForcePoll()).catch(() => {});
  }

  function spkOnSwipeSkip(next) {
    fetch('/api/speaker/skip', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'dir=' + (next ? 'next' : 'prev')
    }).then(() => spkForcePoll()).catch(() => {});
  }

  let spkVolumeSendTimer = null;
  function spkQueueVolumeSend(v) {
    if (spkVolumeSendTimer) window.clearTimeout(spkVolumeSendTimer);
    spkVolumeSendTimer = window.setTimeout(() => {
      fetch('/api/speaker/set', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: 'volume=' + Math.round(v)
      }).catch(() => {});
    }, 150);
  }

  // ---- status poll + session model ----
  let spkCoverKey = '';   // "<coverEpoch>-<coverSeq>": epoch is per-boot random,
                          // so device reboots can never collide with cached art
  let spkPollTimer = null;

  const spkBtStateNames = ['idle', 'reconnecting', 'pairing', 'connected', 'streaming'];
  const SPK_SOURCE_TOKENS = ['network', 'bluetooth', 'aux'];

  // Bounded optimistic progress: 'auto' or a source token while a POST is in
  // flight. Cleared ONLY by a poll that reflects the requested mode/override,
  // by the pending source turning unavailable, or by a network error (which
  // renders Failed until the next successful poll). Same rule for Bluetooth.
  let spkPendingInput = null;
  let spkPendingBtAction = null;
  let spkLastSource = null;

  // Spec caption priority: Unavailable > Active > Quiet > Streaming > Idle.
  function spkInputCaption(source, token) {
    const state = source.sources?.[token] || {};
    if (!state.available) return 'Unavailable';
    if (source.active === token && state.streaming && !source.quiet) return 'Active';
    if (source.active === token && source.quiet) return 'Quiet';
    if (state.streaming) return 'Streaming';
    return 'Idle';
  }

  function spkPendingInputResolved(source) {
    if (spkPendingInput === 'auto') return source.mode === 'auto';
    return source.mode === 'manual' && source.override === spkPendingInput;
  }

  function spkRenderInputs(source) {
    spkLastSource = source;
    const present = !!source;
    // Plain speaker (no SPK-AMP): the sibling pages disappear entirely.
    for (const id of ['spk-inputs-page', 'spk-bluetooth-page']) {
      const page = document.getElementById(id);
      if (page) page.style.display = present ? 'block' : 'none';
    }
    if (!present) return;
    if (spkPendingInput) {
      const pendingState = source.sources?.[spkPendingInput];
      if (spkPendingInput !== 'auto' && pendingState && !pendingState.available) {
        spkPendingInput = null;      // can never complete: show Unavailable
      } else if (spkPendingInputResolved(source)) {
        spkPendingInput = null;      // real state reached: captions take over
      }
    }
    document.getElementById('spk-source-auto')
      ?.classList.toggle('active', source.mode === 'auto');
    for (const token of SPK_SOURCE_TOKENS) {
      const button = document.querySelector(`.spk-input-button[data-input="${token}"]`);
      const state = source.sources?.[token] || {};
      if (button) {
        button.classList.toggle('active',
          source.mode === 'manual' && source.override === token);
        button.disabled = !state.available;
      }
      const caption = document.getElementById('spk-caption-' + token);
      if (caption) {
        caption.textContent = spkPendingInput === token
          ? 'Switching...' : spkInputCaption(source, token);
      }
    }
    const output = document.getElementById('spk-output-state');
    if (output) {
      const mode = spkPendingInput ? 'switching...' : source.mode || '-';
      const state = source.quiet ? 'QUIET' : (source.active || '-');
      output.textContent = `{ mode: ${mode}, output: ${state} }`;
    }
    const bt = source.bluetooth || {};
    const btState = spkBtStateNames[Number(bt.state)] || String(bt.state ?? '-');
    const btStatus = document.getElementById('spk-bt-status');
    if (btStatus) btStatus.textContent = `{ state: ${btState}, connected: ${!!bt.connected}, playing: ${!!bt.playing} }`;
    if (spkPendingBtAction === 'pair' && bt.connected) spkPendingBtAction = null;
    if (spkPendingBtAction === 'disconnect' && !bt.connected) spkPendingBtAction = null;
    const btAction = document.getElementById('spk-bt-action-status');
    if (btAction) {
      btAction.textContent = 'bt: ' + (
        spkPendingBtAction === 'pair' ? 'Pairing...'
        : spkPendingBtAction === 'disconnect' ? 'Disconnecting...'
        : bt.connected ? 'Connected' : 'Disconnected');
    }
    const btAvailable = !!source.sources?.bluetooth?.available;
    const pair = document.getElementById('spk-bt-pair');
    const disconnect = document.getElementById('spk-bt-disconnect');
    if (pair) pair.disabled = !btAvailable;
    if (disconnect) disconnect.disabled = !btAvailable || !bt.connected;
  }

  function spkPostControl(path, body) {
    return fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body
    }).then((res) => {
      if (!res.ok) throw new Error('control ' + res.status);
      window.setTimeout(spkForcePoll, 120);
      return res;
    });
  }

  let spkInputPanelInited = false;
  function spkInitInputPanel() {
    if (spkInputPanelInited) return;
    spkInputPanelInited = true;
    document.querySelectorAll('.spk-input-button').forEach((button) => {
      button.addEventListener('click', () => {
        const token = button.dataset.input;
        spkPendingInput = token;
        if (spkLastSource) spkRenderInputs(spkLastSource);  // immediate Switching...
        const body = token === 'auto'
          ? 'mode=auto' : 'source=' + encodeURIComponent(token);
        spkPostControl('/api/speaker/source', body).catch(() => {
          spkPendingInput = null;
          const caption = document.getElementById(
            token === 'auto' ? 'spk-output-state' : 'spk-caption-' + token);
          if (caption) caption.textContent = 'Failed';
        });
      });
    });
    for (const [id, action] of [
      ['spk-bt-pair', 'pair'],
      ['spk-bt-disconnect', 'disconnect']
    ]) {
      document.getElementById(id)?.addEventListener('click', () => {
        spkPendingBtAction = action;
        if (spkLastSource) spkRenderInputs(spkLastSource);  // immediate progress
        spkPostControl('/api/speaker/bluetooth', 'action=' + action).catch(() => {
          spkPendingBtAction = null;
          const btAction = document.getElementById('spk-bt-action-status');
          if (btAction) btAction.textContent = 'bt: Failed';
        });
      });
    }
  }

  async function spkPollStatus() {
    try {
      const res = await fetch('/api/speaker/status');
      if (!res.ok) throw new Error('status ' + res.status);
      const s = await res.json();
      const title = String(s.title || '');
      const session = !!(title || s.hasCover);
      if (session) spkEnterSession(); else spkEnterIdle();
      spkState.playing = !!s.playing;
      spkState.title = title;
      if (!spkState.scrubbing) spkSetVolumeDisplay(Number(s.volume) || 0);
      const jsonTitle = document.getElementById('spk-json-title');
      if (jsonTitle) jsonTitle.textContent = '"' + title + '"';
      document.getElementById('spk-ui-panel')?.classList.toggle(
        'spk-paused', session && !spkState.playing);
      // cover follows coverEpoch-coverSeq (query param busts browser cache
      // across reboots too — bare seq restarts each boot and resurrected a
      // previous session's art from the browser cache, bench 2026-07-18;
      // ETag/304 keeps revalidation free)
      const coverKey = (s.coverEpoch ?? 0) + '-' + (Number(s.coverSeq) || 0);
      if (session && s.hasCover && coverKey !== spkCoverKey) {
        spkCoverKey = coverKey;
        const cover = document.getElementById('spk-cover');
        if (cover) {
          cover.onload = () => spkOnCoverLoaded();
          cover.onerror = () => { cover.style.display = 'none'; };
          cover.src = '/api/speaker/cover?seq=' + spkCoverKey;
        }
      }
      spkRenderDacp(s.dacp || null);
      spkRenderInputs(s.source || null);
    } catch (_) {
      // shared chrome owns offline treatment; keep last-known speaker state
    }
  }

  function spkSchedulePoll() {
    if (spkPollTimer) window.clearTimeout(spkPollTimer);
    const pollMs = Number(productManifest.speakerStatusPollMs) || 2000;
    spkPollTimer = window.setTimeout(async () => {
      if (!document.hidden) await spkPollStatus();
      spkSchedulePoll();
    }, pollMs);
  }

  async function spkForcePoll() {
    await spkPollStatus();
    spkSchedulePoll();
  }

  function spkRenderDacp(d) {
    const out = document.getElementById('spk-dacp-out');
    if (!out) return;
    const line = d
      ? `{ tokens: ${!!d.tokens}, endpoint: ${d.endpoint || '-'}, last_verb: ${d.lastVerb || d.last_verb || '-'} }`
      : '{ tokens: -, endpoint: -, last_verb: - }';
    out.innerHTML = '';
    const div = document.createElement('div');
    div.className = 'terminal-line';
    const span = document.createElement('span');
    span.className = 'terminal-output-text ibm-plex-mono-regular';
    span.textContent = line;
    div.appendChild(span);
    out.appendChild(div);
  }

  // ---- EQ panel wiring ----
  const SPK_EQ_KEYS = [
    ['warmth', 'lowShelfDb'],
    ['nasal', 'peak1kDb'],
    ['metal', 'peak3k5Db'],
    ['air', 'highShelfDb'],
    ['trim', 'trimDb']
  ];
  let spkEqSaved = null;
  const spkFmtDb = (v) => (v > 0 ? '+' : '') + Number(v).toFixed(1);

  function spkEqRefreshStatus() {
    const el = document.getElementById('eq-status');
    if (!el || !spkEqSaved) return;
    const dirty = SPK_EQ_KEYS.some(([ui, api]) => {
      const slider = document.getElementById('eq-' + ui);
      return slider && Math.abs(Number(slider.value) - spkEqSaved[api]) > 0.05;
    });
    el.textContent = dirty ? 'eq: unsaved' : 'eq: saved';
    el.style.color = dirty ? '' : 'var(--success-color)';
  }

  function spkEqRender(gains, savedGains) {
    spkEqSaved = savedGains;
    for (const [ui, api] of SPK_EQ_KEYS) {
      const slider = document.getElementById('eq-' + ui);
      const label = document.getElementById('eqv-' + ui);
      if (slider && gains) slider.value = gains[api];
      if (label && gains) label.textContent = spkFmtDb(gains[api]);
    }
    spkEqRefreshStatus();
  }

  async function loadSpeakerEq() {
    try {
      const res = await fetch('/api/speaker/eq');
      if (!res.ok) {
        document.getElementById('spk-eq-section')?.style.setProperty('display', 'none');
        return null;   // 503 feature_disabled -> hide the section
      }
      const s = await res.json();
      document.getElementById('spk-eq-section')?.style.removeProperty('display');
      spkEqRender(s.current, s.saved);
    } catch (_) {
      document.getElementById('spk-eq-section')?.style.setProperty('display', 'none');
    }
    return null;
  }

  function spkEqBody(save) {
    const parts = [];
    for (const [ui, api] of SPK_EQ_KEYS) {
      const slider = document.getElementById('eq-' + ui);
      if (slider) parts.push(api + '10=' + Math.round(Number(slider.value) * 10));
    }
    if (save) parts.push('save=1');
    return parts.join('&');
  }

  let spkEqSendTimer = null;
  function spkEqQueueApply() {
    if (spkEqSendTimer) window.clearTimeout(spkEqSendTimer);
    spkEqSendTimer = window.setTimeout(() => {
      fetch('/api/speaker/eq', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: spkEqBody(false)
      }).catch(() => {});
    }, 150);
  }

  let spkEqPanelInited = false;
  function spkInitEqPanel() {
    if (spkEqPanelInited) return;
    spkEqPanelInited = true;
    for (const [ui] of SPK_EQ_KEYS) {
      const slider = document.getElementById('eq-' + ui);
      const label = document.getElementById('eqv-' + ui);
      if (!slider) continue;
      slider.addEventListener('input', () => {
        if (label) label.textContent = spkFmtDb(slider.value);
        spkEqRefreshStatus();
        spkEqQueueApply();
      });
    }
    document.getElementById('eq-save')?.addEventListener('click', async () => {
      if (spkEqSendTimer) window.clearTimeout(spkEqSendTimer);
      try {
        const res = await fetch('/api/speaker/eq', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: spkEqBody(true)
        });
        if (res.ok) { const s = await res.json(); spkEqRender(s.current, s.saved); }
      } catch (_) {}
    });
    document.getElementById('eq-reset')?.addEventListener('click', async () => {
      if (spkEqSendTimer) window.clearTimeout(spkEqSendTimer);
      try {
        const res = await fetch('/api/speaker/eq', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: 'reset=1'
        });
        if (res.ok) { const s = await res.json(); spkEqRender(s.current, s.saved); }
      } catch (_) {}
    });
  }

  function lastMessageText(status) {
    const remote = status?.lastRemote;
    const local = status?.lastLocal;
    if (remote?.valid && remote.text) {
      return `REMOTE:${remote.sourceName || 'peer'} -> ${remote.text}`;
    }
    if (local?.valid && local.text) {
      return `LOCAL:${local.text}`;
    }
    return '-';
  }

  function productFastPollMs() {
    const configured = Number(productManifest?.fastPollMs ?? POLL_FAST_MS);
    return Number.isFinite(configured) && configured > 0
      ? Math.round(configured)
      : POLL_FAST_MS;
  }

  function appendProductTasks(tasks, productTasks) {
    if (!Array.isArray(productTasks) || productTasks.length === 0) {
      return;
    }
    tasks.push(...productTasks);
  }

  function setManifestElementDisplay(elementId, displayValue, visible) {
    const resolvedId = String(elementId || '').trim();
    if (!resolvedId) {
      return;
    }
    const element = document.getElementById(resolvedId);
    if (!element) {
      return;
    }
    element.style.display = visible ? (displayValue || 'block') : 'none';
  }

  function applyProductUiSections(status, productFeatureEnabled) {
    getProductActiveSections(status).forEach((section) => {
      const whenActive = typeof section?.when === 'function'
        ? !!section.when(status)
        : true;
      setManifestElementDisplay(
        section?.elementId,
        section?.display,
        productFeatureEnabled && whenActive
      );
    });
  }

  function renderStatus(status) {
    lastStatusSnapshot = status || null;
    matterFeatureEnabled = !!status?.matterFeatureEnabled;
    if (!matterFeatureEnabled) {
      matterCommissioningState = 'unknown';
    }
    lightFeatureEnabled = !!status?.lightFeatureEnabled;
    fanFeatureEnabled = !!status?.fanFeatureEnabled;
    solarModuleFeatureEnabled = !!status?.solarModuleFeatureEnabled;
    lightControllerFeatureEnabled = !!status?.lightControllerFeatureEnabled;
    hubFeatureEnabled = !!status?.hubFeatureEnabled;
    const productFeatureEnabled = getProductFeatureEnabled(status);
    const motionProductKey = productFeatureEnabled ? activeMotionProductKey(status) : null;
    const reportedFanDriverMode = String(status?.fanDriverMode || '').trim().toLowerCase();
    if (reportedFanDriverMode === 'bts7960' || reportedFanDriverMode === 'drv8244') {
      fanDriverMode = reportedFanDriverMode;
    }
    if (statusPanelTitle) {
      statusPanelTitle.textContent = getProductStatusPanelTitle(status);
    }
    const shelllessStatusPanel = getProductShelllessStatusPanel(status);
    if (statusPanelSection) {
      statusPanelSection.classList.toggle('controller-home-shellless',
        shelllessStatusPanel);
    }
    if (shelllessStatusPanel) {
      statusPanelContent?.classList.remove('collapsed');
      statusPanelWindowControl?.classList.add('is-open');
    }
    const online = !!status?.wifiConnected;
    connectionStatus?.classList.toggle('disconnected', !online);

    setStatusText(statusOutput, online ? 'ONLINE' : 'OFFLINE',
      online ? '--success-color' : '--error-color');

    const wifiLine = online
      ? `${status.ssid || '-'} @ ${status.ip || '0.0.0.0'}`
      : (status.apMode ? `AP @ ${status.ip || '0.0.0.0'}` : 'DISCONNECTED');
    setStatusText(wifiStatusOutput, wifiLine);

    const mqttHidden = matterFeatureEnabled;
    if (mqttPanelLine) {
      mqttPanelLine.style.display = mqttHidden ? 'none' : '';
    }
    if (mqttPage) {
      mqttPage.style.display = mqttHidden ? 'none' : 'block';
    }
    if (!mqttHidden) {
      const mqttLine = status?.mqttEnabled
        ? (status?.mqttConnected ? 'CONNECTED' : 'DISCONNECTED')
        : 'DISABLED';
      setStatusText(mqttStatusOutput, mqttLine,
        status?.mqttConnected ? '--success-color' : '--text-secondary');
    }

    const syncLine = `${boolText(!!status?.syncEnabled)} peers:${status?.syncPeerCount || 0}` +
      (status?.pairingMode ? ' pairing' : '');
    setStatusText(syncStatusOutput, syncLine,
      status?.syncEnabled ? '--primary-color' : '--text-secondary');

    const bqFeatureEnabled = !!status?.bq25628eFeatureEnabled;
    const bqReady = !!status?.bq25628eReady;
    const bqStatusValid = !!status?.bq25628eStatusValid;
    const bqVbatMv = Number(status?.bq25628eVbatMv ?? 0);
    const bqIbatMa = Number(status?.bq25628eIbatMa ?? 0);
    const bqVsysMv = Number(status?.bq25628eVsysMv ?? 0);
    const bqVbusMv = Number(status?.bq25628eVbusMv ?? 0);
    const bqIbusMa = Number(status?.bq25628eIbusMa ?? 0);
    const bqDieTempC = Number(status?.bq25628eDieTempC ?? 0);
    let chargerLine = 'DISABLED';
    let chargerColor = '--text-secondary';
    if (bqFeatureEnabled) {
      if (bqReady && bqStatusValid) {
        chargerLine = `vbat=${Math.round(bqVbatMv)}mV ibat=${Math.round(bqIbatMa)}mA ` +
          `vsys=${Math.round(bqVsysMv)}mV vbus=${Math.round(bqVbusMv)}mV ` +
          `ibus=${Math.round(bqIbusMa)}mA tdie=${toFixedValue(bqDieTempC, 1)}C`;
        chargerColor = bqIbatMa > 0 ? '--success-color' : '--text-secondary';
      } else {
        chargerLine = 'INIT';
      }
    }
    setStatusText(chargerSummaryOutput, chargerLine, chargerColor);

    const fgFeatureEnabled = !!status?.bq27441FeatureEnabled;
    const fgReady = !!status?.bq27441Ready;
    const fgStatusValid = !!status?.bq27441StatusValid;
    const fgVoltageMv = Number(status?.bq27441VoltageMv ?? 0);
    const fgCurrentMa = Number(status?.bq27441AverageCurrentMa ?? 0);
    const fgSocPercent = Number(status?.bq27441SocPercent ?? 0);
    const fgSohPercent = Number(status?.bq27441SohPercent ?? 0);
    const fgTempC = Number(status?.bq27441TempC ?? 0);
    const fgValid = fgFeatureEnabled && fgReady && fgStatusValid;
    let fuelGaugeLine = 'DISABLED';
    let fuelGaugeColor = '--text-secondary';
    if (fgFeatureEnabled) {
      if (fgValid) {
        fuelGaugeLine =
          `${Math.round(clampNumber(fgSocPercent, 0, 100))}% ` +
          `${Math.round(fgVoltageMv)}mV ${Math.round(fgCurrentMa)}mA ` +
          `soh=${Math.round(clampNumber(fgSohPercent, 0, 100))}% ` +
          `t=${toFixedValue(fgTempC, 1)}C`;
        if (fgSocPercent <= 10) {
          fuelGaugeColor = '--error-color';
        } else if (fgCurrentMa > 20) {
          fuelGaugeColor = '--success-color';
        }
      } else {
        fuelGaugeLine = 'INIT';
      }
    }
    setStatusText(fuelGaugeOutput, fuelGaugeLine, fuelGaugeColor);

    if (headerBatteryOutput) {
      if (motionProductKey) {
        headerBatteryOutput.style.display = 'inline';
        const controllerSoc = Math.round(clampNumber(fgSocPercent, 0, 100));
        const hubBatteryPercent = Number(status?.hubBatteryPercent ?? -1);
        const hubBatteryValid = !!status?.hubAxp2101FeatureEnabled &&
          !!status?.hubAxp2101Ready &&
          !!status?.hubAxp2101StatusValid &&
          hubBatteryPercent >= 0;
        const activeSoc = motionProductKey === 'controller'
          ? (fgValid ? controllerSoc : null)
          : (hubBatteryValid ? Math.round(clampNumber(hubBatteryPercent, 0, 100)) : null);
        headerBatteryOutput.textContent = activeSoc !== null ? `${activeSoc}%` : '--%';
        if (activeSoc === null) {
          headerBatteryOutput.style.color = 'var(--text-secondary)';
        } else if (activeSoc <= 10) {
          headerBatteryOutput.style.color = 'var(--error-color)';
        } else if ((motionProductKey === 'controller' && fgCurrentMa > 20) ||
                   (motionProductKey === 'hub' && !!status?.hubCharging)) {
          headerBatteryOutput.style.color = 'var(--success-color)';
        } else {
          headerBatteryOutput.style.color = 'var(--text-primary)';
        }
      } else {
        headerBatteryOutput.style.display = 'none';
        headerBatteryOutput.textContent = '--%';
        headerBatteryOutput.style.color = '';
      }
    }

    applyProductUiSections(status, productFeatureEnabled);
    if (statusSyncIndicator) {
      statusSyncIndicator.style.display = getProductHideSyncIndicator(status) ? 'none' : '';
    }
    if (bareboneCorePanel) {
      bareboneCorePanel.style.display =
        productFeatureEnabled && getProductHideCorePanelWhenActive(status)
          ? 'none'
          : 'block';
    }
    if (bareboneMessagePanel) {
      bareboneMessagePanel.style.display =
        productFeatureEnabled && getProductHideMessagePanelWhenActive(status)
          ? 'none'
          : 'block';
    }
    if (chargerConfigPage) {
      chargerConfigPage.style.display = bqFeatureEnabled ? 'block' : 'none';
    }
    updateFanSubmenuVisibility();
    if (devPage) {
      devPage.style.display = devModeUnlocked ? 'block' : 'none';
    }

    setStatusText(statusMessageOutput, lastMessageText(status));
    setPairingStatus(!!status?.pairingMode);
    renderLight(status);
    renderFan(status);
    renderSolar(status);
    renderController(status);

    if (!busySyncToggle) {
      setCheckedIfNotFocused(statusSyncToggle, !!status.syncEnabled);
      setCheckedIfNotFocused(devicesSyncToggle, !!status.syncEnabled);
    }

    if (deviceTitle && status?.deviceName && document.activeElement !== deviceTitle) {
      deviceTitle.textContent = status.deviceName;
    }
    if (deviceIp) {
      deviceIp.textContent = status?.ip || '0.0.0.0';
    }
  }

  function renderSync(syncData) {
    if (!boundDevicesList) return;

    setPairingStatus(!!syncData?.pairingMode);

    const peers = Array.isArray(syncData?.peers) ? syncData.peers : [];
    if (peers.length === 0) {
      boundDevicesList.innerHTML = '<div class="no-devices-message">No bound devices.</div>';
      return;
    }

    const rows = peers.map((peer) => {
      const mac = peer.mac || '';
      const name = peer.name || 'peer';
      const channel = typeof peer.channel === 'number' ? peer.channel : 0;
      return `
        <div class="network-item">
          <div>
            <div class="network-name">${name}</div>
            <div class="network-security">${mac} ch:${channel}</div>
          </div>
          <button class="setting-button remove-peer-btn" data-mac="${mac}">Remove</button>
        </div>`;
    }).join('');

    boundDevicesList.innerHTML = rows;
    document.querySelectorAll('.remove-peer-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const mac = btn.getAttribute('data-mac');
        if (!mac) return;
        try {
          await postForm('/api/sync/peer', { action: 'remove', mac });
          await loadSyncStatus();
          await loadStatus();
        } catch (err) {
          setMessageStatus(`Remove failed: ${err.message}`, '--error-color');
        }
      });
    });
  }

  function renderWifiStatus(data) {
    if (!data) return;
    const connected = !!data.connected;
    const connecting = !!data.connecting;
    const apMode = !!data.ap_mode;
    const credentialsStored = !!data.credentials_stored;
    const autoReconnectEnabled = !!data.auto_reconnect_enabled;
    const recoveryApMode = !!data.recovery_ap_mode;
    const reconnectAttempts = Number(data.reconnect_attempts || 0);

    let text = 'Disconnected';
    let color = '--error-color';
    if (connecting) {
      text = reconnectAttempts > 0
        ? `Connecting (${reconnectAttempts + 1})`
        : 'Connecting';
      color = '--primary-color';
    } else if (connected) {
      text = 'Connected';
      color = '--success-color';
    } else if (recoveryApMode) {
      text = 'Recovery AP';
      color = '--error-color';
    } else if (apMode) {
      text = credentialsStored && autoReconnectEnabled ? 'Offline AP' : 'Setup AP';
      color = '--primary-color';
    }

    setStatusText(wifiConnectionStatus, text, color);
    setStatusText(wifiSsid, data.ssid || '-');
    setStatusText(wifiIp, data.ip || '0.0.0.0');
    setStatusText(wifiSignal, connected ? `${data.rssi || 0} dBm` : '-');
  }

  function renderNetworksPlaceholder(message) {
    if (!wifiNetworksList) return;
    wifiNetworksList.innerHTML =
      `<div class="no-networks-message">${escapeHtml(message || 'Scanning...')}</div>`;
  }

  function setMatterUiVisible(visible) {
    if (!matterPage) return;
    matterPage.style.display = visible ? 'block' : 'none';
  }

  function formatMatterState(value) {
    const token = String(value || 'unknown').trim();
    if (!token) {
      return 'UNKNOWN';
    }
    return token.replace(/_/g, ' ').toUpperCase();
  }

  function limitBackgroundPollingForMatterCommissioning() {
    return matterFeatureEnabled &&
      (matterCommissioningState === 'window_open' ||
        matterCommissioningState === 'in_progress');
  }

  function renderMatterStatus(data) {
    const visible = !!data;
    setMatterUiVisible(visible);
    if (!visible) {
      matterCommissioningState = 'unknown';
      setStatusText(matterReadyStatus, '-');
      setStatusText(matterCommissioningStatus, '-');
      setStatusText(matterFabricCount, '0');
      setStatusText(matterManualCode, '-');
      setStatusText(matterQrPayload, '-');
      setStatusText(matterStatusLine, 'DISABLED', '--text-secondary');
      if (matterQrLink) {
        matterQrLink.style.display = 'none';
        matterQrLink.href = '#';
      }
      return;
    }

    const ready = !!data.ready;
    const fabricCount = Number.isFinite(Number(data.fabric_count))
      ? Number(data.fabric_count)
      : 0;
    const commissioning = String(data.commissioning || 'unknown');
    matterCommissioningState = commissioning;
    const manualCode = String(data.manual_pairing_code || '').trim();
    const qrPayload = String(data.qr_code_payload || '').trim();
    const qrCodeUrl = String(data.qr_code_url || '').trim();

    setStatusText(matterReadyStatus, ready ? 'READY' : 'INIT',
      ready ? '--success-color' : '--text-secondary');
    setStatusText(matterCommissioningStatus, formatMatterState(commissioning),
      commissioning === 'window_open' ? '--success-color' : '--text-primary');
    setStatusText(matterFabricCount, String(fabricCount),
      fabricCount > 0 ? '--success-color' : '--text-primary');
    setStatusText(matterManualCode, manualCode || 'Unavailable',
      manualCode ? '--text-primary' : '--text-secondary');
    setStatusText(matterQrPayload, qrPayload || 'Unavailable',
      qrPayload ? '--text-primary' : '--text-secondary');

    let summaryText = 'IDLE';
    let summaryColor = '--text-secondary';
    if (!ready) {
      summaryText = 'INIT';
    } else if (fabricCount > 0) {
      summaryText = 'PAIRED';
      summaryColor = '--success-color';
    } else if (commissioning === 'window_open') {
      summaryText = 'WINDOW OPEN';
      summaryColor = '--success-color';
    } else {
      summaryText = formatMatterState(commissioning);
      summaryColor = '--primary-color';
    }
    setStatusText(matterStatusLine, summaryText, summaryColor);

    if (matterQrLink) {
      if (qrCodeUrl) {
        matterQrLink.href = qrCodeUrl;
        matterQrLink.style.display = 'inline-flex';
      } else {
        matterQrLink.href = '#';
        matterQrLink.style.display = 'none';
      }
    }
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function escapeAttr(value) {
    return escapeHtml(value).replace(/"/g, '&quot;');
  }

  function hideWifiPasswordPrompt() {
    if (!wifiPasswordPrompt) return;
    wifiPasswordPrompt.style.display = 'none';
    document.body.classList.remove('menu-open');
  }

  function resolveWifiPasswordPrompt(value) {
    const resolver = wifiPasswordPromptResolver;
    wifiPasswordPromptResolver = null;
    hideWifiPasswordPrompt();
    if (resolver) {
      resolver(value);
    }
  }

  function requestWifiPassword(ssid, bestRssi, apCount) {
    if (!wifiPasswordPrompt || !wifiPasswordInput || !wifiPasswordTitle) {
      return Promise.resolve(null);
    }
    if (wifiPasswordPromptResolver) {
      resolveWifiPasswordPrompt(null);
    }
    wifiPasswordTitle.textContent =
      `Password for ${ssid} (best ${bestRssi} dBm, ${apCount} AP${apCount === 1 ? '' : 's'})`;
    wifiPasswordInput.value = '';
    wifiPasswordPrompt.style.display = 'flex';
    document.body.classList.add('menu-open');
    window.setTimeout(() => {
      wifiPasswordInput.focus();
      wifiPasswordInput.select();
    }, 0);
    return new Promise((resolve) => {
      wifiPasswordPromptResolver = resolve;
    });
  }

  function aggregateNetworks(networks) {
    const groupedBySsid = new Map();

    networks.forEach((network) => {
      const ssid = typeof network?.ssid === 'string' ? network.ssid.trim() : '';
      if (!ssid) return;

      const rssi = Number(network?.rssi);
      const signal = Number.isFinite(rssi) ? rssi : -999;
      const secure = !!network?.secure;

      const existing = groupedBySsid.get(ssid);
      if (!existing) {
        groupedBySsid.set(ssid, {
          ssid,
          secure,
          bestRssi: signal,
          apCount: 1
        });
        return;
      }

      existing.apCount += 1;
      existing.secure = existing.secure || secure;
      if (signal > existing.bestRssi) {
        existing.bestRssi = signal;
      }
    });

    return Array.from(groupedBySsid.values()).sort((a, b) => {
      if (b.bestRssi !== a.bestRssi) {
        return b.bestRssi - a.bestRssi;
      }
      return a.ssid.localeCompare(b.ssid);
    });
  }

  function renderNetworks(data) {
    if (!wifiNetworksList) return;
    const scannedNetworks = Array.isArray(data?.networks) ? data.networks : [];
    const groupedNetworks = aggregateNetworks(scannedNetworks);

    if (groupedNetworks.length === 0) {
      wifiNetworksList.innerHTML = '<div class="no-networks-message">No networks found.</div>';
      return;
    }

    wifiNetworksList.innerHTML = groupedNetworks.map((network) => {
      const secure = network.secure ? 'secured' : 'open';
      const apsLabel = network.apCount > 1 ? ` | ${network.apCount} APs` : '';
      const safeSsid = escapeHtml(network.ssid);
      const ssidAttr = escapeAttr(network.ssid);
      return `
        <div class="network-item">
          <div class="network-item-main">
            <div class="network-name">${safeSsid}</div>
            <div class="network-security">${secure} | ${network.bestRssi} dBm${apsLabel}</div>
          </div>
          <button class="setting-button connect-network-btn"
                  data-ssid="${ssidAttr}"
                  data-rssi="${network.bestRssi}"
                  data-ap-count="${network.apCount}"
                  data-secure="${network.secure ? '1' : '0'}">Connect</button>
        </div>`;
    }).join('');

    const routeToManualConnect = (ssid, message) => {
      if (manualSsid) {
        manualSsid.value = ssid;
      }
      if (manualPassword) {
        manualPassword.value = '';
        manualPassword.focus();
      }
      if (manualConnectButton) {
        manualConnectButton.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      setStatusText(scanWifiStatus, message, '--primary-color');
    };

    document.querySelectorAll('.connect-network-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const ssid = btn.getAttribute('data-ssid') || '';
        const bestRssi = Number(btn.getAttribute('data-rssi') || 0);
        const apCount = Number(btn.getAttribute('data-ap-count') || 1);
        const secure = btn.getAttribute('data-secure') === '1';
        let password = '';
        if (secure) {
          const promptResult = await requestWifiPassword(ssid, bestRssi, apCount);
          if (promptResult === null) {
            routeToManualConnect(ssid, `ENTER PASSWORD FOR ${ssid} BELOW`);
            return;
          }
          password = promptResult;
          if (!password.trim()) {
            routeToManualConnect(ssid, `PASSWORD REQUIRED FOR ${ssid}`);
            return;
          }
        }
        try {
          await postForm('/api/wifi/connection', {
            action: 'connect',
            ssid,
            password
          });
          setStatusText(scanWifiStatus, `CONNECTING ${ssid}`, '--primary-color');
          await loadWifiStatus();
          await loadStatus();
        } catch (err) {
          setStatusText(scanWifiStatus, `ERROR: ${err.message}`, '--error-color');
        }
      });
    });
  }

  function renderMqttStatus(data) {
    if (!data) return;
    if (!mqttFormDirty) {
      setCheckedIfNotFocused(mqttEnabled, !!data.enabled);
      setValueIfNotFocused(mqttHost, data.host || '');
      setValueIfNotFocused(mqttPort, String(data.port || 1883));
      if (!data.usernameSet) setValueIfNotFocused(mqttUsername, '');
      if (mqttUsername) mqttUsername.placeholder = data.usernameSet ? '(set)' : '(optional)';
      if (!data.passwordSet) setValueIfNotFocused(mqttPassword, '');
      if (mqttPassword) mqttPassword.placeholder = data.passwordSet ? '(set)' : '(optional)';
      setValueIfNotFocused(mqttBaseTopic, data.baseTopic || '');
      setValueIfNotFocused(mqttDiscoveryPrefix, data.discoveryPrefix || '');
      setCheckedIfNotFocused(mqttDiscoveryEnabled, !!data.discoveryEnabled);
    }

    if (!data.featureEnabled) {
      setMqttStatus('MQTT feature disabled in firmware', '--error-color');
      return;
    }

    if (!data.enabled) {
      setMqttStatus('MQTT disabled', '--text-secondary');
      return;
    }

    setMqttStatus(data.connected ? 'MQTT connected' : 'MQTT disconnected',
      data.connected ? '--success-color' : '--text-secondary');
  }

  function renderOtaStatus(data) {
    if (!data) return;

    const state = data.inProgress
      ? 'UPLOADING'
      : (data.ok ? 'SUCCESS' : (data.done ? 'FAILED' : 'IDLE'));
    setStatusText(otaState, state,
      data.ok ? '--success-color' : (data.done ? '--error-color' : '--text-secondary'));

    setStatusText(otaFileLabel, data.filename || '-');
    setStatusText(otaBytesLabel, `${data.bytes || 0} / ${data.total || 0}`);

    const total = Number(data.total) || 0;
    const bytes = Number(data.bytes) || 0;
    const percent = total > 0 ? Math.max(0, Math.min(100, (bytes / total) * 100)) : 0;
    if (otaProgressBar) {
      otaProgressBar.style.width = `${percent.toFixed(1)}%`;
      otaProgressBar.style.backgroundColor = data.ok ? 'var(--success-color)' : 'var(--primary-color)';
    }

    if (data.unauthorized) {
      setOtaStatus('Unauthorized: check OTA token', '--error-color');
    } else if (data.inProgress) {
      setOtaStatus('Upload in progress...', '--primary-color');
    } else if (data.ok) {
      setOtaStatus('Update successful', '--success-color');
    } else if (data.done) {
      setOtaStatus(data.message || 'Update failed', '--error-color');
    } else {
      setOtaStatus(data.message || 'Idle', '--text-secondary');
    }
  }

  function setDevUnlockIndicator(text, colorVar = '--text-secondary') {
    setStatusText(devUnlockStatus, text, colorVar);
  }

  function formatPdCapability(entry) {
    if (!entry || !entry.readOk) {
      return '  - unreadable';
    }
    const label = entry.label || `${entry.voltageMv || 0}mV`;
    if (!entry.present) {
      return `  - ${label}: not present`;
    }
    const currentA = Number(entry.currentA);
    const powerW = Number(entry.powerW);
    const currentText = Number.isFinite(currentA) ? `${currentA.toFixed(2)}A` : '-';
    const powerText = Number.isFinite(powerW) ? `${powerW.toFixed(1)}W` : '-';
    return `  - ${label}: ${currentText}, ${powerText}`;
  }

  function renderDevStatus(data) {
    if (!devStatusOutput) return;
    if (!data) {
      devStatusOutput.textContent = 'No dev diagnostics available.';
      return;
    }

    const wifi = data.wifi || {};
    const mqtt = data.mqtt || {};
    const sync = data.sync || {};
    const features = data.features || {};
    const pd = data.powerDelivery || {};
    const pdBrick = pd.brick || {};
    const pdCaps = Array.isArray(pd.capabilities) ? pd.capabilities : [];
    const powerDiag = data.powerDiagnostics || {};
    const activePower = Number(pd.activePowerW);
    const uptimeSec = Math.floor((Number(data.uptimeMs) || 0) / 1000);
    const pdActivePowerText = Number.isFinite(activePower) ? `${activePower.toFixed(1)}W` : '-';

    const lines = [
      'DEV MODE [UNLOCKED]',
      `device: ${data.deviceName || '-'} (${data.deviceHost || '-'}.local)`,
      `uptime: ${uptimeSec}s (${data.uptimeMs || 0}ms)`,
      `reset: ${data.resetReason || '-'} (${data.resetReasonCode ?? '-'})`,
      `heap: free=${data.heapFree ?? '-'} min=${data.heapMinFree ?? '-'}`,
      '',
      'wifi:',
      `  connected=${boolText(!!wifi.connected)} ap_mode=${boolText(!!wifi.apMode)} channel=${wifi.channel ?? '-'}`,
      `  ssid=${wifi.ssid || '-'} ip=${wifi.ip || '-'} rssi=${wifi.rssi ?? '-'}`,
      '',
      'mqtt:',
      `  feature=${boolText(!!mqtt.featureEnabled)} enabled=${boolText(!!mqtt.enabled)} connected=${boolText(!!mqtt.connected)}`,
      `  configured=${boolText(!!mqtt.configured)} host=${mqtt.host || '-'} port=${mqtt.port ?? '-'}`,
      `  identity=${mqtt.identity || '-'}`,
      '',
      'sync:',
      `  ready=${boolText(!!sync.ready)} enabled=${boolText(!!sync.enabled)} pairing=${boolText(!!sync.pairingMode)}`,
      `  peers=${sync.peerCount ?? 0} peer_channel=${sync.peerChannel ?? '-'}`,
      '',
      'power_diag:',
      `  boots=${powerDiag.bootCount ?? '-'} deep_sleep_wakes=${powerDiag.deepSleepWakeCount ?? '-'}`,
      `  wake_gpio=${powerDiag.gpioWakeCount ?? '-'} wake_timer=${powerDiag.timerWakeCount ?? '-'} wake_other=${powerDiag.otherWakeCount ?? '-'}`,
      `  sleep_entries=${powerDiag.sleepEntryCount ?? '-'} legacy_sleep_count=${powerDiag.legacySleepCount ?? '-'}`,
      `  awake_ms last=${powerDiag.lastAwakeMs ?? '-'} avg=${powerDiag.avgAwakeMs ?? '-'} max=${powerDiag.maxAwakeMs ?? '-'} total=${powerDiag.totalAwakeMs ?? '-'}`,
      `  last_reset=${powerDiag.lastResetReason || '-'} (${powerDiag.lastResetReasonCode ?? '-'})`,
      `  last_wake=${powerDiag.lastWakeCause || '-'} (${powerDiag.lastWakeCauseCode ?? '-'})`,
      `  last_sleep=${powerDiag.lastSleepReason || '-'} (${powerDiag.lastSleepReasonCode ?? '-'})`,
      '',
      'features:',
      `  light=${boolText(!!features.light)} fan=${boolText(!!features.fan)} touch=${boolText(!!features.touch)} pd=${boolText(!!features.powerDelivery)}`,
      '',
      'usb_pd:',
      `  feature=${boolText(!!pd.featureEnabled)} ready=${boolText(!!pd.ready)} status_valid=${boolText(!!pd.statusValid)}`,
      `  attached=${boolText(!!pd.attached)} cc=${pd.cc || '-'} response=${pd.response || '-'} (${pd.responseCode ?? '-'})`,
      `  active=${pd.voltage || '-'} ${pd.voltageMv ?? 0}mV current_code=${pd.currentCode ?? '-'} current=${pd.currentA ?? '-'}A power=${pdActivePowerText}`,
      `  brick=${pdBrick.classification || 'unknown'} max_power=${pdBrick.maxPowerW ?? '-'}W max_voltage=${pdBrick.maxVoltageMv ?? '-'}mV profiles=${pdBrick.profileCount ?? 0}`,
      '  capabilities:'
    ];

    if (pdCaps.length === 0) {
      lines.push('  - unavailable');
    } else {
      pdCaps.forEach((entry) => {
        lines.push(formatPdCapability(entry));
      });
    }

    devStatusOutput.textContent = lines.join('\n');
  }

  async function loadDevStatus() {
    if (!devModeUnlocked) {
      return null;
    }
    const data = await requestJson('/api/dev/status');
    renderDevStatus(data);
    return data;
  }

  function setDevModeUnlocked(unlocked, announce = false) {
    devModeUnlocked = !!unlocked;
    if (devPage) {
      devPage.style.display = devModeUnlocked ? 'block' : 'none';
    }
    updateFanSubmenuVisibility();
    if (deviceIp) {
      deviceIp.classList.toggle('dev-mode-unlocked', devModeUnlocked);
    }
    if (devModeUnlocked) {
      setDevUnlockIndicator('UNLOCKED', '--success-color');
      if (announce) {
        setMessageStatus('Dev mode unlocked', '--success-color');
      }
      loadDevStatus().catch((err) => {
        setDevUnlockIndicator(`ERROR: ${err.message}`, '--error-color');
      });
      if (fanFeatureEnabled) {
        loadFanConfig()
          .then(async () => {
            await loadTouchConfig();
            await loadFanBtsSettings();
          })
          .catch((err) => {
            setFanConfigStatus(`Load failed: ${err.message}`, '--error-color');
          });
      }
    } else {
      setDevUnlockIndicator('LOCKED', '--text-secondary');
      if (devStatusOutput) {
        devStatusOutput.textContent = 'Tap IP 10 times quickly to unlock.';
      }
      if (announce) {
        setMessageStatus('Dev mode locked', '--text-secondary');
      }
    }
  }

  function handleDeviceIpTap() {
    if (devModeUnlocked) {
      loadDevStatus().catch((err) => {
        setDevUnlockIndicator(`ERROR: ${err.message}`, '--error-color');
      });
      return;
    }

    const now = Date.now();
    if (devTapWindowStartMs === 0 || (now - devTapWindowStartMs) > DEV_MODE_UNLOCK_WINDOW_MS) {
      devTapWindowStartMs = now;
      devTapCount = 0;
    }
    devTapCount += 1;
    const remaining = DEV_MODE_UNLOCK_TAPS - devTapCount;
    if (remaining > 0) {
      setDevUnlockIndicator(`UNLOCK IN ${remaining}`, '--primary-color');
      return;
    }

    devTapCount = 0;
    devTapWindowStartMs = 0;
    setDevModeUnlocked(true, true);
  }

  async function loadStatus() {
    const status = await requestJson('/api/status');
    renderStatus(status);
    return status;
  }

  async function loadSyncStatus() {
    const data = await requestJson('/api/sync');
    renderSync(data);
    return data;
  }

  async function loadWifiStatus() {
    const data = await requestJson('/api/wifi/status');
    renderWifiStatus(data);
    return data;
  }

  async function loadMatterStatus() {
    if (!matterFeatureEnabled) {
      renderMatterStatus(null);
      return null;
    }
    try {
      const data = await requestJson('/api/matter/status');
      renderMatterStatus(data);
      return data;
    } catch (err) {
      if (err.message === 'matter_feature_disabled') {
        matterFeatureEnabled = false;
        renderMatterStatus(null);
        return null;
      }
      throw err;
    }
  }

  async function pollWifiScanResults() {
    const startedAt = Date.now();
    while ((Date.now() - startedAt) < WIFI_SCAN_TIMEOUT_MS) {
      await sleep(WIFI_SCAN_POLL_INTERVAL_MS);
      const data = await postForm('/api/wifi/scan', { action: 'results' });
      if (!data.scan_complete) {
        setStatusText(scanWifiStatus, 'SCANNING', '--primary-color');
        continue;
      }

      renderNetworks(data);
      const groupedCount = aggregateNetworks(Array.isArray(data.networks) ? data.networks : []).length;
      setStatusText(scanWifiStatus,
        groupedCount > 0 ? `DONE (${groupedCount})` : 'DONE (0)',
        groupedCount > 0 ? '--success-color' : '--text-secondary');
      return data;
    }

    throw new Error('scan_timeout');
  }

  async function loadMqttStatus() {
    const data = await requestJson('/api/mqtt/status');
    renderMqttStatus(data);
    return data;
  }

  async function loadOtaStatus() {
    const data = await requestJson('/api/ota/status');
    renderOtaStatus(data);
    return data;
  }

  async function sendMessage(text) {
    const payload = (text || '').trim();
    if (!payload) {
      setMessageStatus('Message is empty', '--error-color');
      return;
    }
    setMessageStatus('Sending...', '--primary-color');
    await postForm('/api/message', { text: payload });
    setMessageStatus('Sent', '--success-color');
    if (messageInput) messageInput.value = '';
    await loadStatus();
    await loadSyncStatus();
  }

  async function setSyncEnabled(enabled) {
    busySyncToggle = true;
    try {
      await postForm('/api/sync', { enabled: enabled ? '1' : '0' });
      await loadStatus();
      await loadSyncStatus();
    } finally {
      busySyncToggle = false;
    }
  }

  function syncSubmenuOffset() {
    let offset = 96;
    if (pageHeader) {
      const rect = pageHeader.getBoundingClientRect();
      if (Number.isFinite(rect.bottom) && rect.bottom > 0) {
        offset = Math.ceil(rect.bottom);
      } else if (Number.isFinite(rect.height) && rect.height > 0) {
        offset = Math.ceil(rect.height);
      }
    }
    document.documentElement.style.setProperty('--submenu-top', `${offset}px`);
  }

  function toggleSubmenu(active) {
    if (!submenuPages || !menuCheckbox) return;
    syncSubmenuOffset();
    submenuPages.classList.toggle('active', !!active);
    menuCheckbox.checked = !!active;
    document.body.classList.toggle('menu-open', !!active);
  }

  function setPanelOpen(control, panel, isOpen) {
    panel.classList.toggle('collapsed', !isOpen);
    control.classList.toggle('is-open', isOpen);
  }

  function setupCollapsiblePanels() {
    document.querySelectorAll('.terminal-header-line').forEach((header) => {
      const control = header.querySelector('.window-control[data-target]');
      if (!control) return;

      const targetId = control.getAttribute('data-target');
      if (!targetId) return;
      const panel = document.getElementById(targetId);
      if (!panel) return;

      const inSubmenu = !!header.closest('.submenu-pages');
      setPanelOpen(control, panel, !inSubmenu);

      header.addEventListener('click', (event) => {
        const targetEl = event.target;
        if (targetEl instanceof HTMLElement &&
            targetEl.closest('input, button, select, textarea, a, label')) {
          return;
        }
        const nextOpen = panel.classList.contains('collapsed');
        setPanelOpen(control, panel, nextOpen);
      });
    });
  }

  async function uploadSingleFile(endpoint, file, options = {}) {
    const reboot = options.reboot !== false;
    const params = new URLSearchParams();
    const token = otaToken?.value?.trim() || '';
    if (token) {
      params.set('token', token);
    }
    params.set('reboot', reboot ? '1' : '0');

    const url = `${endpoint}?${params.toString()}`;
    const formData = new FormData();
    formData.append('upload', file, file.name);
    const totalBytes = Number(file?.size || 0);

    if (otaFileLabel) {
      otaFileLabel.textContent = file?.name || '-';
    }
    if (otaBytesLabel) {
      otaBytesLabel.textContent = `0 / ${formatUploadBytes(totalBytes)}`;
    }
    if (otaProgressBar) {
      otaProgressBar.style.width = '0%';
      otaProgressBar.style.backgroundColor = 'var(--primary-color)';
    }

    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', url, true);

      xhr.upload.onprogress = (event) => {
        const loaded = Number(event?.loaded || 0);
        const total = Number(event?.total || totalBytes || 0);
        const percent = total > 0 ? Math.max(0, Math.min(100, (loaded / total) * 100)) : 0;

        if (otaProgressBar) {
          otaProgressBar.style.width = `${percent.toFixed(1)}%`;
          otaProgressBar.style.backgroundColor = 'var(--primary-color)';
        }
        if (otaBytesLabel) {
          otaBytesLabel.textContent =
            `${formatUploadBytes(loaded)} / ${formatUploadBytes(total)}`;
        }
        if (otaFileLabel) {
          otaFileLabel.textContent = file?.name || '-';
        }
        setOtaStatus(`Uploading ${file?.name || 'file'} (${percent.toFixed(1)}%)`,
          '--primary-color');
      };

      xhr.onerror = () => {
        reject(new Error('network_error'));
      };

      xhr.onabort = () => {
        reject(new Error('upload_aborted'));
      };

      xhr.onload = () => {
        const text = typeof xhr.responseText === 'string' ? xhr.responseText : '';
        let data = {};
        try {
          data = text ? JSON.parse(text) : {};
        } catch (err) {
          reject(new Error(text || 'invalid_json'));
          return;
        }
        if (xhr.status < 200 || xhr.status >= 300 || data.success === false) {
          reject(new Error(data.error || data.message || `http_${xhr.status}`));
          return;
        }
        if (otaProgressBar) {
          otaProgressBar.style.width = '100%';
          otaProgressBar.style.backgroundColor = 'var(--success-color)';
        }
        if (otaBytesLabel) {
          const finalBytes = Number(data.bytes || totalBytes || 0);
          otaBytesLabel.textContent =
            `${formatUploadBytes(finalBytes)} / ${formatUploadBytes(totalBytes || finalBytes)}`;
        }
        resolve(data);
      };

      xhr.send(formData);
    });
  }

  function setupEventHandlers() {
    [
      mqttHost,
      mqttPort,
      mqttUsername,
      mqttPassword,
      mqttBaseTopic,
      mqttDiscoveryPrefix
    ].forEach((el) => {
      el?.addEventListener('input', markMqttDirty);
    });
    [
      mqttEnabled,
      mqttDiscoveryEnabled
    ].forEach((el) => {
      el?.addEventListener('change', markMqttDirty);
    });

    const releaseIconGesture = async () => {
      if (!iconPointerDown) return;
      iconPointerDown = false;
      iconPointerId = null;

      if (iconHoldArmTimer) {
        window.clearTimeout(iconHoldArmTimer);
        iconHoldArmTimer = null;
        await requestJson('/api/toggle', { method: 'POST' });
        await loadStatus();
        return;
      }

      if (iconHoldActive) {
        iconHoldActive = false;
        stopHoldDim();
        await loadStatus();
      }
    };

    lightAnimation?.addEventListener('contextmenu', (event) => {
      event.preventDefault();
    });
    if (lightAnimation) {
      lightAnimation.style.touchAction = 'none';
    }

    lightAnimation?.addEventListener('pointerdown', (event) => {
      if (!event.isPrimary || event.button !== 0) {
        return;
      }
      event.preventDefault();
      if (iconPointerDown) return;
      iconPointerDown = true;
      iconPointerId = event.pointerId;
      iconHoldActive = false;
      lightAnimation?.setPointerCapture?.(event.pointerId);
      iconHoldArmTimer = window.setTimeout(() => {
        iconHoldArmTimer = null;
        iconHoldActive = true;
        startHoldDim();
      }, ICON_HOLD_START_MS);
    });

    window.addEventListener('pointerup', (event) => {
      if (iconPointerId !== null && event.pointerId !== iconPointerId) {
        return;
      }
      releaseIconGesture().catch(() => {});
    });
    window.addEventListener('pointercancel', (event) => {
      if (iconPointerId !== null && event.pointerId !== iconPointerId) {
        return;
      }
      releaseIconGesture().catch(() => {});
    });
    window.addEventListener('blur', () => {
      if (iconHoldArmTimer) {
        window.clearTimeout(iconHoldArmTimer);
        iconHoldArmTimer = null;
      }
      if (iconHoldActive) {
        iconHoldActive = false;
        stopHoldDim();
      }
      iconPointerDown = false;
      iconPointerId = null;
    });

    fanAnimation?.addEventListener('click', async () => {
      if (!fanFeatureEnabled) {
        return;
      }
      try {
        await postForm('/api/motor', { action: 'toggle' });
        await loadStatus();
      } catch (err) {
        setMessageStatus(`Fan toggle failed: ${err.message}`, '--error-color');
      }
    });

    fanControlSlider?.addEventListener('input', () => {
      fanSliderDragging = true;
      const value = Number(fanControlSlider.value || 0);
      const clamped = clampNumber(Math.round(value), -100, 100);
      const percent = Math.abs(clamped);
      setStatusText(fanStatusOutput, percent <= FAN_DEADZONE ? 'IDLE' : 'RUNNING');
      setStatusText(fanSpeedOutput, `${percent}%`);
      setStatusText(fanDirectionOutput,
        percent <= FAN_DEADZONE ? 'NONE' : (clamped >= 0 ? 'FORWARD' : 'REVERSE'));
    });

    fanControlSlider?.addEventListener('change', () => {
      fanSliderDragging = false;
      sendFanSliderValue().catch((err) => {
        setMessageStatus(`Fan update failed: ${err.message}`, '--error-color');
      });
    });

    fanTimerButtons.forEach((button) => {
      button.addEventListener('click', () => {
        const minutes = Number(button.dataset.minutes || 0);
        setFanTimer(minutes).catch((err) => {
          setMessageStatus(`Timer failed: ${err.message}`, '--error-color');
        });
      });
    });

    fanSetCustomTimerButton?.addEventListener('click', () => {
      const minutes = Number(fanCustomTimerInput?.value || 0);
      if (!Number.isFinite(minutes) || minutes <= 0 || minutes > 1440) {
        setMessageStatus('Timer minutes must be 1..1440', '--error-color');
        return;
      }
      setFanTimer(minutes).catch((err) => {
        setMessageStatus(`Timer failed: ${err.message}`, '--error-color');
      });
      if (fanCustomTimerInput) {
        fanCustomTimerInput.value = '';
      }
    });

    controlSlider?.addEventListener('input', () => {
      lightSliderDragging = true;
      const preview = Number(controlSlider.value || 0);
      if (currentLampMode === LAMP_MODE_SPLIT) {
        const ch2Preview = Number(channel2Slider?.value || 0);
        setStatusText(lightBrightnessOutput, `CH1 ${clampNumber(preview, 0, 100)}% CH2 ${clampNumber(ch2Preview, 0, 100)}%`);
      } else if (currentLampMode === LAMP_MODE_TUNABLE_WHITE) {
        const warmPreview = Number(warmthSlider?.value || 0);
        setStatusText(lightBrightnessOutput, `${clampNumber(preview, 0, 100)}% @ W${clampNumber(warmPreview, 0, 100)}%`);
      } else {
        setStatusText(lightBrightnessOutput, `${clampNumber(preview, 0, 100)}%`);
      }
      scheduleLightSliderSend(sendLightBrightness, 'Light update failed');
    });

    controlSlider?.addEventListener('change', () => {
      lightSliderDragging = false;
      scheduleLightSliderSend(sendLightBrightness, 'Light update failed', true);
    });

    channel2Slider?.addEventListener('input', () => {
      channel2Dragging = true;
      const ch1Preview = Number(controlSlider?.value || 0);
      const ch2Preview = Number(channel2Slider.value || 0);
      setStatusText(lightBrightnessOutput, `CH1 ${clampNumber(ch1Preview, 0, 100)}% CH2 ${clampNumber(ch2Preview, 0, 100)}%`);
      scheduleLightSliderSend(sendChannel2, 'Channel update failed');
    });
    channel2Slider?.addEventListener('change', () => {
      channel2Dragging = false;
      scheduleLightSliderSend(sendChannel2, 'Channel update failed', true);
    });

    warmthSlider?.addEventListener('input', () => {
      warmthDragging = true;
      const brightnessPreview = Number(controlSlider?.value || LIGHT_SLIDER_MIN);
      const warmPreview = Number(warmthSlider.value || 0);
      setStatusText(
        lightBrightnessOutput,
        `${clampNumber(brightnessPreview, 0, 100)}% @ W${clampNumber(warmPreview, 0, 100)}%`
      );
      scheduleLightSliderSend(sendWarmth, 'Warmth update failed');
    });
    warmthSlider?.addEventListener('change', () => {
      warmthDragging = false;
      scheduleLightSliderSend(sendWarmth, 'Warmth update failed', true);
    });

    const clearPresetGesture = () => {
      if (presetHoldTimer) {
        window.clearTimeout(presetHoldTimer);
        presetHoldTimer = null;
      }
      presetPointerButton = null;
      presetPointerId = null;
      presetHoldActive = false;
    };

    const applyPresetButton = async (button) => {
      const presetIndex = Number(button?.dataset?.preset);
      if (!Number.isFinite(presetIndex)) {
        return;
      }
      try {
        await requestJson(`/api/preset?index=${presetIndex}`, { method: 'POST' });
        await loadStatus();
      } catch (err) {
        setMessageStatus(`Preset failed: ${err.message}`, '--error-color');
      }
    };

    const savePresetButton = async (button) => {
      const presetIndex = Number(button?.dataset?.preset);
      if (!Number.isFinite(presetIndex)) {
        return;
      }
      try {
        await requestJson(`/api/preset/save?index=${presetIndex}`, { method: 'POST' });
        setMessageStatus(`Saved current lamp state to P${presetIndex + 1}`, '--success-color');
        await loadStatus();
      } catch (err) {
        setMessageStatus(`Preset save failed: ${err.message}`, '--error-color');
      }
    };

    const releasePresetGesture = async (event) => {
      if (!presetPointerButton) return;
      if (presetPointerId !== null && event.pointerId !== presetPointerId) {
        return;
      }

      const button = presetPointerButton;
      const pointerId = presetPointerId;
      const holdTriggered = presetHoldActive;
      clearPresetGesture();
      button?.releasePointerCapture?.(pointerId);

      if (holdTriggered) {
        return;
      }
      await applyPresetButton(button);
    };

    const cancelPresetGesture = (event) => {
      if (!presetPointerButton) return;
      if (presetPointerId !== null && event.pointerId !== presetPointerId) {
        return;
      }
      const button = presetPointerButton;
      const pointerId = presetPointerId;
      clearPresetGesture();
      button?.releasePointerCapture?.(pointerId);
    };

    presetButtons.forEach((button) => {
      button.addEventListener('contextmenu', (event) => {
        event.preventDefault();
      });
      button.style.touchAction = 'none';
      button.addEventListener('click', (event) => {
        event.preventDefault();
      });
      button.addEventListener('pointerdown', (event) => {
        if (!event.isPrimary || event.button !== 0 || button.disabled) {
          return;
        }
        event.preventDefault();
        if (presetPointerButton) return;
        presetPointerButton = button;
        presetPointerId = event.pointerId;
        presetHoldActive = false;
        button.setPointerCapture?.(event.pointerId);
        presetHoldTimer = window.setTimeout(() => {
          presetHoldTimer = null;
          presetHoldActive = true;
          savePresetButton(button).catch(() => {});
        }, PRESET_HOLD_SAVE_MS);
      });
    });

    window.addEventListener('pointerup', (event) => {
      releasePresetGesture(event).catch(() => {});
    });
    window.addEventListener('pointercancel', (event) => {
      cancelPresetGesture(event);
    });

    lampModeSelect?.addEventListener('change', () => {
      renderLampModeUi(lampModeSelect.value || LAMP_MODE_LINKED);
    });

    lampConfigSaveButton?.addEventListener('click', async () => {
      lampConfigSaveButton.disabled = true;
      setLampConfigStatus('Saving...', '--primary-color');
      try {
        await postForm('/api/lamp/config', {
          mode: lampModeSelect?.value || LAMP_MODE_LINKED,
          gainCh1: lampGainCh1Input?.value || '1',
          gainCh2: lampGainCh2Input?.value || '1',
          minCh1: lampMinCh1Input?.value || '0',
          minCh2: lampMinCh2Input?.value || '0',
          swapChannels: lampSwapChannelsInput?.checked ? '1' : '0',
          warmMix: (Number(warmthSlider?.value || 50) / 100).toFixed(3)
        });
        setLampConfigStatus('Saved', '--success-color');
        await loadLampConfig();
        await loadStatus();
      } catch (err) {
        setLampConfigStatus(`Save failed: ${err.message}`, '--error-color');
      } finally {
        lampConfigSaveButton.disabled = false;
      }
    });

    solarConfigSaveButton?.addEventListener('click', async () => {
      solarConfigSaveButton.disabled = true;
      setSolarConfigStatus('Saving...', '--primary-color');
      try {
        await postForm('/api/solarmodule/config', {
          sleepEnabled: solarSleepEnabledInput?.checked ? '1' : '0'
        });
        await loadSolarConfig();
        await loadStatus();
        setSolarConfigStatus('Saved', '--success-color');
      } catch (err) {
        setSolarConfigStatus(`Save failed: ${err.message}`, '--error-color');
      } finally {
        solarConfigSaveButton.disabled = false;
      }
    });

    chargerConfigSaveButton?.addEventListener('click', async () => {
      const chargeCurrentMa = Number(chargerChargeCurrentMaInput?.value || 0);
      const chargeVoltageMv = Number(chargerChargeVoltageMvInput?.value || 0);
      const inputCurrentLimitMa = Number(chargerInputCurrentLimitMaInput?.value || 0);
      const inputVoltageLimitMv = Number(chargerInputVoltageLimitMvInput?.value || 0);
      const minimalSystemVoltageMv = Number(chargerMinimalSystemVoltageMvInput?.value || 0);
      const terminationCurrentMa = Number(chargerTerminationCurrentMaInput?.value || 0);
      if (!Number.isFinite(chargeCurrentMa) ||
          !Number.isFinite(chargeVoltageMv) ||
          !Number.isFinite(inputCurrentLimitMa) ||
          !Number.isFinite(inputVoltageLimitMv) ||
          !Number.isFinite(minimalSystemVoltageMv) ||
          !Number.isFinite(terminationCurrentMa)) {
        setChargerConfigStatus('Invalid numeric values', '--error-color');
        return;
      }

      chargerConfigSaveButton.disabled = true;
      setChargerConfigStatus('Saving...', '--primary-color');
      try {
        await postForm('/api/charger/config', {
          chargeCurrentMa: String(Math.round(chargeCurrentMa)),
          chargeVoltageMv: String(Math.round(chargeVoltageMv)),
          inputCurrentLimitMa: String(Math.round(inputCurrentLimitMa)),
          inputVoltageLimitMv: String(Math.round(inputVoltageLimitMv)),
          minimalSystemVoltageMv: String(Math.round(minimalSystemVoltageMv)),
          terminationCurrentMa: String(Math.round(terminationCurrentMa))
        });
        await loadChargerConfig();
        await loadStatus();
        setChargerConfigStatus('Saved', '--success-color');
      } catch (err) {
        setChargerConfigStatus(`Save failed: ${err.message}`, '--error-color');
      } finally {
        chargerConfigSaveButton.disabled = false;
      }
    });

    fanConfigSaveButton?.addEventListener('click', async () => {
      const slewRateLevel = Number(fanCfgSlewRateLevelInput?.value || 0);
      const itripLevel = Number(fanCfgItripLevelInput?.value || 0);
      const diagMode = Number(fanCfgDiagModeInput?.value || 0);
      const toffLevel = Number(fanCfgToffLevelInput?.value || 1);
      const ocpThresholdLevel = Number(fanCfgOcpThresholdLevelInput?.value || 0);
      const ocpDeglitchLevel = Number(fanCfgOcpDeglitchLevelInput?.value || 0);
      const vmovLevel = Number(fanCfgVmovLevelInput?.value || 0);
      const directionPolarityInverted =
        !!fanCfgDirectionPolarityInvertedInput?.checked;
      if (!Number.isFinite(slewRateLevel) ||
          !Number.isFinite(itripLevel) ||
          !Number.isFinite(diagMode) ||
          !Number.isFinite(toffLevel) ||
          !Number.isFinite(ocpThresholdLevel) ||
          !Number.isFinite(ocpDeglitchLevel) ||
          !Number.isFinite(vmovLevel)) {
        setFanConfigStatus('Invalid numeric values', '--error-color');
        return;
      }

      fanConfigSaveButton.disabled = true;
      setFanConfigStatus('Saving...', '--primary-color');
      try {
        await postForm('/api/fan/config', {
          slewRateLevel: String(Math.round(slewRateLevel)),
          itripLevel: String(Math.round(itripLevel)),
          diagMode: String(Math.round(diagMode)),
          toffLevel: String(Math.round(toffLevel)),
          ocpThresholdLevel: String(Math.round(ocpThresholdLevel)),
          ocpDeglitchLevel: String(Math.round(ocpDeglitchLevel)),
          vmovLevel: String(Math.round(vmovLevel)),
          spreadSpectrumEnabled: fanCfgSpreadSpectrumEnabledInput?.checked ? '1' : '0',
          pwmExtend: fanCfgPwmExtendInput?.checked ? '1' : '0',
          enableOla: fanCfgEnableOlaInput?.checked ? '1' : '0',
          directionPolarityInverted: directionPolarityInverted ? '1' : '0',
          retryOcp: fanCfgRetryOcpInput?.checked ? '1' : '0',
          retryTsd: fanCfgRetryTsdInput?.checked ? '1' : '0',
          retryVmov: fanCfgRetryVmovInput?.checked ? '1' : '0',
          retryOla: fanCfgRetryOlaInput?.checked ? '1' : '0'
        });
        await loadFanConfig();
        await loadStatus();
        setFanConfigStatus('Saved', '--success-color');
      } catch (err) {
        setFanConfigStatus(`Save failed: ${err.message}`, '--error-color');
      } finally {
        fanConfigSaveButton.disabled = false;
      }
    });

    fanBtsSettingsSaveButton?.addEventListener('click', () => {
      saveFanBtsSettings().catch((err) => {
        setFanBtsSettingsStatus(`Save failed: ${err.message}`, '--error-color');
      });
    });

    fanBtsSettingsReloadButton?.addEventListener('click', () => {
      loadFanBtsSettings().catch((err) => {
        setFanBtsSettingsStatus(`Reload failed: ${err.message}`, '--error-color');
      });
    });

    touchGuidePrimaryButton?.addEventListener('click', () => {
      runTouchGuidePrimaryAction().catch((err) => {
        setTouchConfigStatus(`Action failed: ${err.message}`, '--error-color');
      });
    });

    touchGuideResetButton?.addEventListener('click', () => {
      if (!window.confirm('Reset touch calibration values?')) return;
      runTouchCalibrationAction(
        'reset',
        'Resetting calibration...',
        'Calibration reset'
      ).then((data) => {
        if (data) {
          touchGuideManualRestart = false;
          touchGuideStage = 'baseline';
          updateTouchGuideUi();
        }
      }).catch(() => {});
    });

    touchCaptureBaselineButton?.addEventListener('click', () => {
      runTouchCalibrationAction(
        'baseline',
        'Capturing idle baseline... do not touch the pad.',
        'Idle baseline captured'
      ).then((data) => {
        if (data) {
          touchGuideManualRestart = false;
          touchGuideStage = typeof deriveTouchGuideStage === 'function'
            ? deriveTouchGuideStage(data)
            : 'touched';
          updateTouchGuideUi();
        }
      }).catch(() => {});
    });

    touchCaptureTouchedButton?.addEventListener('click', () => {
      runTouchCalibrationAction(
        'touched',
        'Touch and hold the heatsink pad until this finishes.',
        'Touched value captured'
      ).then((data) => {
        if (data) {
          touchGuideManualRestart = false;
          touchGuideStage = typeof deriveTouchGuideStage === 'function'
            ? deriveTouchGuideStage(data)
            : 'running';
          updateTouchGuideUi();
        }
      }).catch(() => {});
    });

    touchCaptureRunningButton?.addEventListener('click', () => {
      runTouchCalibrationAction(
        'running',
        'Hands clear. The fan will spin for 5 seconds before capturing running idle.',
        'Spin idle captured',
        { confirm: 'clear' }
      ).then((data) => {
        if (data) {
          touchGuideManualRestart = false;
          touchGuideStage = typeof deriveTouchGuideStage === 'function'
            ? deriveTouchGuideStage(data)
            : 'runningTouch';
          updateTouchGuideUi();
        }
      }).catch(() => {});
    });

    touchCaptureRunningTouchButton?.addEventListener('click', () => {
      runTouchCalibrationAction(
        'running_touch',
        'Finger on the pad. The fan will spin for 5 seconds before saving running touch.',
        'Spin touch captured',
        { confirm: 'touch' }
      ).then((data) => {
        if (data) {
          touchGuideManualRestart = false;
          touchGuideStage = typeof deriveTouchGuideStage === 'function'
            ? deriveTouchGuideStage(data)
            : 'done';
          updateTouchGuideUi();
        }
      }).catch(() => {});
    });

    touchResetCalibrationButton?.addEventListener('click', () => {
      if (!window.confirm('Reset touch calibration values?')) return;
      runTouchCalibrationAction(
        'reset',
        'Resetting calibration...',
        'Calibration reset'
      ).then((data) => {
        if (data) {
          touchGuideManualRestart = false;
          touchGuideStage = 'baseline';
          updateTouchGuideUi();
        }
      }).catch(() => {});
    });

    sendMessageButton?.addEventListener('click', () => {
      sendMessage(messageInput?.value || '').catch((err) => {
        setMessageStatus(`Send failed: ${err.message}`, '--error-color');
      });
    });

    testMessageButton?.addEventListener('click', () => {
      const stamp = new Date().toISOString();
      sendMessage(`test_message_${stamp}`).catch((err) => {
        setMessageStatus(`Send failed: ${err.message}`, '--error-color');
      });
    });

    messageInput?.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        sendMessage(messageInput.value).catch((err) => {
          setMessageStatus(`Send failed: ${err.message}`, '--error-color');
        });
      }
    });

    statusSyncToggle?.addEventListener('change', () => {
      setSyncEnabled(!!statusSyncToggle.checked).catch((err) => {
        setMessageStatus(`Sync update failed: ${err.message}`, '--error-color');
      });
    });

    devicesSyncToggle?.addEventListener('change', () => {
      setSyncEnabled(!!devicesSyncToggle.checked).catch((err) => {
        setMessageStatus(`Sync update failed: ${err.message}`, '--error-color');
      });
    });

    startPairingButton?.addEventListener('click', async () => {
      try {
        await postForm('/api/sync/pair', { action: 'start' });
        await loadStatus();
        await loadSyncStatus();
      } catch (err) {
        setMessageStatus(`Pair start failed: ${err.message}`, '--error-color');
      }
    });

    stopPairingButton?.addEventListener('click', async () => {
      try {
        await postForm('/api/sync/pair', { action: 'stop' });
        await loadStatus();
        await loadSyncStatus();
      } catch (err) {
        setMessageStatus(`Pair stop failed: ${err.message}`, '--error-color');
      }
    });

    refreshBoundDevicesButton?.addEventListener('click', () => {
      loadSyncStatus().catch((err) => {
        setMessageStatus(`Refresh failed: ${err.message}`, '--error-color');
      });
    });

    clearBoundDevicesButton?.addEventListener('click', async () => {
      if (!window.confirm('Unbind all peers?')) return;
      try {
        await postForm('/api/sync/peer', { action: 'clear' });
        await loadSyncStatus();
        await loadStatus();
      } catch (err) {
        setMessageStatus(`Clear failed: ${err.message}`, '--error-color');
      }
    });

    disconnectWifiButton?.addEventListener('click', async () => {
      try {
        await postForm('/api/wifi/connection', { action: 'disconnect' });
        await loadWifiStatus();
        await loadStatus();
      } catch (err) {
        setStatusText(scanWifiStatus, `ERROR: ${err.message}`, '--error-color');
      }
    });

    startApButton?.addEventListener('click', async () => {
      try {
        await postForm('/api/wifi/ap', { action: 'start_ap' });
        await loadWifiStatus();
        await loadStatus();
      } catch (err) {
        setStatusText(scanWifiStatus, `ERROR: ${err.message}`, '--error-color');
      }
    });

    stopApButton?.addEventListener('click', async () => {
      try {
        await postForm('/api/wifi/ap', { action: 'stop_ap' });
        await loadWifiStatus();
        await loadStatus();
      } catch (err) {
        setStatusText(scanWifiStatus, `ERROR: ${err.message}`, '--error-color');
      }
    });

    scanNetworksButton?.addEventListener('click', async () => {
      if (wifiScanInProgress) {
        return;
      }
      wifiScanInProgress = true;
      if (scanNetworksButton) {
        scanNetworksButton.disabled = true;
      }
      try {
        setStatusText(scanWifiStatus, 'SCANNING', '--primary-color');
        renderNetworksPlaceholder('Scanning for nearby networks...');
        await postForm('/api/wifi/scan', { action: 'start' });
        await pollWifiScanResults();
      } catch (err) {
        setStatusText(scanWifiStatus, `ERROR: ${err.message}`, '--error-color');
      } finally {
        wifiScanInProgress = false;
        if (scanNetworksButton) {
          scanNetworksButton.disabled = false;
        }
      }
    });

    manualConnectButton?.addEventListener('click', async () => {
      const ssid = manualSsid?.value?.trim() || '';
      const password = manualPassword?.value || '';
      if (!ssid) {
        setStatusText(scanWifiStatus, 'SSID required', '--error-color');
        return;
      }
      try {
        await postForm('/api/wifi/connection', { action: 'connect', ssid, password });
        setStatusText(scanWifiStatus, 'CONNECTING', '--primary-color');
        await loadWifiStatus();
        await loadStatus();
      } catch (err) {
        setStatusText(scanWifiStatus, `ERROR: ${err.message}`, '--error-color');
      }
    });

    forgetWifiButton?.addEventListener('click', async () => {
      if (!window.confirm('Forget saved WiFi credentials?')) return;
      try {
        await postForm('/api/wifi/connection', { action: 'forget' });
        await loadWifiStatus();
        await loadStatus();
      } catch (err) {
        setStatusText(scanWifiStatus, `ERROR: ${err.message}`, '--error-color');
      }
    });

    matterRefreshButton?.addEventListener('click', () => {
      loadMatterStatus().catch((err) => {
        setStatusText(matterStatusLine, `ERROR: ${err.message}`, '--error-color');
      });
    });

    matterResetButton?.addEventListener('click', async () => {
      if (!window.confirm('Remove all Matter fabrics and reopen commissioning?')) return;
      try {
        setStatusText(matterStatusLine, 'RESETTING', '--primary-color');
        await postForm('/api/matter/reset', {});
        await loadMatterStatus();
      } catch (err) {
        setStatusText(matterStatusLine, `ERROR: ${err.message}`, '--error-color');
      }
    });

    wifiPasswordCancelButton?.addEventListener('click', () => {
      resolveWifiPasswordPrompt(null);
    });

    wifiPasswordConnectButton?.addEventListener('click', () => {
      resolveWifiPasswordPrompt(wifiPasswordInput?.value || '');
    });

    wifiPasswordInput?.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        resolveWifiPasswordPrompt(wifiPasswordInput?.value || '');
      } else if (event.key === 'Escape') {
        event.preventDefault();
        resolveWifiPasswordPrompt(null);
      }
    });

    wifiPasswordPrompt?.addEventListener('click', (event) => {
      if (event.target === wifiPasswordPrompt) {
        resolveWifiPasswordPrompt(null);
      }
    });

    mqttSaveButton?.addEventListener('click', async () => {
      try {
        setMqttStatus('Saving...', '--primary-color');
        const mqttPayload = {
          enabled: mqttEnabled?.checked ? '1' : '0',
          host: mqttHost?.value || '',
          port: mqttPort?.value || '1883',
          baseTopic: mqttBaseTopic?.value || '',
          discoveryPrefix: mqttDiscoveryPrefix?.value || '',
          discoveryEnabled: mqttDiscoveryEnabled?.checked ? '1' : '0'
        };
        const uVal = mqttUsername?.value || '';
        const pVal = mqttPassword?.value || '';
        if (uVal) mqttPayload.username = uVal; else mqttPayload.clearUsername = '1';
        if (pVal) mqttPayload.password = pVal; else mqttPayload.clearPassword = '1';
        await postForm('/api/mqtt/config', mqttPayload);
        mqttFormDirty = false;
        await loadMqttStatus();
        await loadStatus();
        setMqttStatus('Saved', '--success-color');
      } catch (err) {
        setMqttStatus(`Save failed: ${err.message}`, '--error-color');
      }
    });

    mqttReconnectButton?.addEventListener('click', async () => {
      try {
        setMqttStatus('Reconnect requested...', '--primary-color');
        await postForm('/api/mqtt/reconnect', {});
        await loadMqttStatus();
        await loadStatus();
      } catch (err) {
        setMqttStatus(`Reconnect failed: ${err.message}`, '--error-color');
      }
    });

    otaRefreshButton?.addEventListener('click', () => {
      loadOtaStatus().catch((err) => {
        setOtaStatus(`Status failed: ${err.message}`, '--error-color');
      });
    });

    otaUploadButton?.addEventListener('click', async () => {
      const fw = otaFile?.files?.[0] || null;
      const spiffs = otaSpiffsFile?.files?.[0] || null;

      if (!fw && !spiffs) {
        setOtaStatus('Select firmware and/or spiffs image first', '--error-color');
        return;
      }

      otaUploadButton.disabled = true;
      try {
        const queue = [];
        if (fw) {
          queue.push({ endpoint: '/api/ota/upload', file: fw, label: 'firmware' });
        }
        if (spiffs) {
          queue.push({ endpoint: '/api/ota/upload-spiffs', file: spiffs, label: 'SPIFFS' });
        }

        for (let i = 0; i < queue.length; i += 1) {
          const item = queue[i];
          const isLast = i === (queue.length - 1);
          setOtaStatus(`Uploading ${item.label}: ${item.file.name}`, '--primary-color');
          await uploadSingleFile(item.endpoint, item.file, { reboot: isLast });
          if (!isLast) {
            await loadOtaStatus();
          }
        }
        if (queue.length > 0) {
          setOtaStatus('Upload complete. Device may reboot now.', '--success-color');
        }
      } catch (err) {
        setOtaStatus(`Upload failed: ${err.message}`, '--error-color');
      } finally {
        otaUploadButton.disabled = false;
      }
    });

    deviceTitle?.addEventListener('click', async () => {
      const current = deviceTitle.textContent || '';
      const next = window.prompt('Rename device:', current);
      if (!next || !next.trim()) return;

      try {
        await postForm('/api/device', { name: next.trim() });
        await loadStatus();
      } catch (err) {
        setMessageStatus(`Rename failed: ${err.message}`, '--error-color');
      }
    });

    devRefreshButton?.addEventListener('click', () => {
      loadDevStatus().catch((err) => {
        setDevUnlockIndicator(`ERROR: ${err.message}`, '--error-color');
      });
    });

    deviceIp?.addEventListener('click', () => {
      handleDeviceIpTap();
    });

    menuCheckbox?.addEventListener('change', () => {
      toggleSubmenu(menuCheckbox.checked);
    });

    openSubmenuButton?.addEventListener('click', () => {
      toggleSubmenu(true);
    });

    submenuPages?.addEventListener('click', (event) => {
      if (event.target === submenuPages) {
        toggleSubmenu(false);
      }
    });

  }

  async function fullRefresh() {
    const status = await loadStatus();
    const tasks = [
      loadSyncStatus,
      loadWifiStatus,
      loadMqttStatus,
      loadOtaStatus
    ];
    if (status?.bq25628eFeatureEnabled) {
      tasks.push(loadChargerConfig);
    }
    if (status?.matterFeatureEnabled) {
      tasks.push(loadMatterStatus);
    } else {
      renderMatterStatus(null);
    }
    if (devModeUnlocked) {
      tasks.push(loadDevStatus);
    }
    appendProductTasks(tasks, getProductInitialTasks(status));
    await runTaskQueue(tasks);
  }

  async function start() {
    setupEventHandlers();
    setupCollapsiblePanels();
    ensureControllerParticleLoop();
    syncSubmenuOffset();
    window.addEventListener('resize', syncSubmenuOffset);
    window.addEventListener('orientationchange', syncSubmenuOffset);
    window.addEventListener('scroll', () => {
      if (menuCheckbox?.checked) {
        syncSubmenuOffset();
      }
    }, { passive: true });
    setDevModeUnlocked(false, false);
    updateTouchGuideUi();
    toggleSubmenu(false);
    try {
      await fullRefresh();
      setMessageStatus('Ready', '--success-color');
    } catch (err) {
      setMessageStatus(`Init failed: ${err.message}`, '--error-color');
    }

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) {
        fullRefresh().catch(() => {});
      }
    });

    const runStatusPoll = async () => {
      if (!document.hidden && !fastPollInFlight) {
        fastPollInFlight = true;
        try {
          await loadStatus();
        } catch (_) {
        } finally {
          fastPollInFlight = false;
        }
      }
      window.setTimeout(runStatusPoll, productFastPollMs());
    };
    window.setTimeout(runStatusPoll, productFastPollMs());

    window.setInterval(async () => {
      if (document.hidden || slowPollInFlight) {
        return;
      }
      slowPollInFlight = true;
      try {
        if (limitBackgroundPollingForMatterCommissioning()) {
          if (matterFeatureEnabled) {
            await loadMatterStatus();
          } else {
            renderMatterStatus(null);
          }
          return;
        }
        const tasks = [
          loadSyncStatus,
          loadWifiStatus,
          loadMqttStatus,
          loadOtaStatus
        ];
        if (matterFeatureEnabled) {
          tasks.push(loadMatterStatus);
        } else {
          renderMatterStatus(null);
        }
        if (lastStatusSnapshot?.bq25628eFeatureEnabled) {
          tasks.push(loadChargerConfig);
        }
        if (devModeUnlocked) {
          tasks.push(loadDevStatus);
        }
        appendProductTasks(tasks, getProductSlowPollTasks(lastStatusSnapshot));
        await runTaskQueue(tasks, true);
      } finally {
        slowPollInFlight = false;
      }
    }, POLL_SLOW_MS);
  }

  start();
})();


  // ---- CX100 add-on (appliance/webui/cx100-bluetooth.js, appended by build_webui.py) ----
  // Paired devices on the Bluetooth page, each with a two-tap Remove (BlueZ forgets it).
  // Reads source.bluetooth.devices from cx100d's /api/speaker/status.
  (() => {
    const content = document.getElementById('spk-bluetooth-content');
    if (!content) return;
    const list = document.createElement('div');
    list.id = 'cx100-bt-devices';
    list.className = 'terminal-output';
    content.appendChild(list);

    let armed = null;        // address whose Remove was tapped once
    let armedTimer = null;
    let lastKey = '';

    function line(text) {
      const div = document.createElement('div');
      div.className = 'terminal-line';
      const span = document.createElement('span');
      span.className = 'terminal-output-text ibm-plex-mono-regular';
      span.textContent = text;
      div.appendChild(span);
      return div;
    }

    function render(devices) {
      const key = JSON.stringify(devices) + '|' + armed;
      if (key === lastKey) return;
      lastKey = key;
      list.replaceChildren(line('paired: ' + (devices.length ? '' : 'none')));
      for (const d of devices) {
        const row = document.createElement('div');
        row.className = 'cx100-bt-row';
        const state = d.playing ? 'streaming' : d.connected ? 'connected' : 'paired';
        row.appendChild(line(`${d.name} · ${state}`));
        const btn = document.createElement('button');
        btn.className = 'setting-button small';
        btn.textContent = armed === d.address ? 'Confirm' : 'Remove';
        btn.addEventListener('click', () => onRemove(d.address));
        row.appendChild(btn);
        list.appendChild(row);
      }
    }

    async function refresh() {
      try {
        const res = await fetch('/api/speaker/status');
        if (!res.ok) return;
        const s = await res.json();
        render(s?.source?.bluetooth?.devices || []);
      } catch (_) { /* keep the last list */ }
    }

    async function onRemove(address) {
      if (armed !== address) {
        armed = address;
        window.clearTimeout(armedTimer);
        armedTimer = window.setTimeout(() => { armed = null; refresh(); }, 4000);
        lastKey = '';
        refresh();
        return;
      }
      armed = null;
      window.clearTimeout(armedTimer);
      try {
        await fetch('/api/speaker/bluetooth', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: 'action=remove&address=' + encodeURIComponent(address)
        });
      } catch (_) { /* the next refresh shows the truth */ }
      lastKey = '';
      refresh();
    }

    refresh();
    window.setInterval(() => {
      if (!document.hidden && list.offsetParent !== null) refresh();
    }, 3000);
  })();
