// Domain error factories. They carry a semantic `code` (VALIDATION,
// NOT_FOUND, CONFLICT) and optional details; the error handler in
// middlewares/ translates `code` to an HTTP status. Services throw
// these without knowing about HTTP.
export function validationError(details, message = 'Validation failed') {
  const err = new Error(message);
  err.code = 'VALIDATION';
  err.details = details;
  return err;
}

export function notFoundError(message = 'Not found') {
  const err = new Error(message);
  err.code = 'NOT_FOUND';
  return err;
}

export function conflictError(message, details) {
  const err = new Error(message);
  err.code = 'CONFLICT';
  err.details = details;
  return err;
}