/**
 * # Beautiful Iterator
 * 
 * A powerful, type-safe, and highly extensible iterator library for TypeScript/JavaScript, 
 * supporting both synchronous and asynchronous processing with dedicated sequential and parallel modes.
 * 
 * ## Internal Mechanisms
 * 
 * ### The `NONE` Sentinel
 * Most iterator implementations use `null` or `{ done: true }` to signal the end of a stream. 
 * This library uses a unique `Symbol("NONE")`. This allows you to process streams that contain 
 * `null` values as actual data without the iterator stopping prematurely.
 * 
 * ### Mode Transitions
 * When calling `.toAsync()`, the synchronous iterator is wrapped in a `SequentialAsyncIterator`.
 * - **Sequential Mode (Default)**: Pulls and processes each element one by one. Ideal when 
 *   order is critical or when resources are limited.
 * - **Parallel Mode**: Switched via `.parallel()`. Terminal operations pull elements in 
 *   batches concurrently. This allows `mapAsync`, `filterAsync`, and other async 
 *   intermediate steps to run in parallel.
 * 
 * You can switch between modes at any point in the chain. All subsequent operations 
 * will respect the last chosen mode (Stickiness).
 * 
 * ### When to use Parallel Mode?
 * Use Parallel Mode when you have independent asynchronous operations (like HTTP requests 
 * or file I/O) that can be executed concurrently to save time.
 * 
 * ### When to use Sequential Mode?
 * Use Sequential Mode when your operations have side effects that must happen in a 
 * specific order, or when you want to minimize concurrent load on a resource.
 * 
 * ## Usage Examples
 * 
 * ### Synchronous Chaining
 * ```typescript
 * const result = range(1, 100)
 *     .filter(n => n % 3 === 0)
 *     .map(n => `Number: ${n}`)
 *     .toArray();
 * ```
 * 
 * ### Parallel Async Processing
 * ```typescript
 * await from(urls)
 *     .toAsync()
 *     .parallel()
 *     .forEachAsync(async (url) => {
 *         await fetch(url);
 *     });
 * ```
 * 
 * @module
 */

// Types
/**
 * Internal sentinel symbol used to signal the end of an iterator.
 */
export const NONE = Symbol("NONE");

/**
 * Represents a value that can be either an element of type T or the NONE sentinel.
 */
export type Option<T> = T | typeof NONE;

/** A function that returns true or false for a given value. */
export type Predicate<T> = (val: T) => boolean;

/** A function that consumes a value. */
export type Consumer<T> = (val: T) => void;

/** A function that supplies a value. */
export type Supplier<T> = () => T;

/** A function that maps a value of type T to type U. */
export type Mapper<T, U> = (val: T) => U;

/** A function that aggregates a value into an accumulator. */
export type Aggregator<T, U> = (sum: T, val: U) => T;

/** A function that compares two values. */
export type Comparator<T> = (a: T, b: T) => number;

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

/**
 * Definition of a collector used in reduce operations.
 */
export type Collector<T, U, V> = {
    supplier: Supplier<U>,
    aggregator: Aggregator<U, T>,
    finalizer: Mapper<U, V>,
};

/**
 * The core synchronous iterator interface.
 */
export interface BeautifulIterator<T> extends Iterable<T> {
    /** Pulls the next element from the iterator. Returns NONE if exhausted. */
    next(): Option<T>;

    /** Skips the next N elements. */
    skip(number?: number): BeautifulIterator<T>;

    /** Limits the iterator to the next N elements. */
    limit(number: number): BeautifulIterator<T>;

    /** Reduces the iterator into a single value using a collector. */
    reduce<U, V>(collector: Collector<T, U, V>): V;

    /** Transforms elements using a mapper function. */
    map<U>(mapper: Mapper<T, U>): BeautifulIterator<U>;

    /** Filters elements based on a predicate. */
    filter(filter: Predicate<T>): BeautifulIterator<T>;

    /** Flattens elements into a single stream. */
    flatmap<U>(mapper: Mapper<T, U[]>): BeautifulIterator<U>;

    /** Zips this iterator with another. */
    zip<U>(iter: BeautifulIterator<U>): BeautifulIterator<[T, U]>;

    /** Yields elements as long as the predicate is true. */
    takeWhile(predicate: Predicate<T>): BeautifulIterator<T>;

    /** Skips elements as long as the predicate is true. */
    dropWhile(predicate: Predicate<T>): BeautifulIterator<T>;

    /** Counts the remaining elements. */
    count(): number;

    /** Executes a consumer for each element. */
    forEach(consumer: Consumer<T>): void;

    /** Collects remaining elements into an array. */
    toArray(): T[];

    /** Finds the first element matching the predicate. */
    find(predicate: Predicate<T>): Option<T>;

    /** Returns true if all elements match the predicate. */
    every(predicate: Predicate<T>): boolean;

    /** Returns true if any element matches the predicate. */
    some(predicate: Predicate<T>): boolean;

    /** Alias for every. */
    all(predicate: Predicate<T>): boolean;

    /** Alias for some. */
    any(predicate: Predicate<T>): boolean;

    /** Returns the maximum element. */
    max(comparator: Comparator<T>): Option<T>;
    max(comparator: Comparator<T>, initial_val: T): T;

    /** Returns the minimum element. */
    min(comparator: Comparator<T>): Option<T>;
    min(comparator: Comparator<T>, initial_val: T): T;

    /** Chains this iterator with another. */
    chain(other: BeautifulIterator<T>): BeautifulIterator<T>;

    /** Pairs each element with its index. */
    enumerate(): BeautifulIterator<[number, T]>;

    /** Returns the first remaining element. */
    first(): Option<T>;

    /** Returns the last remaining element. */
    last(): Option<T>;

    /** Converts this BeautifulIterator back to a native JavaScript Iterator. */
    toNativeIterator(): Iterator<T>;

    /** Makes BeautifulIterator compatible with the Iterable protocol (e.g., for...of loops). */
    [Symbol.iterator](): Iterator<T>;

    /** Converts this synchronous iterator to an asynchronous one. */
    toAsync(): AsyncBeautifulIterator<T>;
}

/**
 * The core asynchronous iterator interface.
 */
export interface AsyncBeautifulIterator<T> extends AsyncIterable<T> {
    /** Pulls the next element asynchronously. */
    next(): Promise<Option<T>>;

    /** Skips the next N elements. */
    skip(number?: number): AsyncBeautifulIterator<T>;

    /** Limits the iterator to the next N elements. */
    limit(number: number): AsyncBeautifulIterator<T>;

