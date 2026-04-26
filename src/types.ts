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

/** A function that returns true or false for a given value asynchronously. */
export type AsyncPredicate<T> = (val: T) => Promise<boolean>;

/** A function that consumes a value. */
export type Consumer<T> = (val: T) => void;

/** A function that consumes a value asynchronously. */
export type AsyncConsumer<T> = (val: T) => Promise<void>;

/** A function that supplies a value. */
export type Supplier<T> = () => T;

/** A function that supplies a value asynchronously. */
export type AsyncSupplier<T> = () => Promise<T>;

/** A function that maps a value of type T to type U. */
export type Mapper<T, U> = (val: T) => U;

/** A function that maps a value of type T to type U asynchronously. */
export type AsyncMapper<T, U> = (val: T) => Promise<U>;

/** A function that aggregates a value into an accumulator. */
export type Aggregator<T, U> = (sum: T, val: U) => T;

/** A function that compares two values. */
export type Comparator<T> = (a: T, b: T) => number;

/**
 * Definition of a collector used in reduce operations.
 */
export type Collector<T, U, V> = {
    supplier: Supplier<U>,
    aggregator: Aggregator<U, T>,
    finalizer: Mapper<U, V>,
};
