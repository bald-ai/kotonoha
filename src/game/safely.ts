/** Runs something a scene gave us. A mistake in there is reported, but it never leaves a puzzle locked. */
export async function safely<T>(what: string, f: () => T | Promise<T>): Promise<T | undefined> { try { return await f(); } catch (e) { console.error(what, e); return undefined; } }
