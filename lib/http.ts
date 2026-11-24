// Server-side request helpers shared by the API routes.

/**
 * Reads a JSON request body. Returns null when the body is empty, cut off or not JSON,
 * which happens when the student leaves a page while a request is still being sent.
 */
export async function readJSON<T>(req: Request): Promise<T | null> {
  try {
    return (await req.json()) as T;
  } catch {
    return null;
  }
}

export const BAD_BODY = "The request was empty or cut off.";
