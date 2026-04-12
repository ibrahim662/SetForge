/**
 * Local Expo config plugin — WorkoutForegroundService
 *
 * Keeps the custom native Android foreground service alive across
 * `expo prebuild --clean` and SDK upgrades.
 *
 * What it does (applied in this order at prebuild time):
 *   1. Adds required permissions to AndroidManifest.xml (idempotent):
 *        - FOREGROUND_SERVICE
 *        - FOREGROUND_SERVICE_DATA_SYNC
 *        - VIBRATE
 *   2. Removes permissions injected by third-party libraries that SetForge
 *      does not use (CAMERA, RECORD_AUDIO, etc.) via tools:node="remove".
 *   3. Declares WorkoutForegroundService in the <application> block
 *      (idempotent — checks by android:name before inserting).
 *   4. Copies the Kotlin source files sitting alongside this plugin into
 *      android/app/src/main/java/com/setforge/app/.
 *   5. Copies assets/sounds/bell.wav into
 *      android/app/src/main/res/raw/bell.wav so R.raw.bell resolves at runtime.
 *   6. Patches the generated MainApplication.kt to register WorkoutServicePackage
 *      in the React Native package list (idempotent — guards against double-patch).
 */

import {
  ConfigPlugin,
  withAndroidManifest,
  withDangerousMod,
} from '@expo/config-plugins';
import type { ExpoConfig } from '@expo/config-types';
import * as fs from 'fs';
import * as path from 'path';

// ── Types ──────────────────────────────────────────────────────────────────────

type ManifestEntry = { $: Record<string, string> };
type RawManifest = { manifest: Record<string, unknown> };

// ── Helpers ────────────────────────────────────────────────────────────────────

function ensureToolsNamespace(manifest: RawManifest): void {
  const attrs = (manifest.manifest.$ ?? {}) as Record<string, string>;
  if (!attrs['xmlns:tools']) {
    attrs['xmlns:tools'] = 'http://schemas.android.com/tools';
  }
  manifest.manifest.$ = attrs;
}

/** Idempotently append a <uses-permission> entry by android:name. */
function ensurePermission(manifest: RawManifest, name: string): void {
  const arr = (manifest.manifest['uses-permission'] ?? []) as ManifestEntry[];
  if (!arr.some((p) => p.$['android:name'] === name)) {
    arr.push({ $: { 'android:name': name } });
  }
  manifest.manifest['uses-permission'] = arr;
}

/** Remove a <uses-permission> entry by android:name (idempotent). */
function removePermission(manifest: RawManifest, name: string): void {
  const arr = (manifest.manifest['uses-permission'] ?? []) as ManifestEntry[];
  manifest.manifest['uses-permission'] = arr.filter((p) => p.$['android:name'] !== name);
}

/**
 * Add a permission-removal rule for Gradle manifest merge:
 * <uses-permission android:name="..." tools:node="remove" />
 */
function ensureRemovePermissionRule(manifest: RawManifest, name: string): void {
  const arr = (manifest.manifest['uses-permission'] ?? []) as ManifestEntry[];

  const hasRemoveRule = arr.some(
    (p) => p.$['android:name'] === name && p.$['tools:node'] === 'remove',
  );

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

const withWorkoutForegroundService: ConfigPlugin<void> = (config: ExpoConfig) => {
  // ── Step 1: AndroidManifest permissions + service declaration ──────────────
  config = withAndroidManifest(config, (mod) => {
    const manifest = mod.modResults as unknown as RawManifest;

    ensureToolsNamespace(manifest);

    ensurePermission(manifest, 'android.permission.FOREGROUND_SERVICE');
    ensurePermission(manifest, 'android.permission.FOREGROUND_SERVICE_DATA_SYNC');
    ensurePermission(manifest, 'android.permission.VIBRATE');

    // Keep this explicit remove rule in merged manifest because libraries can
    // re-add CAMERA during Gradle manifest merge.
    removePermission(manifest, 'android.permission.CAMERA');
    ensureRemovePermissionRule(manifest, 'android.permission.CAMERA');

    // Other permissions injected by libraries but not used by SetForge.
    removePermission(manifest, 'android.permission.RECORD_AUDIO');
    ensureRemovePermissionRule(manifest, 'android.permission.RECORD_AUDIO');

    // expo-notifications/expo-audio can inject FOREGROUND_SERVICE_MEDIA_PLAYBACK,
    // but SetForge only uses health and data sync types.
    removePermission(manifest, 'android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK');
    ensureRemovePermissionRule(manifest, 'android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK');

    // SYSTEM_ALERT_WINDOW is not used.
    removePermission(manifest, 'android.permission.SYSTEM_ALERT_WINDOW');
    ensureRemovePermissionRule(manifest, 'android.permission.SYSTEM_ALERT_WINDOW');

    const app = (manifest.manifest.application as ManifestEntry[] | undefined)?.[0] as
      | (ManifestEntry & { service?: ManifestEntry[] })
      | undefined;

    if (app) {
      const services: ManifestEntry[] = app.service ?? [];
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
  config = withDangerousMod(config, [
    'android',
    (mod) => {
      const javaDir = path.join(
        mod.modRequest.platformProjectRoot,
        'app/src/main/java/com/setforge/app',
      );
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
  config = withDangerousMod(config, [
    'android',
    (mod) => {
      const rawDir = path.join(
        mod.modRequest.platformProjectRoot,
        'app/src/main/res/raw',
      );
      fs.mkdirSync(rawDir, { recursive: true });

      const bellSrc = path.join(mod.modRequest.projectRoot, 'assets/sounds/bell.wav');
      if (fs.existsSync(bellSrc)) {
        fs.copyFileSync(bellSrc, path.join(rawDir, 'bell.wav'));
      } else {
        console.warn('[withWorkoutForegroundService] bell.wav not found at', bellSrc);
      }

      return mod;
    },
  ]);

  // ── Step 4: Patch MainApplication.kt to register WorkoutServicePackage ─────
  config = withDangerousMod(config, [
    'android',
    (mod) => {
      const mainAppPath = path.join(
        mod.modRequest.platformProjectRoot,
        'app/src/main/java/com/setforge/app/MainApplication.kt',
      );

      if (!fs.existsSync(mainAppPath)) return mod;

      let src = fs.readFileSync(mainAppPath, 'utf-8');

      // Guard: skip if already patched (idempotent)
      if (src.includes('WorkoutServicePackage')) return mod;

      // Expo generates: packageList = PackageList(this).packages
      // We need the .apply { } block to register our custom module.
      src = src.replace(
        'PackageList(this).packages',
        [
          'PackageList(this).packages.apply {',
          '          add(WorkoutServicePackage())',
          '        }',
        ].join('\n'),
      );

      fs.writeFileSync(mainAppPath, src);
      return mod;
    },
  ]);

  return config;
};

export default withWorkoutForegroundService;
