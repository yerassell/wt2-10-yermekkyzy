import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { STUDENT } from './lib/student.js';
import { logger } from './middlewares/logger.js';
import { notFound } from './middlewares/not-found.js';
import { errorHandler } from './middlewares/error-handler.js';
import pagesRouter from './routes/pages.routes.js';
import coursesRouter from './routes/courses.routes.js';
import apiRouter from './routes/api.routes.js';
import calculatorRouter from './routes/calculator.routes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.locals.student = STUDENT;

app.use(express.urlencoded({ extended: false }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.use(logger);

app.use('/', pagesRouter);
app.use('/courses', coursesRouter);
app.use('/api', apiRouter);
app.use('/', calculatorRouter);

app.use(notFound);
app.use(errorHandler);

export default app;