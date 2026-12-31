const MAX_BYTES = 8 * 1024 * 1024;

const toDataUrl = (file: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('We could not read this file. Try another photo.'));
    reader.readAsDataURL(file);
  });

/** Reads a photo or PDF for upload. Photos are scaled down to send quickly. Throws a message fit to show. The PDF limit suits browser storage. */
export async function readUpload(file: File, { maxSide = 1600, pdf = true, pdfMb = 1.5 } = {}): Promise<string> {
  if (pdf && file.type === 'application/pdf') {
    if (file.size > pdfMb * 1024 * 1024) throw new Error(`This PDF is over ${pdfMb} MB. Upload a photo of the page instead.`);
    return toDataUrl(file);
  }
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error(`Choose a JPG or PNG photo${pdf ? ' or a PDF' : ''}.`);
  if (file.size > MAX_BYTES) throw new Error('This photo is over 8 MB. Choose a smaller one.');

  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error('We could not open this photo. Try another one.');
  });
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL('image/jpeg', 0.8);
}
