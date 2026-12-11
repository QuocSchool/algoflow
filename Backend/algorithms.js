/* ==========================================================================
   ALGOFLOW — BACKEND CORE ENGINE (PURE LOGIC, ZERO DOM DEPENDENCIES)
   Contains:
   - Algorithm metadata & Big-O definitions (algorithmInfo)
   - Input array & CSV/TXT parsers (parseArrayText, extractArrayFromImportedText)
   - Immutable simulation frame generators (buildSortFrames, buildSearchFrames)
   - Zero-allocation pure benchmarking kernels & microsecond timers
   - Interactive Quiz checkpoint generator & evaluator
   ========================================================================== */

const algorithmInfo = {
  bubble: {
    name: "Bubble Sort (Sắp xếp nổi bọt)",
    badge: "BUBBLE SORT (SẮP XẾP NỔI BỌT)",
    desc: "So sánh hai phần tử liền kề và đổi chỗ nếu chúng sai thứ tự. Sau mỗi lượt, phần tử lớn nhất chưa cố định sẽ nổi dần về cuối mảng.",
    time: "O(n²)",
    space: "O(1)",
    code: [
      "function bubbleSort(a) {",
      "  for (let end = a.length - 1; end > 0; end--) {",
      "    let swapped = false;",
      "    for (let j = 0; j < end; j++) {",
      "      if (a[j] > a[j + 1]) {",
      "        swap(a, j, j + 1);",
      "        swapped = true;",
      "      }",
      "    }",
      "    if (!swapped) break;",
      "  }",
      "}"
    ]
  },
  selection: {
    name: "Selection Sort (Sắp xếp chọn)",
    badge: "SELECTION SORT (SẮP XẾP CHỌN)",
    desc: "Mỗi lượt tìm phần tử nhỏ nhất trong vùng chưa sắp xếp rồi đổi chỗ nó với phần tử đầu tiên của vùng đó.",
    time: "O(n²)",
    space: "O(1)",
    code: [
      "function selectionSort(a) {",
      "  for (let i = 0; i < a.length - 1; i++) {",
      "    let min = i;",
      "    for (let j = i + 1; j < a.length; j++) {",
      "      if (a[j] < a[min]) {",
      "        min = j;",
      "      }",
      "    }",
      "    if (min !== i) swap(a, i, min);",
      "  }",
      "}"
    ]
  },
  insertion: {
    name: "Insertion Sort (Sắp xếp chèn)",
    badge: "INSERTION SORT (SẮP XẾP CHÈN)",
    desc: "Xem vùng bên trái đã sắp xếp, lấy từng phần tử kế tiếp và dịch các phần tử lớn hơn sang phải để chèn vào đúng vị trí.",
    time: "O(n²)",
    space: "O(1)",
    code: [
      "function insertionSort(a) {",
      "  for (let i = 1; i < a.length; i++) {",
      "    let key = a[i], j = i - 1;",
      "    while (j >= 0 && a[j] > key) {",
      "      a[j + 1] = a[j];",
      "      j--;",
      "    }",
      "    a[j + 1] = key;",
      "  }",
      "}"
    ]
  },
  quick: {
    name: "Quick Sort (Sắp xếp nhanh)",
    badge: "QUICK SORT (SẮP XẾP NHANH)",
    desc: "Chọn một phần tử chốt, phân hoạch phần tử nhỏ hơn hoặc bằng chốt sang trái và lớn hơn sang phải, rồi đệ quy hai vùng còn lại.",
    time: "TB O(n log n) | Xấu O(n²)",
    space: "TB O(log n)",
    code: [
      "function quickSort(a, lo, hi) {",
      "  if (lo < hi) {",
      "    const p = partition(a, lo, hi);",
      "    quickSort(a, lo, p - 1);",
      "    quickSort(a, p + 1, hi);",
      "  }",
      "}",
      "function partition(a, lo, hi) {",
      "  const pivot = a[hi]; let i = lo - 1;",
      "  for (let j = lo; j < hi; j++) {",
      "    if (a[j] <= pivot) {",
      "      i++; swap(a, i, j);",
      "    }",
      "  }",
      "  swap(a, i + 1, hi); return i + 1;",
      "}"
    ]
  },
  linear: {
    name: "Linear Search (Tìm kiếm tuyến tính)",
    badge: "LINEAR SEARCH (TÌM KIẾM TUYẾN TÍNH)",
    desc: "Duyệt tuần tự từ đầu đến cuối mảng, so sánh từng phần tử với giá trị cần tìm và thu thập đầy đủ mọi vị trí trùng khớp.",
    time: "O(n)",
    space: "O(1)",
    code: [
      "function linearSearchAll(a, target) {",
      "  const found = [];",
      "  for (let i = 0; i < a.length; i++) {",
      "    if (a[i] === target) {",
      "      found.push(i);",
      "    }",
      "  }",
      "  return found.length ? found : -1;",
      "}"
    ]
  },
  binary: {
    name: "Binary Search (Tìm kiếm nhị phân)",
    badge: "BINARY SEARCH (TÌM KIẾM NHỊ PHÂN)",
    desc: "Trên mảng đã sắp xếp tăng dần, chia đôi phạm vi tìm kiếm sau mỗi lần so sánh; khi khớp sẽ mở rộng hai bên để thu thập đủ mọi vị trí trùng nhau.",
    time: "O(log n + k)",
    space: "O(1)",
    code: [
      "function binarySearchAll(a, target) {",
      "  let lo = 0, hi = a.length - 1;",
      "  while (lo <= hi) {",
      "    const mid = Math.floor((lo + hi) / 2);",
      "    if (a[mid] === target) return expand(a, mid, target);",
      "    if (a[mid] < target) lo = mid + 1;",
      "    else hi = mid - 1;",
      "  }",
      "  return -1;",
      "}",
      "function expand(a, mid, target) {",
      "  let l = mid, r = mid;",
      "  while (l > 0 && a[l - 1] === target) l--;",
      "  while (r < a.length - 1 && a[r + 1] === target) r++;",
      "  return range(l, r); // tất cả vị trí từ l..r",
      "}"
    ]
  }
};

let _benchSink = 0;
let _qsStack = new Int32Array(256);

function getCategoryAlgoKeys(cat) {
  return cat === "sort" ? ["bubble", "selection", "insertion", "quick"] : ["linear", "binary"];
}

/* ==========================================================================
   INPUT PARSING & FRAME FACTORY
   ========================================================================== */
