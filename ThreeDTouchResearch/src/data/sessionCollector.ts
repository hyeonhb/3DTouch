import type {NativeForceSample, SessionSummary} from '../types/force';

export class SessionCollector {
  private sessionId: string | null = null;
  private samples: NativeForceSample[] = [];

  startSession(sessionId: string) {
    this.sessionId = sessionId;
    this.samples = [];
  }

  addSample(sample: NativeForceSample) {
    if (!this.sessionId || sample.sessionId !== this.sessionId) {
      return;
    }
    this.samples.push(sample);
  }

  getSessionId() {
    return this.sessionId;
  }

  getSamples() {
    return [...this.samples];
  }

  summarize(): SessionSummary {
    if (this.samples.length === 0) {
      return {sampleCount: 0, avgIntervalMs: 0, peakForce: 0};
    }

    let intervalSum = 0;
    let intervalCount = 0;
    let peakForce = 0;

    for (let i = 0; i < this.samples.length; i += 1) {
      const current = this.samples[i];
      peakForce = Math.max(peakForce, current.force);
      if (i > 0) {
        const delta = current.tMillis - this.samples[i - 1].tMillis;
        if (delta >= 0) {
          intervalSum += delta;
          intervalCount += 1;
        }
      }
    }

    return {
      sampleCount: this.samples.length,
      avgIntervalMs: intervalCount > 0 ? intervalSum / intervalCount : 0,
      peakForce,
    };
  }

  endSession() {
    const ended = {
      sessionId: this.sessionId,
      samples: [...this.samples],
      summary: this.summarize(),
    };
    this.sessionId = null;
    this.samples = [];
    return ended;
  }
}
