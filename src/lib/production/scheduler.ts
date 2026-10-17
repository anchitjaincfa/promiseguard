export interface ScheduledScan {
  organizationId: string;
  connectorId: string;
  cursor: string | null;
  notBefore: string;
}

export interface ScanLease extends ScheduledScan {
  leaseId: string;
  leasedUntil: string;
  attempt: number;
}

export interface ScanResult {
  nextCursor: string | null;
  observedEvents: number;
  completedAt: string;
}

export interface PromiseScanScheduler {
  enqueue(scan: ScheduledScan): Promise<void>;
  lease(options: {
    workerId: string;
    leaseSeconds: number;
    limit: number;
  }): Promise<readonly ScanLease[]>;
  complete(leaseId: string, result: ScanResult): Promise<void>;
  retry(leaseId: string, options: {
    notBefore: string;
    reason: string;
  }): Promise<void>;
}

export interface Clock {
  now(): Date;
}

export class SystemClock implements Clock {
  now(): Date {
    return new Date();
  }
}
