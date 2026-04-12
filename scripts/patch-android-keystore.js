#!/usr/bin/env node
/**
 * scripts/patch-android-keystore.js
 *
 * Re-applies release keystore signing config to android/app/build.gradle.
 * Run this once after every `npx expo prebuild --clean`.
 *
 * Usage:
 *   node scripts/patch-android-keystore.js
 *   -- or via package.json script --
 *   npm run patch:android
 *
 * What it does:
 *   1. Creates android/keystore.properties with placeholders if it doesn't exist
 *   2. Patches android/app/build.gradle to:
 *      - Load keystore.properties conditionally
 *      - Add signingConfigs.release block
 *      - Use release signing in release buildType (falls back to debug if props missing)
 *
 * Idempotent: safe to run multiple times.
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const BUILD_GRADLE = path.join(ROOT, 'android/app/build.gradle');
const KEYSTORE_PROPS = path.join(ROOT, 'android/keystore.properties');

// ── Helpers ───────────────────────────────────────────────────────────────────

function log(msg) {
  console.log('\x1b[32m✓\x1b[0m', msg);
}

function warn(msg) {
  console.warn('\x1b[33m⚠\x1b[0m', msg);
}

function fail(msg) {
  console.error('\x1b[31m✗\x1b[0m', msg);
  process.exit(1);
}

// ── Step 1: keystore.properties ───────────────────────────────────────────────

if (!fs.existsSync(KEYSTORE_PROPS)) {
  fs.writeFileSync(
    KEYSTORE_PROPS,
    [
      'storeFile=your-release-key.jks',
      'storePassword=REPLACE_ME',
      'keyAlias=REPLACE_ME',
      'keyPassword=REPLACE_ME',
    ].join('\n') + '\n',
  );
  warn('Created android/keystore.properties — fill in your credentials before building release');
} else {
  log('android/keystore.properties already exists');
}

// ── Step 2: build.gradle ──────────────────────────────────────────────────────

if (!fs.existsSync(BUILD_GRADLE)) {
  fail(`android/app/build.gradle not found. Run 'npx expo prebuild' first.`);
}

let gradle = fs.readFileSync(BUILD_GRADLE, 'utf8');

// Guard: skip if already patched (idempotent)
if (gradle.includes('keystorePropertiesFile')) {
  log('android/app/build.gradle already patched');
  process.exit(0);
}

// ── 2a. Insert keystore loading block before `def projectRoot` ─────────────

const KEYSTORE_BLOCK = `def keystoreProperties = new Properties()
def keystorePropertiesFile = rootProject.file("keystore.properties")
def hasReleaseKeystore = keystorePropertiesFile.exists() &&
    !keystorePropertiesFile.text.contains('REPLACE_ME')
if (hasReleaseKeystore) {
    keystoreProperties.load(new FileInputStream(keystorePropertiesFile))
}

`;

if (!gradle.includes('def projectRoot')) {
  fail('Could not find `def projectRoot` in build.gradle. The file format may have changed.');
}

gradle = gradle.replace('def projectRoot = rootDir', KEYSTORE_BLOCK + 'def projectRoot = rootDir');

// ── 2b. Add signingConfigs.release after the debug block ──────────────────

const DEBUG_SIGNING_BLOCK = /(\s+debug \{\s+storeFile file\('debug\.keystore'\)\s+storePassword 'android'\s+keyAlias 'androiddebugkey'\s+keyPassword 'android'\s+\})/;

if (!DEBUG_SIGNING_BLOCK.test(gradle)) {
  fail('Could not find debug signingConfig block in build.gradle. The file format may have changed.');
}

gradle = gradle.replace(DEBUG_SIGNING_BLOCK, (match) => {
  return (
    match +
    `
        release {
            if (hasReleaseKeystore) {
                storeFile file(keystoreProperties['storeFile'])
                storePassword keystoreProperties['storePassword']
                keyAlias keystoreProperties['keyAlias']
                keyPassword keystoreProperties['keyPassword']
            }
        }`
  );
});

// ── 2c. Wire release buildType to the conditional signing config ──────────

const RELEASE_SIGNING_LINE = "signingConfig signingConfigs.debug\n            def enableShrinkResources";

if (!gradle.includes(RELEASE_SIGNING_LINE)) {
  // Alternative: try without 'def enableShrinkResources'
  if (gradle.includes('signingConfig signingConfigs.debug')) {
    gradle = gradle.replace(
      /signingConfig signingConfigs\.debug(\s+\/\/ Caution|\s+def enableShrinkResources)/,
      (match, after) => `signingConfig hasReleaseKeystore ? signingConfigs.release : signingConfigs.debug${after}`,
    );
  } else {
    fail('Could not find release buildType signingConfig line in build.gradle.');
  }
} else {
  gradle = gradle.replace(
    RELEASE_SIGNING_LINE,
    `signingConfig hasReleaseKeystore ? signingConfigs.release : signingConfigs.debug\n            def enableShrinkResources`,
  );
}

fs.writeFileSync(BUILD_GRADLE, gradle);
log('Patched android/app/build.gradle with keystore signing config');
log('Done. You can now run: cd android && ./gradlew bundleRelease');
