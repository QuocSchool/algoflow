import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { performance } from 'node:perf_hooks';


function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function generateArray(n, dist, seed = 2026) {
  const rng = mulberry32(seed + n * 31);
  if (dist === 'random') {
    return Array.from({ length: n }, () => 1 + Math.floor(rng() * 10000));
  }
  if (dist === 'reversed') {
    return Array.from({ length: n }, (_, i) => n - i);
  }
  if (dist === 'nearly_sorted') {
    const arr = Array.from({ length: n }, (_, i) => i + 1);
    const swaps = Math.max(1, Math.floor(n * 0.05));
    for (let s = 0; s < swaps; s++) {
      const idx = Math.floor(rng() * (n - 1));
      const tmp = arr[idx];
      arr[idx] = arr[idx + 1];
      arr[idx + 1] = tmp;
    }
    return arr;
  }
  throw new Error('Unknown dist: ' + dist);
}


let _qsStack = new Int32Array(256);
let _benchSink = 0;

function runSortKernel(a, algo) {
  const n = a.length;
  if (algo === 'bubble') {
    for (let end = n - 1; end > 0; end--) {
      let changed = false;
      for (let j = 0; j < end; j++) {
        if (a[j] > a[j + 1]) {
          const tmp = a[j];
          a[j] = a[j + 1];
          a[j + 1] = tmp;
          changed = true;
        }
      }
      if (!changed) break;
    }
  } else if (algo === 'selection') {
    for (let i = 0; i < n - 1; i++) {
      let min = i;
      for (let j = i + 1; j < n; j++) {
        if (a[j] < a[min]) min = j;
      }
      if (min !== i) {
        const tmp = a[i];
        a[i] = a[min];
        a[min] = tmp;
      }
    }
  } else if (algo === 'insertion') {
    for (let i = 1; i < n; i++) {
      const key = a[i];
      let j = i - 1;
      while (j >= 0 && a[j] > key) {
        a[j + 1] = a[j];
        j--;
      }
      a[j + 1] = key;
    }
  } else if (algo === 'quick') {
    if (n > 1) {
      const needCap = Math.max(64, n * 2 + 8);
      if (_qsStack.length < needCap) _qsStack = new Int32Array(needCap);
      let sp = 0;
      _qsStack[sp++] = 0;
      _qsStack[sp++] = n - 1;
      while (sp > 0) {
        const hi = _qsStack[--sp];
        const lo = _qsStack[--sp];
        if (lo >= hi) continue;
        const pivot = a[hi];
        let i = lo;
        for (let j = lo; j < hi; j++) {
          if (a[j] <= pivot) {
            const tmp = a[i];
            a[i] = a[j];
            a[j] = tmp;
            i++;
          }
        }
        const tmp = a[i];
        a[i] = a[hi];
        a[hi] = tmp;
        if (i - 1 - lo > hi - (i + 1)) {
          if (lo < i - 1) {
            _qsStack[sp++] = lo;
            _qsStack[sp++] = i - 1;
          }
          if (i + 1 < hi) {
            _qsStack[sp++] = i + 1;
            _qsStack[sp++] = hi;
          }
        } else {
          if (i + 1 < hi) {
            _qsStack[sp++] = i + 1;
            _qsStack[sp++] = hi;
          }
          if (lo < i - 1) {
            _qsStack[sp++] = lo;
            _qsStack[sp++] = i - 1;
          }
        }
      }
    }
  }
  return a[0] ^ a[n - 1];
}

function countSortOps(src, algo) {
  const a = src.slice();
  const n = a.length;
  let comparisons = 0;
  let moves = 0;

  if (algo === 'bubble') {
    for (let end = n - 1; end > 0; end--) {
      let changed = false;
      for (let j = 0; j < end; j++) {
        comparisons++;
        if (a[j] > a[j + 1]) {
          const tmp = a[j];
          a[j] = a[j + 1];
          a[j + 1] = tmp;
          moves++;
          changed = true;
        }
      }
      if (!changed) break;
    }
  } else if (algo === 'selection') {
    for (let i = 0; i < n - 1; i++) {
      let min = i;
      for (let j = i + 1; j < n; j++) {
        comparisons++;
        if (a[j] < a[min]) min = j;
      }
      if (min !== i) {
        const tmp = a[i];
        a[i] = a[min];
        a[min] = tmp;
        moves++;
      }
    }
  } else if (algo === 'insertion') {
    for (let i = 1; i < n; i++) {
      const key = a[i];
      let j = i - 1;
      while (j >= 0) {
        comparisons++;
        if (a[j] > key) {
          a[j + 1] = a[j];
          moves++;
          j--;
        } else {
          break;
        }
      }
      a[j + 1] = key;
      moves++;
    }
  } else if (algo === 'quick') {
    if (n > 1) {
      const stack = [[0, n - 1]];
      while (stack.length > 0) {
        const [lo, hi] = stack.pop();
        if (lo >= hi) continue;
        const pivot = a[hi];
        let i = lo - 1;
        for (let j = lo; j < hi; j++) {
          comparisons++;
          if (a[j] <= pivot) {
            i++;
            if (i !== j) {
              const tmp = a[i];
              a[i] = a[j];
              a[j] = tmp;
              moves++;
            }
          }
        }
        if (i + 1 !== hi) {
          const tmp = a[i + 1];
          a[i + 1] = a[hi];
          a[hi] = tmp;
          moves++;
        }
        const p = i + 1;
        // push larger first
        if (p - 1 - lo > hi - (p + 1)) {
          if (lo < p - 1) stack.push([lo, p - 1]);
          if (p + 1 < hi) stack.push([p + 1, hi]);
        } else {
          if (p + 1 < hi) stack.push([p + 1, hi]);
          if (lo < p - 1) stack.push([lo, p - 1]);
        }
      }
    }
  }

  // Verify sorted
  for (let i = 1; i < n; i++) {
    if (a[i - 1] > a[i]) throw new Error(`Sort verification failed for ${algo}!`);
  }
  return { comparisons, moves };
}