function parseArrayText(raw) {
  const cleaned = String(raw ?? "").replace(/^\uFEFF/, "").trim();
  if (!cleaned) throw new Error("Bạn hãy nhập ít nhất một số nguyên.");
  const parts = cleaned.split(/[,\s;]+/).filter(Boolean);
  const values = parts.map(Number);
  if (values.some((v) => !Number.isFinite(v) || !Number.isInteger(v))) {
    throw new Error("Dữ liệu chỉ được gồm các số nguyên, phân cách bằng dấu phẩy hoặc khoảng trắng.");
  }
  if (values.length > 60) {
    throw new Error(`Để mô phỏng rõ ràng, vui lòng nhập tối đa 60 phần tử (hiện có ${values.length}).`);
  }
  return values;
}

function extractArrayFromImportedText(rawText) {
  const normalized = String(rawText ?? "").replace(/^\uFEFF/, "").trim();
  if (!normalized) throw new Error("File rỗng, chưa có dữ liệu số nguyên.");
  const lines = normalized.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  // Skip a single text header row commonly exported by spreadsheets (e.g., "value" or "gia_tri")
  const candidate = lines.length > 1 && !/\d/.test(lines[0]) ? lines.slice(1).join("\n") : normalized;
  return parseArrayText(candidate);
}

function isSortedAscending(arr) {
  for (let i = 1; i < arr.length; i++) {
    if (arr[i] < arr[i - 1]) return false;
  }
  return true;
}

function makeFrame({
  a,
  comparing = [],
  swapping = [],
  pivot = [],
  fixed = [],
  found = [],
  pruned = [],
  origIndices = null,
  wasPreSorted = false,
  message = "",
  comparisons = 0,
  moves = 0,
  line = 1,
  vars = []
}) {
  return {
    a: a.slice(),
    comparing: comparing.slice(),
    swapping: swapping.slice(),
    pivot: pivot.slice(),
    fixed: fixed.slice(),
    found: found.slice(),
    pruned: pruned.slice(),
    origIndices: Array.isArray(origIndices) ? origIndices.slice() : null,
    wasPreSorted: Boolean(wasPreSorted),
    message,
    comparisons,
    moves,
    line,
    vars
  };
}

/* ==========================================================================
   SORTING FRAME GENERATORS
   ========================================================================== */
