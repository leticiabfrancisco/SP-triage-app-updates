import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// Mock @azure/storage-blob before importing blob.service
const mockUpload = vi.fn().mockResolvedValue({});
const mockGetBlockBlobClient = vi.fn().mockReturnValue({
  upload: mockUpload,
  url: 'https://devstoreaccount1.blob.core.windows.net/dev/TF-000123_1234567890.jpg',
});
const mockGetContainerClient = vi.fn().mockReturnValue({
  getBlockBlobClient: mockGetBlockBlobClient,
});
const mockFromConnectionString = vi.fn().mockReturnValue({
  getContainerClient: mockGetContainerClient,
});

vi.mock('@azure/storage-blob', () => ({
  BlobServiceClient: {
    fromConnectionString: mockFromConnectionString,
  },
}));

describe('blob.service.ts', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.AZURE_STORAGE_CONNECTION_STRING = 'UseDevelopmentStorage=true';
    process.env.AZURE_BLOB_CONTAINER = 'dev';
    // Reset module to pick up env changes
    vi.resetModules();
  });

  afterEach(() => {
    delete process.env.AZURE_STORAGE_CONNECTION_STRING;
    delete process.env.AZURE_BLOB_CONTAINER;
  });

  it('calls fromConnectionString with AZURE_STORAGE_CONNECTION_STRING', async () => {
    const { uploadImage } = await import('../../src/services/blob.service.js');
    const base64 = Buffer.from('fake-image').toString('base64');
    await uploadImage(base64, 'TF-000123_1234567890.jpg');
    expect(mockFromConnectionString).toHaveBeenCalledWith('UseDevelopmentStorage=true');
  });

  it('uses blob name following {ref}_{timestamp}.jpg pattern', async () => {
    const { uploadImage } = await import('../../src/services/blob.service.js');
    const base64 = Buffer.from('fake-image').toString('base64');
    const blobName = 'TF-000123_1716825600.jpg';
    await uploadImage(base64, blobName);
    expect(mockGetBlockBlobClient).toHaveBeenCalledWith(blobName);
  });

  it('resolves with a URL string on success', async () => {
    mockGetBlockBlobClient.mockReturnValue({
      upload: mockUpload,
      url: 'https://devstoreaccount1.blob.core.windows.net/dev/TF-000123_1234567890.jpg',
    });
    const { uploadImage } = await import('../../src/services/blob.service.js');
    const base64 = Buffer.from('fake-image').toString('base64');
    const result = await uploadImage(base64, 'TF-000123_1234567890.jpg');
    expect(typeof result).toBe('string');
    expect(result).toContain('blob.core.windows.net');
  });

  it('throws when AZURE_STORAGE_CONNECTION_STRING is undefined', async () => {
    delete process.env.AZURE_STORAGE_CONNECTION_STRING;
    mockFromConnectionString.mockImplementation(() => {
      throw new Error('Connection string is undefined');
    });
    const { uploadImage } = await import('../../src/services/blob.service.js');
    const base64 = Buffer.from('fake-image').toString('base64');
    await expect(uploadImage(base64, 'test.jpg')).rejects.toThrow();
  });
});
