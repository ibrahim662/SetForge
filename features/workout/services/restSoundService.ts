/**
 * restSoundService.ts
 *
 * Plays the rest-complete bell sound via expo-audio.
 * playsInSilentMode: true so the user hears it regardless of silent mode.
 *
 * On Android, this is used for in-app (foreground) completion playback.
 * Background completion audio remains handled by the native notification channel.
 */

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
