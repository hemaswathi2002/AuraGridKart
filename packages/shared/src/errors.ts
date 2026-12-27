export class AppError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

export const badRequest = (m: string) => new AppError(400, 'VALIDATION_ERROR', m);
export const unauthorized = (m = 'Please sign in to continue') => new AppError(401, 'UNAUTHORIZED', m);
export const forbidden = (m = 'You do not have access to this') => new AppError(403, 'FORBIDDEN', m);
export const notFound = (m = 'Not found') => new AppError(404, 'NOT_FOUND', m);
export const conflict = (m: string, code = 'CONFLICT') => new AppError(409, code, m);
export const businessRule = (m: string) => new AppError(422, 'BUSINESS_RULE', m);
