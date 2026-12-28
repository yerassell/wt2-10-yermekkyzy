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

export function upstreamError(message = 'Upstream service error') {
  const err = new Error(message);
  err.code = 'UPSTREAM';
  return err;
}

export function upstreamTimeoutError(message = 'Upstream service timed out') {
  const err = new Error(message);
  err.code = 'TIMEOUT';
  return err;
}