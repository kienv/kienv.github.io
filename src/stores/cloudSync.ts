import { defineStore } from 'pinia';
import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  setDoc,
  type DocumentData,
  type QuerySnapshot,
  type Unsubscribe,
} from 'firebase/firestore';
import { ref } from 'vue';
import { STORAGE_KEYS } from '@/migrations/legacyStorage';
import {
  firebaseAuth,
  firebaseDb,
  isFirebaseConfigured,
  observeFirebaseAuth,
  signInWithGoogle,
  signOutFirebase,
} from '@/services/firebase';
import { getInitialSyncAction } from '@/services/cloudSyncPolicy';
import { useEmbedsStore } from '@/stores/embeds';
import { useGoalStore } from '@/stores/goal';
import { useNotesStore } from '@/stores/notes';
import { useQuotesStore } from '@/stores/quotes';
import { useSearchStore } from '@/stores/search';
import { useSettingsStore } from '@/stores/settings';
import { useWeatherStore } from '@/stores/weather';

const SYNC_KEYS = [
  STORAGE_KEYS.settings,
  STORAGE_KEYS.goal,
  STORAGE_KEYS.notes,
  STORAGE_KEYS.embeds,
  STORAGE_KEYS.quotes,
  STORAGE_KEYS.weather,
  STORAGE_KEYS.search,
] as const;

type SyncKey = (typeof SYNC_KEYS)[number];
type SyncStatus =
  | 'unconfigured'
  | 'loading'
  | 'signed-out'
  | 'checking'
  | 'needs-choice'
  | 'syncing'
  | 'synced'
  | 'error';

interface SyncMetadata {
  userId: string | null;
  updatedAt: Partial<Record<SyncKey, number>>;
}

interface CloudRecord {
  raw: string;
  updatedAt: number;
}

interface CloudSyncDocument extends DocumentData {
  raw?: unknown;
  updatedAt?: unknown;
}

const META_KEY = 'onboard:v2:sync-meta';

function isSyncKey(key: string): key is SyncKey {
  return (SYNC_KEYS as readonly string[]).includes(key);
}

function readMetadata(): SyncMetadata {
  try {
    const raw = window.localStorage.getItem(META_KEY);
    if (!raw) return { userId: null, updatedAt: {} };
    const parsed = JSON.parse(raw) as Partial<SyncMetadata>;
    const updatedAt =
      parsed.updatedAt && typeof parsed.updatedAt === 'object' && !Array.isArray(parsed.updatedAt)
        ? parsed.updatedAt
        : {};
    return {
      userId: typeof parsed.userId === 'string' ? parsed.userId : null,
      updatedAt,
    };
  } catch {
    return { userId: null, updatedAt: {} };
  }
}

function writeMetadata(metadata: SyncMetadata) {
  window.localStorage.setItem(META_KEY, JSON.stringify(metadata));
}

function collectionForUser(userId: string) {
  if (!firebaseDb) throw new Error('Firebase is not configured.');
  return collection(firebaseDb, 'users', userId, 'syncData');
}

function reloadStore(key: SyncKey) {
  switch (key) {
    case STORAGE_KEYS.settings:
      useSettingsStore().reloadFromStorage();
      break;
    case STORAGE_KEYS.goal:
      useGoalStore().reloadFromStorage();
      break;
    case STORAGE_KEYS.notes:
      useNotesStore().reloadFromStorage();
      break;
    case STORAGE_KEYS.embeds:
      useEmbedsStore().reloadFromStorage();
      break;
    case STORAGE_KEYS.quotes:
      useQuotesStore().reloadFromStorage();
      break;
    case STORAGE_KEYS.weather:
      useWeatherStore().reloadFromStorage();
      break;
    case STORAGE_KEYS.search:
      useSearchStore().reloadFromStorage();
      break;
  }
}

function snapshotRecords(snapshot: QuerySnapshot<DocumentData>): Map<SyncKey, CloudRecord> {
  const records = new Map<SyncKey, CloudRecord>();
  for (const entry of snapshot.docs) {
    if (!isSyncKey(entry.id)) continue;
    const data = entry.data() as CloudSyncDocument;
    if (typeof data.raw !== 'string' || typeof data.updatedAt !== 'number') continue;
    records.set(entry.id, { raw: data.raw, updatedAt: data.updatedAt });
  }
  return records;
}

