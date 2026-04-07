export type ForceEventType =
  | 'begin'
  | 'move'
  | 'end'
  | 'cancel'
  | 'unsupported';

export type NativeForceSample = {
  sessionId: string;
  eventType: ForceEventType;
  sequence: number;
  tMillis: number;
  unixMillis: number;
  force: number;
  maxForce: number;
  normalizedForce: number;
  supported: boolean;
};

export type SessionSample = NativeForceSample & {
  participantId: string;
  deviceModel: string;
  iosVersion: string;
};

export type SessionSummary = {
  sampleCount: number;
  avgIntervalMs: number;
  peakForce: number;
};