    /** Transforms elements using a synchronous mapper. */
    map<U>(mapper: Mapper<T, U>): AsyncBeautifulIterator<U>;

    /** Transforms elements using an asynchronous mapper. */
    mapAsync<U>(mapper: (val: T) => Promise<U>): AsyncBeautifulIterator<U>;

    /** Filters elements using a synchronous predicate. */
    filter(predicate: Predicate<T>): AsyncBeautifulIterator<T>;

    /** Filters elements using an asynchronous predicate. */
    filterAsync(predicate: (val: T) => Promise<boolean>): AsyncBeautifulIterator<T>;

    /** Flattens elements into a single stream using a synchronous mapper. */
    flatmap<U>(mapper: Mapper<T, U[]>): AsyncBeautifulIterator<U>;

    /** Flattens elements into a single stream using an asynchronous mapper. */
    flatmapAsync<U>(mapper: (val: T) => Promise<U[]>): AsyncBeautifulIterator<U>;

    /** Zips this iterator with another. */
    zip<U>(iter: AsyncBeautifulIterator<U>): AsyncBeautifulIterator<[T, U]>;

    /** Yields elements as long as the predicate is true. */
    takeWhile(predicate: Predicate<T>): AsyncBeautifulIterator<T>;

    /** Yields elements as long as the asynchronous predicate is true. */
    takeWhileAsync(predicate: (val: T) => Promise<boolean>): AsyncBeautifulIterator<T>;

    /** Skips elements as long as the predicate is true. */
    dropWhile(predicate: Predicate<T>): AsyncBeautifulIterator<T>;

    /** Skips elements as long as the asynchronous predicate is true. */
    dropWhileAsync(predicate: (val: T) => Promise<boolean>): AsyncBeautifulIterator<T>;

    /** Counts the remaining elements. */
    count(): Promise<number>;

    /** Executes a consumer for each element. */
    forEach(consumer: Consumer<T>): Promise<void>;

    /** Executes an async consumer for each element. */
    forEachAsync(consumer: (val: T) => Promise<void>): Promise<void>;

    /** Collects remaining elements into an array. In parallel mode, this pulls all elements concurrently. */
    toArray(): Promise<T[]>;

    /** Finds the first element matching the predicate. */
    find(predicate: Predicate<T>): Promise<Option<T>>;

    /** Finds the first element matching the asynchronous predicate. */
    findAsync(predicate: (val: T) => Promise<boolean>): Promise<Option<T>>;

    /** Returns true if all elements match the predicate. */
    every(predicate: Predicate<T>): Promise<boolean>;

    /** Returns true if all elements match the asynchronous predicate. */
    everyAsync(predicate: (val: T) => Promise<boolean>): Promise<boolean>;

    /** Returns true if any element matches the predicate. */
    some(predicate: Predicate<T>): Promise<boolean>;

    /** Returns true if any element matches the asynchronous predicate. */
    someAsync(predicate: (val: T) => Promise<boolean>): Promise<boolean>;

    /** Alias for every. */
    all(predicate: Predicate<T>): Promise<boolean>;

    /** Alias for everyAsync. */
    allAsync(predicate: (val: T) => Promise<boolean>): Promise<boolean>;

    /** Alias for some. */
    any(predicate: Predicate<T>): Promise<boolean>;

    /** Alias for someAsync. */
    anyAsync(predicate: (val: T) => Promise<boolean>): Promise<boolean>;

    /** Returns the maximum element. */
    max(comparator: Comparator<T>): Promise<Option<T>>;
    max(comparator: Comparator<T>, initial_val: T): Promise<T>;

    /** Returns the minimum element. */
    min(comparator: Comparator<T>): Promise<Option<T>>;
    min(comparator: Comparator<T>, initial_val: T): Promise<T>;

    /** Chains this iterator with another. */
    chain(other: AsyncBeautifulIterator<T>): AsyncBeautifulIterator<T>;

    /** Pairs each element with its index. */
    enumerate(): AsyncBeautifulIterator<[number, T]>;

    /** Returns the first remaining element. */
    first(): Promise<Option<T>>;

    /** Returns the last remaining element. */
    last(): Promise<Option<T>>;

    /** Reduces the iterator asynchronously. */
    reduce<U, V>(collector: Collector<T, U, V>): Promise<V>;

    /** 
     * Switches to sequential processing mode.
     * 
     * In sequential mode, elements are processed one-by-one. Each `await next()` or 
     * terminal operation will wait for the previous element to be fully processed 
     * before moving to the next one. This is the default mode.
     * 
     * Example:
     * ```typescript
     * await from(items)
     *     .toAsync()
     *     .sequential() // Default, but can be explicitly set
     *     .forEachAsync(async (item) => {
     *         await process(item); // Processed one by one
     *     });
     * ```
     */
    sequential(): AsyncBeautifulIterator<T>;

    /** 
     * Switches to parallel processing mode.
     * 
     * In parallel mode, terminal operations (like `toArray`, `forEachAsync`, `reduce`, etc.) 
     * will trigger multiple concurrent requests to the source iterator. This allows 
     * asynchronous intermediate operations (like `mapAsync`) to run concurrently, 
     * significantly improving performance for I/O bound tasks.
     * 
     * **Stickiness**: Once `.parallel()` is called, all subsequent intermediate operations 
     * (map, filter, etc.) will stay in parallel mode until `.sequential()` is called.
     * 
     * Example:
     * ```typescript
     * await from(urls)
     *     .toAsync()
     *     .parallel()
     *     .mapAsync(async (url) => await fetch(url)) // Fetches run in parallel
     *     .toArray(); // Pulls all results concurrently
     * ```
     */
    parallel(): AsyncBeautifulIterator<T>;

    /** Converts this asynchronous iterator to a synchronous one by aggressively evaluating all elements. */
    toSync(): Promise<BeautifulIterator<T>>;

    /** Converts this AsyncBeautifulIterator back to a native JavaScript AsyncIterator. */
    toNativeIterator(): AsyncIterator<T>;

    /** Makes AsyncBeautifulIterator compatible with the AsyncIterable protocol (e.g., for await...of loops). */
    [Symbol.asyncIterator](): AsyncIterator<T>;
}

// Iterator Base
abstract class BeautifulIteratorBase<T> implements BeautifulIterator<T> {
    abstract next(): Option<T>;

    skip(number: number = 1): BeautifulIterator<T> {
        return new Skipped(this, number);
    }

    limit(number: number): BeautifulIterator<T> {
        return new Limited(this, number);
    }

