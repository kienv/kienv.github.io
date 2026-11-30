export type InitialSyncAction = 'choose' | 'upload' | 'restore' | 'reconcile';

export function getInitialSyncAction(
  localCount: number,
  cloudCount: number,
  sameAccount: boolean,
): InitialSyncAction {
  if (!sameAccount && localCount > 0 && cloudCount > 0) return 'choose';
  if (cloudCount === 0) return 'upload';
  if (localCount === 0) return 'restore';
  return 'reconcile';
}
