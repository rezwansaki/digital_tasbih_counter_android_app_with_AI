/**
 * Custom error type for all SQLite database operations.
 */
export class DatabaseError extends Error {
  /**
   * @param {string} message
   * @param {object} [options]
   * @param {string} [options.code]
   * @param {string} [options.operation]
   * @param {unknown} [options.cause]
   */
  constructor(message, { code = 'DB_ERROR', operation = 'unknown', cause = null } = {}) {
    super(message);
    this.name = 'DatabaseError';
    this.code = code;
    this.operation = operation;
    if (cause !== null) {
      this.cause = cause;
    }
  }
}

export function assertNonEmptyString(value, fieldName, operation) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new DatabaseError(`${fieldName} must be a non-empty string.`, {
      code: 'VALIDATION_ERROR',
      operation,
    });
  }
  return value.trim();
}

export function assertPositiveInt(value, fieldName, operation) {
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) {
    throw new DatabaseError(`${fieldName} must be a positive integer.`, {
      code: 'VALIDATION_ERROR',
      operation,
    });
  }
  return num;
}

export function assertNonNegativeInt(value, fieldName, operation) {
  const num = Number(value);
  if (!Number.isInteger(num) || num < 0) {
    throw new DatabaseError(`${fieldName} must be a non-negative integer.`, {
      code: 'VALIDATION_ERROR',
      operation,
    });
  }
  return num;
}
