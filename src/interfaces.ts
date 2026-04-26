import {
    NONE,
    Option,
    Predicate,
    Consumer,
    Supplier,
    Mapper,
    Aggregator,
    Comparator,
    Collector
} from "./types.js";

export * from "./types.js";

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

    /** Filters elements based on a synchronous predicate. */
    filter(predicate: Predicate<T>): AsyncBeautifulIterator<T>;

    /** Filters elements based on an asynchronous predicate. */
    filterAsync(predicate: (val: T) => Promise<boolean>): AsyncBeautifulIterator<T>;

    /** Flattens elements using a synchronous mapper. */
    flatmap<U>(mapper: Mapper<T, U[]>): AsyncBeautifulIterator<U>;

    /** Flattens elements using an asynchronous mapper. */
    flatmapAsync<U>(mapper: (val: T) => Promise<U[]>): AsyncBeautifulIterator<U>;

    /** Zips this iterator with another asynchronous iterator. */
    zip<U>(iter: AsyncBeautifulIterator<U>): AsyncBeautifulIterator<[T, U]>;

    /** Yields elements as long as a synchronous predicate is true. */
    takeWhile(predicate: Predicate<T>): AsyncBeautifulIterator<T>;

    /** Yields elements as long as an asynchronous predicate is true. */
    takeWhileAsync(predicate: (val: T) => Promise<boolean>): AsyncBeautifulIterator<T>;

    /** Skips elements as long as a synchronous predicate is true. */
    dropWhile(predicate: Predicate<T>): AsyncBeautifulIterator<T>;

    /** Skips elements as long as an asynchronous predicate is true. */
    dropWhileAsync(predicate: (val: T) => Promise<boolean>): AsyncBeautifulIterator<T>;

    /** Counts the remaining elements asynchronously. */
    count(): Promise<number>;

    /** Executes a synchronous consumer for each element. */
    forEach(consumer: Consumer<T>): Promise<void>;

    /** Executes an asynchronous consumer for each element. */
    forEachAsync(consumer: (val: T) => Promise<void>): Promise<void>;

    /** Collects remaining elements into an array asynchronously. */
    toArray(): Promise<T[]>;

    /** Finds the first element matching a synchronous predicate. */
    find(predicate: Predicate<T>): Promise<Option<T>>;

    /** Finds the first element matching an asynchronous predicate. */
    findAsync(predicate: (val: T) => Promise<boolean>): Promise<Option<T>>;

    /** Returns true if all elements match a synchronous predicate. */
    every(predicate: Predicate<T>): Promise<boolean>;

    /** Returns true if all elements match an asynchronous predicate. */
    everyAsync(predicate: (val: T) => Promise<boolean>): Promise<boolean>;

    /** Returns true if any element matches a synchronous predicate. */
    some(predicate: Predicate<T>): Promise<boolean>;

    /** Returns true if any element matches an asynchronous predicate. */
    someAsync(predicate: (val: T) => Promise<boolean>): Promise<boolean>;

    /** Alias for every. */
    all(predicate: Predicate<T>): Promise<boolean>;

    /** Alias for everyAsync. */
    allAsync(predicate: (val: T) => Promise<boolean>): Promise<boolean>;

    /** Alias for some. */
    any(predicate: Predicate<T>): Promise<boolean>;

    /** Alias for someAsync. */
    anyAsync(predicate: (val: T) => Promise<boolean>): Promise<boolean>;

    /** Returns the maximum element asynchronously. */
    max(comparator: Comparator<T>): Promise<Option<T>>;
    max(comparator: Comparator<T>, initial_val: T): Promise<T>;

    /** Returns the minimum element asynchronously. */
    min(comparator: Comparator<T>): Promise<Option<T>>;
    min(comparator: Comparator<T>, initial_val: T): Promise<T>;

    /** Chains this iterator with another asynchronous iterator. */
    chain(other: AsyncBeautifulIterator<T>): AsyncBeautifulIterator<T>;

    /** Pairs each element with its index. */
    enumerate(): AsyncBeautifulIterator<[number, T]>;

    /** Returns the first remaining element asynchronously. */
    first(): Promise<Option<T>>;

    /** Returns the last remaining element asynchronously. */
    last(): Promise<Option<T>>;

    /** Reduces the iterator asynchronously. */
    reduce<U, V>(collector: Collector<T, U, V>): Promise<V>;

    /** Switches to sequential processing mode. */
    sequential(): AsyncBeautifulIterator<T>;

    /** Switches to parallel processing mode. */
    parallel(): AsyncBeautifulIterator<T>;

    /** Converts this asynchronous iterator to a synchronous one (use with caution). */
    toSync(): Promise<BeautifulIterator<T>>;

    /** Converts this to a native JavaScript AsyncIterator. */
    toNativeIterator(): AsyncIterator<T>;

    /** Makes compatible with the AsyncIterable protocol. */
    [Symbol.asyncIterator](): AsyncIterator<T>;
}
