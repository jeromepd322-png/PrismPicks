import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  initializeFirestore,
  limit,
  onSnapshot,
  orderBy,
  persistentLocalCache,
  persistentMultipleTabManager,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import {
  MediaStatsRecord,
  MediaType,
  MoodType,
  UserProfileRecord,
} from './types/media';

const app = initializeApp(firebaseConfig);

export const db = initializeFirestore(
  app,
  {
    localCache: persistentLocalCache({
      tabManager: persistentMultipleTabManager(),
    }),
  },
  firebaseConfig.firestoreDatabaseId
);

export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
testConnection();

export async function signInWithGoogle(): Promise<User | null> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

const VALID_MOODS = new Set<MoodType>([
  'Focused',
  'Uplifted',
  'Melancholic',
  'Adventurous',
  'Cozy',
  'Curious',
]);

function sanitizeDisplayName(name: string | null | undefined): string {
  const trimmed = (name ?? 'Explorer').trim();
  return trimmed.length > 0 ? trimmed.slice(0, 80) : 'Explorer';
}

function sanitizeArray(items: string[], maxLen: number): string[] {
  return Array.from(
    new Set(
      items
        .map((v) => v.trim().slice(0, 64))
        .filter((v) => v.length > 0)
    )
  ).slice(0, maxLen);
}