function buildSortFrames(input, algo) {
  const a = input.slice();
  const f = [];
  let comparisons = 0;
  let moves = 0;
  const fixed = new Set();

  f.push(
    makeFrame({
      a,
      message: `Khởi tạo ${algorithmInfo[algo].name} với ${a.length} phần tử.`,
      line: 1,
      vars: [["n", a.length, "teal"], ["trạng_thái", "KHỞI TẠO", ""]]
    })
  );

  if (algo === "bubble") {
    for (let end = a.length - 1; end > 0; end--) {
      let changed = false;
      for (let j = 0; j < end; j++) {
        comparisons++;
        f.push(
          makeFrame({
            a,
            comparing: [j, j + 1],
            fixed: [...fixed],
            message: `So sánh a[${j}]=${a[j]} và a[${j + 1}]=${a[j + 1]}.`,
            comparisons,
            moves,
            line: 5,
            vars: [
              ["giới_hạn", end, "amber"],
              ["j", j, "teal"],
              [`a[${j}]`, a[j], "teal"],
              [`a[${j + 1}]`, a[j + 1], "teal"]
            ]
          })
        );
        if (a[j] > a[j + 1]) {
          [a[j], a[j + 1]] = [a[j + 1], a[j]];
          moves++;
          changed = true;
          f.push(
            makeFrame({
              a,
              swapping: [j, j + 1],
              fixed: [...fixed],
              message: `Hoán đổi ${a[j + 1]} và ${a[j]} để đưa giá trị lớn hơn sang phải.`,
              comparisons,
              moves,
              line: 6,
              vars: [
                ["giới_hạn", end, "amber"],
                ["j", j, "orange"],
                ["đã_đổi", "Đúng", "orange"],
                ["hoán_đổi", `[${j}↔${j + 1}]`, "orange"]
              ]
            })
          );
        }
      }
      fixed.add(end);
      f.push(
        makeFrame({
          a,
          fixed: [...fixed],
          message: `Đã cố định phần tử ${a[end]} tại vị trí #${end}.`,
          comparisons,
          moves,
          line: changed ? 2 : 10,
          vars: [
            ["cố_định", end, "emerald"],
            ["đã_đổi", changed ? "Đúng" : "Không", changed ? "teal" : "amber"]
          ]
        })
      );
      if (!changed) break;
    }
    a.forEach((_, idx) => fixed.add(idx));
  } else if (algo === "selection") {
    for (let i = 0; i < a.length - 1; i++) {
      let min = i;
      f.push(
        makeFrame({
          a,
          pivot: [min],
          fixed: [...fixed],
          message: `Bắt đầu lượt i=${i}, chọn phần tử nhỏ nhất tạm thời #${min} (${a[min]}).`,
          comparisons,
          moves,
          line: 3,
          vars: [
            ["i", i, "teal"],
            ["vị_trí_min", min, "amber"],
            ["a[min]", a[min], "amber"]
          ]
        })
      );

      for (let j = i + 1; j < a.length; j++) {
        comparisons++;
        f.push(
          makeFrame({
            a,
            comparing: [j],
            pivot: [min],
            fixed: [...fixed],
            message: `So sánh ứng viên a[${min}]=${a[min]} với a[${j}]=${a[j]}.`,
            comparisons,
            moves,
            line: 5,
            vars: [
              ["i", i, ""],
              ["j", j, "teal"],
              ["vị_trí_min", min, "amber"],
              [`a[${j}]`, a[j], "teal"]
            ]
          })
        );
        if (a[j] < a[min]) {
          min = j;
          f.push(
            makeFrame({
              a,
              comparing: [i],
              pivot: [min],
              fixed: [...fixed],
              message: `Cập nhật phần tử nhỏ nhất mới: a[${min}]=${a[min]}.`,
              comparisons,
              moves,
              line: 6,
              vars: [
                ["i", i, "teal"],
                ["vị_trí_min", min, "amber"],
                ["a[min]", a[min], "amber"]
              ]
            })
          );
        }
      }

      if (min !== i) {
        [a[i], a[min]] = [a[min], a[i]];
        moves++;
        f.push(
          makeFrame({
            a,
            swapping: [i, min],
            fixed: [...fixed],
            message: `Đổi chỗ a[${i}] với phần tử nhỏ nhất a[${min}] vừa tìm được.`,
            comparisons,
            moves,
            line: 9,
            vars: [
              ["i", i, "orange"],
              ["vị_trí_min", min, "orange"],
              ["hoán_đổi", `[${i}↔${min}]`, "orange"]
            ]
          })
        );
      }

      fixed.add(i);
      f.push(
        makeFrame({
          a,
          fixed: [...fixed],
          message: `Đã cố định vị trí #${i} với giá trị ${a[i]}.`,
          comparisons,
          moves,
          line: 2,
          vars: [["cố_định", i, "emerald"], ["giá_trị", a[i], "emerald"]]
        })
      );
    }
    a.forEach((_, idx) => fixed.add(idx));
  } else if (algo === "insertion") {
    fixed.add(0);
    for (let i = 1; i < a.length; i++) {
      const key = a[i];
      let j = i - 1;
      f.push(
        makeFrame({
          a,
          pivot: [i],
          fixed: [...fixed],
          message: `Lấy giá trị chèn = ${key} tại vị trí #${i} để đưa vào vùng đã sắp xếp.`,
          comparisons,
          moves,
          line: 3,
          vars: [
            ["i", i, "amber"],
            ["giá_trị_chèn", key, "amber"],
            ["j", j, "teal"]
          ]
        })
      );

      while (j >= 0) {
        comparisons++;
        f.push(
          makeFrame({
            a,
            comparing: [j, j + 1],
            fixed: [...fixed],
            message: `So sánh a[${j}]=${a[j]} với giá trị chèn = ${key}.`,
            comparisons,
            moves,
            line: 4,
            vars: [
              ["giá_trị_chèn", key, "amber"],
              ["j", j, "teal"],
              [`a[${j}]`, a[j], "teal"]
            ]
          })
        );
        if (a[j] > key) {
          a[j + 1] = a[j];
          moves++;
          f.push(
            makeFrame({
              a,
              swapping: [j, j + 1],
              fixed: [...fixed],
              message: `Dịch ${a[j]} từ #${j} sang phải vị trí #${j + 1}.`,
              comparisons,
              moves,
              line: 5,
              vars: [
                ["giá_trị_chèn", key, "amber"],
                ["dịch_chuyển", `${j} → ${j + 1}`, "orange"],
                ["j", j - 1, "teal"]
              ]
            })
          );
          j--;
        } else {
          break;
        }
      }

      a[j + 1] = key;
      moves++;
      for (let k = 0; k <= i; k++) fixed.add(k);
      f.push(
        makeFrame({
          a,
          swapping: [j + 1],
          fixed: [...fixed],
          message: `Chèn ${key} vào vị trí đúng #${j + 1}.`,
          comparisons,
          moves,
          line: 8,
          vars: [
            ["vị_trí_chèn", j + 1, "orange"],
            ["giá_trị_chèn", key, "emerald"],
            ["đã_sắp_tới", i, "emerald"]
          ]
        })
      );
    }
    a.forEach((_, idx) => fixed.add(idx));
  } else if (algo === "quick") {
    function partition(low, high) {
      const pivotValue = a[high];
      f.push(
        makeFrame({
          a,
          pivot: [high],
          fixed: [...fixed],
          message: `Phân hoạch [${low}..${high}]: chọn chốt = ${pivotValue} tại #${high}.`,
          comparisons,
          moves,
          line: 9,
          vars: [
            ["đoạn", `${low}..${high}`, "teal"],
            ["chốt", pivotValue, "amber"],
            ["i", low - 1, ""]
          ]
        })
      );

      let i = low - 1;
      for (let j = low; j < high; j++) {
        comparisons++;
        f.push(
          makeFrame({
            a,
            comparing: [j],
            pivot: [high],
            fixed: [...fixed],
            message: `So sánh a[${j}]=${a[j]} với chốt = ${pivotValue}.`,
            comparisons,
            moves,
            line: 11,
            vars: [
              ["chốt", pivotValue, "amber"],
              ["i", i, ""],
              ["j", j, "teal"],
              [`a[${j}]`, a[j], "teal"]
            ]
          })
        );

        if (a[j] <= pivotValue) {
          i++;
          if (i !== j) {
            [a[i], a[j]] = [a[j], a[i]];
            moves++;
            f.push(
              makeFrame({
                a,
                swapping: [i, j],
                pivot: [high],
                fixed: [...fixed],
                message: `${a[i]} ≤ ${pivotValue}: hoán đổi #${i} và #${j}.`,
                comparisons,
                moves,
                line: 12,
                vars: [
                  ["chốt", pivotValue, "amber"],
                  ["i", i, "orange"],
                  ["j", j, "orange"],
                  ["hoán_đổi", `[${i}↔${j}]`, "orange"]
                ]
              })
            );
          }
        }
      }

      if (i + 1 !== high) {
        [a[i + 1], a[high]] = [a[high], a[i + 1]];
        moves++;
        f.push(
          makeFrame({
            a,
            swapping: [i + 1, high],
            fixed: [...fixed],
            message: `Đưa chốt = ${pivotValue} vào vị trí chuẩn #${i + 1}.`,
            comparisons,
            moves,
            line: 15,
            vars: [
              ["vị_trí_chốt", i + 1, "orange"],
              ["chốt", pivotValue, "amber"],
              ["hoán_đổi", `[${i + 1}↔${high}]`, "orange"]
            ]
          })
        );
      }
      return i + 1;
    }

    function qs(low, high) {
      if (low < high) {
        const p = partition(low, high);
        fixed.add(p);
        f.push(
          makeFrame({
            a,
            fixed: [...fixed],
            message: `Phần tử chốt tại #${p} (${a[p]}) đã cố định. Tiếp tục chia hai vùng con.`,
            comparisons,
            moves,
            line: 3,
            vars: [
              ["p", p, "emerald"],
              ["vùng_trái", `${low}..${p - 1}`, "teal"],
              ["vùng_phải", `${p + 1}..${high}`, "teal"]
            ]
          })
        );
        qs(low, p - 1);
        qs(p + 1, high);
      } else if (low === high) {
        fixed.add(low);
        f.push(
          makeFrame({
            a,
            fixed: [...fixed],
            message: `Phần tử đơn tại #${low} (${a[low]}) đã ở đúng vị trí.`,
            comparisons,
            moves,
            line: 2,
            vars: [["phần_tử_đơn", low, "emerald"], ["giá_trị", a[low], "emerald"]]
          })
        );
      }
    }

    qs(0, a.length - 1);
    a.forEach((_, idx) => fixed.add(idx));
  }

  f.push(
    makeFrame({
      a,
      fixed: a.map((_, i) => i),
      message: `${algorithmInfo[algo].name} hoàn tất! Toàn bộ ${a.length} phần tử đã được sắp xếp.`,
      comparisons,
      moves,
      line: algorithmInfo[algo].code.length,
      vars: [
        ["trạng_thái", "ĐÃ SẮP XẾP", "emerald"],
        ["số_so_sánh", comparisons, "teal"],
        ["số_hoán_đổi", moves, "orange"]
      ]
    })
  );

  return f;
}

/* ==========================================================================
   SEARCHING FRAME GENERATORS
   ========================================================================== */
