import {
    AsyncBeautifulIterator,
    BeautifulIterator,
    Option,
    NONE,
    Consumer,
    Collector
} from "./interfaces.js";
import { AsyncBeautifulIteratorBase } from "./base.js";
import { wrapError } from "./errors.js";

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

    // Parallel versions of max/min could be more complex, but we'll use toArray-based for simplicity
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

// Populate registry
import { _internalRegistry } from "./base.js";
Object.assign(_internalRegistry.Async, {
    SequentialAsyncIterator,
    ParallelAsyncIterator
});
