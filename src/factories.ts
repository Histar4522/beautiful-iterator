import { BeautifulIterator, AsyncBeautifulIterator, Option, Supplier, NONE } from "./interfaces.js";
import {
    NativeIteratorHolder,
    NativeAsyncIteratorHolder,
    SupplierHolder,
    AsyncSupplierHolder,
    RangeHolder
} from "./holders.js";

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
 * Creates a BeautifulIterator with a single value.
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
 * Creates a BeautifulIterator for a range of numbers.
 */
export function range(min: number = 0, max: number = Number.MAX_SAFE_INTEGER, step: number = 1): BeautifulIterator<number> {
    return new RangeHolder(min, max, step);
}

// Populate registry
import { _internalRegistry } from "./base.js";
Object.assign(_internalRegistry.Factories, {
    fromIterable
});
