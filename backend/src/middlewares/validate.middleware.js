import { ApiError } from '../utils/ApiError.js';

export const validate = (schema, target = 'body') => {
  return (req, res, next) => {
    const result = schema.safeParse(req[target]);
    if (!result.success) {
      const formatted = result.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      }));
      return next(new ApiError(400, formatted[0]?.message || 'Validation failed', formatted));
    }
    req[target] = result.data;
    next();
  };
};
