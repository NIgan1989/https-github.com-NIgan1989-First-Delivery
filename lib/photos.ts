import { supabase } from '../services/supabase';

const MAX_SIDE = 1600;

const loadImage = (src: string) => new Promise<HTMLImageElement>((resolve, reject) => {
  const img = new Image();
  img.onload = () => resolve(img);
  img.onerror = reject;
  img.src = src;
});

/** Resize to at most 1600px and re-encode as WebP (falls back to JPEG). Typical photo: 3–6 MB → 150–300 KB. */
export const compressImage = async (src: File | string): Promise<Blob> => {
  const url = typeof src === 'string' ? src : URL.createObjectURL(src);
  try {
    const img = await loadImage(url);
    const k = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.naturalWidth * k);
    canvas.height = Math.round(img.naturalHeight * k);
    canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
    const toBlob = (type: string) => new Promise<Blob | null>(r => canvas.toBlob(r, type, 0.82));
    return (await toBlob('image/webp')) || (await toBlob('image/jpeg'))!;
  } finally {
    if (typeof src !== 'string') URL.revokeObjectURL(url);
  }
};

/** Uploads one photo to the public "equipment" bucket and returns its public URL */
export const uploadEquipmentPhoto = async (src: File | string): Promise<string> => {
  const blob = await compressImage(src);
  const ext = blob.type === 'image/webp' ? 'webp' : 'jpg';
  const path = `${new Date().toISOString().slice(0, 7)}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from('equipment').upload(path, blob, { contentType: blob.type, cacheControl: '31536000' });
  if (error) throw error;
  return supabase.storage.from('equipment').getPublicUrl(path).data.publicUrl;
};

/** Photos still embedded in the database as text (data:…) */
export const isInlinePhoto = (url?: string) => !!url && url.startsWith('data:');

/** Upload any inline photos and return the list with public URLs */
export const ensureUploaded = async (photos: string[]) => {
  const out: string[] = [];
  for (const p of photos) out.push(isInlinePhoto(p) ? await uploadEquipmentPhoto(p) : p);
  return out;
};