    reduce<U, V>(collector: Collector<T, U, V>): V {
        let acc: U;
        try {
            acc = collector.supplier();
        } catch (e) {
            wrapError("reduce:supplier", undefined, e);
        }
        let val: Option<T>;
        while ((val = this.next()) !== NONE) {
            try {
                acc = collector.aggregator(acc, val as T);
            } catch (e) {
                wrapError("reduce:aggregator", val, e);
            }
        }
        try {
            return collector.finalizer(acc);
        } catch (e) {
            wrapError("reduce:finalizer", acc, e);
        }
    }

    map<U>(mapper: Mapper<T, U>): BeautifulIterator<U> {
        return new Mapped(this, mapper);
    }

    filter(predicate: Predicate<T>): BeautifulIterator<T> {
        return new Filtered(this, predicate);
    }

    flatmap<U>(mapper: Mapper<T, U[]>): BeautifulIterator<U> {
        return new FlatMapped(this, mapper);
    }

    zip<U>(iter: BeautifulIterator<U>): BeautifulIterator<[T, U]> {
        return new Zipped(this, iter);
    }

    takeWhile(predicate: Predicate<T>): BeautifulIterator<T> {
        return new TakenWhile(this, predicate);
    }

    dropWhile(predicate: Predicate<T>): BeautifulIterator<T> {
        return new DroppedWhile(this, predicate);
    }

    count(): number {
        let count = 0;
        while (this.next() !== NONE) {
            count++;
        }
        return count;
    }

    forEach(consumer: Consumer<T>): void {
        let value: Option<T>;
        while ((value = this.next()) !== NONE) {
            try {
                consumer(value as T);
            } catch (e) {
                wrapError("forEach", value, e);
            }
        }
    }

    toArray(): T[] {
        const result: T[] = [];
        let val: Option<T>;
        while ((val = this.next()) !== NONE) {
            result.push(val as T);
        }
        return result;
    }

    find(predicate: Predicate<T>): Option<T> {
        let val: Option<T>;
        while ((val = this.next()) !== NONE) {
            try {
                if (predicate(val as T)) return val;
            } catch (e) {
                wrapError("find", val, e);
            }
        }
        return NONE;
    }

    every(predicate: Predicate<T>): boolean {
        let val: Option<T>;
        while ((val = this.next()) !== NONE) {
            try {
                if (!predicate(val as T)) return false;
            } catch (e) {
                wrapError("every", val, e);
            }
        }
        return true;
    }

    some(predicate: Predicate<T>): boolean {
        let val: Option<T>;
        while ((val = this.next()) !== NONE) {
            try {
                if (predicate(val as T)) return true;
            } catch (e) {
                wrapError("some", val, e);
            }
        }
        return false;
    }

    all(predicate: Predicate<T>): boolean {
        return this.every(predicate);
    }

    any(predicate: Predicate<T>): boolean {
        return this.some(predicate);
    }

    max(comparator: Comparator<T>, initial_val?: T): any {
        let result: T | typeof NONE = initial_val !== undefined ? initial_val : NONE;
        let val: Option<T>;
        while ((val = this.next()) !== NONE) {
            try {
                if (result === NONE || comparator(val as T, result as T) > 0) {
                    result = val as T;
                }
            } catch (e) {
                wrapError("max", val, e);
            }
        }
        return result;
    }

    min(comparator: Comparator<T>, initial_val?: T): any {
        let result: T | typeof NONE = initial_val !== undefined ? initial_val : NONE;
        let val: Option<T>;
        while ((val = this.next()) !== NONE) {
            try {
                if (result === NONE || comparator(val as T, result as T) < 0) {
                    result = val as T;
                }
            } catch (e) {
                wrapError("min", val, e);
            }
        }
        return result;
    }

    chain(other: BeautifulIterator<T>): BeautifulIterator<T> {
        return new Chained(this, other);
    }

    enumerate(): BeautifulIterator<[number, T]> {
        return new Enumerated(this);
    }

    first(): Option<T> {
        return this.next();
    }

    last(): Option<T> {
        let last: Option<T> = NONE;
        let val: Option<T>;
        while ((val = this.next()) !== NONE) {
            last = val;
        }
        return last;
    }

    toNativeIterator(): Iterator<T> {
        return new NativeIterator(this);
    }

    [Symbol.iterator](): Iterator<T> {
        return this.toNativeIterator();
    }

    toAsync(): AsyncBeautifulIterator<T> {
        return new SequentialAsyncIterator(this);
    }
}

// Async Implementations
abstract class AsyncBeautifulIteratorBase<T> implements AsyncBeautifulIterator<T> {
    abstract next(): Promise<Option<T>>;

    skip(number: number = 1): AsyncBeautifulIterator<T> {
        return new AsyncSkipped(this, number);
    }

    limit(number: number): AsyncBeautifulIterator<T> {
        return new AsyncLimited(this, number);
    }

    map<U>(mapper: Mapper<T, U>): AsyncBeautifulIterator<U> {
        return new AsyncMapped(this, async (v) => mapper(v));
    }

    mapAsync<U>(mapper: (val: T) => Promise<U>): AsyncBeautifulIterator<U> {
        return new AsyncMapped(this, mapper);
    }

    filter(predicate: Predicate<T>): AsyncBeautifulIterator<T> {
        return new AsyncFiltered(this, async (v) => predicate(v));
    }

    filterAsync(predicate: (val: T) => Promise<boolean>): AsyncBeautifulIterator<T> {
        return new AsyncFiltered(this, predicate);
    }

    flatmap<U>(mapper: Mapper<T, U[]>): AsyncBeautifulIterator<U> {
        return new AsyncFlatMapped(this, async (v) => mapper(v));
    }

    flatmapAsync<U>(mapper: (val: T) => Promise<U[]>): AsyncBeautifulIterator<U> {
        return new AsyncFlatMapped(this, mapper);
    }

    zip<U>(iter: AsyncBeautifulIterator<U>): AsyncBeautifulIterator<[T, U]> {
        return new AsyncZipped(this, iter);
    }

    takeWhile(predicate: Predicate<T>): AsyncBeautifulIterator<T> {
        return new AsyncTakenWhile(this, async (v) => predicate(v));
    }

    takeWhileAsync(predicate: (val: T) => Promise<boolean>): AsyncBeautifulIterator<T> {
        return new AsyncTakenWhile(this, predicate);
    }

    dropWhile(predicate: Predicate<T>): AsyncBeautifulIterator<T> {
        return new AsyncDroppedWhile(this, async (v) => predicate(v));
    }

    dropWhileAsync(predicate: (val: T) => Promise<boolean>): AsyncBeautifulIterator<T> {
        return new AsyncDroppedWhile(this, predicate);
    }