function localRecords(): Map<SyncKey, string> {
  const records = new Map<SyncKey, string>();
  for (const key of SYNC_KEYS) {
    const raw = window.localStorage.getItem(key);
    if (raw !== null) records.set(key, raw);
  }
  return records;
}

export const useCloudSyncStore = defineStore('cloudSync', () => {
  const user = ref<User | null>(null);
  const status = ref<SyncStatus>(isFirebaseConfigured ? 'loading' : 'unconfigured');
  const errorMessage = ref('');
  const metadata = ref<SyncMetadata>(readMetadata());

  let unsubscribeAuth: Unsubscribe | null = null;
  let unsubscribeCloud: Unsubscribe | null = null;
  let storageListenerInstalled = false;
  const suppressStorageEvents = new Set<SyncKey>();

  function setError(error: unknown) {
    errorMessage.value = error instanceof Error ? error.message : 'Cloud sync failed.';
    status.value = 'error';
  }

  function updateMetadata() {
    writeMetadata(metadata.value);
  }

  async function saveRecord(userId: string, key: SyncKey, raw: string, updatedAt = Date.now()) {
    if (new TextEncoder().encode(raw).byteLength > 900_000) {
      throw new Error(`“${key}” is too large to sync safely.`);
    }
    if (!firebaseDb) throw new Error('Firebase is not configured.');
    await setDoc(doc(firebaseDb, 'users', userId, 'syncData', key), { raw, updatedAt });
    metadata.value.updatedAt[key] = updatedAt;
    metadata.value.userId = userId;
    updateMetadata();
  }

  async function uploadLocalData(userId: string, replaceCloud: boolean) {
    if (!firebaseDb) throw new Error('Firebase is not configured.');
    status.value = 'syncing';
    const local = localRecords();
    if (replaceCloud) {
      const current = await getDocs(collectionForUser(userId));
      await Promise.all(current.docs.map((entry) => deleteDoc(entry.ref)));
    }
    await Promise.all([...local].map(([key, raw]) => saveRecord(userId, key, raw)));
    metadata.value.userId = userId;
    updateMetadata();
    activateRealtimeSync(userId);
  }

  function applyCloudRecords(userId: string, records: Map<SyncKey, CloudRecord>) {
    status.value = 'syncing';
    const local = localRecords();
    if (local.size > 0) {
      const backup: Record<string, string> = {};
      for (const [key, raw] of local) backup[key] = raw;
      window.localStorage.setItem(`onboard:v2:pre-cloud-backup:${userId}`, JSON.stringify(backup));
    }

    for (const [key, record] of records) {
      suppressStorageEvents.add(key);
      window.localStorage.setItem(key, record.raw);
      metadata.value.updatedAt[key] = record.updatedAt;
      reloadStore(key);
      suppressStorageEvents.delete(key);
    }
    metadata.value.userId = userId;
    updateMetadata();

    const cloudKeys = new Set(records.keys());
    const localOnly = [...local].filter(([key]) => !cloudKeys.has(key));
    if (localOnly.length > 0) {
      void Promise.all(localOnly.map(([key, raw]) => saveRecord(userId, key, raw))).catch(setError);
    }
    activateRealtimeSync(userId);
  }

  function activateRealtimeSync(userId: string) {
    unsubscribeCloud?.();
    if (!firebaseDb) return;
    status.value = 'synced';
    unsubscribeCloud = onSnapshot(
      collectionForUser(userId),
      (snapshot) => {
        const records = snapshotRecords(snapshot);
        for (const [key, record] of records) {
          const knownUpdatedAt = metadata.value.updatedAt[key] ?? 0;
          const localRaw = window.localStorage.getItem(key);
          if (
            record.updatedAt < knownUpdatedAt ||
            (record.updatedAt === knownUpdatedAt && record.raw === localRaw)
          ) {
            continue;
          }
          suppressStorageEvents.add(key);
          window.localStorage.setItem(key, record.raw);
          metadata.value.updatedAt[key] = record.updatedAt;
          reloadStore(key);
          suppressStorageEvents.delete(key);
        }
        metadata.value.userId = userId;
        updateMetadata();
        status.value = 'synced';
      },
      setError,
    );
  }

  async function prepareSync(authUser: User) {
    if (!firebaseDb) return;
    unsubscribeCloud?.();
    status.value = 'checking';
    errorMessage.value = '';
    try {
      const snapshot = await getDocs(collectionForUser(authUser.uid));
      const cloud = snapshotRecords(snapshot);
      const local = localRecords();
      const sameAccount = metadata.value.userId === authUser.uid;
      const action = getInitialSyncAction(local.size, cloud.size, sameAccount);

      if (action === 'choose') {
        status.value = 'needs-choice';
        return;
      }

      if (action === 'reconcile') {
        const toUpload: Array<[SyncKey, string]> = [];
        for (const key of SYNC_KEYS) {
          const localRaw = local.get(key);
          const remote = cloud.get(key);
          const localUpdatedAt = metadata.value.updatedAt[key] ?? 0;
          if (remote && remote.updatedAt > localUpdatedAt) {
            suppressStorageEvents.add(key);
            window.localStorage.setItem(key, remote.raw);
            metadata.value.updatedAt[key] = remote.updatedAt;
            reloadStore(key);
            suppressStorageEvents.delete(key);
          } else if (
            localRaw !== undefined &&
            (!remote || localUpdatedAt > remote.updatedAt || localRaw !== remote.raw)
          ) {
            toUpload.push([key, localRaw]);
          } else if (!localRaw && remote) {
            suppressStorageEvents.add(key);
            window.localStorage.setItem(key, remote.raw);
            metadata.value.updatedAt[key] = remote.updatedAt;
            reloadStore(key);
            suppressStorageEvents.delete(key);
          }
        }
        metadata.value.userId = authUser.uid;
        updateMetadata();
        await Promise.all(toUpload.map(([key, raw]) => saveRecord(authUser.uid, key, raw)));
        activateRealtimeSync(authUser.uid);
        return;
      }

      if (action === 'upload') {
        await uploadLocalData(authUser.uid, false);
      } else {
        applyCloudRecords(authUser.uid, cloud);
      }
    } catch (error) {
      setError(error);
    }
  }

  async function chooseDeviceData() {
    if (!user.value) return;
    try {
      await uploadLocalData(user.value.uid, true);
    } catch (error) {
      setError(error);
    }
  }

  async function chooseCloudData() {
    if (!user.value || !firebaseDb) return;
    try {
      const snapshot = await getDocs(collectionForUser(user.value.uid));
      applyCloudRecords(user.value.uid, snapshotRecords(snapshot));
    } catch (error) {
      setError(error);
    }
  }

  async function signIn() {
    if (!firebaseAuth) {
      errorMessage.value = 'Add Firebase settings to .env.local before signing in.';
      return;
    }
    errorMessage.value = '';
    try {
      await signInWithGoogle(firebaseAuth);
    } catch (error) {
      setError(error);
    }
  }

  async function signOut() {
    if (!firebaseAuth) return;
    try {
      await signOutFirebase(firebaseAuth);
    } catch (error) {
      setError(error);
    }
  }

  function onStorageChange(event: Event) {
    const detail = (event as CustomEvent<{ key?: string; raw?: string }>).detail;
    if (!detail || typeof detail.key !== 'string' || typeof detail.raw !== 'string') return;
    if (!isSyncKey(detail.key) || suppressStorageEvents.has(detail.key)) return;
    metadata.value.updatedAt[detail.key] = Date.now();
    updateMetadata();
    if (user.value && status.value === 'synced') {
      void saveRecord(user.value.uid, detail.key, detail.raw).catch(setError);
    }
  }

  if (typeof window !== 'undefined' && !storageListenerInstalled) {
    window.addEventListener('onboard:storage-change', onStorageChange);
    storageListenerInstalled = true;
  }

  if (firebaseAuth && !unsubscribeAuth) {
    unsubscribeAuth = observeFirebaseAuth(firebaseAuth, (authUser) => {
      user.value = authUser;
      if (authUser) {
        void prepareSync(authUser);
      } else {
        unsubscribeCloud?.();
        unsubscribeCloud = null;
        status.value = 'signed-out';
      }
    });
  }

  return {
    user,
    status,
    errorMessage,
    isConfigured: isFirebaseConfigured,
    signIn,
    signOut,
    chooseDeviceData,
    chooseCloudData,
  };
});
