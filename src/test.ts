import { fromIterable, range, Collector, Collectors, Comparators, Predicates, IteratorError } from './index.js';

const toArrayCollector: Collector<any, any[], any[]> = {
    supplier: () => [],
    aggregator: (acc, val) => {
        acc.push(val);
        return acc;
    },
    finalizer: (acc) => acc
};

function test() {
    const nums = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    const iter = fromIterable(nums);

    const result = iter
        .filter(n => n % 2 === 0)
        .map(n => n * 2)
        .skip(1)
        .flatmap(n => [n, n + 1])
        .reduce(toArrayCollector);

    console.log('Result:', result);
    const expected = [8, 9, 12, 13, 16, 17, 20, 21];
    if (JSON.stringify(result) === JSON.stringify(expected)) {
        console.log('Main Chain Test Passed!');
    } else {
        console.log('Main Chain Test Failed!');
        process.exit(1);
    }

    // Test Zip
    const iter1 = fromIterable([1, 2, 3, 4, 5]);
    const iter2 = fromIterable(['a', 'b', 'c']);
    const zipped = iter1.zip(iter2).toArray();
    console.log('Zipped:', zipped);
    const expectedZip = [[1, 'a'], [2, 'b'], [3, 'c']];
    if (JSON.stringify(zipped) === JSON.stringify(expectedZip)) {
        console.log('Zip Test Passed!');
    } else {
        console.log('Zip Test Failed!');
        process.exit(1);
    }

    // Test Limit
    const limited = range(0, 100).limit(5).toArray();
    console.log('Limited:', limited);
    const expectedLimit = [0, 1, 2, 3, 4];
    if (JSON.stringify(limited) === JSON.stringify(expectedLimit)) {
        console.log('Limit Test Passed!');
    } else {
        console.log('Limit Test Failed!');
        process.exit(1);
    }

    // Test find, every, some
    const r = range(1, 10);
    const found = r.find(n => n >= 5);
    if (found === 5) {
        console.log('Find Test Passed!');
    } else {
        console.log('Find Test Failed! Got:', found);
        process.exit(1);
    }

    if (range(1, 5).every(n => n < 5)) {
        console.log('Every Test Passed!');
    } else {
        console.log('Every Test Failed!');
    }

    if (range(1, 5).some(n => n === 3)) {
        console.log('Some Test Passed!');
    } else {
        console.log('Some Test Failed!');
    }

    // Test takeWhile, dropWhile
    const taken = range(1, 10).takeWhile(n => n < 5).toArray();
    console.log('TakenWhile:', taken);
    if (JSON.stringify(taken) === JSON.stringify([1, 2, 3, 4])) {
        console.log('TakeWhile Test Passed!');
    } else {
        console.log('TakeWhile Test Failed!');
        process.exit(1);
    }

    const dropped = range(1, 10).dropWhile(n => n < 5).toArray();
    console.log('DroppedWhile:', dropped);
    if (JSON.stringify(dropped) === JSON.stringify([5, 6, 7, 8, 9])) {
        console.log('DropWhile Test Passed!');
    } else {
        console.log('DropWhile Test Failed!');
        process.exit(1);
    }

    // Test first, last
    if (range(1, 10).first() === 1) {
        console.log('First Test Passed!');
    } else {
        console.log('First Test Failed!');
        process.exit(1);
    }

    if (range(1, 10).last() === 9) {
        console.log('Last Test Passed!');
    } else {
        console.log('Last Test Failed!');
        process.exit(1);
    }

    // Test all, any
    if (range(1, 5).all(n => n < 5) && !range(1, 6).all(n => n < 5)) {
        console.log('All Test Passed!');
    } else {
        console.log('All Test Failed!');
        process.exit(1);
    }

    if (range(1, 5).any(n => n === 3) && !range(1, 5).any(n => n === 10)) {
        console.log('Any Test Passed!');
    } else {
        console.log('Any Test Failed!');
        process.exit(1);
    }

    // Test max, min
    const numComp = (a: number, b: number) => a - b;
    if (range(1, 10).max(numComp) === 9) {
        console.log('Max Test Passed!');
    } else {
        console.log('Max Test Failed!');
        process.exit(1);
    }

    if (range(1, 10).min(numComp) === 1) {
        console.log('Min Test Passed!');
    } else {
        console.log('Min Test Failed!');
        process.exit(1);
    }

    if (range(1, 10).max(numComp, 100) === 100) {
        console.log('Max with Initial Test Passed!');
    } else {
        console.log('Max with Initial Test Failed!');
        process.exit(1);
    }

    // Test chain
    const chained = range(1, 4).chain(range(4, 7)).toArray();
    console.log('Chained:', chained);
    if (JSON.stringify(chained) === JSON.stringify([1, 2, 3, 4, 5, 6])) {
        console.log('Chain Test Passed!');
    } else {
        console.log('Chain Test Failed!');
        process.exit(1);
    }

    // Test enumerate
    const enumerated = range(10, 13).enumerate().toArray();
    console.log('Enumerated:', enumerated);
    const expectedEnum = [[0, 10], [1, 11], [2, 12]];
    if (JSON.stringify(enumerated) === JSON.stringify(expectedEnum)) {
        console.log('Enumerate Test Passed!');
    } else {
        console.log('Enumerate Test Failed!');
        process.exit(1);
    }

    // Test predefined values
    const sum = range(1, 11).reduce(Collectors.summing());
    if (sum === 55) {
        console.log('Summing Collector Passed!');
    } else {
        console.log('Summing Collector Failed! Got:', sum);
        process.exit(1);
    }

    const joined = fromIterable(['a', 'b', 'c']).reduce(Collectors.joining(','));
    if (joined === 'a,b,c') {
        console.log('Joining Collector Passed!');
    } else {
        console.log('Joining Collector Failed! Got:', joined);
        process.exit(1);
    }

    if (range(1, 10).max(Comparators.natural) === 9) {
        console.log('Natural Comparator Passed!');
    } else {
        console.log('Natural Comparator Failed!');
        process.exit(1);
    }

    const filtered = fromIterable([1, null, 2]).filter(Predicates.isNotNull).toArray();
    console.log('Filtered IsNotNull:', filtered);
    if (JSON.stringify(filtered) === JSON.stringify([1, 2])) {
        console.log('IsNotNull Predicate Passed!');
    } else {
        console.log('IsNotNull Predicate Failed! Got:', JSON.stringify(filtered));
        process.exit(1);
    }

    // Test Symbol.iterator (for...of)
    const collected: number[] = [];
    for (const n of range(1, 4)) {
        collected.push(n);
    }
    console.log('for...of result:', collected);
    if (JSON.stringify(collected) === JSON.stringify([1, 2, 3])) {
        console.log('for...of Test Passed!');
    } else {
        console.log('for...of Test Failed! Got:', collected);
        process.exit(1);
    }
}

