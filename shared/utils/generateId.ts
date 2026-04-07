/**
 * RFC 4122 v4 UUID generator that works in Hermes / React Native without
 * requiring `crypto.getRandomValues()`. Uses `Math.random()` — sufficient
 * for generating stable local entity IDs in a workout tracker, where
 * cryptographic randomness is not a requirement.
 */
export function generateId(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}
