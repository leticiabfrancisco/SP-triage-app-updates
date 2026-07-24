export async function uploadScan(
  imageData: string,
  ref: string,
  token: string
): Promise<{ ok: boolean; blob_url?: string }> {
  try {
    const res = await fetch('/api/scan/upload', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ image: imageData, ref, process: 'form-scan' }),
    });

    if (!res.ok) return { ok: false };

    const data = await res.json();
    return { ok: true, blob_url: data.blob_url };
  } catch {
    return { ok: false };
  }
}

export async function recordFailedScan(
  reason: string,
  ref: string,
  token: string
): Promise<void> {
  await fetch('/api/scan/failure', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ ref, process: 'form-scan', failure_reason: reason }),
  });
}
