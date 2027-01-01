import multer from 'multer';
import AppError from '../utils/AppError.js';

export const notFoundHandler = (req, res, next) => {
  next(new AppError('Endpoint not found.', 404));
};

export const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);
  const isProd = !['development', 'test'].includes(process.env.NODE_ENV);
  const isDev = process.env.NODE_ENV === 'development';

  let statusCode = 500;
  let message = 'Internal server error.';
  let errors = null;

  if (err instanceof multer.MulterError) {
    statusCode = 400;
    if (err.code === 'LIMIT_FILE_SIZE') {
      message = 'Uploaded file exceeds maximum allowed size.';
    } else if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      message = 'Unexpected file upload field.';
    } else {
      message = 'File upload error.';
    }
  } else if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    statusCode = 400;
    message = 'Malformed JSON request body.';
  } else if (err.code === '22P02') {
    statusCode = 400;
    message = 'Invalid identifier supplied.';
  } else if (err.code === '23505') {
    statusCode = 409;
    message = 'A record with this unique value already exists.';
  } else if (err instanceof AppError) {
    statusCode = err.statusCode;
    if (!isProd || statusCode < 500 || statusCode === 503) {
      message = err.message;
      errors = err.errors;
    }
  } else if (err.statusCode && err.statusCode < 500) {
    statusCode = err.statusCode;
    message = statusCode === 413 ? 'Request too large.' : 'Invalid request.';
  } else if (!isProd && err.message) {
    message = err.message;
  }

  if (statusCode >= 500 && process.env.NODE_ENV !== 'test') {
    console.error('Server error:', {
      statusCode,
      path: req.route?.path,
      method: req.method,
      ...(isDev ? { stack: err.stack, message: err.message } : {})
    });
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(errors ? { errors } : {}),
    ...(isDev && statusCode >= 500 ? { stack: err.stack } : {})
  });
};
