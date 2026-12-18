const lockName = "minhsam-cms-session-refresh";
let localLock = Promise.resolve();

/** Web Locks serialize operations, but do not share any per-tab credentials. */
export async function withSessionLock<T>(action: () => Promise<T>): Promise<T> {
  if (typeof window !== "undefined" && navigator.locks) {
    return await navigator.locks.request(lockName, action);
  }
  const result = localLock.then(action);
  localLock = result.then(() => undefined, () => undefined);
  return result;
}
