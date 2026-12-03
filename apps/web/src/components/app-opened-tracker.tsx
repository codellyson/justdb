import { useEffect } from 'react';
import { track } from '@/lib/telemetry';

// Module-level guard so `app_opened` fires exactly once per launch, even
// under React StrictMode's double-invoked effects in dev.
let appOpenedSent = false;

/** Fires the once-per-launch `app_opened` event behind active-user counts.
 *  The opt-out lives in Settings → Privacy. */
export function AppOpenedTracker() {
  useEffect(() => {
    if (appOpenedSent) return;
    appOpenedSent = true;
    void track({ name: 'app_opened' });
  }, []);
  return null;
}
