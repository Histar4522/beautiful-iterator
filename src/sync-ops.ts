import { BeautifulIterator, Option, Predicate, Mapper, NONE } from "./interfaces.js";
import { BeautifulIteratorBase } from "./base.js";
import { wrapError } from "./errors.js";

export class Skipped<T> extends BeautifulIteratorBase<T> {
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

export class Limited<T> extends BeautifulIteratorBase<T> {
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

export class TakenWhile<T> extends BeautifulIteratorBase<T> {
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

export class DroppedWhile<T> extends BeautifulIteratorBase<T> {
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

export class Mapped<T, U> extends BeautifulIteratorBase<U> {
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

export class Filtered<T> extends BeautifulIteratorBase<T> {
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

export class FlatMapped<T, U> extends BeautifulIteratorBase<U> {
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

export class Zipped<T, U> extends BeautifulIteratorBase<[T, U]> {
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

export class Chained<T> extends BeautifulIteratorBase<T> {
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

export class Enumerated<T> extends BeautifulIteratorBase<[number, T]> {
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

export class NativeIterator<T> implements Iterator<T> {
    constructor(private iter: BeautifulIterator<T>) {}

    next(): IteratorResult<T> {
        const val = this.iter.next();
        if (val === NONE) {
            return { done: true, value: undefined };
        }
        return { done: false, value: val as T };
    }
}

// Populate registry
import { _internalRegistry } from "./base.js";
Object.assign(_internalRegistry.Sync, {
    Skipped,
    Limited,
    TakenWhile,
    DroppedWhile,
    Mapped,
    Filtered,
    FlatMapped,
    Zipped,
    Chained,
    Enumerated,
    NativeIterator
});
