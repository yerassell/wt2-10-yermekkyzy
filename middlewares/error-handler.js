const STATUS_BY_CODE = {
  VALIDATION: 400,
  NOT_FOUND: 404,
  CONFLICT: 409,
};

const ERROR_NAME = {
  400: 'ValidationError',
  404: 'NotFound',
  409: 'Conflict',
  500: 'ServerError',
};

export function errorHandler(err, req, res, next) {
  const status = err.status || STATUS_BY_CODE[err.code] || 500;
  if (status === 500) {
    console.error(err.stack || err);
  }

  const isApi = req.originalUrl.startsWith('/api');
  const message = status === 500 ? 'Something went wrong on the server' : (err.message || 'Error');
  const details = err.details || {};

  if (isApi) {
    const payload = { error: ERROR_NAME[status] || 'Error', message };
    if (Object.keys(details).length > 0) payload.details = details;
    return res.status(status).json(payload);
  }

  const pathname = req.originalUrl.split('?')[0];
  const method = (req.method || '').toUpperCase();
  const isEditAction = /^\/courses\/[^/]+$/.test(pathname);
  const isCreateAction = pathname === '/courses';
  const isFormPost = method === 'POST' && (isCreateAction || isEditAction);

  if ((status === 400 || status === 409) && isFormPost) {
    const id = req.course?.id;
    return res.status(status).render('courses/form', {
      heading: isEditAction ? 'Edit course' : 'New course',
      action: isEditAction ? `/courses/${id}` : '/courses',
      course: req.body || {},
      errors: details,
      formError: Object.keys(details).length > 0 ? null : message,
    });
  }

  res.status(status).render('error', { status, message, details });
}