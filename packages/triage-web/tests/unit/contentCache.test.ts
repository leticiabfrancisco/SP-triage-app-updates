import { describe, it, expect, vi } from 'vitest';
import { createContentCache } from '$lib/content/contentCache';

describe('createContentCache', () => {
	it('fetches fresh on first call', async () => {
		const fetcher = vi.fn().mockResolvedValue('value-1');
		const cache = createContentCache<string>(1000);

		const result = await cache.getOrFetch(fetcher);

		expect(result).toBe('value-1');
		expect(fetcher).toHaveBeenCalledTimes(1);
	});

	it('serves the cached value within the TTL window without re-fetching', async () => {
		const fetcher = vi.fn().mockResolvedValue('value-1');
		const cache = createContentCache<string>(10_000);

		await cache.getOrFetch(fetcher);
		const result = await cache.getOrFetch(fetcher);

		expect(result).toBe('value-1');
		expect(fetcher).toHaveBeenCalledTimes(1);
	});

	it('re-fetches once the TTL has expired', async () => {
		const fetcher = vi.fn().mockResolvedValueOnce('value-1').mockResolvedValueOnce('value-2');
		const cache = createContentCache<string>(5);

		const first = await cache.getOrFetch(fetcher);
		await new Promise((resolve) => setTimeout(resolve, 10));
		const second = await cache.getOrFetch(fetcher);

		expect(first).toBe('value-1');
		expect(second).toBe('value-2');
		expect(fetcher).toHaveBeenCalledTimes(2);
	});

	it('serves the last cached value when a subsequent fetch throws', async () => {
		const fetcher = vi
			.fn()
			.mockResolvedValueOnce('value-1')
			.mockRejectedValueOnce(new Error('network down'));
		const cache = createContentCache<string>(5);

		const first = await cache.getOrFetch(fetcher);
		await new Promise((resolve) => setTimeout(resolve, 10));
		const second = await cache.getOrFetch(fetcher);

		expect(first).toBe('value-1');
		expect(second).toBe('value-1');
	});

	it('re-throws when a fetch fails and no cached value has ever been stored', async () => {
		const fetcher = vi.fn().mockRejectedValue(new Error('network down'));
		const cache = createContentCache<string>(1000);

		await expect(cache.getOrFetch(fetcher)).rejects.toThrow('network down');
	});
});
