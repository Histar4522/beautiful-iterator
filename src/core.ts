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
import { fromIterable } from "./factories.js";

/**
 * Common base class for synchronous iterators.
 */
export abstract class BeautifulIteratorBase<T> implements BeautifulIterator<T> {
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

/**
 * Common base class for asynchronous iterators.
 */
export abstract class AsyncBeautifulIteratorBase<T> implements AsyncBeautifulIterator<T> {
    abstract next(): Promise<Option<T>>;

    skip(number: number = 1): AsyncBeautifulIterator<T> {
        return new AsyncSkipped(this, number);
    }

    limit(number: number): AsyncBeautifulIterator<T> {
        return new AsyncLimited(this, number);
    }

    map<U>(mapper: Mapper<T, U>): AsyncBeautifulIterator<U> {
        return new AsyncMapped<T, U>(this, async (v) => mapper(v as T));
    }

    mapAsync<U>(mapper: (val: T) => Promise<U>): AsyncBeautifulIterator<U> {
        return new AsyncMapped(this, mapper);
    }

    filter(predicate: Predicate<T>): AsyncBeautifulIterator<T> {
        return new AsyncFiltered<T>(this, async (v) => predicate(v as T));
    }

    filterAsync(predicate: (val: T) => Promise<boolean>): AsyncBeautifulIterator<T> {
        return new AsyncFiltered(this, predicate);
    }

    flatmap<U>(mapper: Mapper<T, U[]>): AsyncBeautifulIterator<U> {
        return new AsyncFlatMapped<T, U>(this, async (v) => mapper(v as T));
    }

    flatmapAsync<U>(mapper: (val: T) => Promise<U[]>): AsyncBeautifulIterator<U> {
        return new AsyncFlatMapped(this, mapper);
    }

    zip<U>(iter: AsyncBeautifulIterator<U>): AsyncBeautifulIterator<[T, U]> {
        return new AsyncZipped(this, iter);
    }

    takeWhile(predicate: Predicate<T>): AsyncBeautifulIterator<T> {
        return new AsyncTakenWhile<T>(this, async (v) => predicate(v as T));
    }

    takeWhileAsync(predicate: (val: T) => Promise<boolean>): AsyncBeautifulIterator<T> {
        return new AsyncTakenWhile(this, predicate);
    }

