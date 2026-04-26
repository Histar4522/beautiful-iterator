import {
    BeautifulIterator,
    AsyncBeautifulIterator,
    Option,
    Collector,
    Mapper,
    Predicate,
    Consumer,
    Comparator,
    NONE
} from "./interfaces.js";
import { wrapError } from "./errors.js";

/**
 * Registry for circular dependencies.
 * This will be populated by the respective operation modules.
 * @internal
 */
export const _internalRegistry: any = {
    Sync: {},
    Async: {},
    Factories: {}
};

/**
 * Common base class for synchronous iterators.
 */
export abstract class BeautifulIteratorBase<T> implements BeautifulIterator<T> {
    abstract next(): Option<T>;

    skip(number: number = 1): BeautifulIterator<T> {
        return new _internalRegistry.Sync.Skipped(this, number);
    }

    limit(number: number): BeautifulIterator<T> {
        return new _internalRegistry.Sync.Limited(this, number);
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
        return new _internalRegistry.Sync.Mapped(this, mapper);
    }

    filter(predicate: Predicate<T>): BeautifulIterator<T> {
        return new _internalRegistry.Sync.Filtered(this, predicate);
    }

    flatmap<U>(mapper: Mapper<T, U[]>): BeautifulIterator<U> {
        return new _internalRegistry.Sync.FlatMapped(this, mapper);
    }

    zip<U>(iter: BeautifulIterator<U>): BeautifulIterator<[T, U]> {
        return new _internalRegistry.Sync.Zipped(this, iter);
    }

    takeWhile(predicate: Predicate<T>): BeautifulIterator<T> {
        return new _internalRegistry.Sync.TakenWhile(this, predicate);
    }

    dropWhile(predicate: Predicate<T>): BeautifulIterator<T> {
        return new _internalRegistry.Sync.DroppedWhile(this, predicate);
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
        return new _internalRegistry.Sync.Chained(this, other);
    }

    enumerate(): BeautifulIterator<[number, T]> {
        return new _internalRegistry.Sync.Enumerated(this);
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
        return new _internalRegistry.Sync.NativeIterator(this);
    }

    [Symbol.iterator](): Iterator<T> {
        return this.toNativeIterator();
    }

    toAsync(): AsyncBeautifulIterator<T> {
        return new _internalRegistry.Async.SequentialAsyncIterator(this);
    }
}

/**
 * Common base class for asynchronous iterators.
 */
export abstract class AsyncBeautifulIteratorBase<T> implements AsyncBeautifulIterator<T> {
    abstract next(): Promise<Option<T>>;

    skip(number: number = 1): AsyncBeautifulIterator<T> {
        return new _internalRegistry.Async.AsyncSkipped(this, number);
    }

    limit(number: number): AsyncBeautifulIterator<T> {
        return new _internalRegistry.Async.AsyncLimited(this, number);
    }

    map<U>(mapper: Mapper<T, U>): AsyncBeautifulIterator<U> {
        return new _internalRegistry.Async.AsyncMapped(this, async (v: any) => mapper(v as T));
    }

    mapAsync<U>(mapper: (val: T) => Promise<U>): AsyncBeautifulIterator<U> {
        return new _internalRegistry.Async.AsyncMapped(this, mapper);
    }

    filter(predicate: Predicate<T>): AsyncBeautifulIterator<T> {
        return new _internalRegistry.Async.AsyncFiltered(this, async (v: any) => predicate(v as T));
    }

    filterAsync(predicate: (val: T) => Promise<boolean>): AsyncBeautifulIterator<T> {
        return new _internalRegistry.Async.AsyncFiltered(this, predicate);
    }

    flatmap<U>(mapper: Mapper<T, U[]>): AsyncBeautifulIterator<U> {
        return new _internalRegistry.Async.AsyncFlatMapped(this, async (v: any) => mapper(v as T));
    }

    flatmapAsync<U>(mapper: (val: T) => Promise<U[]>): AsyncBeautifulIterator<U> {
        return new _internalRegistry.Async.AsyncFlatMapped(this, mapper);
    }

    zip<U>(iter: AsyncBeautifulIterator<U>): AsyncBeautifulIterator<[T, U]> {
        return new _internalRegistry.Async.AsyncZipped(this, iter);
    }

    takeWhile(predicate: Predicate<T>): AsyncBeautifulIterator<T> {
        return new _internalRegistry.Async.AsyncTakenWhile(this, async (v: any) => predicate(v as T));
    }

    takeWhileAsync(predicate: (val: T) => Promise<boolean>): AsyncBeautifulIterator<T> {
        return new _internalRegistry.Async.AsyncTakenWhile(this, predicate);
    }

    dropWhile(predicate: Predicate<T>): AsyncBeautifulIterator<T> {
        return new _internalRegistry.Async.AsyncDroppedWhile(this, async (v: any) => predicate(v as T));
    }

    dropWhileAsync(predicate: (val: T) => Promise<boolean>): AsyncBeautifulIterator<T> {
        return new _internalRegistry.Async.AsyncDroppedWhile(this, predicate);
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
        return new _internalRegistry.Async.AsyncChained(this, other);
    }

    enumerate(): AsyncBeautifulIterator<[number, T]> {
        return new _internalRegistry.Async.AsyncEnumerated(this);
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
        return _internalRegistry.Factories.fromIterable(all);
    }

    toNativeIterator(): AsyncIterator<T> {
        return new _internalRegistry.Async.NativeAsyncIterator(this);
    }

    [Symbol.asyncIterator](): AsyncIterator<T> {
        return this.toNativeIterator();
    }

    abstract sequential(): AsyncBeautifulIterator<T>;
    abstract parallel(): AsyncBeautifulIterator<T>;
}