    async count(): Promise<number> {
        let count = 0;
        while (await this.next() !== NONE) {
            count++;
        }
        return count;
    }

    async toArray(): Promise<T[]> {
        const result: T[] = [];
        let val: Option<T>;
        while ((val = await this.next()) !== NONE) {
            result.push(val as T);
        }
        return result;
    }

    async find(predicate: Predicate<T>): Promise<Option<T>> {
        return this.findAsync(async (v) => predicate(v));
    }

    async findAsync(predicate: (val: T) => Promise<boolean>): Promise<Option<T>> {
        let val: Option<T>;
        while ((val = await this.next()) !== NONE) {
            try {
                if (await predicate(val as T)) return val;
            } catch (e) {
                wrapError("findAsync", val, e);
            }
        }
        return NONE;
    }

    async every(predicate: Predicate<T>): Promise<boolean> {
        return this.everyAsync(async (v) => predicate(v));
    }

    async everyAsync(predicate: (val: T) => Promise<boolean>): Promise<boolean> {
        let val: Option<T>;
        while ((val = await this.next()) !== NONE) {
            try {
                if (!(await predicate(val as T))) return false;
            } catch (e) {
                wrapError("everyAsync", val, e);
            }
        }
        return true;
    }

    async some(predicate: Predicate<T>): Promise<boolean> {
        return this.someAsync(async (v) => predicate(v));
    }

    async someAsync(predicate: (val: T) => Promise<boolean>): Promise<boolean> {
        let val: Option<T>;
        while ((val = await this.next()) !== NONE) {
            try {
                if (await predicate(val as T)) return true;
            } catch (e) {
                wrapError("someAsync", val, e);
            }
        }
        return false;
    }

    async all(predicate: Predicate<T>): Promise<boolean> {
        return this.every(predicate);
    }

    async allAsync(predicate: (val: T) => Promise<boolean>): Promise<boolean> {
        return this.everyAsync(predicate);
    }

    async any(predicate: Predicate<T>): Promise<boolean> {
        return this.some(predicate);
    }

    async anyAsync(predicate: (val: T) => Promise<boolean>): Promise<boolean> {
        return this.someAsync(predicate);
    }

    async max(comparator: Comparator<T>, initial_val?: T): Promise<any> {
        let result: T | typeof NONE = initial_val !== undefined ? initial_val : NONE;
        let val: Option<T>;
        while ((val = await this.next()) !== NONE) {
            try {
                if (result === NONE || comparator(val as T, result as T) > 0) {
                    result = val as T;
                }
            } catch (e) {
                wrapError("max", val, e);
            }
        }
        return result;
    }

    async min(comparator: Comparator<T>, initial_val?: T): Promise<any> {
        let result: T | typeof NONE = initial_val !== undefined ? initial_val : NONE;
        let val: Option<T>;
        while ((val = await this.next()) !== NONE) {
            try {
                if (result === NONE || comparator(val as T, result as T) < 0) {
                    result = val as T;
                }
            } catch (e) {
                wrapError("min", val, e);
            }
        }
        return result;
    }

    chain(other: AsyncBeautifulIterator<T>): AsyncBeautifulIterator<T> {
        return new AsyncChained(this, other);
    }

    enumerate(): AsyncBeautifulIterator<[number, T]> {
        return new AsyncEnumerated(this);
    }

    async first(): Promise<Option<T>> {
        return this.next();
    }

    async last(): Promise<Option<T>> {
        let last: Option<T> = NONE;
        let val: Option<T>;
        while ((val = await this.next()) !== NONE) {
            last = val;
        }
        return last;
    }

    async reduce<U, V>(collector: Collector<T, U, V>): Promise<V> {
        let acc: U;
        try {
            acc = collector.supplier();
        } catch (e) {
            wrapError("reduce:supplier", undefined, e);
        }
        let val: Option<T>;
        while ((val = await this.next()) !== NONE) {
            try {
                acc = collector.aggregator(acc, val as T);
            } catch (e) {
                wrapError("reduce:aggregator", val, e);
            }
        }
        try {
            return collector.finalizer(acc);
        } catch (e) {
            wrapError("reduce:finalizer", acc, e);
        }
    }

    async forEach(consumer: Consumer<T>): Promise<void> {
        let val: Option<T>;
        while ((val = await this.next()) !== NONE) {
            try {
                consumer(val as T);
            } catch (e) {
                wrapError("forEach", val, e);
            }
        }
    }

    async forEachAsync(consumer: (val: T) => Promise<void>): Promise<void> {
        let val: Option<T>;
        while ((val = await this.next()) !== NONE) {
            try {
                await consumer(val as T);
            } catch (e) {
                wrapError("forEachAsync", val, e);
            }
        }
    }

    async toSync(): Promise<BeautifulIterator<T>> {
        const all = await this.toArray();
        return fromIterable(all);
    }

    toNativeIterator(): AsyncIterator<T> {
        return new NativeAsyncIterator(this);
    }

    [Symbol.asyncIterator](): AsyncIterator<T> {
        return this.toNativeIterator();
    }

    abstract sequential(): AsyncBeautifulIterator<T>;
    abstract parallel(): AsyncBeautifulIterator<T>;
}

class SequentialAsyncIterator<T> extends AsyncBeautifulIteratorBase<T> {
    constructor(private iter: BeautifulIterator<T> | AsyncBeautifulIterator<T>) {
        super();
    }

    async next(): Promise<Option<T>> {
        return this.iter.next();
    }

    sequential(): AsyncBeautifulIterator<T> {
        return this;
    }

    parallel(): AsyncBeautifulIterator<T> {
        return new ParallelAsyncIterator(this);
    }
}

class ParallelAsyncIterator<T> extends AsyncBeautifulIteratorBase<T> {
    constructor(private iter: AsyncBeautifulIterator<T>) {
        super();
    }

    async next(): Promise<Option<T>> {
        return this.iter.next();
    }

    sequential(): AsyncBeautifulIterator<T> {
        return new SequentialAsyncIterator(this);
    }

    parallel(): AsyncBeautifulIterator<T> {
        return this;
    }

    // Override terminal operations for parallel execution
    async forEach(consumer: Consumer<T>): Promise<void> {
        const all = await this.toArray();
        all.forEach(v => {
            try {
                consumer(v);
            } catch (e) {
                wrapError("parallel:forEach", v, e);
            }
        });
    }

    async forEachAsync(consumer: (val: T) => Promise<void>): Promise<void> {
        const all = await this.toArray();
        await Promise.all(all.map(async v => {
            try {
                await consumer(v);
            } catch (e) {
                wrapError("parallel:forEachAsync", v, e);
            }
        }));
    }

