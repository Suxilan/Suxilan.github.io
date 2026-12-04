/** Optional integrations report their own failure, never fail the content workspace. */
export async function optionalStatus<T>(check: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await check();
  } catch {
    return fallback;
  }
}
