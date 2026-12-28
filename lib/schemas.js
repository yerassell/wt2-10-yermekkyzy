export const courseSchema = {
  code: { type: 'string', required: true, min: 6, max: 6, pattern: /^[A-Z]{2}\d{4}$/ },
  title: { type: 'string', required: true, min: 2, max: 200 },
  credits: { type: 'integer', required: true, min: 1, max: 10 },
  trimester: { type: 'integer', required: true, min: 1, max: 12 },
  language: { type: 'enum', required: true, values: ['en', 'ru', 'kz'] },
  capacity: { type: 'integer', required: true, min: 1, max: 500 },
};

export const enrollmentSchema = {
  student_id: { type: 'string', required: true, pattern: /^[0-9a-fA-F-]{36}$/ },
  grade_percent: { type: 'number', required: false, min: 0, max: 100 },
};