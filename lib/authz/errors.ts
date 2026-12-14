// lib/authz/errors.ts
// Errors that carry an HTTP status code.
//
// Pages react to "no access" by redirecting or showing the 403 page.
// APIs must instead answer with a STATUS CODE + JSON, so code deeper down
// (API guards, DAL) throws one of these, and lib/api/handler.ts turns it into
//   { "error": "<message>" }  with the matching status.

/** Base class: an error that knows which HTTP status it should become. */
export class HttpError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message); // call the parent (Error) constructor – sets .message
    this.status = status;
    this.name = new.target.name; // "ForbiddenError" etc. – nicer logs
  }
}

/** 400 – the request itself is wrong (missing/invalid input). */
export class BadRequestError extends HttpError {
  constructor(message = "Bad request") {
    super(400, message);
  }
}

/** 401 – AUTHENTICATION failed: we don't know who you are. */
export class UnauthorizedError extends HttpError {
  constructor(message = "Not signed in") {
    super(401, message);
  }
}

/** 403 – AUTHORIZATION failed: we know who you are, but you may not do this. */
export class ForbiddenError extends HttpError {
  constructor(message = "You don't have permission to do this") {
    super(403, message);
  }
}

/** 404 – the thing you asked about doesn't exist. */
export class NotFoundError extends HttpError {
  constructor(message = "Not found") {
    super(404, message);
  }
}

/** 409 – the request is valid but clashes with the current state (e.g. "last admin"). */
export class ConflictError extends HttpError {
  constructor(message = "Conflict") {
    super(409, message);
  }
}
