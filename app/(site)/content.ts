// DB first; an empty collection or an outage falls back to the built-in content.
export async function load<T>(fetcher: () => Promise<T[]>, fallback: T[]): Promise<T[]> {
  try {
    const rows = await fetcher();
    return rows.length > 0 ? rows : fallback;
  } catch (error) {
    console.error('Failed to load content, using defaults:', error);
    return fallback;
  }
}
