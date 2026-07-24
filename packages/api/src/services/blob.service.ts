import { BlobServiceClient } from '@azure/storage-blob';

export async function uploadImage(base64Image: string, blobName: string): Promise<string> {
  const connStr = process.env.AZURE_STORAGE_CONNECTION_STRING;
  if (!connStr) {
    throw new Error('AZURE_STORAGE_CONNECTION_STRING is not defined');
  }

  const serviceClient = BlobServiceClient.fromConnectionString(connStr);
  const containerClient = serviceClient.getContainerClient(
    process.env.AZURE_BLOB_CONTAINER ?? 'dev'
  );
  // Note: Azurite does not emulate lifecycle policies; manual cleanup required in local dev.
  // In production, configure a lifecycle management policy to delete blobs after 90 days.
  // Container must be configured with private access — not public. Ops access via SAS tokens.
  const blockBlob = containerClient.getBlockBlobClient(blobName);
  const buffer = Buffer.from(base64Image, 'base64');

  await blockBlob.upload(buffer, buffer.length, {
    blobHTTPHeaders: { blobContentType: 'image/jpeg' },
  });

  return blockBlob.url;
}
