import { Option, Supplier, NONE, AsyncBeautifulIterator } from "./interfaces.js";
import { BeautifulIteratorBase, AsyncBeautifulIteratorBase } from "./base.js";
import { SequentialAsyncIterator, ParallelAsyncIterator } from "./async-modes.js";

export class NativeIteratorHolder<T> extends BeautifulIteratorBase<T> {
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

export class NativeAsyncIteratorHolder<T> extends AsyncBeautifulIteratorBase<T> {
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

export class RangeHolder extends BeautifulIteratorBase<number> {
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

export class SupplierHolder<T> extends BeautifulIteratorBase<T> {
    constructor(private supplier: Supplier<Option<T>>) {
        super();
    }
    next(): Option<T> {
        return this.supplier();
    }
}

export class AsyncSupplierHolder<T> extends AsyncBeautifulIteratorBase<T> {
    constructor(private supplier: () => Promise<Option<T>>) {
        super();
    }
    async next(): Promise<Option<T>> {
        return await this.supplier();
    }
    sequential(): AsyncBeautifulIterator<T> { return new SequentialAsyncIterator(this); }
    parallel(): AsyncBeautifulIterator<T> { return new ParallelAsyncIterator(this); }
}