function buildSearchFrames(input, algo, target) {
  let a = input.slice();
  const f = [];
  let comparisons = 0;
  let origIndices = null;
  let wasPreSorted = false;

  if (algo === "binary") {
    wasPreSorted = !isSortedAscending(input);
    const paired = input
      .map((val, origIdx) => ({ val, origIdx }))
      .sort((x, y) => x.val - y.val || x.origIdx - y.origIdx);
    a = paired.map((item) => item.val);
    origIndices = paired.map((item) => item.origIdx);
  }

  const binaryOrigMap = algo === "binary" && wasPreSorted ? origIndices : null;
  const formatFoundList = (indices) => indices.map((idx) => `#${idx}`).join(", ");
  const formatOrigList = (sortedIndices) => {
    if (!origIndices) return formatFoundList(sortedIndices);
    const mapped = sortedIndices.map((idx) => origIndices[idx]).sort((x, y) => x - y);
    return mapped.map((idx) => `#${idx}`).join(", ");
  };

  f.push(
    makeFrame({
      a,
      origIndices: binaryOrigMap,
      wasPreSorted,
      message:
        algo === "binary"
          ? wasPreSorted
            ? `${algorithmInfo.binary.name} đã tự sắp xếp mảng tăng dần (tiền xử lý O(n log n)). Nhãn #i là chỉ số sau sắp xếp (kèm g# là chỉ số gốc). Bắt đầu tìm = ${target}.`
            : `Mảng đầu vào đã tăng dần sẵn (không tốn chi phí sắp xếp trước). Bắt đầu ${algorithmInfo.binary.name} tìm = ${target}.`
          : `Bắt đầu ${algorithmInfo.linear.name} để tìm giá trị = ${target}.`,
      line: 1,
      vars:
        algo === "binary"
          ? [
              ["mục_tiêu", target, "amber"],
              ["n", a.length, "teal"],
              ["tiền_xử_lý", wasPreSorted ? "Tự sắp xếp" : "Đã tăng sẵn", wasPreSorted ? "orange" : "emerald"]
            ]
          : [["mục_tiêu", target, "amber"], ["n", a.length, "teal"]]
    })
  );

  const foundIndices = [];

  if (algo === "linear") {
    const visited = [];
    for (let i = 0; i < a.length; i++) {
      comparisons++;
      f.push(
        makeFrame({
          a,
          comparing: [i],
          found: foundIndices,
          pruned: visited,
          message: `Kiểm tra a[${i}] = ${a[i]} có bằng ${target} không.`,
          comparisons,
          line: 4,
          vars: [
            ["i", i, "teal"],
            [`a[${i}]`, a[i], "teal"],
            ["mục_tiêu", target, "amber"],
            ["đã_thấy", foundIndices.length ? formatFoundList(foundIndices) : "0", foundIndices.length ? "emerald" : ""]
          ]
        })
      );
      if (a[i] === target) {
        foundIndices.push(i);
        f.push(
          makeFrame({
            a,
            found: foundIndices,
            pruned: visited,
            message:
              foundIndices.length === 1
                ? `Tìm thấy ${target} tại vị trí #${i}! Tiếp tục duyệt để kiểm tra các phần tử trùng.`
                : `Tìm thấy thêm ${target} tại vị trí #${i}! (Đã tìm thấy ${foundIndices.length} vị trí: ${formatFoundList(foundIndices)}).`,
            comparisons,
            line: 5,
            vars: [
              ["vị_trí", formatFoundList(foundIndices), "emerald"],
              ["số_lượng", foundIndices.length, "emerald"],
              ["mục_tiêu", target, "amber"]
            ]
          })
        );
      } else {
        visited.push(i);
      }
    }

    if (foundIndices.length > 0) {
      f.push(
        makeFrame({
          a,
          found: foundIndices,
          pruned: visited,
          message:
            foundIndices.length === 1
              ? `Hoàn tất! Tìm thấy duy nhất 1 vị trí của ${target} tại ${formatFoundList(foundIndices)}.`
              : `Hoàn tất! Tìm thấy ${foundIndices.length} vị trí của ${target}: ${formatFoundList(foundIndices)}.`,
          comparisons,
          line: 8,
          vars: [
            ["kết_quả", formatFoundList(foundIndices), "emerald"],
            ["số_lượng", foundIndices.length, "teal"],
            ["mục_tiêu", target, "amber"]
          ]
        })
      );
    } else {
      f.push(
        makeFrame({
          a,
          pruned: a.map((_, idx) => idx),
          message: `Đã duyệt hết mảng nhưng không tìm thấy giá trị ${target}.`,
          comparisons,
          line: 8,
          vars: [["kết_quả", "KHÔNG THẤY (-1)", "orange"], ["mục_tiêu", target, "amber"]]
        })
      );
    }
  } else {
    let low = 0;
    let high = a.length - 1;
    const getPruned = (lo, hi) => a.map((_, idx) => idx).filter((idx) => idx < lo || idx > hi);

    while (low <= high) {
      const mid = Math.floor((low + high) / 2);
      const pruned = getPruned(low, high);
      comparisons++;

      f.push(
        makeFrame({
          a,
          comparing: [low, high].filter((idx) => idx !== mid),
          pivot: [mid],
          pruned,
          origIndices: binaryOrigMap,
          wasPreSorted,
          message: wasPreSorted
            ? `Xét đoạn [${low}..${high}], giữa = #${mid} (gốc #${origIndices[mid]}, giá trị ${a[mid]}).`
            : `Xét đoạn [${low}..${high}], vị trí giữa = #${mid} (giá trị ${a[mid]}).`,
          comparisons,
          line: 5,
          vars: wasPreSorted
            ? [
                ["đoạn", `${low}..${high}`, "teal"],
                ["giữa (sắp)", `#${mid}`, "amber"],
                ["chỉ_số_gốc", `#${origIndices[mid]}`, "teal"],
                [`a[${mid}]`, a[mid], "amber"]
              ]
            : [
                ["đoạn", `${low}..${high}`, "teal"],
                ["giữa", mid, "amber"],
                [`a[${mid}]`, a[mid], "amber"],
                ["mục_tiêu", target, "teal"]
              ]
        })
      );

      if (a[mid] === target) {
        foundIndices.push(mid);
        f.push(
          makeFrame({
            a,
            found: foundIndices,
            pruned,
            origIndices: binaryOrigMap,
            wasPreSorted,
            message: wasPreSorted
              ? `Tìm thấy ${target} tại #${mid} (mảng đã sắp, gốc #${origIndices[mid]})! Kiểm tra hai bên lân cận để tìm đủ vị trí trùng.`
              : `Tìm thấy ${target} tại #${mid}! Kiểm tra hai bên lân cận để tìm đủ các vị trí trùng nhau.`,
            comparisons,
            line: 5,
            vars: wasPreSorted
              ? [
                  ["vị_trí (sắp)", formatFoundList(foundIndices), "emerald"],
                  ["chỉ_số_gốc", formatOrigList(foundIndices), "teal"],
                  [`a[${mid}]`, a[mid], "emerald"],
                  ["mục_tiêu", target, "amber"]
                ]
              : [
                  ["vị_trí", formatFoundList(foundIndices), "emerald"],
                  [`a[${mid}]`, a[mid], "emerald"],
                  ["mục_tiêu", target, "amber"]
                ]
          })
        );

        // Expand left for duplicate matches
        let l = mid - 1;
        while (l >= 0) {
          comparisons++;
          if (a[l] === target) {
            foundIndices.unshift(l);
            f.push(
              makeFrame({
                a,
                found: foundIndices,
                pruned: pruned.filter((idx) => !foundIndices.includes(idx)),
                origIndices: binaryOrigMap,
                wasPreSorted,
                message: wasPreSorted
                  ? `Mở rộng sang trái: a[${l}] = ${target} trùng khớp (gốc #${origIndices[l]})! Đã thấy: ${formatFoundList(foundIndices)}.`
                  : `Mở rộng sang trái: a[${l}] = ${target} trùng khớp! (Đã thấy: ${formatFoundList(foundIndices)}).`,
                comparisons,
                line: 13,
                vars: wasPreSorted
                  ? [
                      ["trái_l", `#${l}`, "emerald"],
                      ["vị_trí (sắp)", formatFoundList(foundIndices), "emerald"],
                      ["chỉ_số_gốc", formatOrigList(foundIndices), "teal"],
                      ["số_lượng", foundIndices.length, "amber"]
                    ]
                  : [
                      ["trái_l", l, "emerald"],
                      ["vị_trí", formatFoundList(foundIndices), "emerald"],
                      ["số_lượng", foundIndices.length, "teal"]
                    ]
              })
            );
            l--;
          } else {
            f.push(
              makeFrame({
                a,
                comparing: [l],
                found: foundIndices,
                pruned: pruned.filter((idx) => !foundIndices.includes(idx) && idx !== l),
                origIndices: binaryOrigMap,
                wasPreSorted,
                message: `Kiểm tra bên trái a[${l}] = ${a[l]} ≠ ${target}: dừng mở rộng sang trái.`,
                comparisons,
                line: 13,
                vars: wasPreSorted
                  ? [
                      ["trái_l", `#${l}`, "teal"],
                      [`a[${l}]`, a[l], "teal"],
                      ["vị_trí (sắp)", formatFoundList(foundIndices), "emerald"],
                      ["chỉ_số_gốc", formatOrigList(foundIndices), "teal"]
                    ]
                  : [
                      ["trái_l", l, "teal"],
                      [`a[${l}]`, a[l], "teal"],
                      ["vị_trí", formatFoundList(foundIndices), "emerald"]
                    ]
              })
            );
            break;
          }
        }

        // Expand right for duplicate matches
        let r = mid + 1;
        while (r < a.length) {
          comparisons++;
          if (a[r] === target) {
            foundIndices.push(r);
            f.push(
              makeFrame({
                a,
                found: foundIndices,
                pruned: pruned.filter((idx) => !foundIndices.includes(idx)),
                origIndices: binaryOrigMap,
                wasPreSorted,
                message: wasPreSorted
                  ? `Mở rộng sang phải: a[${r}] = ${target} trùng khớp (gốc #${origIndices[r]})! Đã thấy: ${formatFoundList(foundIndices)}.`
                  : `Mở rộng sang phải: a[${r}] = ${target} trùng khớp! (Đã thấy: ${formatFoundList(foundIndices)}).`,
                comparisons,
                line: 14,
                vars: wasPreSorted
                  ? [
                      ["phải_r", `#${r}`, "emerald"],
                      ["vị_trí (sắp)", formatFoundList(foundIndices), "emerald"],
                      ["chỉ_số_gốc", formatOrigList(foundIndices), "teal"],
                      ["số_lượng", foundIndices.length, "amber"]
                    ]
                  : [
                      ["phải_r", r, "emerald"],
                      ["vị_trí", formatFoundList(foundIndices), "emerald"],
                      ["số_lượng", foundIndices.length, "teal"]
                    ]
              })
            );
            r++;
          } else {
            f.push(
              makeFrame({
                a,
                comparing: [r],
                found: foundIndices,
                pruned: pruned.filter((idx) => !foundIndices.includes(idx) && idx !== r),
                origIndices: binaryOrigMap,
                wasPreSorted,
                message: `Kiểm tra bên phải a[${r}] = ${a[r]} ≠ ${target}: dừng mở rộng sang phải.`,
                comparisons,
                line: 14,
                vars: wasPreSorted
                  ? [
                      ["phải_r", `#${r}`, "teal"],
                      [`a[${r}]`, a[r], "teal"],
                      ["vị_trí (sắp)", formatFoundList(foundIndices), "emerald"],
                      ["chỉ_số_gốc", formatOrigList(foundIndices), "teal"]
                    ]
                  : [
                      ["phải_r", r, "teal"],
                      [`a[${r}]`, a[r], "teal"],
                      ["vị_trí", formatFoundList(foundIndices), "emerald"]
                    ]
              })
            );
            break;
          }
        }

        // Final summary frame highlighting all found indices
        const nonMatchPruned = a.map((_, idx) => idx).filter((idx) => !foundIndices.includes(idx));
        f.push(
          makeFrame({
            a,
            found: foundIndices,
            pruned: nonMatchPruned,
            origIndices: binaryOrigMap,
            wasPreSorted,
            message: wasPreSorted
              ? foundIndices.length === 1
                ? `Hoàn tất! Tìm thấy ${target} tại chỉ số đã sắp ${formatFoundList(foundIndices)} (chỉ số gốc: ${formatOrigList(foundIndices)}).`
                : `Hoàn tất! Tìm thấy ${foundIndices.length} vị trí của ${target}: đã sắp ${formatFoundList(foundIndices)} (chỉ số gốc: ${formatOrigList(foundIndices)}).`
              : foundIndices.length === 1
                ? `Hoàn tất! Tìm thấy duy nhất 1 vị trí của ${target} tại ${formatFoundList(foundIndices)} (trùng chỉ số gốc).`
                : `Hoàn tất! Tìm thấy ${foundIndices.length} vị trí của ${target}: ${formatFoundList(foundIndices)} (trùng chỉ số gốc).`,
            comparisons,
            line: 15,
            vars: wasPreSorted
              ? [
                  ["vị_trí (sắp)", formatFoundList(foundIndices), "emerald"],
                  ["chỉ_số_gốc", formatOrigList(foundIndices), "teal"],
                  ["số_lượng", foundIndices.length, "amber"],
                  ["mục_tiêu", target, "amber"]
                ]
              : [
                  ["kết_quả", formatFoundList(foundIndices), "emerald"],
                  ["chỉ_số_gốc", formatOrigList(foundIndices), "teal"],
                  ["số_lượng", foundIndices.length, "teal"],
                  ["mục_tiêu", target, "amber"]
                ]
          })
        );
        break;
      }

      if (a[mid] < target) {
        low = mid + 1;
        f.push(
          makeFrame({
            a,
            pruned: getPruned(low, high),
            origIndices: binaryOrigMap,
            wasPreSorted,
            message: `${a[mid]} < ${target}: loại bỏ nửa trái, thu hẹp về [${low}..${high}].`,
            comparisons,
            line: 6,
            vars: [
              ["trái_mới", low, "teal"],
              ["phải", high, "teal"],
              ["mục_tiêu", target, "amber"]
            ]
          })
        );
      } else {
        high = mid - 1;
        f.push(
          makeFrame({
            a,
            pruned: getPruned(low, high),
            origIndices: binaryOrigMap,
            wasPreSorted,
            message: `${a[mid]} > ${target}: loại bỏ nửa phải, thu hẹp về [${low}..${high}].`,
            comparisons,
            line: 7,
            vars: [
              ["trái", low, "teal"],
              ["phải_mới", high, "teal"],
              ["mục_tiêu", target, "amber"]
            ]
          })
        );
      }
    }

    if (foundIndices.length === 0) {
      f.push(
        makeFrame({
          a,
          pruned: a.map((_, idx) => idx),
          origIndices: binaryOrigMap,
          wasPreSorted,
          message: `Không tìm thấy giá trị ${target} trong mảng.`,
          comparisons,
          line: 9,
          vars: [["kết_quả", "KHÔNG THẤY (-1)", "orange"], ["mục_tiêu", target, "amber"]]
        })
      );
    }
  }

  return f;
}