    async toArray(): Promise<T[]> {
        // To truly parallelize intermediate async operations, we need to pull 
        // multiple next() calls concurrently. Since we don't know the end, 
        // we can speculative pull in batches or use a sliding window.
        
        const results: T[] = [];
        const batchSize = 16; // Concurrency limit
        let done = false;

        while (!done) {
            const batch: Promise<Option<T>>[] = [];
            for (let i = 0; i < batchSize; i++) {
                batch.push(this.iter.next());
            }

            const values = await Promise.all(batch);
            for (const val of values) {
                if (val === NONE) {
                    done = true;
                    break;
                }
                results.push(val as T);
            }
        }
        return results;
    }
    
    async reduce<U, V>(collector: Collector<T, U, V>): Promise<V> {
        const all = await this.toArray();
        let acc: U;
        try {
            acc = collector.supplier();
        } catch (e) {
            wrapError("parallel:reduce:supplier", undefined, e);
        }
        for (const item of all) {
            try {
                acc = collector.aggregator(acc, item);
            } catch (e) {
                wrapError("parallel:reduce:aggregator", item, e);
            }
        }
        try {
            return collector.finalizer(acc);
        } catch (e) {
            wrapError("parallel:reduce:finalizer", acc, e);
        }
    }

    async findAsync(predicate: (val: T) => Promise<boolean>): Promise<Option<T>> {
        const all = await this.toArray();
        const checks = await Promise.all(all.map(async v => {
            try {
                return { val: v, ok: await predicate(v) };
            } catch (e) {
                wrapError("parallel:findAsync", v, e);
            }
        }));
        const found = checks.find(c => c.ok);
        return found ? found.val : NONE;
    }

    async everyAsync(predicate: (val: T) => Promise<boolean>): Promise<boolean> {
        const all = await this.toArray();
        const results = await Promise.all(all.map(async v => {
            try {
                return await predicate(v);
            } catch (e) {
                wrapError("parallel:everyAsync", v, e);
            }
        }));
        return results.every(r => r);
    }

    async someAsync(predicate: (val: T) => Promise<boolean>): Promise<boolean> {
        const all = await this.toArray();
        const results = await Promise.all(all.map(async v => {
            try {
                return await predicate(v);
            } catch (e) {
                wrapError("parallel:someAsync", v, e);
            }
        }));
        return results.some(r => r);
    }

    async count(): Promise<number> {
        const all = await this.toArray();
        return all.length;
    }

    async max(comparator: Comparator<T>, initial_val?: T): Promise<any> {
        const all = await this.toArray();
        let result: T | typeof NONE = initial_val !== undefined ? initial_val : NONE;
        for (const val of all) {
            try {
                if (result === NONE || comparator(val, result) > 0) {
                    result = val;
                }
            } catch (e) {
                wrapError("parallel:max", val, e);
            }
        }
        return result;
    }

    async min(comparator: Comparator<T>, initial_val?: T): Promise<any> {
        const all = await this.toArray();
        let result: T | typeof NONE = initial_val !== undefined ? initial_val : NONE;
        for (const val of all) {
            try {
                if (result === NONE || comparator(val, result) < 0) {
                    result = val;
                }
            } catch (e) {
                wrapError("parallel:min", val, e);
            }
        }
        return result;
    }

    async first(): Promise<Option<T>> {
        return this.next();
    }

    async last(): Promise<Option<T>> {
        const all = await this.toArray();
        return all.length > 0 ? all[all.length - 1] : NONE;
    }

    // Stickiness: Intermediate operations on ParallelAsyncIterator should return a ParallelAsyncIterator
    skip(number: number = 1): AsyncBeautifulIterator<T> {
        return new ParallelAsyncIterator(new AsyncSkipped(this.iter, number));
    }

    limit(number: number): AsyncBeautifulIterator<T> {
        return new ParallelAsyncIterator(new AsyncLimited(this.iter, number));
    }

    map<U>(mapper: Mapper<T, U>): AsyncBeautifulIterator<U> {
        return new ParallelAsyncIterator(new AsyncMapped(this.iter, async (v) => mapper(v)));
    }

    mapAsync<U>(mapper: (val: T) => Promise<U>): AsyncBeautifulIterator<U> {
        return new ParallelAsyncIterator(new AsyncMapped(this.iter, mapper));
    }

    filter(predicate: Predicate<T>): AsyncBeautifulIterator<T> {
        return new ParallelAsyncIterator(new AsyncFiltered(this.iter, async (v) => predicate(v)));
    }

    filterAsync(predicate: (val: T) => Promise<boolean>): AsyncBeautifulIterator<T> {
        return new ParallelAsyncIterator(new AsyncFiltered(this.iter, predicate));
    }

    flatmap<U>(mapper: Mapper<T, U[]>): AsyncBeautifulIterator<U> {
        return new ParallelAsyncIterator(new AsyncFlatMapped(this.iter, async (v) => mapper(v)));
    }

    flatmapAsync<U>(mapper: (val: T) => Promise<U[]>): AsyncBeautifulIterator<U> {
        return new ParallelAsyncIterator(new AsyncFlatMapped(this.iter, mapper));
    }

    zip<U>(iter: AsyncBeautifulIterator<U>): AsyncBeautifulIterator<[T, U]> {
        return new ParallelAsyncIterator(new AsyncZipped(this.iter, iter));
    }

    takeWhile(predicate: Predicate<T>): AsyncBeautifulIterator<T> {
        return new ParallelAsyncIterator(new AsyncTakenWhile(this.iter, async (v) => predicate(v)));
    }

    takeWhileAsync(predicate: (val: T) => Promise<boolean>): AsyncBeautifulIterator<T> {
        return new ParallelAsyncIterator(new AsyncTakenWhile(this.iter, predicate));
    }

    dropWhile(predicate: Predicate<T>): AsyncBeautifulIterator<T> {
        return new ParallelAsyncIterator(new AsyncDroppedWhile(this.iter, async (v) => predicate(v)));
    }

    dropWhileAsync(predicate: (val: T) => Promise<boolean>): AsyncBeautifulIterator<T> {
        return new ParallelAsyncIterator(new AsyncDroppedWhile(this.iter, predicate));
    }

    chain(other: AsyncBeautifulIterator<T>): AsyncBeautifulIterator<T> {
        return new ParallelAsyncIterator(new AsyncChained(this.iter, other));
    }

    enumerate(): AsyncBeautifulIterator<[number, T]> {
        return new ParallelAsyncIterator(new AsyncEnumerated(this.iter));
    }
}

