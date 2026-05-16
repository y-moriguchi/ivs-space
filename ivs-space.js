/*
 * IVS-space
 *
 * Copyright (c) 2026 Yuichiro MORIGUCHI
 *
 * This software is released under the MIT License.
 * http://opensource.org/licenses/mit-license.php
 **/
const Itaiji = () => {
    const undef = void 0;
    const $ = v => (console.log(v), v);
    const error = msg => { throw new Error(msg); };
    const let1 = (m, f) => f(m);

    const trampoline = f => (array, init, initValue) => {
        let i = init, g = f, r = initValue;

        while(i >= 0 && i < array.length) {
            [r, i, g] = g(r, i, ...array.slice(i, i + f.length - 2));
        }
    };

    const whitespace = (space, tab, lf, output, getchar, getnumber) => {
        let stack = [];
        let heap = new Map();
        let labels = new Map();
        let callStack = [];

        const number = ([r, next], i, a) => {
            if(Array.isArray(r) && r[0] === null) {
                const isNegative = (a === tab);

                return [[[0n, isNegative], next], i + 1, number];
            } else {
                const [val, isNegative] = r;

                if(a === space) {
                    return [[[val << 1n, isNegative], next], i + 1, number];
                } else if(a === tab) {
                    return [[[(val << 1n) + 1n, isNegative], next], i + 1, number];
                } else if(a === lf) {
                    const finalVal = isNegative ? -val : val;

                    return next(finalVal, i + 1);
                } else {
                    return [[[val, isNegative], next], i + 1, number];
                }
            }
        };

        const label = ([r, next], i, a) => {
            if(a === space || a === tab) {
                return [[r + a, next], i + 1, label];
            } else if(a === lf) {
                return next(r, i + 1);
            } else {
                return [[r, next], i + 1, label];
            }
        };

        const main = (r, i, a, b, c, d) => {
            if(a === space) {
                if(b === space) {
                    const pushStack = (n, nextI) => {
                        stack.push(n);
                        return [r, nextI, main];
                    };

                    return [[[null, false], pushStack], i + 2, number];
                } else if(b === lf && c === space) {
                    stack.push(stack.at(-1));
                    return [r, i + 3, main];
                } else if(b === tab && c === space) {
                    const copyStack = (n, nextI) => {
                        stack.push(stack.at(-1 - Number(n)));
                        return [r, nextI, main];
                    };

                    return [[[null, false], copyStack], i + 3, number];
                } else if(b === lf && c === tab) {
                    const a1st = stack.pop();
                    const a2nd = stack.pop();

                    stack.push(a1st);
                    stack.push(a2nd);
                    return [r, i + 3, main];
                } else if(b === lf && c === lf) {
                    stack.pop();
                    return [r, i + 3, main];
                } else if(b === tab && c === lf) {
                    const slideStack = (n, nextI) => {
                        const nitems = Number(n);
                        const top = stack.pop();

                        for(let k = 0; k < nitems; k++) {
                            stack.pop();
                        }
                        stack.push(top);
                        return [r, nextI, main];
                    };

                    return [[[null, false], slideStack], i + 3, number];
                }
            } else if(a === tab && b === space) {
                const stackArithmetic = f => {
                    const a2nd = stack.pop();
                    const a1st = stack.pop();

                    stack.push(f(a1st, a2nd));
                };

                if(c === space && d === space) {
                    stackArithmetic((a, b) => a + b);
                    return [r, i + 4, main];
                } else if(c === space && d === tab) {
                    stackArithmetic((a, b) => a - b);
                    return [r, i + 4, main];
                } else if(c === space && d === lf) {
                    stackArithmetic((a, b) => a * b);
                    return [r, i + 4, main];
                } else if(c === tab && d === space) {
                    stackArithmetic((a, b) => a / b);
                    return [r, i + 4, main];
                } else if(c === tab && d === tab) {
                    stackArithmetic((a, b) => a % b);
                    return [r, i + 4, main];
                }
            } else if(a === tab && b === tab) {
                if(c === space) {
                    const value = stack.pop();
                    const address = Number(stack.pop());
                    heap.set(address, value);
                    return [r, i + 3, main];
                } else if(c === tab) {
                    const address = Number(stack.pop());
                    stack.push(heap.get(address) || 0n);
                    return [r, i + 3, main];
                }
            } else if(a === lf) {
                if(b === space && c === space) {
                    const markLabel = (lbl, nextI) => {
                        labels.set(lbl, nextI);
                        return [r, nextI, main];
                    };
                    return [["", markLabel], i + 3, label];
                } else if(b === space && c === tab) {
                    const callSub = (lbl, nextI) => {
                        callStack.push(nextI);
                        return [r, labels.get(lbl), main];
                    };
                    return [["", callSub], i + 3, label];
                } else if(b === space && c === lf) {
                    const jumpLabel = (lbl, nextI) => ([r, labels.get(lbl), main]);
                    return [["", jumpLabel], i + 3, label];
                } else if(b === tab && c === space) {
                    const jumpIfZero = (lbl, nextI) => let1(stack.pop(), v => ([r, v === 0n ? labels.get(lbl) : nextI, main]));
                    return [["", jumpIfZero], i + 3, label];
                } else if(b === tab && c === tab) {
                    const jumpIfNeg = (lbl, nextI) => let1(stack.pop(), v => ([r, v < 0n ? labels.get(lbl) : nextI, main]));
                    return [["", jumpIfNeg], i + 3, label];
                } else if(b === tab && c === lf) {
                    return [r, callStack.pop(), main];
                } else if(b === lf && c === lf) {
                    return [r, Infinity, main];
                }
            } else if(a === tab && b === lf) {
                if(c === space && d === space) {
                    output(String.fromCodePoint(Number(stack.pop())));
                    return [r, i + 4, main];
                } else if(c === space && d === tab) {
                    output(stack.pop().toString());
                    return [r, i + 4, main];
                } else if(c === tab && d === space) {
                    const addr = Number(stack.pop());

                    heap.set(addr, BigInt(getchar().codePointAt(0)));
                    return [r, i + 4, main];
                } else if(c === tab && d === tab) {
                    const addr = Number(stack.pop());

                    heap.set(addr, BigInt(getnumber()));
                    return [r, i + 4, main];
                }
            }
            return [r, i + 1, main];
        };

        const preScanLabels = arr => {
            let idx = 0;

            while(idx < arr.length) {
                if(arr[idx] === lf && arr[idx + 1] === space && arr[idx + 2] === space) {
                    let lblIdx = idx + 3;
                    let lblStr = "";

                    while(lblIdx < arr.length && arr[lblIdx] !== lf) {
                        lblStr += arr[lblIdx];
                        lblIdx++;
                    }
                    labels.set(lblStr, lblIdx + 1);
                    idx = lblIdx + 1;
                } else {
                    idx++;
                }
            }
        }

        return program => {
            const p = Array.from(program).filter(v => v === space || v === tab || v === lf);

            preScanLabels(p);
            trampoline(main)(p, 0, null);
        };
    };

    return (output, getchar, getnumber) => whitespace("\u{E0100}", "\u{E0101}", "\n", output, getchar, getnumber);
};