async function testAsync() {
    console.log('Starting Async Tests...');
    const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

    // Sequential
    const startSeq = Date.now();
    await range(1, 4).toAsync().sequential().forEachAsync(async (n) => {
        await wait(100);
        console.log('Seq:', n);
    });
    const endSeq = Date.now();
    console.log('Sequential took:', endSeq - startSeq);
    if (endSeq - startSeq >= 300) {
        console.log('Sequential Async Test Passed!');
    } else {
        console.log('Sequential Async Test Failed!');
        process.exit(1);
    }

    // Parallel
    const startPar = Date.now();
    await range(1, 4).toAsync().parallel().forEachAsync(async (n) => {
        await wait(100);
        console.log('Par:', n);
    });
    const endPar = Date.now();
    console.log('Parallel took:', endPar - startPar);
    if (endPar - startPar < 200) {
        console.log('Parallel Async Test Passed!');
    } else {
        console.log('Parallel Async Test Failed!');
        process.exit(1);
    }

    // Parallel Map
    const startParMap = Date.now();
    const parMapResult = await range(1, 4).toAsync().parallel().mapAsync(async n => {
        await wait(100);
        return n * 10;
    }).toArray();
    const endParMap = Date.now();
    console.log('Parallel Map Result:', parMapResult);
    console.log('Parallel Map took:', endParMap - startParMap);
    if (endParMap - startParMap < 400 && JSON.stringify(parMapResult) === JSON.stringify([10, 20, 30])) {
        console.log('Parallel Map Test Passed!');
    } else {
        console.log('Parallel Map Test Failed!');
        process.exit(1);
    }

    // Async Map
    const result = await range(1, 4).toAsync().mapAsync(async n => n * 10).toArray();
    console.log('Async Map Result:', result);
    if (JSON.stringify(result) === JSON.stringify([10, 20, 30])) {
        console.log('Async Map Test Passed!');
    } else {
        console.log('Async Map Test Failed!');
        process.exit(1);
    }

    // Test sequencedToArray
    const start = Date.now();
    const sequenced = await range(0, 5).enumerate().toAsync().parallel().mapAsync(async ([i, n]) => {
        // Mock varying processing times
        await wait(100 - (i * 20)); 
        return [i, n * 10] as [number, number];
    }).reduce(Collectors.sequencedToArray());
    console.log('Sequenced:', sequenced);
    if (JSON.stringify(sequenced) === JSON.stringify([0, 10, 20, 30, 40])) {
        console.log('SequencedToArray Test Passed!');
    } else {
        console.log('SequencedToArray Test Failed!');
        process.exit(1);
    }

    // New Async Methods Tests
    console.log('Testing new async methods...');
    
    // skip, limit
    const skipLimit = await range(1, 10).toAsync().skip(2).limit(3).toArray();
    if (JSON.stringify(skipLimit) === JSON.stringify([3, 4, 5])) {
        console.log('Async Skip/Limit Test Passed!');
    } else {
        console.log('Async Skip/Limit Test Failed! Got:', skipLimit);
        process.exit(1);
    }

    // flatmapAsync
    const flatmapped = await range(1, 3).toAsync().flatmapAsync(async n => [n, n * 10]).toArray();
    if (JSON.stringify(flatmapped) === JSON.stringify([1, 10, 2, 20])) {
        console.log('Async FlatMap Test Passed!');
    } else {
        console.log('Async FlatMap Test Failed! Got:', flatmapped);
        process.exit(1);
    }

    // takeWhileAsync, dropWhileAsync
    const taken = await range(1, 10).toAsync().takeWhileAsync(async n => n < 4).toArray();
    if (JSON.stringify(taken) === JSON.stringify([1, 2, 3])) {
        console.log('Async TakeWhile Test Passed!');
    } else {
        console.log('Async TakeWhile Test Failed! Got:', taken);
        process.exit(1);
    }

    const dropped = await range(1, 10).toAsync().dropWhileAsync(async n => n < 7).toArray();
    if (JSON.stringify(dropped) === JSON.stringify([7, 8, 9])) {
        console.log('Async DropWhile Test Passed!');
    } else {
        console.log('Async DropWhile Test Failed! Got:', dropped);
        process.exit(1);
    }

    // findAsync, everyAsync, someAsync
    const found = await range(1, 10).toAsync().findAsync(async n => n === 5);
    if (found === 5) {
        console.log('Async Find Test Passed!');
    } else {
        console.log('Async Find Test Failed!');
        process.exit(1);
    }

    if (await range(1, 5).toAsync().everyAsync(async n => n < 5)) {
        console.log('Async Every Test Passed!');
    } else {
        console.log('Async Every Test Failed!');
        process.exit(1);
    }

    if (await range(1, 5).toAsync().someAsync(async n => n === 3)) {
        console.log('Async Some Test Passed!');
    } else {
        console.log('Async Some Test Failed!');
        process.exit(1);
    }

    // max, min
    const numComp = (a: number, b: number) => a - b;
    if (await range(1, 10).toAsync().max(numComp) === 9) {
        console.log('Async Max Test Passed!');
    } else {
        console.log('Async Max Test Failed!');
        process.exit(1);
    }

    if (await range(1, 10).toAsync().min(numComp) === 1) {
        console.log('Async Min Test Passed!');
    } else {
        console.log('Async Min Test Failed!');
        process.exit(1);
    }

    // chain, enumerate
    const chained = await range(1, 3).toAsync().chain(range(3, 5).toAsync()).toArray();
    if (JSON.stringify(chained) === JSON.stringify([1, 2, 3, 4])) {
        console.log('Async Chain Test Passed!');
    } else {
        console.log('Async Chain Test Failed!');
        process.exit(1);
    }

    const enumerated = await range(10, 12).toAsync().enumerate().toArray();
    if (JSON.stringify(enumerated) === JSON.stringify([[0, 10], [1, 11]])) {
        console.log('Async Enumerate Test Passed!');
    } else {
        console.log('Async Enumerate Test Failed!');
        process.exit(1);
    }

    // first, last, count
    if (await range(1, 10).toAsync().first() === 1) {
        console.log('Async First Test Passed!');
    } else {
        console.log('Async First Test Failed!');
        process.exit(1);
    }

    if (await range(1, 10).toAsync().last() === 9) {
        console.log('Async Last Test Passed!');
    } else {
        console.log('Async Last Test Failed!');
        process.exit(1);
    }

    if (await range(1, 11).toAsync().count() === 10) {
        console.log('Async Count Test Passed!');
    } else {
        console.log('Async Count Test Failed!');
        process.exit(1);
    }

    // toSync
    const syncIter = await range(1, 4).toAsync().toSync();
    const syncArray = syncIter.toArray();
    if (JSON.stringify(syncArray) === JSON.stringify([1, 2, 3])) {
        console.log('Async toSync Test Passed!');
    } else {
        console.log('Async toSync Test Failed! Got:', syncArray);
        process.exit(1);
    }

    // for await...of
    const collectedAsync: number[] = [];
    for await (const n of range(1, 4).toAsync()) {
        collectedAsync.push(n);
    }
    console.log('for await...of result:', collectedAsync);
    if (JSON.stringify(collectedAsync) === JSON.stringify([1, 2, 3])) {
        console.log('for await...of Test Passed!');
    } else {
        console.log('for await...of Test Failed! Got:', collectedAsync);
        process.exit(1);
    }
}