export async function ensureUserProfile(
  user: User,
  defaults: {
    favoriteGenres: string[];
    savedItemIds: string[];
    watchedItemIds: string[];
    preferredMood: MoodType;
  }
): Promise<UserProfileRecord> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      const watchedList = Array.isArray(data.watchedItemIds)
        ? data.watchedItemIds.filter((x): x is string => typeof x === 'string').slice(0, 100)
        : sanitizeArray(defaults.watchedItemIds, 100);

      if (!Array.isArray(data.watchedItemIds)) {
        await updateDoc(ref, {
          watchedItemIds: watchedList,
          updatedAt: serverTimestamp(),
        });
      }

      return {
        uid: user.uid,
        displayName: sanitizeDisplayName(
          typeof data.displayName === 'string' ? data.displayName : user.displayName
        ),
        favoriteGenres: Array.isArray(data.favoriteGenres)
          ? data.favoriteGenres.filter((x): x is string => typeof x === 'string').slice(0, 15)
          : [],
        savedItemIds: Array.isArray(data.savedItemIds)
          ? data.savedItemIds.filter((x): x is string => typeof x === 'string').slice(0, 50)
          : [],
        watchedItemIds: watchedList,
        preferredMood: VALID_MOODS.has(data.preferredMood as MoodType)
          ? (data.preferredMood as MoodType)
          : 'Focused',
      };
    }

    const payload: UserProfileRecord = {
      uid: user.uid,
      displayName: sanitizeDisplayName(user.displayName),
      favoriteGenres: sanitizeArray(defaults.favoriteGenres, 15),
      savedItemIds: sanitizeArray(defaults.savedItemIds, 50),
      watchedItemIds: sanitizeArray(defaults.watchedItemIds, 100),
      preferredMood: VALID_MOODS.has(defaults.preferredMood)
        ? defaults.preferredMood
        : 'Focused',
    };

    await setDoc(ref, {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return payload;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserPreferences(
  uid: string,
  patch: Partial<
    Pick<
      UserProfileRecord,
      'favoriteGenres' | 'savedItemIds' | 'watchedItemIds' | 'preferredMood'
    >
  >
): Promise<void> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  const updateBody: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (patch.favoriteGenres !== undefined) {
    updateBody.favoriteGenres = sanitizeArray(patch.favoriteGenres, 15);
  }
  if (patch.savedItemIds !== undefined) {
    updateBody.savedItemIds = sanitizeArray(patch.savedItemIds, 50);
  }
  if (patch.watchedItemIds !== undefined) {
    updateBody.watchedItemIds = sanitizeArray(patch.watchedItemIds, 100);
  }
  if (patch.preferredMood !== undefined) {
    updateBody.preferredMood = VALID_MOODS.has(patch.preferredMood)
      ? patch.preferredMood
      : 'Focused';
  }

  try {
    await updateDoc(ref, updateBody);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function submitAtomicRating(params: {
  uid: string;
  itemId: string;
  mediaType: MediaType;
  score: number;
  moodTag: MoodType;
}): Promise<void> {
  const { uid, itemId, mediaType, score, moodTag } = params;
  const clampedScore = Math.min(5, Math.max(1, Math.round(score)));
  const safeMood = VALID_MOODS.has(moodTag) ? moodTag : 'Focused';
  const ratingId = `${uid}_${itemId}`;
  const ratingRef = doc(db, 'ratings', ratingId);
  const statsRef = doc(db, 'mediaStats', itemId);

  try {
    await runTransaction(db, async (tx) => {
      const [ratingSnap, statsSnap] = await Promise.all([
        tx.get(ratingRef),
        tx.get(statsRef),
      ]);

      const previousScore = ratingSnap.exists()
        ? Number(ratingSnap.data().score ?? 0)
        : 0;

      if (ratingSnap.exists()) {
        tx.update(ratingRef, {
          score: clampedScore,
          moodTag: safeMood,
          updatedAt: serverTimestamp(),
        });
      } else {
        tx.set(ratingRef, {
          userId: uid,
          itemId,
          mediaType,
          score: clampedScore,
          moodTag: safeMood,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      if (statsSnap.exists()) {
        const currentSum = Number(statsSnap.data().ratingSum ?? 0);
        const currentCount = Number(statsSnap.data().ratingCount ?? 0);
        const nextCount = ratingSnap.exists() ? currentCount : currentCount + 1;
        const nextSum = ratingSnap.exists()
          ? currentSum - previousScore + clampedScore
          : currentSum + clampedScore;

        tx.update(statsRef, {
          ratingSum: nextSum,
          ratingCount: nextCount,
          lastMoodTag: safeMood,
          updatedAt: serverTimestamp(),
        });
      } else {
        tx.set(statsRef, {
          itemId,
          ratingSum: clampedScore,
          ratingCount: 1,
          lastMoodTag: safeMood,
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `ratings/${ratingId}`);
  }
}

export function subscribeToMediaStats(
  onData: (stats: Record<string, MediaStatsRecord>) => void,
  onError: (err: Error) => void
) {
  const path = 'mediaStats';
  const q = query(
    collection(db, path),
    where('ratingCount', '>=', 0),
    limit(50)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const next: Record<string, MediaStatsRecord> = {};
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        next[docSnap.id] = {
          itemId: String(d.itemId ?? docSnap.id),
          ratingSum: Number(d.ratingSum ?? 0),
          ratingCount: Number(d.ratingCount ?? 0),
          lastMoodTag: VALID_MOODS.has(d.lastMoodTag as MoodType)
            ? (d.lastMoodTag as MoodType)
            : 'Focused',
        };
      });
      onData(next);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribeToUserRatings(
  uid: string,
  onData: (ratings: Record<string, number>) => void,
  onError: (err: Error) => void
) {
  const path = 'ratings';
  const q = query(collection(db, path), where('userId', '==', uid), limit(50));
  return onSnapshot(
    q,
    (snapshot) => {
      const next: Record<string, number> = {};
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        if (typeof d.itemId === 'string' && typeof d.score === 'number') {
          next[d.itemId] = d.score;
        }
      });
      onData(next);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function addMediaComment(params: {
  uid: string;
  authorName: string;
  itemId: string;
  mediaType: MediaType;
  text: string;
  rating: number;
}): Promise<void> {
  const path = 'comments';
  const cleanText = params.text.trim().slice(0, 500);
  if (!cleanText) return;
  const clampedRating = Math.min(5, Math.max(1, Math.round(params.rating)));

  try {
    await addDoc(collection(db, path), {
      userId: params.uid,
      authorName: sanitizeDisplayName(params.authorName),
      itemId: params.itemId,
      mediaType: params.mediaType,
      text: cleanText,
      rating: clampedRating,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteMediaComment(commentId: string): Promise<void> {
  const path = `comments/${commentId}`;
  try {
    await deleteDoc(doc(db, 'comments', commentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeToItemComments(
  itemId: string,
  onData: (
    comments: {
      id: string;
      userId: string;
      authorName: string;
      itemId: string;
      mediaType: MediaType;
      text: string;
      rating: number;
      createdAtMs: number;
    }[]
  ) => void,
  onError: (err: Error) => void
) {
  const path = 'comments';
  const q = query(
    collection(db, path),
    where('itemId', '==', itemId),
    orderBy('createdAt', 'desc'),
    limit(25)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        const ts = d.createdAt as { toMillis?: () => number } | undefined;
        return {
          id: docSnap.id,
          userId: String(d.userId ?? ''),
          authorName: String(d.authorName ?? 'Explorer'),
          itemId: String(d.itemId ?? itemId),
          mediaType: (d.mediaType as MediaType) ?? 'movie',
          text: String(d.text ?? ''),
          rating: Number(d.rating ?? 5),
          createdAtMs: ts?.toMillis ? ts.toMillis() : Date.now(),
        };
      });
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