    dropWhile(predicate: Predicate<T>): AsyncBeautifulIterator<T> {
        return new AsyncDroppedWhile<T>(this, async (v) => predicate(v as T));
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

export class SequentialAsyncIterator<T> extends AsyncBeautifulIteratorBase<T> {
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

export class ParallelAsyncIterator<T> extends AsyncBeautifulIteratorBase<T> {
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
        const found = checks.find(c => c && c.ok);
        return found ? found.val : NONE;
    }

    async everyAsync(predicate: (val: T) => Promise<boolean>): Promise<boolean> {
        const all = await this.toArray();
        const checks = await Promise.all(all.map(async v => {
            try {
                return await predicate(v);
            } catch (e) {
                wrapError("parallel:everyAsync", v, e);
            }
        }));
        return checks.every(ok => ok);
    }

    async someAsync(predicate: (val: T) => Promise<boolean>): Promise<boolean> {
        const all = await this.toArray();
        const checks = await Promise.all(all.map(async v => {
            try {
                return await predicate(v);
            } catch (e) {
                wrapError("parallel:someAsync", v, e);
            }
        }));
        return checks.some(ok => ok);
    }

    async count(): Promise<number> {
        const all = await this.toArray();
        return all.length;
    }

    async max(comparator: (a: T, b: T) => number, initial_val?: T): Promise<any> {
        const all = await this.toArray();
        let result: T | typeof NONE = initial_val !== undefined ? initial_val : NONE;
        for (const val of all) {
            if (result === NONE || comparator(val, result as T) > 0) {
                result = val;
            }
        }
        return result;
    }

    async min(comparator: (a: T, b: T) => number, initial_val?: T): Promise<any> {
        const all = await this.toArray();
        let result: T | typeof NONE = initial_val !== undefined ? initial_val : NONE;
        for (const val of all) {
            if (result === NONE || comparator(val, result as T) < 0) {
                result = val;
            }
        }
        return result;
    }

    async first(): Promise<Option<T>> {
        return this.iter.next();
    }

    async last(): Promise<Option<T>> {
        const all = await this.toArray();
        return all.length > 0 ? all[all.length - 1] : NONE;
    }
}

export class AsyncMapped<T, U> extends AsyncBeautifulIteratorBase<U> {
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

export class AsyncFiltered<T> extends AsyncBeautifulIteratorBase<T> {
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

export class AsyncSkipped<T> extends AsyncBeautifulIteratorBase<T> {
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

export class AsyncLimited<T> extends AsyncBeautifulIteratorBase<T> {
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

export class AsyncFlatMapped<T, U> extends AsyncBeautifulIteratorBase<U> {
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

export class AsyncZipped<T, U> extends AsyncBeautifulIteratorBase<[T, U]> {
    constructor(private iter1: AsyncBeautifulIterator<T>, private iter2: AsyncBeautifulIterator<U>) { super(); }
    async next(): Promise<Option<[T, U]>> {
        const [v1, v2] = await Promise.all([this.iter1.next(), this.iter2.next()]);
        if (v1 === NONE || v2 === NONE) return NONE;
        return [v1 as T, v2 as U];
    }
    sequential(): AsyncBeautifulIterator<[T, U]> { return new SequentialAsyncIterator(this); }
    parallel(): AsyncBeautifulIterator<[T, U]> { return new ParallelAsyncIterator(this); }
}

export class AsyncTakenWhile<T> extends AsyncBeautifulIteratorBase<T> {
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

export class AsyncDroppedWhile<T> extends AsyncBeautifulIteratorBase<T> {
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

export class AsyncChained<T> extends AsyncBeautifulIteratorBase<T> {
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

export class AsyncEnumerated<T> extends AsyncBeautifulIteratorBase<[number, T]> {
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

export class NativeAsyncIterator<T> implements AsyncIterator<T> {
    constructor(private iter: AsyncBeautifulIterator<T>) {}

    async next(): Promise<IteratorResult<T>> {
        const val = await this.iter.next();
        if (val === NONE) {
            return { done: true, value: undefined };
        }
        return { done: false, value: val as T };
    }
}

export class Skipped<T> extends BeautifulIteratorBase<T> {
    private skipped = 0;
    constructor(private iter: BeautifulIterator<T>, private toSkip: number) { super(); }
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

export class Limited<T> extends BeautifulIteratorBase<T> {
    private taken = 0;
    constructor(private iter: BeautifulIterator<T>, private toTake: number) { super(); }
    next(): Option<T> {
        if (this.taken >= this.toTake) return NONE;
        const val = this.iter.next();
        if (val !== NONE) this.taken++;
        return val;
    }
}

export class TakenWhile<T> extends BeautifulIteratorBase<T> {
    private finished = false;
    constructor(private iter: BeautifulIterator<T>, private predicate: Predicate<T>) { super(); }
    next(): Option<T> {
        if (this.finished) return NONE;
        const val = this.iter.next();
        if (val === NONE) {
            this.finished = true;
            return NONE;
        }
        try {
            if (this.predicate(val as T)) return val;
            this.finished = true;
            return NONE;
        } catch (e) {
            wrapError("takeWhile", val, e);
        }
    }
}

export class DroppedWhile<T> extends BeautifulIteratorBase<T> {
    private dropped = false;
    constructor(private iter: BeautifulIterator<T>, private predicate: Predicate<T>) { super(); }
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

export class Mapped<T, U> extends BeautifulIteratorBase<U> {
    constructor(private iter: BeautifulIterator<T>, private mapper: Mapper<T, U>) { super(); }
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

export class Filtered<T> extends BeautifulIteratorBase<T> {
    constructor(private iter: BeautifulIterator<T>, private predicate: Predicate<T>) { super(); }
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

export class FlatMapped<T, U> extends BeautifulIteratorBase<U> {
    private currentBuffer: U[] = [];
    private bufferIndex = 0;
    constructor(private iter: BeautifulIterator<T>, private mapper: Mapper<T, U[]>) { super(); }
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

export class Zipped<T, U> extends BeautifulIteratorBase<[T, U]> {
    constructor(private iter1: BeautifulIterator<T>, private iter2: BeautifulIterator<U>) { super(); }
    next(): Option<[T, U]> {
        const v1 = this.iter1.next();
        const v2 = this.iter2.next();
        if (v1 === NONE || v2 === NONE) return NONE;
        return [v1 as T, v2 as U];
    }
}

export class Chained<T> extends BeautifulIteratorBase<T> {
    private firstDone = false;
    constructor(private _first: BeautifulIterator<T>, private _second: BeautifulIterator<T>) { super(); }
    next(): Option<T> {
        if (!this.firstDone) {
            const val = this._first.next();
            if (val !== NONE) return val;
            this.firstDone = true;
        }
        return this._second.next();
    }
}

export class Enumerated<T> extends BeautifulIteratorBase<[number, T]> {
    private index = 0;
    constructor(private iter: BeautifulIterator<T>) { super(); }
    next(): Option<[number, T]> {
        const val = this.iter.next();
        if (val === NONE) return NONE;
        return [this.index++, val as T];
    }
}

export class NativeIterator<T> implements Iterator<T> {
    constructor(private iter: BeautifulIterator<T>) {}
    next(): IteratorResult<T> {
        const val = this.iter.next();
        if (val === NONE) return { done: true, value: undefined };
        return { done: false, value: val as T };
    }
}