class AsyncMapped<T, U> extends AsyncBeautifulIteratorBase<U> {
    constructor(private iter: AsyncBeautifulIterator<T>, private mapper: (val: T) => Promise<U>) {
        super();
    }

    async next(): Promise<Option<U>> {
        const val = await this.iter.next();
        if (val === NONE) return NONE;
        try {
            return await this.mapper(val as T);
        } catch (e) {
            wrapError("mapAsync", val, e);
        }
    }

    sequential(): AsyncBeautifulIterator<U> { return new SequentialAsyncIterator(this); }
    parallel(): AsyncBeautifulIterator<U> { return new ParallelAsyncIterator(this); }
}

class AsyncFiltered<T> extends AsyncBeautifulIteratorBase<T> {
    constructor(private iter: AsyncBeautifulIterator<T>, private predicate: (val: T) => Promise<boolean>) {
        super();
    }

    async next(): Promise<Option<T>> {
        let val: Option<T>;
        while ((val = await this.iter.next()) !== NONE) {
            try {
                if (await this.predicate(val as T)) return val;
            } catch (e) {
                wrapError("filterAsync", val, e);
            }
        }
        return NONE;
    }

    sequential(): AsyncBeautifulIterator<T> { return new SequentialAsyncIterator(this); }
    parallel(): AsyncBeautifulIterator<T> { return new ParallelAsyncIterator(this); }
}

class AsyncSkipped<T> extends AsyncBeautifulIteratorBase<T> {
    private skipped = 0;
    constructor(private iter: AsyncBeautifulIterator<T>, private toSkip: number) { super(); }
    async next(): Promise<Option<T>> {
        while (this.skipped < this.toSkip) {
            if (await this.iter.next() === NONE) {
                this.skipped = this.toSkip;
                return NONE;
            }
            this.skipped++;
        }
        return this.iter.next();
    }
    sequential(): AsyncBeautifulIterator<T> { return new SequentialAsyncIterator(this); }
    parallel(): AsyncBeautifulIterator<T> { return new ParallelAsyncIterator(this); }
}

class AsyncLimited<T> extends AsyncBeautifulIteratorBase<T> {
    private taken = 0;
    constructor(private iter: AsyncBeautifulIterator<T>, private toTake: number) { super(); }
    async next(): Promise<Option<T>> {
        if (this.taken >= this.toTake) return NONE;
        const val = await this.iter.next();
        if (val !== NONE) this.taken++;
        return val;
    }
    sequential(): AsyncBeautifulIterator<T> { return new SequentialAsyncIterator(this); }
    parallel(): AsyncBeautifulIterator<T> { return new ParallelAsyncIterator(this); }
}

class AsyncFlatMapped<T, U> extends AsyncBeautifulIteratorBase<U> {
    private currentBuffer: U[] = [];
    private bufferIndex = 0;
    constructor(private iter: AsyncBeautifulIterator<T>, private mapper: (val: T) => Promise<U[]>) { super(); }
    async next(): Promise<Option<U>> {
        while (this.bufferIndex >= this.currentBuffer.length) {
            const val = await this.iter.next();
            if (val === NONE) return NONE;
            try {
                this.currentBuffer = await this.mapper(val as T);
                this.bufferIndex = 0;
            } catch (e) {
                wrapError("flatmapAsync", val, e);
            }
        }
        return this.currentBuffer[this.bufferIndex++];
    }
    sequential(): AsyncBeautifulIterator<U> { return new SequentialAsyncIterator(this); }
    parallel(): AsyncBeautifulIterator<U> { return new ParallelAsyncIterator(this); }
}

class AsyncZipped<T, U> extends AsyncBeautifulIteratorBase<[T, U]> {
    constructor(private iter1: AsyncBeautifulIterator<T>, private iter2: AsyncBeautifulIterator<U>) { super(); }
    async next(): Promise<Option<[T, U]>> {
        const [v1, v2] = await Promise.all([this.iter1.next(), this.iter2.next()]);
        if (v1 === NONE || v2 === NONE) return NONE;
        return [v1 as T, v2 as U];
    }
    sequential(): AsyncBeautifulIterator<[T, U]> { return new SequentialAsyncIterator(this); }
    parallel(): AsyncBeautifulIterator<[T, U]> { return new ParallelAsyncIterator(this); }
}

class AsyncTakenWhile<T> extends AsyncBeautifulIteratorBase<T> {
    private finished = false;
    constructor(private iter: AsyncBeautifulIterator<T>, private predicate: (val: T) => Promise<boolean>) { super(); }
    async next(): Promise<Option<T>> {
        if (this.finished) return NONE;
        const val = await this.iter.next();
        if (val === NONE) {
            this.finished = true;
            return NONE;
        }
        try {
            if (await this.predicate(val as T)) return val;
            this.finished = true;
            return NONE;
        } catch (e) {
            wrapError("takeWhileAsync", val, e);
        }
    }
    sequential(): AsyncBeautifulIterator<T> { return new SequentialAsyncIterator(this); }
    parallel(): AsyncBeautifulIterator<T> { return new ParallelAsyncIterator(this); }
}

class AsyncDroppedWhile<T> extends AsyncBeautifulIteratorBase<T> {
    private dropped = false;
    constructor(private iter: AsyncBeautifulIterator<T>, private predicate: (val: T) => Promise<boolean>) { super(); }
    async next(): Promise<Option<T>> {
        if (!this.dropped) {
            let val: Option<T>;
            while ((val = await this.iter.next()) !== NONE) {
                try {
                    if (!await this.predicate(val as T)) {
                        this.dropped = true;
                        return val;
                    }
                } catch (e) {
                    wrapError("dropWhileAsync", val, e);
                }
            }
            this.dropped = true;
            return NONE;
        }
        return this.iter.next();
    }
    sequential(): AsyncBeautifulIterator<T> { return new SequentialAsyncIterator(this); }
    parallel(): AsyncBeautifulIterator<T> { return new ParallelAsyncIterator(this); }
}

class AsyncChained<T> extends AsyncBeautifulIteratorBase<T> {
    private firstDone = false;
    constructor(private _first: AsyncBeautifulIterator<T>, private _second: AsyncBeautifulIterator<T>) { super(); }
    async next(): Promise<Option<T>> {
        if (!this.firstDone) {
            const val = await this._first.next();
            if (val !== NONE) return val;
            this.firstDone = true;
        }
        return this._second.next();
    }
    sequential(): AsyncBeautifulIterator<T> { return new SequentialAsyncIterator(this); }
    parallel(): AsyncBeautifulIterator<T> { return new ParallelAsyncIterator(this); }
}

