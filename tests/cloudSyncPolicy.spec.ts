import { describe, expect, it } from 'vitest';
import { getInitialSyncAction } from '@/services/cloudSyncPolicy';

describe('cross-device sync initial choice', () => {
  it('asks before resolving data from an unlinked device and account', () => {
    expect(getInitialSyncAction(4, 3, false)).toBe('choose');
  });

  it('uploads local data for a new empty cloud account', () => {
    expect(getInitialSyncAction(4, 0, false)).toBe('upload');
  });

  it('restores cloud data on a device with no local data', () => {
    expect(getInitialSyncAction(0, 3, false)).toBe('restore');
  });

  it('reconciles an already-linked account without asking again', () => {
    expect(getInitialSyncAction(4, 3, true)).toBe('reconcile');
  });
});
