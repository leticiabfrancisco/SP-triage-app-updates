/**
 * Generic short-TTL in-memory get-or-fetch cache (research.md Decision 3).
 * Serves the last successfully fetched value if a fresh fetch throws; only
 * propagates the error if nothing has ever been cached (cold-start outage).
 */
export interface ContentCache<T> {
	getOrFetch(fetcher: () => Promise<T>): Promise<T>;
}

export function createContentCache<T>(ttlMs: number): ContentCache<T> {
	let cached: T | undefined;
	let lastFetchedAt = 0;

	return {
		async getOrFetch(fetcher: () => Promise<T>): Promise<T> {
			const isFresh = cached !== undefined && Date.now() - lastFetchedAt < ttlMs;
			if (isFresh) {
				return cached as T;
			}

			try {
				const value = await fetcher();
				cached = value;
				lastFetchedAt = Date.now();
				return value;
			} catch (error) {
				if (cached !== undefined) {
					return cached;
				}
				throw error;
			}
		}
	};
}
