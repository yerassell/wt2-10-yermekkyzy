const STATUS_BY_CODE = {
  VALIDATION: 400,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UPSTREAM: 502,
  TIMEOUT: 504,
};

const ERROR_NAME = {
  400: 'ValidationError',
  404: 'NotFound',
  409: 'Conflict',
  500: 'ServerError',
  502: 'BadGateway',
  504: 'GatewayTimeout',
};

const PG_CODES = new Set(['23505', '23503', '23514', '22P02', '23001']);

function pgErrorInfo(err, method) {
  switch (err.code) {
    case '23505':
      return {
        status: 409,
        message: 'Unique constraint violated',
        details: err.constraint === 'courses_code_key'
          ? { code: 'Course code already exists' }
          : err.constraint === 'enrollments_student_id_course_id_key'
            ? { studentId: 'This student is already enrolled in this course' }
            : {},
      };
    case '23503':
    case '23001':
      return {
        status: method === 'DELETE' ? 409 : 400,
        message: method === 'DELETE'
          ? 'Cannot delete: related records exist'
          : 'Referenced record does not exist',
        details: {},
      };
    case '23514':
      return { status: 400, message: 'Check constraint violated', details: {} };
    case '22P02':
      return { status: 400, message: 'Invalid input syntax', details: {} };
    default:
      return null;
  }
}

export function errorHandler(err, req, res, next) {
  const method = (req.method || '').toUpperCase();
  let status = err.status || STATUS_BY_CODE[err.code] || 500;
  let message = status === 500 ? 'Something went wrong on the server' : (err.message || 'Error');
  let details = err.details || {};

  if (PG_CODES.has(err.code)) {
    console.error('PostgreSQL error:', err.code, err.message);
    const info = pgErrorInfo(err, method);
    status = info.status;
    message = info.message;
    details = info.details;
  }

  if (status === 500) {
    console.error(err.stack || err);
  }

  const isApi = req.originalUrl.startsWith('/api');
  const finalMessage = status === 500 ? 'Something went wrong on the server' : message;

  if (isApi) {
    const payload = { error: ERROR_NAME[status] || 'Error', message: finalMessage };
    if (Object.keys(details).length > 0) payload.details = details;
    return res.status(status).json(payload);
  }

  const pathname = req.originalUrl.split('?')[0];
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
      formError: Object.keys(details).length > 0 ? null : finalMessage,
    });
  }

  res.status(status).render('error', { status, message: finalMessage, details });
}