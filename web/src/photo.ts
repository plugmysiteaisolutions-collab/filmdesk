/** What people can pick. iPhone photos are included, because `readable` turns them into a JPG. */
export const MEDIA = 'image/png,image/jpeg,image/webp,image/heic,image/heif,.heic,.heif,video/mp4,video/quicktime,video/webm';

/** iPhones save photos as HEIC. Browsers that can open one hand us a JPG. The others get a way out. */
export async function readable(f: File): Promise<File> {
  if (!/hei[cf]$/i.test(f.type) && !/\.hei[cf]$/i.test(f.name)) return f;
  const url = URL.createObjectURL(f);
  try {
    const img = new Image(); img.src = url; await img.decode();
    const k = Math.min(1, 3840 / Math.max(img.naturalWidth, img.naturalHeight)), c = Object.assign(document.createElement('canvas'), { width: Math.round(img.naturalWidth * k), height: Math.round(img.naturalHeight * k) });
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
    const jpg = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/jpeg', 0.92)); if (!jpg) throw new Error('empty');
    return new File([jpg], f.name.replace(/\.hei[cf]$/i, '.jpg'), { type: 'image/jpeg' });
  } catch { throw new Error('This browser cannot open iPhone HEIC photos. Open this page in Safari, or save the photo as a JPG first.'); } finally { URL.revokeObjectURL(url); }
}
