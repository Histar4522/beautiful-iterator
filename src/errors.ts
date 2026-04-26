
/**
 * Custom error class for errors occurring during iteration.
 * Provides context about the operation and the value that caused the error.
 */
export class IteratorError extends Error {
    constructor(
        public operation: string,
        public value: any,
        public cause: any
    ) {
        super(`Error in ${operation} operation with value: ${JSON.stringify(value)}`);
        this.name = "IteratorError";
    }
}

/**
 * Utility to wrap errors with context.
 */
export function wrapError(operation: string, value: any, error: any): never {
    if (error instanceof IteratorError) {
        throw error;
    }
    throw new IteratorError(operation, value, error);
}