function measureSortRuntime(src, algo, trials = 5) {
  const n = src.length;
  const work = new Array(n);

  // Warmup JIT
  const warmups = n <= 1000 ? 20 : 5;
  for (let w = 0; w < warmups; w++) {
    for (let k = 0; k < n; k++) work[k] = src[k];
    _benchSink ^= runSortKernel(work, algo) | 0;
  }

  const minWindowMs = 25;
  const batchSize = n <= 200 ? 100 : n <= 1000 ? 10 : 1;
  const maxIters = n <= 200 ? 50000 : n <= 1000 ? 5000 : 200;

  const samples = [];
  for (let t = 0; t < trials; t++) {
    let iters = 0;
    let totalMs = 0;
    const t0 = performance.now();
    while (iters < maxIters) {
      for (let b = 0; b < batchSize; b++) {
        for (let k = 0; k < n; k++) work[k] = src[k];
        _benchSink ^= runSortKernel(work, algo) | 0;
      }
      iters += batchSize;
      totalMs = performance.now() - t0;
      if (totalMs >= minWindowMs) break;
    }

    const tc0 = performance.now();
    for (let it = 0; it < iters; it++) {
      for (let k = 0; k < n; k++) work[k] = src[k];
      _benchSink ^= work[0] | 0;
    }
    const copyMs = performance.now() - tc0;
    const netMs = totalMs - copyMs;
    samples.push(Math.max(0.0001, (netMs > 0 ? netMs : totalMs) / iters));
  }

  samples.sort((x, y) => x - y);
  const medianMs = samples[Math.floor(samples.length / 2)];
  const meanMs = samples.reduce((a, b) => a + b, 0) / samples.length;
  return { medianMs, meanMs, medianUs: medianMs * 1000, samplesMs: samples };
}

function runSearchKernel(a, algo, target) {
  if (algo === 'linear') {
    for (let i = 0; i < a.length; i++) {
      if (a[i] === target) return i;
    }
    return -1;
  }
  let lo = 0;
  let hi = a.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (a[mid] === target) return mid;
    if (a[mid] < target) lo = mid + 1;
    else hi = mid - 1;
  }
  return -1;
}

function countSearchOps(a, algo, target) {
  let comparisons = 0;
  if (algo === 'linear') {
    for (let i = 0; i < a.length; i++) {
      comparisons++;
      if (a[i] === target) return { comparisons, foundIndex: i };
    }
    return { comparisons, foundIndex: -1 };
  }
  let lo = 0;
  let hi = a.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    comparisons++;
    if (a[mid] === target) return { comparisons, foundIndex: mid };
    if (a[mid] < target) lo = mid + 1;
    else hi = mid - 1;
  }
  return { comparisons, foundIndex: -1 };
}

function measureSearchRuntime(arr, algo, target, trials = 5) {
  for (let w = 0; w < 50; w++) {
    _benchSink ^= runSearchKernel(arr, algo, target) | 0;
  }
  const batchSize = algo === 'binary' ? 5000 : arr.length >= 100000 ? 50 : 500;
  const minWindowMs = 20;
  const maxIters = 1000000;

  const samples = [];
  for (let t = 0; t < trials; t++) {
    let iters = 0;
    let elapsedMs = 0;
    const t0 = performance.now();
    while (iters < maxIters) {
      for (let b = 0; b < batchSize; b++) {
        _benchSink ^= runSearchKernel(arr, algo, target) | 0;
      }
      iters += batchSize;
      elapsedMs = performance.now() - t0;
      if (elapsedMs >= minWindowMs) break;
    }
    samples.push(Math.max(0.000001, elapsedMs / iters));
  }
  samples.sort((x, y) => x - y);
  const medianMs = samples[Math.floor(samples.length / 2)];
  return { medianMs, medianUs: medianMs * 1000 };
}

