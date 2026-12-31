export type Transfer = { received: number; total: number; verifying: boolean };

export async function matchesArt(blob: Blob, integrity: string) {
  const hash = await crypto.subtle.digest('SHA-256', await blob.arrayBuffer());
  return 'sha256-' + btoa(String.fromCharCode(...new Uint8Array(hash))) === integrity;
}

// Native fetch integrity checks buffer the whole response before exposing its body.
// Read the stream first, then verify the same digest before decoding or caching.
export async function downloadArt(
  url: string,
  options: RequestInit,
  integrity: string | undefined,
  expected: number,
  progress: (state: Transfer) => void,
) {
  let received = 0;
  progress({ received, total: expected, verifying: false });
  const response = await fetch(url, options);
  if (!response.ok) throw new Error('下载失败 ' + url);
  const total = expected || Number(response.headers.get('content-length')) || 0;
  const reader = response.body?.getReader();
  let blob: Blob;
  if (reader) {
    const parts: BlobPart[] = [];
    let last = 0;
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      parts.push(value);
      received += value.byteLength;
      const now = performance.now();
      if (now - last >= 80 || parts.length === 1) {
        progress({ received, total, verifying: false });
        last = now;
      }
    }
    blob = new Blob(parts, { type: response.headers.get('content-type') || 'image/webp' });
  } else {
    blob = await response.blob();
  }
  progress({ received: blob.size, total: blob.size, verifying: true });
  if (integrity && !(await matchesArt(blob, integrity))) throw new Error('图集校验失败 ' + url);
  return blob;
}
