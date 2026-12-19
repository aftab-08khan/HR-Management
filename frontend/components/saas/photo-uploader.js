'use client';
import { tw, twElement } from '@/lib/tailwind';

import { usePreferences } from "@/components/saas/preferences";
import { useRef, useState } from 'react';
import { Camera, Upload, LoaderCircle } from 'lucide-react';
async function demoPhoto(file) {
  const bitmap = await createImageBitmap(file);
  try {
    if (bitmap.width * bitmap.height > 32 * 1024 * 1024) throw Error('Choose an image smaller than 32 megapixels.');
    const size = Math.min(bitmap.width, bitmap.height);
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const context = canvas.getContext('2d');
    if (!context) throw Error('This image could not be prepared. Please try another photo.');
    context.drawImage(bitmap, (bitmap.width - size) / 2, (bitmap.height - size) / 2, size, size, 0, 0, 256, 256);
    return canvas.toDataURL('image/webp', .85);
  } finally {
    bitmap.close();
  }
}
export function PhotoUploader({
  employee,
  isDemo,
  onUploaded,
  onError,
  compact = false
}) {
  const {
    t
  } = usePreferences();
  const input = useRef(null);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const [loadedPhoto, setLoadedPhoto] = useState({identity: '', url: ''});
  const [failedPhoto, setFailedPhoto] = useState('');
  const identity = employee.id || employee.email || employee.name;
  const displayedPhoto = employee.photoUrl && loadedPhoto.identity === identity ? loadedPhoto.url : '';
  const photoKey = `${identity}:${employee.photoUrl || ''}`;
  const previewLoading = !!employee.photoUrl && employee.photoUrl !== displayedPhoto && failedPhoto !== photoKey;
  async function upload(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setError('');
    if (file.type && !file.type.toLowerCase().startsWith('image/')) {
      setError('Choose a supported image file.');
      event.target.value = '';
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      setError('Choose an image smaller than 20 MB.');
      event.target.value = '';
      return;
    }
    setBusy(true);
    try {
      let photoUrl;
      if (isDemo) photoUrl = await demoPhoto(file);else {
        const form = new FormData();
        form.append('file', file);
        form.append('employeeId', employee.id);
        const response = await fetch('/api/uploads', {
          method: 'POST',
          body: form
        });
        const result = await response.json();
        if (!response.ok) throw Error(result.error || 'Photo upload failed');
        photoUrl = result.photoUrl || result.url;
      }
      await onUploaded(photoUrl);
      event.target.value = '';
    } catch (e) {
      const message = e.message || 'Unable to upload this image. Please try another photo.';
      setError(message);
      onError?.(message);
    } finally {
      setBusy(false);
    }
  }
  return <div className={twElement("div", `photo-uploader ${compact ? 'compact' : ''}`)} aria-busy={busy || (!compact && previewLoading)}><input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif,image/gif,image/tiff" aria-label={`Upload photo for ${employee.name}`} onChange={upload} disabled={busy} className={twElement("input", "photo-file-input")} />{!compact && <span className={twElement("span", "photo-preview")}>{displayedPhoto ? <img src={displayedPhoto} alt={`${employee.name}'s profile photo`} /> : busy || previewLoading ? <span className={twElement("span", "photo-preview-shimmer saas-shimmer")} aria-hidden="true"/> : <Camera size={25} />}{previewLoading && <img key={photoKey} className={twElement("img", "photo-preview-incoming")} src={employee.photoUrl} alt="" aria-hidden="true" onLoad={() => setLoadedPhoto({identity, url: employee.photoUrl})} onError={() => setFailedPhoto(photoKey)}/>}{displayedPhoto && (busy || previewLoading) && <span className={twElement("span", "photo-preview-progress saas-shimmer")} aria-hidden="true"/>}</span>}<div className={twElement("div", "photo-upload-copy")}><button type="button" className={twElement("button", "btn btn-outline btn-sm")} onClick={() => input.current?.click()} disabled={busy}>{busy ? <LoaderCircle size={14} className={tw("photo-upload-spinner")} /> : <Upload size={14} />} {t(busy ? 'Optimizing & uploading…' : employee.photoUrl ? 'Change photo' : 'Upload photo')}</button>{busy && <span className={twElement("span", "photo-upload-progress saas-shimmer")} aria-hidden="true"/>}<p className={twElement("p")}>{t("Images are optimized to WebP \xB7 up to 20 MB")}</p>{!compact && <small>{t(isDemo ? 'Saved in this demo browser.' : 'Saved immediately to this employee profile.')}</small>}</div>{(busy || (!compact && previewLoading)) && <span className={twElement("span", "saas-visually-hidden")} role="status">{t(busy ? 'Optimizing & uploading…' : 'Loading profile photo…')}</span>}{error && <p className={twElement("p", "photo-error")} role="alert">{t(error)}</p>}</div>;
}