/* ==========================================================================
   PURE ALGORITHM BENCHMARKING (NO ANIMATION OVERHEAD)
   ========================================================================== */
function runSortKernel(a, algo) {
  const n = a.length;
  if (algo === "bubble") {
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
  } else if (algo === "selection") {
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
  } else if (algo === "insertion") {
    for (let i = 1; i < n; i++) {
      const key = a[i];
      let j = i - 1;
      while (j >= 0 && a[j] > key) {
        a[j + 1] = a[j];
        j--;
      }
      a[j + 1] = key;
    }
  } else if (algo === "quick") {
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
        // Push larger subrange first so stack stays O(log n)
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

function runSearchKernel(a, algo, target) {
  if (algo === "linear") {
    let count = 0;
    let hash = -1;
    for (let i = 0; i < a.length; i++) {
      if (a[i] === target) {
        count++;
        hash ^= i;
      }
    }
    return count > 0 ? hash : -1;
  }
  let lo = 0;
  let hi = a.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (a[mid] === target) {
      let l = mid;
      let r = mid;
      while (l > 0 && a[l - 1] === target) l--;
      while (r < a.length - 1 && a[r + 1] === target) r++;
      return (r - l + 1) ^ l ^ r;
    }
    if (a[mid] < target) lo = mid + 1;
    else hi = mid - 1;
  }
  return -1;
}

function measureSortSample(src, work, algo, minWindowMs) {
  const n = src.length;
  const batchSize = 250;
  const maxIters = 150000;
  let iters = 0;
  let totalWithCopyMs = 0;
  const t0 = performance.now();
  while (iters < maxIters) {
    for (let b = 0; b < batchSize; b++) {
      for (let k = 0; k < n; k++) work[k] = src[k];
      _benchSink ^= runSortKernel(work, algo) | 0;
    }
    iters += batchSize;
    totalWithCopyMs = performance.now() - t0;
    if (totalWithCopyMs >= minWindowMs) break;
  }

  for (let w = 0; w < 200; w++) {
    for (let k = 0; k < n; k++) work[k] = src[k];
    _benchSink ^= work[0] | 0;
  }

  const tCopy0 = performance.now();
  for (let it = 0; it < iters; it++) {
    for (let k = 0; k < n; k++) work[k] = src[k];
    _benchSink ^= work[0] | 0;
  }
  const copyOnlyMs = performance.now() - tCopy0;

  const netMs = totalWithCopyMs - copyOnlyMs;
  const avgMs = (netMs > 0 ? netMs : totalWithCopyMs) / iters;
  return Math.max(0.000005, avgMs);
}

/**
 * Uses zero-allocation kernels + median of 3 batched trials so browsers
 * with 0.1ms performance.now() clamping yield consistent sub-millisecond timing.
 */
function measureSortRuntime(input, algo, trials = 3, minWindowMs = 6) {
  const src = input.slice();
  const n = src.length;
  const work = new Array(n);

  for (let w = 0; w < 24; w++) {
    for (let k = 0; k < n; k++) work[k] = src[k];
    _benchSink ^= runSortKernel(work, algo) | 0;
  }

  const samples = [];
  for (let t = 0; t < trials; t++) {
    samples.push(measureSortSample(src, work, algo, minWindowMs));
  }
  samples.sort((x, y) => x - y);
  return samples[Math.floor(samples.length / 2)];
}

function measurePreSortSample(src, work, minWindowMs) {
  const n = src.length;
  const batchSize = 200;
  const maxIters = 120000;
  let iters = 0;
  let totalWithCopyMs = 0;
  const t0 = performance.now();
  while (iters < maxIters) {
    for (let b = 0; b < batchSize; b++) {
      for (let k = 0; k < n; k++) work[k] = src[k];
      work.sort((x, y) => x - y);
      _benchSink ^= (work[0] ^ work[n - 1]) | 0;
    }
    iters += batchSize;
    totalWithCopyMs = performance.now() - t0;
    if (totalWithCopyMs >= minWindowMs) break;
  }

  for (let w = 0; w < 150; w++) {
    for (let k = 0; k < n; k++) work[k] = src[k];
    _benchSink ^= work[0] | 0;
  }

  const tCopy0 = performance.now();
  for (let it = 0; it < iters; it++) {
    for (let k = 0; k < n; k++) work[k] = src[k];
    _benchSink ^= work[0] | 0;
  }
  const copyOnlyMs = performance.now() - tCopy0;

  const netMs = totalWithCopyMs - copyOnlyMs;
  const avgMs = (netMs > 0 ? netMs : totalWithCopyMs) / iters;
  return Math.max(0.000005, avgMs);
}

/**
 * Measures the one-time O(n log n) pre-sorting cost required before Binary Search
 * when the input array is not already sorted in ascending order.
 */
function measurePreSortRuntime(input, trials = 3, minWindowMs = 6) {
  if (!Array.isArray(input) || input.length <= 1 || isSortedAscending(input)) {
    return 0;
  }
  const src = input.slice();
  const n = src.length;
  const work = new Array(n);

  for (let w = 0; w < 24; w++) {
    for (let k = 0; k < n; k++) work[k] = src[k];
    work.sort((x, y) => x - y);
    _benchSink ^= work[0] | 0;
  }

  const samples = [];
  for (let t = 0; t < trials; t++) {
    samples.push(measurePreSortSample(src, work, minWindowMs));
  }
  samples.sort((x, y) => x - y);
  return samples[Math.floor(samples.length / 2)];
}

function measureSearchRuntime(input, algo, target) {
  const arr = algo === "binary" ? input.slice().sort((x, y) => x - y) : input.slice();

  for (let w = 0; w < 32; w++) {
    _benchSink ^= runSearchKernel(arr, algo, target) | 0;
  }

  const batchSize = 500;
  const minWindowMs = 6;
  const maxIters = 250000;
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

  return Math.max(0.000005, elapsedMs / iters);
}

/**
 * Separates one-time O(n log n) pre-sorting overhead from pure O(log n) Binary Search runtime.
 */
function measureSearchBreakdown(input, algo, target) {
  const wasPreSorted = algo === "binary" && !isSortedAscending(input);
  const sortMs = wasPreSorted ? measurePreSortRuntime(input, 3, 6) : 0;
  const searchMs = measureSearchRuntime(input, algo, target);
  return {
    wasPreSorted,
    sortMs,
    searchMs,
    totalMs: sortMs + searchMs
  };
}

/* ==========================================================================
   INTERACTIVE QUIZ CHECKPOINT ENGINE (PURE LOGIC)
   ========================================================================== */
function getFrameVar(frame, key) {
  if (!frame || !Array.isArray(frame.vars)) return undefined;
  const entry = frame.vars.find((item) => item[0] === key);
  return entry ? entry[1] : undefined;
}

function sampleCheckpoints(candidates, maxCount = 5) {
  if (candidates.length <= maxCount) return candidates;
  const picked = [candidates[0]];
  const slots = maxCount - 1;
  for (let s = 1; s <= slots; s++) {
    const idx = Math.round((s * (candidates.length - 1)) / slots);
    const candidate = candidates[idx];
    if (!picked.some((item) => item.frameIdx === candidate.frameIdx)) {
      picked.push(candidate);
    }
  }
  return picked.sort((a, b) => a.frameIdx - b.frameIdx);
}

function buildQuizCheckpoints(frameList, algo) {
  if (!Array.isArray(frameList) || frameList.length < 2) return [];
  const candidates = [];

  if (algo === "bubble") {
    let lastConsumedSwap = -1;
    let lastPauseFrame = -99;
    for (let k = 0; k < frameList.length - 1; k++) {
      const fr = frameList[k];
      let nextSwapIdx = -1;
      for (let s = k + 1; s < frameList.length; s++) {
        if (frameList[s].swapping && frameList[s].swapping.length === 2) {
          nextSwapIdx = s;
          break;
        }
      }
      if (nextSwapIdx < 0 || nextSwapIdx <= lastConsumedSwap) continue;

      const swapPair = frameList[nextSwapIdx].swapping;
      const isPassBoundary = k === 0 || fr.line === 2;
      const isSafeMidCompare =
        fr.line === 4 &&
        k - lastPauseFrame >= 4 &&
        !swapPair.some((idx) => fr.comparing.includes(idx) || fr.swapping.includes(idx));

      if (!isPassBoundary && !isSafeMidCompare) continue;

      const sortedPair = swapPair.slice().sort((x, y) => x - y);
      const [aIdx, bIdx] = sortedPair;
      candidates.push({
        id: `bubble-${k}`,
        kind: "bubble-swap",
        frameIdx: k,
        requiredCount: 2,
        answerIndices: sortedPair,
        answered: false,
        outcome: null,
        prompt: "Bubble Sort: Cặp 2 thanh kề nhau nào sắp HOÁN ĐỔI tiếp theo? (Chọn 2 thanh)",
        hint: "Duyệt các cặp kề [j, j+1] từ trái sang phải; cặp ĐẦU TIÊN có giá trị trái > giá trị phải sẽ đổi chỗ.",
        explanation: `Cặp #${aIdx} (${fr.a[aIdx]}) > #${bIdx} (${fr.a[bIdx]}) là nghịch thế tiếp theo cần đổi chỗ.`
      });
      lastConsumedSwap = nextSwapIdx;
      lastPauseFrame = k;
    }
  } else if (algo === "selection") {
    for (let k = 0; k < frameList.length - 1; k++) {
      const fr = frameList[k];
      if (fr.line !== 3) continue;
      const i = Number(getFrameVar(fr, "i"));
      if (!Number.isFinite(i)) continue;

      let minIdx = -1;
      for (let q = k + 1; q < frameList.length; q++) {
        const nextFr = frameList[q];
        if (nextFr.line === 9 && nextFr.swapping.length === 2) {
          minIdx = nextFr.swapping.find((idx) => idx !== i) ?? i;
          break;
        }
        if (nextFr.line === 2) {
          minIdx = i;
          break;
        }
      }
      if (minIdx < 0) continue;

      const minVal = fr.a[minIdx];
      const hi = fr.a.length - 1;
      candidates.push({
        id: `selection-${k}`,
        kind: "selection-min",
        frameIdx: k,
        requiredCount: 1,
        rangeMin: i,
        answerIndices: [minIdx],
        answered: false,
        outcome: null,
        prompt: `Selection Sort (lượt i=${i}): Chọn phần tử NHỎ NHẤT trong vùng [#${i}..#${hi}] để đưa về #${i}.`,
        hint: `Quét từ #${i} đến #${hi} để tìm thanh có giá trị nhỏ nhất.`,
        explanation: `Phần tử nhỏ nhất trong đoạn [#${i}..#${hi}] là ${minVal} tại #${minIdx}.`
      });
    }
  } else if (algo === "insertion") {
    for (let k = 0; k < frameList.length - 1; k++) {
      const fr = frameList[k];
      if (fr.line !== 3) continue;
      const i = Number(getFrameVar(fr, "i"));
      const key = getFrameVar(fr, "giá_trị_chèn");
      if (!Number.isFinite(i) || key === undefined) continue;

      let insertPos = -1;
      for (let q = k + 1; q < frameList.length; q++) {
        if (frameList[q].line === 8 && frameList[q].swapping.length === 1) {
          insertPos = frameList[q].swapping[0];
          break;
        }
      }
      if (insertPos < 0) continue;

      candidates.push({
        id: `insertion-${k}`,
        kind: "insertion-pos",
        frameIdx: k,
        requiredCount: 1,
        answerIndices: [insertPos],
        answered: false,
        outcome: null,
        prompt: `Insertion Sort: Giá trị ${key} (ở #${i}) sẽ được chèn vào VỊ TRÍ (#) nào trong [#0..#${i}]?`,
        hint: `So sánh ngược ${key} với vùng đã sắp [#0..#${i - 1}]; vị trí chèn đứng ngay sau phần tử đầu tiên ≤ ${key} (hoặc #0).`,
        explanation: `Các phần tử lớn hơn ${key} dịch phải 1 bước, nên ${key} được chèn đúng vào vị trí #${insertPos}.`
      });
    }
  } else if (algo === "quick") {
    for (let k = 0; k < frameList.length - 1; k++) {
      const fr = frameList[k];
      if (fr.line !== 9) continue;
      const rangeStr = String(getFrameVar(fr, "đoạn") || "");
      const [loStr, hiStr] = rangeStr.split("..");
      const lo = Number(loStr);
      const hi = Number(hiStr);
      const pivotVal = getFrameVar(fr, "chốt");
      if (!Number.isFinite(lo) || !Number.isFinite(hi) || pivotVal === undefined) continue;

      let pivotFinalIdx = -1;
      for (let q = k + 1; q < frameList.length; q++) {
        if (frameList[q].line === 3) {
          const p = Number(getFrameVar(frameList[q], "p"));
          if (Number.isFinite(p)) {
            pivotFinalIdx = p;
            break;
          }
        }
      }
      if (pivotFinalIdx < 0) continue;

      const leCount = pivotFinalIdx - lo;
      candidates.push({
        id: `quick-${k}`,
        kind: "quick-pivot",
        frameIdx: k,
        requiredCount: 1,
        answerIndices: [pivotFinalIdx],
        answered: false,
        outcome: null,
        prompt: `Quick Sort [${lo}..${hi}]: Chốt = ${pivotVal} (tại #${hi}) sẽ đứng CỐ ĐỊNH ở vị trí (#) nào sau phân hoạch?`,
        hint: `Đếm số phần tử ≤ ${pivotVal} trong đoạn [#${lo}..#${hi - 1}]. Vị trí chốt mới = ${lo} + (số phần tử đó).`,
        explanation: `Có ${leCount} phần tử ≤ ${pivotVal} trong [#${lo}..#${hi - 1}], nên chốt đặt cố định tại #${pivotFinalIdx}.`
      });
    }
  } else if (algo === "linear") {
    for (let k = 0; k < frameList.length - 1; k++) {
      const fr = frameList[k];
      const nextFr = frameList[k + 1];
      if (k === 0 && nextFr && nextFr.line === 4 && nextFr.comparing.length === 1) {
        const targetVal = getFrameVar(fr, "mục_tiêu");
        candidates.push({
          id: `linear-${k}`,
          kind: "linear-next",
          frameIdx: k,
          requiredCount: 1,
          answerIndices: [nextFr.comparing[0]],
          answered: false,
          outcome: null,
          prompt: `Linear Search: Khi bắt đầu tìm ${targetVal}, phần tử ĐẦU TIÊN được kiểm tra là thanh nào?`,
          hint: "Tìm kiếm tuần tự luôn bắt đầu duyệt từ phần tử đầu tiên bên trái (#0).",
          explanation: `Linear Search luôn kiểm tra bắt đầu từ #${nextFr.comparing[0]}.`
        });
      } else if ((fr.line === 4 || fr.line === 5) && nextFr && nextFr.line === 4 && nextFr.comparing.length === 1) {
        const nextIdx = nextFr.comparing[0];
        const curIdx = nextIdx - 1;
        const targetVal = getFrameVar(fr, "mục_tiêu");
        const matchedPrev = fr.line === 5;
        candidates.push({
          id: `linear-${k}`,
          kind: "linear-next",
          frameIdx: k,
          requiredCount: 1,
          answerIndices: [nextIdx],
          answered: false,
          outcome: null,
          prompt: matchedPrev
            ? `Linear Search: Đã tìm thấy ${targetVal} tại #${curIdx}, thanh TIẾP THEO cần duyệt để tìm phần tử trùng là thanh nào?`
            : `Linear Search: Vì a[${curIdx}]=${fr.a[curIdx]} ≠ ${targetVal}, thanh TIẾP THEO được kiểm tra là thanh nào?`,
          hint: `Duyệt tuần tự tiến chỉ số thêm +1 từ #${curIdx} sang phải.`,
          explanation: `Sau vị trí #${curIdx}, thuật toán tiến sang kiểm tra #${nextIdx}.`
        });
      }
    }
  } else if (algo === "binary") {
    for (let k = 0; k < frameList.length - 1; k++) {
      const fr = frameList[k];
      const nextFr = frameList[k + 1];
      if ((fr.line === 1 || fr.line === 6 || fr.line === 7) && nextFr && nextFr.line === 5 && nextFr.pivot.length === 1) {
        const nextMid = nextFr.pivot[0];
        const prunedSet = new Set(nextFr.pruned || []);
        const activeIndices = [];
        for (let idx = 0; idx < fr.a.length; idx++) {
          if (!prunedSet.has(idx)) activeIndices.push(idx);
        }
        const lo = activeIndices.length ? activeIndices[0] : 0;
        const hi = activeIndices.length ? activeIndices[activeIndices.length - 1] : fr.a.length - 1;
        candidates.push({
          id: `binary-${k}`,
          kind: "binary-mid",
          frameIdx: k,
          requiredCount: 1,
          answerIndices: [nextMid],
          answered: false,
          outcome: null,
          prompt: `Binary Search [${lo}..${hi}]: Phần tử GIỮA (mid = ⌊(${lo}+${hi})/2⌋) tiếp theo là thanh nào?`,
          hint: `Áp dụng công thức chia đôi làm tròn xuống: Math.floor((${lo} + ${hi}) / 2).`,
          explanation: `Trong đoạn [${lo}..${hi}], mid = ⌊(${lo}+${hi})/2⌋ = #${nextMid} (giá trị ${fr.a[nextMid]}).`
        });
      }
    }
  }

  return sampleCheckpoints(candidates, 5);
}

function isQuizSelectionCorrect(cp, pickedIndices, frameList) {
  if (!cp || pickedIndices.length !== cp.requiredCount) return false;
  if (cp.kind === "bubble-swap") {
    const picked = pickedIndices.slice().sort((x, y) => x - y);
    return picked[0] === cp.answerIndices[0] && picked[1] === cp.answerIndices[1];
  }
  if (cp.kind === "selection-min") {
    const pickedIdx = pickedIndices[0];
    const sourceFrames = Array.isArray(frameList) ? frameList : (typeof frames !== "undefined" ? frames : []);
    const frameArr = sourceFrames[cp.frameIdx]?.a;
    if (!frameArr) return false;
    const expectedVal = frameArr[cp.answerIndices[0]];
    return pickedIdx >= (cp.rangeMin ?? 0) && frameArr[pickedIdx] === expectedVal;
  }
  return pickedIndices[0] === cp.answerIndices[0];
}