async function testErrors() {
    console.log('Starting Error Tests...');

    // Sync Error
    try {
        range(1, 10).map(n => {
            if (n === 5) throw new Error("Five is bad");
            return n;
        }).toArray();
        console.log('Sync Error Test Failed (No throw)!');
        process.exit(1);
    } catch (e) {
        if (e instanceof IteratorError && e.operation === "map" && e.value === 5) {
            console.log('Sync Error Test Passed!');
        } else {
            console.log('Sync Error Test Failed! Got:', e);
            process.exit(1);
        }
    }

    // Async Error
    try {
        await range(1, 10).toAsync().mapAsync(async n => {
            if (n === 3) throw new Error("Three is bad");
            return n;
        }).toArray();
        console.log('Async Error Test Failed (No throw)!');
        process.exit(1);
    } catch (e) {
        if (e instanceof IteratorError && e.operation === "mapAsync" && e.value === 3) {
            console.log('Async Error Test Passed!');
        } else {
            console.log('Async Error Test Failed! Got:', e);
            process.exit(1);
        }
    }

    // Parallel Error
    try {
        await range(1, 10).toAsync().parallel().forEachAsync(async n => {
            if (n === 2) throw new Error("Two is bad");
        });
        console.log('Parallel Error Test Failed (No throw)!');
        process.exit(1);
    } catch (e) {
        // Parallel forEachAsync uses await Promise.all, so it should throw the first error it encounters.
        if (e instanceof IteratorError && e.operation === "parallel:forEachAsync" && e.value === 2) {
            console.log('Parallel Error Test Passed!');
        } else {
            console.log('Parallel Error Test Failed! Got:', e);
            process.exit(1);
        }
    }
}

async function runAll() {
    test();
    await testAsync();
    await testErrors();
}

runAll();
