import { CountdownSnapshot } from '../types/game';

/**
 * Exact target timestamp: January 1, 2027 at 00:00:00 Asia/Bangkok (UTC+7).
 * Using ISO-8601 with explicit +07:00 offset makes it identical on every device
 * regardless of the device's local OS timezone setting.
 */
export const TARGET_NEW_YEAR_2027_MS = new Date('2027-01-01T00:00:00+07:00').getTime();

export class CountdownEngine {
  private networkClockOffsetMs = 0;
  private devPreviewTargetMs: number | null = null;
  private lastWas2027 = false;
  private initialized = false;

  /**
   * Optionally calibrate clock skew using an authoritative HTTP Date or Supabase server timestamp
   * so two devices with slightly drifted system clocks still trigger midnight together.
   */
  public async syncClockWithNetwork(): Promise<void> {
    try {
      const start = Date.now();
      const response = await fetch(window.location.origin, {
        method: 'HEAD',
        cache: 'no-store',
      });
      const end = Date.now();
      const dateHeader = response.headers.get('date');
      if (dateHeader) {
        const serverMs = new Date(dateHeader).getTime();
        if (!Number.isNaN(serverMs)) {
          const rttHalf = (end - start) / 2;
          const estimatedNow = serverMs + rttHalf;
          const drift = estimatedNow - end;
          // Only apply reasonable drift adjustments (< 10 minutes) in case local dev server header is accurate
          if (Math.abs(drift) < 10 * 60 * 1000) {
            this.networkClockOffsetMs = drift;
          }
        }
      }
    } catch {
      // Fallback gracefully to system UTC clock
    }
  }

  public getNowMs(): number {
    return Date.now() + this.networkClockOffsetMs;
  }

  /**
   * Developer-only test mode: sets a temporary preview target (e.g. 10 seconds from now)
   * WITHOUT altering TARGET_NEW_YEAR_2027_MS.
   */
  public startDeveloperPreview(secondsFromNow = 10): void {
    this.devPreviewTargetMs = this.getNowMs() + secondsFromNow * 1000;
    this.lastWas2027 = false;
    this.initialized = true;
  }

  public stopDeveloperPreview(): void {
    this.devPreviewTargetMs = null;
    const realRemaining = TARGET_NEW_YEAR_2027_MS - this.getNowMs();
    this.lastWas2027 = realRemaining <= 0;
    this.initialized = true;
  }

  public isDeveloperPreviewActive(): boolean {
    return this.devPreviewTargetMs !== null;
  }

  public getSnapshot(): CountdownSnapshot {
    const now = this.getNowMs();
    const target = this.devPreviewTargetMs ?? TARGET_NEW_YEAR_2027_MS;
    const diff = target - now;
    const isNewYear2027 = diff <= 0;

    let justTransitioned = false;
    if (!this.initialized) {
      this.initialized = true;
      this.lastWas2027 = isNewYear2027;
    } else if (isNewYear2027 && !this.lastWas2027) {
      justTransitioned = true;
      this.lastWas2027 = true;
    }

    const clamped = Math.max(0, diff);
    const totalSeconds = Math.floor(clamped / 1000);
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    return {
      days,
      hours,
      minutes,
      seconds,
      totalRemainingMs: clamped,
      isNewYear2027,
      justTransitioned,
      isDevTestMode: this.devPreviewTargetMs !== null,
    };
  }
}

export const countdownEngine = new CountdownEngine();
