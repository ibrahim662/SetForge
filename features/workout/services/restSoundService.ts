/**
 * restSoundService.ts
 *
 * Plays the rest-complete bell sound via expo-audio.
 * iOS only: playsInSilentMode: true so the user hears it regardless of the ring switch.
 *
 * Android: this module is a no-op. Sound is delivered through the native
 * 'rest-complete-v2' notification channel so it works in all app states
 * (foreground, background, killed) without any JS audio playback.
 */

import { Platform } from 'react-native';
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';

let _audioModeSet = false;

async function ensureAudioMode(): Promise<void> {
  if (_audioModeSet) return;
  await setAudioModeAsync({
    playsInSilentMode: true,      // play over silent switch — gym requirement
    interruptionMode: 'mixWithOthers',
  });
  _audioModeSet = true;
}

/**
 * Play the boxing bell sound once.
 * Fire-and-forget — errors are swallowed so the caller is never interrupted.
 */
export async function playRestCompleteBell(): Promise<void> {
  // Android delivers the bell through the notification channel — no JS audio needed.
  if (Platform.OS === 'android') return;
  try {
    await ensureAudioMode();
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const player = createAudioPlayer(require('@/assets/sounds/bell.wav'));
    player.play();
    player.addListener('playbackStatusUpdate', (status) => {
      if (status.didJustFinish) {
        player.remove();
      }
    });
  } catch {
    /* sound is best-effort — never block the timer flow */
  }
}