class AsyncEnumerated<T> extends AsyncBeautifulIteratorBase<[number, T]> {
    private index = 0;
    constructor(private iter: AsyncBeautifulIterator<T>) { super(); }
    async next(): Promise<Option<[number, T]>> {
        const val = await this.iter.next();
        if (val === NONE) return NONE;
        return [this.index++, val as T];
    }
    sequential(): AsyncBeautifulIterator<[number, T]> { return new SequentialAsyncIterator(this); }
    parallel(): AsyncBeautifulIterator<[number, T]> { return new ParallelAsyncIterator(this); }
}

// Wrappers
class Skipped<T> extends BeautifulIteratorBase<T> {
    private skipped = 0;

    constructor(private iter: BeautifulIterator<T>, private toSkip: number) {
        super();
    }

    next(): Option<T> {
        while (this.skipped < this.toSkip) {
            if (this.iter.next() === NONE) {
                this.skipped = this.toSkip;
                return NONE;
            }
            this.skipped++;
        }
        return this.iter.next();
    }
}

class Limited<T> extends BeautifulIteratorBase<T> {
    private taken = 0;

    constructor(private iter: BeautifulIterator<T>, private toTake: number) {
        super();
    }

    next(): Option<T> {
        if (this.taken >= this.toTake) {
            return NONE;
        }
        const val = this.iter.next();
        if (val !== NONE) {
            this.taken++;
        }
        return val;
    }
}

class TakenWhile<T> extends BeautifulIteratorBase<T> {
    private finished = false;

    constructor(private iter: BeautifulIterator<T>, private predicate: Predicate<T>) {
        super();
    }

    next(): Option<T> {
        if (this.finished) return NONE;
        const val = this.iter.next();
        if (val === NONE) {
            this.finished = true;
            return NONE;
        }
        try {
            if (this.predicate(val as T)) {
                return val;
            } else {
                this.finished = true;
                return NONE;
            }
        } catch (e) {
            wrapError("takeWhile", val, e);
        }
    }
}

class DroppedWhile<T> extends BeautifulIteratorBase<T> {
    private dropped = false;

    constructor(private iter: BeautifulIterator<T>, private predicate: Predicate<T>) {
        super();
    }

    next(): Option<T> {
        if (!this.dropped) {
            let val: Option<T>;
            while ((val = this.iter.next()) !== NONE) {
                try {
                    if (!this.predicate(val as T)) {
                        this.dropped = true;
                        return val;
                    }
                } catch (e) {
                    wrapError("dropWhile", val, e);
                }
            }
            this.dropped = true;
            return NONE;
        }
        return this.iter.next();
    }
}

class Mapped<T, U> extends BeautifulIteratorBase<U> {
    constructor(private iter: BeautifulIterator<T>, private mapper: Mapper<T, U>) {
        super();
    }

    next(): Option<U> {
        const val = this.iter.next();
        if (val === NONE) return NONE;
        try {
            return this.mapper(val as T);
        } catch (e) {
            wrapError("map", val, e);
        }
    }
}

class Filtered<T> extends BeautifulIteratorBase<T> {
    constructor(private iter: BeautifulIterator<T>, private predicate: Predicate<T>) {
        super();
    }

    next(): Option<T> {
        let val: Option<T>;
        while ((val = this.iter.next()) !== NONE) {
            try {
                if (this.predicate(val as T)) return val;
            } catch (e) {
                wrapError("filter", val, e);
            }
        }
        return NONE;
    }
}

class FlatMapped<T, U> extends BeautifulIteratorBase<U> {
    private currentBuffer: U[] = [];
    private bufferIndex = 0;

    constructor(private iter: BeautifulIterator<T>, private mapper: Mapper<T, U[]>) {
        super();
    }

    next(): Option<U> {
        while (this.bufferIndex >= this.currentBuffer.length) {
            const val = this.iter.next();
            if (val === NONE) return NONE;
            try {
                this.currentBuffer = this.mapper(val as T);
                this.bufferIndex = 0;
            } catch (e) {
                wrapError("flatmap", val, e);
            }
        }
        return this.currentBuffer[this.bufferIndex++];
    }
}

class Zipped<T, U> extends BeautifulIteratorBase<[T, U]> {
    constructor(private iter1: BeautifulIterator<T>, private iter2: BeautifulIterator<U>) {
        super();
    }

    next(): Option<[T, U]> {
        const v1 = this.iter1.next();
        const v2 = this.iter2.next();
        if (v1 === NONE || v2 === NONE) return NONE;
        return [v1 as T, v2 as U];
    }
}

class Chained<T> extends BeautifulIteratorBase<T> {
    private firstDone = false;

    constructor(private _first: BeautifulIterator<T>, private _second: BeautifulIterator<T>) {
        super();
    }

    next(): Option<T> {
        if (!this.firstDone) {
            const val = this._first.next();
            if (val !== NONE) return val;
            this.firstDone = true;
        }
        return this._second.next();
    }
}

class Enumerated<T> extends BeautifulIteratorBase<[number, T]> {
    private index = 0;

    constructor(private iter: BeautifulIterator<T>) {
        super();
    }

    next(): Option<[number, T]> {
        const val = this.iter.next();
        if (val === NONE) return NONE;
        return [this.index++, val as T];
    }
}

// Creation
class NativeIteratorHolder<T> extends BeautifulIteratorBase<T> {
    nativeIter: Iterator<T>;

    constructor(iter: Iterator<T>) {
        super();
        this.nativeIter = iter;
    }

    next(): Option<T> {
        const value = this.nativeIter.next();
        if (value.done) {
            return NONE;
        }
        return value.value;
    }
}

class NativeIterator<T> implements Iterator<T> {
    constructor(private iter: BeautifulIterator<T>) {}

    next(): IteratorResult<T> {
        const val = this.iter.next();
        if (val === NONE) {
            return { done: true, value: undefined };
        }
        return { done: false, value: val as T };
    }
}

class NativeAsyncIterator<T> implements AsyncIterator<T> {
    constructor(private iter: AsyncBeautifulIterator<T>) {}

    async next(): Promise<IteratorResult<T>> {
        const val = await this.iter.next();
        if (val === NONE) {
            return { done: true, value: undefined };
        }
        return { done: false, value: val as T };
    }
}

class NativeAsyncIteratorHolder<T> extends AsyncBeautifulIteratorBase<T> {
    nativeIter: AsyncIterator<T>;

    constructor(iter: AsyncIterator<T>) {
        super();
        this.nativeIter = iter;
    }

    async next(): Promise<Option<T>> {
        const value = await this.nativeIter.next();
        if (value.done) {
            return NONE;
        }
        return value.value;
    }

