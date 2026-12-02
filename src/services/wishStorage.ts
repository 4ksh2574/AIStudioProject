import { doc, getDoc, serverTimestamp, writeBatch } from 'firebase/firestore';
import {
  MAX_RECIPIENT_PHOTOS,
  WishPayload,
  generateWishId,
  isValidWishId,
  normalizeWishPayload,
} from '../core/wishCore';
import { OperationType, db, handleFirestoreError } from '../firebase';

export async function saveWishToFirestore(wish: WishPayload): Promise<string> {
  const normalized = normalizeWishPayload(wish as unknown as Record<string, unknown>);
  if (!normalized) {
    throw new Error('Cannot save invalid wish payload');
  }

  const wishId = generateWishId();
  const photos = (normalized.photos ?? []).slice(0, MAX_RECIPIENT_PHOTOS);
  const wishPath = `wishes/${wishId}`;

  const batch = writeBatch(db);
  batch.set(doc(db, 'wishes', wishId), {
    name: normalized.name,
    age: normalized.age,
    theme: normalized.theme,
    msg: normalized.msg,
    from: normalized.from,
    world: normalized.world,
    sound: normalized.sound,
    intensity: normalized.intensity,
    gift: normalized.gift,
    secret: normalized.secret,
    games: normalized.games,
    photoCount: photos.length,
    createdAt: serverTimestamp(),
  });

  photos.forEach((src, index) => {
    batch.set(doc(db, 'wishes', wishId, 'photos', String(index)), {
      index,
      src,
      createdAt: serverTimestamp(),
    });
  });

  try {
    await batch.commit();
    return wishId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, wishPath);
  }
}

export async function loadWishFromFirestore(wishId: string): Promise<WishPayload | null> {
  if (!isValidWishId(wishId)) return null;

  const wishPath = `wishes/${wishId}`;
  let wishSnap;
  try {
    wishSnap = await getDoc(doc(db, 'wishes', wishId));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, wishPath);
  }

  if (!wishSnap.exists()) return null;

  const data = wishSnap.data();
  const rawPhotoCount = typeof data.photoCount === 'number' ? Math.floor(data.photoCount) : 0;
  const photoCount = Math.max(0, Math.min(MAX_RECIPIENT_PHOTOS, rawPhotoCount));

  let photos: string[] = [];
  if (photoCount > 0) {
    const photoPromises = Array.from({ length: photoCount }, async (_, idx) => {
      const photoPath = `wishes/${wishId}/photos/${idx}`;
      try {
        const photoSnap = await getDoc(doc(db, 'wishes', wishId, 'photos', String(idx)));
        if (!photoSnap.exists()) return null;
        const pData = photoSnap.data();
        return typeof pData.src === 'string' ? pData.src : null;
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, photoPath);
      }
    });

    const loaded = await Promise.all(photoPromises);
    photos = loaded.filter((src): src is string => Boolean(src));
  }

  return normalizeWishPayload({
    ...data,
    ...(photos.length > 0 ? { photos } : {}),
  });
}
