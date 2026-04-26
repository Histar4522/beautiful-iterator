import { Collector, Comparator, Predicate } from "./types.js";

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