// Run all benchmarks
const sortSizes = [100, 500, 1000, 2000, 5000];
const sortDists = ['random', 'reversed', 'nearly_sorted'];
const sortAlgos = ['bubble', 'selection', 'insertion', 'quick'];

const sortResults = [];
console.log('Running Sorting Benchmarks...');
for (const dist of sortDists) {
  for (const n of sortSizes) {
    const src = generateArray(n, dist);
    for (const algo of sortAlgos) {
      const ops = countSortOps(src, algo);
      const timing = measureSortRuntime(src, algo, 5);
      const row = {
        dist,
        n,
        algo,
        comparisons: ops.comparisons,
        moves: ops.moves,
        totalOps: ops.comparisons + ops.moves,
        medianMs: Number(timing.medianMs.toFixed(4)),
        medianUs: Number(timing.medianUs.toFixed(2))
      };
      sortResults.push(row);
      console.log(`  [${dist.padEnd(13)}] n=${String(n).padStart(4)} ${algo.padEnd(10)} cmp=${String(ops.comparisons).padStart(8)} mov=${String(ops.moves).padStart(8)} time=${timing.medianUs.toFixed(1)} us (${timing.medianMs.toFixed(3)} ms)`);
    }
  }
}

// Also test UI default array [42, 18, 35, 7, 29, 50, 12, 24]
const defaultArr = [42, 18, 35, 7, 29, 50, 12, 24];
const defaultSortResults = sortAlgos.map((algo) => {
  const ops = countSortOps(defaultArr, algo);
  const timing = measureSortRuntime(defaultArr, algo, 5);
  return {
    algo,
    n: defaultArr.length,
    comparisons: ops.comparisons,
    moves: ops.moves,
    totalOps: ops.comparisons + ops.moves,
    medianUs: Number(timing.medianUs.toFixed(3))
  };
});

// Search Benchmarks
const searchSizes = [1000, 10000, 50000, 100000, 500000];
const searchAlgos = ['linear', 'binary'];
const searchResults = [];

console.log('\nRunning Searching Benchmarks...');
for (const n of searchSizes) {
  const arr = Array.from({ length: n }, (_, i) => i * 2 + 1); // odd numbers: 1, 3, 5, ..., 2n-1
  const cases = [
    { key: 'first', label: 'Đầu mảng', target: arr[0] },
    { key: 'middle', label: 'Giữa mảng', target: arr[(n - 1) >> 1] },
    { key: 'last', label: 'Cuối mảng', target: arr[n - 1] },
    { key: 'missing', label: 'Không tồn tại', target: n * 2 }
  ];
  for (const c of cases) {
    for (const algo of searchAlgos) {
      const ops = countSearchOps(arr, algo, c.target);
      const timing = measureSearchRuntime(arr, algo, c.target, 5);
      const row = {
        n,
        caseKey: c.key,
        caseLabel: c.label,
        target: c.target,
        algo,
        comparisons: ops.comparisons,
        foundIndex: ops.foundIndex,
        medianUs: Number(timing.medianUs.toFixed(4))
      };
      searchResults.push(row);
      console.log(`  n=${String(n).padStart(6)} [${c.key.padEnd(7)}] ${algo.padEnd(6)} cmp=${String(ops.comparisons).padStart(6)} idx=${String(ops.foundIndex).padStart(6)} time=${timing.medianUs.toFixed(4)} us`);
    }
  }
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(__dirname, '..', 'BaoCao', 'data');
fs.mkdirSync(outDir, { recursive: true });

const payload = {
  generatedAt: new Date().toISOString(),
  nodeVersion: process.version,
  benchSink: _benchSink,
  defaultArray: defaultArr,
  defaultSortResults,
  sortResults,
  searchResults
};

fs.writeFileSync(path.join(outDir, 'benchmark_results.json'), JSON.stringify(payload, null, 2), 'utf8');

// Also write clean CSVs
const sortCsvLines = ['distribution,n,algorithm,comparisons,moves,total_ops,median_ms,median_us'];
for (const r of sortResults) {
  sortCsvLines.push(`${r.dist},${r.n},${r.algo},${r.comparisons},${r.moves},${r.totalOps},${r.medianMs},${r.medianUs}`);
}
fs.writeFileSync(path.join(outDir, 'sort_benchmarks.csv'), sortCsvLines.join('\n') + '\n', 'utf8');

const searchCsvLines = ['n,case,algorithm,comparisons,found_index,median_us'];
for (const r of searchResults) {
  searchCsvLines.push(`${r.n},${r.caseKey},${r.algo},${r.comparisons},${r.foundIndex},${r.medianUs}`);
}
fs.writeFileSync(path.join(outDir, 'search_benchmarks.csv'), searchCsvLines.join('\n') + '\n', 'utf8');

console.log('\nSaved benchmark results to:', outDir);
