import { AsyncBeautifulIterator, Option, NONE } from "./interfaces.js";
import { AsyncBeautifulIteratorBase } from "./base.js";
import { wrapError } from "./errors.js";
import { SequentialAsyncIterator, ParallelAsyncIterator } from "./async-modes.js";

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

// Populate registry
import { _internalRegistry } from "./base.js";
Object.assign(_internalRegistry.Async, {
    AsyncMapped,
    AsyncFiltered,
    AsyncSkipped,
    AsyncLimited,
    AsyncFlatMapped,
    AsyncZipped,
    AsyncTakenWhile,
    AsyncDroppedWhile,
    AsyncChained,
    AsyncEnumerated,
    NativeAsyncIterator
});
