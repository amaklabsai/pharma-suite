/** The text files inside a zip, by file name without its folders. Browsers can inflate but not read a zip's list of files. */
export async function unzipText(data: ArrayBuffer, wanted: string[]): Promise<Map<string, string>> {
  const view = new DataView(data);
  const broken = 'This is not a zip file we can read. Choose it exactly as it was downloaded.';
  // The list of files is at the end, before a comment of up to 65,535 bytes.
  let end = data.byteLength - 22;
  const stop = Math.max(0, end - 65535);
  while (end >= stop && view.getUint32(end, true) !== 0x06054b50) end--;
  if (end < stop) throw new Error(broken);

  const found = new Map<string, string>();
  try {
    let at = view.getUint32(end + 16, true);
    for (let left = view.getUint16(end + 10, true); left > 0; left--) {
      if (view.getUint32(at, true) !== 0x02014b50) throw new Error(broken);
      const method = view.getUint16(at + 10, true);
      const size = view.getUint32(at + 20, true);
      const nameLength = view.getUint16(at + 28, true);
      const start = view.getUint32(at + 42, true);
      const name = new TextDecoder().decode(new Uint8Array(data, at + 46, nameLength)).split('/').pop()!;
      if (wanted.includes(name)) {
        if (method !== 0 && method !== 8) throw new Error(broken);
        const from = start + 30 + view.getUint16(start + 26, true) + view.getUint16(start + 28, true);
        const packed = new Blob([new Uint8Array(data, from, size)]);
        found.set(name, await new Response(method === 8 ? packed.stream().pipeThrough(new DecompressionStream('deflate-raw')) : packed).text());
      }
      at += 46 + nameLength + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
    }
  } catch {
    throw new Error(broken);
  }
  return found;
}