    sequential(): AsyncBeautifulIterator<T> { return new SequentialAsyncIterator(this); }
    parallel(): AsyncBeautifulIterator<T> { return new ParallelAsyncIterator(this); }
}

class RangeHolder extends BeautifulIteratorBase<number> {
    current: number;
    constructor(min: number = 0, private _max: number = Number.MAX_SAFE_INTEGER, private step: number = 1) {
        super();
        this.current = min - step;
    }

    next(): Option<number> {
        this.current += this.step;
        if (this.current < this._max) {
            return this.current;
        } else {
            return NONE;
        }
    }
}

class SupplierHolder<T> extends BeautifulIteratorBase<T> {
    constructor(private supplier: Supplier<Option<T>>) {
        super();
    }
    next(): Option<T> {
        return this.supplier();
    }
}

class AsyncSupplierHolder<T> extends AsyncBeautifulIteratorBase<T> {
    constructor(private supplier: () => Promise<Option<T>>) {
        super();
    }
    async next(): Promise<Option<T>> {
        return await this.supplier();
    }
    sequential(): AsyncBeautifulIterator<T> { return new SequentialAsyncIterator(this); }
    parallel(): AsyncBeautifulIterator<T> { return new ParallelAsyncIterator(this); }
}

/**
 * Creates a BeautifulIterator from an Iterable.
 */
export function fromIterable<T>(iterable: Iterable<T>): BeautifulIterator<T> {
    return new NativeIteratorHolder(iterable[Symbol.iterator]());
}

/**
 * Creates a BeautifulIterator from an existing Iterator.
 */
export function fromIterator<T>(iterator: Iterator<T>): BeautifulIterator<T> {
    return new NativeIteratorHolder(iterator);
}

/**
 * Creates a BeautifulIterator from a supplier function.
 * The supplier should return NONE when exhausted.
 */
export function fromSupplier<T>(supplier: Supplier<Option<T>>): BeautifulIterator<T> {
    return new SupplierHolder(supplier);
}

/**
 * Creates a BeautifulIterator from a generator function.
 */
export function fromGenerator<T>(generator: () => Generator<T>): BeautifulIterator<T> {
    return new NativeIteratorHolder(generator());
}

/**
 * Creates an AsyncBeautifulIterator from an AsyncIterable.
 */
export function fromAsyncIterable<T>(iterable: AsyncIterable<T>): AsyncBeautifulIterator<T> {
    return new NativeAsyncIteratorHolder(iterable[Symbol.asyncIterator]());
}

/**
 * Creates an AsyncBeautifulIterator from an existing AsyncIterator.
 */
export function fromAsyncIterator<T>(iterator: AsyncIterator<T>): AsyncBeautifulIterator<T> {
    return new NativeAsyncIteratorHolder(iterator);
}

/**
 * Creates an AsyncBeautifulIterator from an asynchronous supplier function.
 * The supplier should return NONE when exhausted.
 */
export function fromAsyncSupplier<T>(supplier: () => Promise<Option<T>>): AsyncBeautifulIterator<T> {
    return new AsyncSupplierHolder(supplier);
}

/**
 * Creates an AsyncBeautifulIterator from an asynchronous generator function.
 */
export function fromAsyncGenerator<T>(generator: () => AsyncGenerator<T>): AsyncBeautifulIterator<T> {
    return new NativeAsyncIteratorHolder(generator());
}

/**
 * Creates a BeautifulIterator from a single value.
 */
export function of<T>(value: T): BeautifulIterator<T> {
    let done = false;
    return fromSupplier(() => {
        if (done) return NONE;
        done = true;
        return value;
    });
}

/**
 * Creates an empty BeautifulIterator.
 */
export function empty<T>(): BeautifulIterator<T> {
    return fromSupplier(() => NONE as Option<T>);
}

/**
 * Creates a BeautifulIterator that yields a range of numbers.
 * @param min Start value (inclusive).
 * @param max End value (exclusive).
 * @param step Increment value.
 */
export function range(min: number = 0, max: number = Number.MAX_SAFE_INTEGER, step: number = 1): BeautifulIterator<number> {
    return new RangeHolder(min, max, step);
}

/**
 * Predefined collectors for use with .reduce()
 */
export namespace Collectors {
    /** Collects elements into an array. */
    export const toArray = <T>(): Collector<T, T[], T[]> => ({
        supplier: () => [],
        aggregator: (acc, val) => { acc.push(val); return acc; },
        finalizer: (acc) => acc
    });

    /** 
     * Collects enumerated elements [index, value] into an array, 
     * preserving their original order even in parallel mode.
     */
    export const sequencedToArray = <T>(): Collector<[number, T], T[], T[]> => ({
        supplier: () => [],
        aggregator: (acc, [index, val]) => {
            acc[index] = val;
            return acc;
        },
        finalizer: (acc) => acc
    });

    /** Collects unique elements into a Set. */
    export const toSet = <T>(): Collector<T, Set<T>, Set<T>> => ({
        supplier: () => new Set<T>(),
        aggregator: (acc, val) => { acc.add(val); return acc; },
        finalizer: (acc) => acc
    });

    /** Joins string elements with a separator. */
    export const joining = (separator: string = ""): Collector<string, string[], string> => ({
        supplier: () => [],
        aggregator: (acc, val) => { acc.push(val); return acc; },
        finalizer: (acc) => acc.join(separator)
    });

    /** Counts elements. */
    export const counting = <T>(): Collector<T, { count: number }, number> => ({
        supplier: () => ({ count: 0 }),
        aggregator: (acc, val) => { acc.count++; return acc; },
        finalizer: (acc) => acc.count
    });

    /** Sums numeric elements. */
    export const summing = (): Collector<number, { sum: number }, number> => ({
        supplier: () => ({ sum: 0 }),
        aggregator: (acc, val) => { acc.sum += val; return acc; },
        finalizer: (acc) => acc.sum
    });
}

/**
 * Predefined comparators for use with .max() and .min()
 */
export namespace Comparators {
    /** Standard natural order comparator for primitives. */
    export const natural = <T extends string | number | boolean>(a: T, b: T): number => {
        if (a < b) return -1;
        if (a > b) return 1;
        return 0;
    };

    /** Reverses the given comparator. */
    export const reverse = <T>(comparator: Comparator<T>): Comparator<T> => (a, b) => -comparator(a, b);
}

/**
 * Predefined predicates for use with .filter()
 */
export namespace Predicates {
    /** Returns true if the value is null. */
    export const isNull = <T>(val: T | null): val is null => val === null;
    /** Returns true if the value is NOT null. */
    export const isNotNull = <T>(val: T | null): val is T => val !== null;
}
