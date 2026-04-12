"use strict";
/**
 * Local Expo config plugin — WorkoutForegroundService + BlurView
 *
 * Keeps the custom native Android foreground service and blur view alive
 * across `expo prebuild --clean` and SDK upgrades.
 *
 * What it does (applied in this order at prebuild time):
 *   1. Adds required permissions to AndroidManifest.xml (idempotent):
 *        - FOREGROUND_SERVICE
 *        - FOREGROUND_SERVICE_DATA_SYNC
 *        - VIBRATE
 *   2. Declares WorkoutForegroundService in the <application> block
 *      (idempotent — checks by android:name before inserting).
 *   3. Copies the four Kotlin source files sitting alongside this plugin into
 *      android/app/src/main/java/com/setforge/app/.
 *   4. Copies assets/sounds/bell.wav into
 *      android/app/src/main/res/raw/bell.wav so R.raw.bell resolves at runtime.
 *   5. Patches the generated MainApplication.kt to register WorkoutServicePackage
 *      (which exposes both WorkoutServiceModule and BlurViewManager) in the
 *      React Native package list (idempotent — guards against double-patch).
 */
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const config_plugins_1 = require("@expo/config-plugins");
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
// ── Helpers ────────────────────────────────────────────────────────────────────
function ensureToolsNamespace(manifest) {
    var _a;
    const attrs = (_a = manifest.manifest.$) !== null && _a !== void 0 ? _a : {};
    if (!attrs['xmlns:tools']) {
        attrs['xmlns:tools'] = 'http://schemas.android.com/tools';
    }
    manifest.manifest.$ = attrs;
}
/** Idempotently append a <uses-permission> entry by android:name. */
function ensurePermission(manifest, name) {
    var _a;
    const arr = ((_a = manifest.manifest['uses-permission']) !== null && _a !== void 0 ? _a : []);
    if (!arr.some((p) => p.$['android:name'] === name)) {
        arr.push({ $: { 'android:name': name } });
    }
    manifest.manifest['uses-permission'] = arr;
}
/** Remove a <uses-permission> entry by android:name (idempotent). */
function removePermission(manifest, name) {
    var _a;
    const arr = ((_a = manifest.manifest['uses-permission']) !== null && _a !== void 0 ? _a : []);
    manifest.manifest['uses-permission'] = arr.filter((p) => p.$['android:name'] !== name);
}
/**
 * Add a permission-removal rule for Gradle manifest merge:
 * <uses-permission android:name="..." tools:node="remove" />
 */
function ensureRemovePermissionRule(manifest, name) {
    var _a;
    const arr = ((_a = manifest.manifest['uses-permission']) !== null && _a !== void 0 ? _a : []);
    const hasRemoveRule = arr.some((p) => p.$['android:name'] === name && p.$['tools:node'] === 'remove');
    if (!hasRemoveRule) {
        arr.push({
            $: {
                'android:name': name,
                'tools:node': 'remove',
            },
        });
    }
    manifest.manifest['uses-permission'] = arr;
}
// ── Plugin ─────────────────────────────────────────────────────────────────────
const withWorkoutForegroundService = (config) => {
    // ── Step 1: AndroidManifest permissions + service declaration ──────────────
    config = (0, config_plugins_1.withAndroidManifest)(config, (mod) => {
        var _a, _b;
        const manifest = mod.modResults;
        ensureToolsNamespace(manifest);
        ensurePermission(manifest, 'android.permission.FOREGROUND_SERVICE');
        ensurePermission(manifest, 'android.permission.FOREGROUND_SERVICE_DATA_SYNC');
        ensurePermission(manifest, 'android.permission.VIBRATE');
        removePermission(manifest, 'android.permission.CAMERA');
        ensureRemovePermissionRule(manifest, 'android.permission.CAMERA');
        removePermission(manifest, 'android.permission.RECORD_AUDIO');
        ensureRemovePermissionRule(manifest, 'android.permission.RECORD_AUDIO');
        removePermission(manifest, 'android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK');
        ensureRemovePermissionRule(manifest, 'android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK');
        removePermission(manifest, 'android.permission.SYSTEM_ALERT_WINDOW');
        ensureRemovePermissionRule(manifest, 'android.permission.SYSTEM_ALERT_WINDOW');
        const app = (_a = manifest.manifest.application) === null || _a === void 0 ? void 0 : _a[0];
        if (app) {
            const services = (_b = app.service) !== null && _b !== void 0 ? _b : [];
            const svcName = 'com.setforge.app.WorkoutForegroundService';
            if (!services.some((s) => s.$['android:name'] === svcName)) {
                services.push({
                    $: {
                        'android:name': svcName,
                        'android:foregroundServiceType': 'dataSync',
                        'android:exported': 'false',
                        'android:stopWithTask': 'false',
                    },
                });
            }
            app.service = services;
        }
        return mod;
    });
    // ── Step 2: Copy Kotlin source files ───────────────────────────────────────
    config = (0, config_plugins_1.withDangerousMod)(config, [
        'android',
        (mod) => {
            const javaDir = path.join(mod.modRequest.platformProjectRoot, 'app/src/main/java/com/setforge/app');
            fs.mkdirSync(javaDir, { recursive: true });
            for (const file of [
                'WorkoutForegroundService.kt',
                'WorkoutServiceModule.kt',
                'WorkoutServicePackage.kt',
            ]) {
                fs.copyFileSync(path.join(__dirname, file), path.join(javaDir, file));
            }
            return mod;
        },
    ]);
    // ── Step 3: Copy bell.wav to Android raw resources ─────────────────────────
    config = (0, config_plugins_1.withDangerousMod)(config, [
        'android',
        (mod) => {
            const rawDir = path.join(mod.modRequest.platformProjectRoot, 'app/src/main/res/raw');
            fs.mkdirSync(rawDir, { recursive: true });
            const bellSrc = path.join(mod.modRequest.projectRoot, 'assets/sounds/bell.wav');
            if (fs.existsSync(bellSrc)) {
                fs.copyFileSync(bellSrc, path.join(rawDir, 'bell.wav'));
            }
            else {
                console.warn('[withWorkoutForegroundService] bell.wav not found at', bellSrc);
            }
            return mod;
        },
    ]);
    // ── Step 4: Patch MainApplication.kt to register WorkoutServicePackage ─────
    config = (0, config_plugins_1.withDangerousMod)(config, [
        'android',
        (mod) => {
            const mainAppPath = path.join(mod.modRequest.platformProjectRoot, 'app/src/main/java/com/setforge/app/MainApplication.kt');
            if (!fs.existsSync(mainAppPath))
                return mod;
            let src = fs.readFileSync(mainAppPath, 'utf-8');
            // Guard: skip if already patched (idempotent)
            if (src.includes('WorkoutServicePackage'))
                return mod;
            // Expo generates: packageList = PackageList(this).packages
            // We need the .apply { } block to register our custom module.
            src = src.replace('PackageList(this).packages', [
                'PackageList(this).packages.apply {',
                '          add(WorkoutServicePackage())',
                '        }',
            ].join('\n'));
            fs.writeFileSync(mainAppPath, src);
            return mod;
        },
    ]);
    return config;
};
exports.default = withWorkoutForegroundService;
