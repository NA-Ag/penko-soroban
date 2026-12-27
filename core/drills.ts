import { addDigit, subtractDigit, type Technique } from './abacus';
import { tryListProblem, randomInt, type ListProblem, type ListSpec, type Random, type Term } from './problems';

export const TECHNIQUES = {
  direct: { allow: ['direct'] },
  five: { allow: ['direct', 'five'], require: ['five'] },
  ten: { allow: ['direct', 'five', 'ten'], require: ['ten'] },
  all: { allow: ['direct', 'five', 'ten', 'ten-five'] },
} satisfies Record<string, { allow: Technique[]; require?: Technique[] }>;

export interface DrillSetup {
  technique: keyof typeof TECHNIQUES;
  ops: ListSpec['ops'];
  digits: number;
  terms: number;
  count: number;
}

// With no carry, the leading rod has only five beads and a maximum value of nine.
// Single-digit lists also need distinct neighbours. Subtraction starts with a seed.
export function lengths({ technique, ops, digits }: DrillSetup) {
  const choices = [2, 3, 5, 8, 10];
  if (ops === '+-' || technique === 'ten' || technique === 'all') return choices;
  const limit = technique === 'direct' ? (digits === 1 ? 4 : 5) : (digits === 1 ? 6 : 9);
  return choices.filter(n => n <= limit + (ops === '-' ? 1 : 0));
}

export const specFor = (s: DrillSetup): ListSpec => ({
  digits: s.digits, terms: s.terms, ops: s.ops, ...TECHNIQUES[s.technique],
});

// Construct carry-free lists one column at a time. Rejection sampling whole
// four-digit lists is very unlikely to find a legal run of eight additions.
function column(ops: Term['op'][], leading: boolean, distinctFrom: number, technique: DrillSetup['technique'], random: Random) {
  const dead = new Set<string>();
  function visit(i: number, value: number, previous: number, needsFive: boolean): number[] | null {
    if (i === ops.length) return needsFive ? null : [];
    const key = [i, value, previous, needsFive].join();
    if (dead.has(key)) return null;
    const start = randomInt(random, 0, 9);
    for (let j = 0; j < 10; j++) {
      const n = (start + j) % 10;
      if ((leading && !n) || (i >= distinctFrom && previous === n)) continue;
      const next = value + (ops[i] === '+' ? n : -n);
      if (next < 0 || next > 9) continue;
      const move = ops[i] === '+' ? addDigit : subtractDigit;
      const kind = n ? move([value], 0, n).technique : 'direct';
      if (technique === 'direct' && kind !== 'direct') continue;
      const rest = visit(i + 1, next, n, needsFive && kind !== 'five');
      if (rest) return [n, ...rest];
    }
    dead.add(key);
    return null;
  }
  return visit(0, 0, -1, leading && technique === 'five');
}

function assemble(terms: Term[]): ListProblem {
  let answer = 0;
  const totals = terms.map(({ op, value }) => answer += op === '+' ? value : -value);
  return { kind: 'list', answer, totals, terms };
}

export function drillProblem(s: DrillSetup, random: Random = Math.random): ListProblem {
  const { technique, digits, terms, ops } = s;
  if (technique === 'direct' || technique === 'five') {
    // Try varied mixed signs first. Alternating runs always admit a solution.
    retry: for (let attempt = 0; attempt < 5; attempt++) {
      const signs: Term['op'][] = Array.from({ length: terms }, (_, i) => {
        if (!i) return '+';
        if (ops !== '+-') return ops;
        return (attempt === 4 ? i % 2 : random() < .5) ? '-' : '+';
      });
      const values = column(signs, true, digits > 1 ? Infinity : ops === '-' ? 2 : 1, technique, random);
      if (!values) continue;
      for (let d = 1; d < digits; d++) {
        // The final column can disambiguate repeated leading digits.
        const lower = column(signs, false, d === digits - 1 ? 1 : Infinity, technique, random);
        if (!lower) continue retry;
        values.forEach((n, i) => { values[i] = n * 10 + lower[i]; });
      }
      if (ops === '-') values[0] += randomInt(random, 1, 9) * 10 ** digits;
      return assemble(values.map((value, i) => ({ value, op: signs[i] })));
    }
  }
  const problem = tryListProblem(specFor(s), random);
  if (problem) return problem;
  // Even an exhausted random search must not interrupt a session. These
  // sequences carry or borrow immediately, without a combined complement.
  const subtract = ops === '-';
  const scale = 10 ** (digits - 1);
  return assemble(Array.from({ length: terms }, (_, i) => ({
    op: i && subtract ? '-' : '+',
    value: scale * (i === 0 ? (subtract ? 31 : 9) : i % 2 ? 2 : 3),
  })));
}
