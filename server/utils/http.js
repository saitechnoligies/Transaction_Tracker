import mongoose from "mongoose";

/** Error carrying an HTTP status, so handlers can answer 400/404 instead of 500. */
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export const badRequest = (message) => new HttpError(400, message);
export const notFound = (message) => new HttpError(404, message);

export function sendError(res, err, fallbackMessage) {
  const status = err.status || 500;
  if (status >= 500) console.error(fallbackMessage, err);
  res.status(status).json({ message: err.message || fallbackMessage });
}

export function assertObjectId(id, label) {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw badRequest(`Invalid ${label}`);
  }
}

/**
 * Runs `work(session)` inside a MongoDB transaction.
 * Commits on success, aborts on any thrown error, and always ends the session
 * (so early returns / validation errors can never leak a session).
 */
export async function runInTransaction(work) {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
}
