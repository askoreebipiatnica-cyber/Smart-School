import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

interface RussianWord {
  id: string;
  topic: string;
  before: string;
  correct: string;
  after: string;
  options: string[];
  hint: string;
  rule: string;
}

interface MathQuestion {
  subject: 'math' | 'russian';
  topic: string;
  prompt: string;
  before?: string;
  after?: string;
  diagram?: { type: 'rect'; w: number; h: number; ask: 'P' | 'S' } | { type: 'clock'; hour: number; minute: number } | null;
  correctAnswer: string;
  options?: string[];
  hint: string;
  rule: string;
}

interface ExtractedSandbox {
  MATH_TOPICS: Array<{ id: string; grade: string; title: string; hasSubmenu: boolean }>;
  RUSSIAN_TOPICS: Array<{ id: string; grade: string; title: string }>;
  WORD_PROBLEMS_BANK: Array<{ prompt: string; correctAnswer: string; hint: string; rule: string }>;
  UNITS_BANK: Array<{ prompt: string; correctAnswer: string; hint: string; rule: string }>;
  RUSSIAN_WORDS: RussianWord[];
  state: {
    activeStudentId: string;
    selectedSubject: 'math' | 'russian';
    selectedMathTopic: string;
    selectedRussianTopic: string;
    selectedTableNum: string | number;
    questionCount: number;
    customTasks: { mathList: MathQuestion[]; russianList: MathQuestion[] };
  };
  sanitizeMistakesList: (rawList: unknown[]) => Array<Record<string, unknown>>;
  buildAdd10Pool: () => MathQuestion[];
  buildAdd20Pool: () => MathQuestion[];
  buildGeometryPool: () => MathQuestion[];
  buildClockPool: () => MathQuestion[];
  buildMultPool: (tableNum: string | number) => MathQuestion[];
  buildDivLessonList: (tableNum: string | number, count: number) => MathQuestion[];
  generateMathQuestion: (topic: string, tableNum: string | number) => MathQuestion;
  buildLessonQuestions: (customMistakes: Array<Record<string, unknown>> | null) => MathQuestion[];
  buildDailyMissionQuestions: () => MathQuestion[];
  getNormalizedRussianWordKey: (word: RussianWord) => string;
  getRussianRootGroup: (word: RussianWord | MathQuestion) => string;
  getMathEquivalenceKey: (q: MathQuestion) => string;
  getMathFactFamilyKey: (q: MathQuestion) => string;
  resetTopicDeckHistory: () => void;
}

function loadLiveCurriculumSandbox(): ExtractedSandbox {
  const htmlPath = path.resolve(process.cwd(), 'index.html');
  const html = fs.readFileSync(htmlPath, 'utf8');

  const startMarker = 'var MATH_TOPICS = [';
  const endMarker = 'function calculateFgosGrade(';
  const startIdx = html.indexOf(startMarker);
  const endIdx = html.indexOf(endMarker);
  assert.ok(startIdx !== -1 && endIdx !== -1 && endIdx > startIdx, 'Could not locate curriculum & generator block in index.html');

  const slice = html.slice(startIdx, endIdx);
  // Extract the two relevant sub-blocks:
  // 1) Banks + sanitizeMistakesList (from MATH_TOPICS up to sanitizeCustomRussianList)
  // 2) Generators (from function randInt up to calculateFgosGrade)
  const banksEnd = slice.indexOf('function sanitizeCustomRussianList(');
  const genStart = slice.indexOf('function randInt(');
  assert.ok(banksEnd !== -1 && genStart !== -1, 'Could not locate bank/generator boundaries');

  const combinedScript =
    slice.slice(0, banksEnd) +
    '\nvar state = { activeStudentId: "st_test", selectedSubject: "math", selectedMathTopic: "add10", selectedRussianTopic: "vowels", selectedTableNum: "all", questionCount: 10, customTasks: { mathList: [], russianList: [] } };\n' +
    slice.slice(genStart) +
    '\n;({ MATH_TOPICS, RUSSIAN_TOPICS, WORD_PROBLEMS_BANK, UNITS_BANK, RUSSIAN_WORDS, state, sanitizeMistakesList, buildAdd10Pool, buildAdd20Pool, buildGeometryPool, buildClockPool, buildMultPool, buildDivLessonList, generateMathQuestion, buildLessonQuestions, buildDailyMissionQuestions, getNormalizedRussianWordKey, getRussianRootGroup, getMathEquivalenceKey, getMathFactFamilyKey, resetTopicDeckHistory })';

  const context = vm.createContext({ Math, Object, Array, String, Number, Date, Boolean });
  return vm.runInContext(combinedScript, context) as ExtractedSandbox;
}

function verifyMathExpressionAnswer(q: MathQuestion): void {
  const prompt = q.prompt.trim();

  // 1. Comparison: "a + b  [ ? ]  c"
  const cmpMatch = prompt.match(/^(\d+)\s*\+\s*(\d+)\s+\[\s*\?\s*\]\s+(\d+)$/);
  if (cmpMatch) {
    const left = Number(cmpMatch[1]) + Number(cmpMatch[2]);
    const right = Number(cmpMatch[3]);
    const expected = left < right ? '<' : left > right ? '>' : '=';
    assert.equal(q.correctAnswer, expected, `Compare mismatch for "${prompt}"`);
    return;
  }

  // 2. Equations: "□ + b = c", "a − □ = c", "a × □ = c"
  const eqAdd = prompt.match(/^□\s*\+\s*(\d+)\s*=\s*(\d+)$/);
  if (eqAdd) {
    assert.equal(Number(q.correctAnswer), Number(eqAdd[2]) - Number(eqAdd[1]), `Equation add mismatch: "${prompt}"`);
    return;
  }
  const eqSub = prompt.match(/^(\d+)\s*−\s*□\s*=\s*(\d+)$/);
  if (eqSub) {
    assert.equal(Number(q.correctAnswer), Number(eqSub[1]) - Number(eqSub[2]), `Equation sub mismatch: "${prompt}"`);
    return;
  }
  const eqMul = prompt.match(/^(\d+)\s*×\s*□\s*=\s*(\d+)$/);
  if (eqMul) {
    assert.equal(Number(eqMul[2]) % Number(eqMul[1]), 0, `Non-integer equation mul: "${prompt}"`);
    assert.equal(Number(q.correctAnswer), Number(eqMul[2]) / Number(eqMul[1]), `Equation mul mismatch: "${prompt}"`);
    return;
  }

  // 3. Basic arithmetic: a + b, a − b, a × b, a ÷ b
  const arith = prompt.match(/^(\d+)\s*([+−×÷])\s*(\d+)$/);
  if (arith) {
    const a = Number(arith[1]);
    const op = arith[2];
    const b = Number(arith[3]);
    let expected = 0;
    if (op === '+') expected = a + b;
    else if (op === '−') expected = a - b;
    else if (op === '×') expected = a * b;
    else if (op === '÷') {
      assert.equal(a % b, 0, `Non-integer division: "${prompt}"`);
      expected = a / b;
    }
    assert.equal(Number(q.correctAnswer), expected, `Arithmetic mismatch for "${prompt}"`);
    return;
  }

  // 4. Units: verify conversion math
  if (q.topic === 'units') {
    const lengthToMm: Record<string, number> = { 'мм': 1, 'см': 10, 'дм': 100, 'м': 1000, 'км': 1_000_000 };
    const timeToSec: Record<string, number> = { 'сек': 1, 'мин': 60, 'ч': 3600, 'сут.': 86400 };
    const massToG: Record<string, number> = { 'г': 1, 'кг': 1000, 'ц': 100_000, 'т': 1_000_000 };
    const tables = [lengthToMm, timeToSec, massToG];

    const uMatch = prompt.match(/^(.+?)\s*=\s*\?\s*([а-яё.]+)$/i);
    assert.ok(uMatch, `Unexpected unit prompt format: "${prompt}"`);
    const leftSide = uMatch[1].trim();
    const targetUnit = uMatch[2].trim();
    const table = tables.find((t) => targetUnit in t);
    assert.ok(table, `Unknown target unit "${targetUnit}" in "${prompt}"`);

    const parts = Array.from(leftSide.matchAll(/(\d+)\s*([а-яё.]+)/gi));
    assert.ok(parts.length >= 1, `Could not parse unit terms in "${prompt}"`);
    let totalBase = 0;
    for (const part of parts) {
      const val = Number(part[1]);
      const unit = part[2];
      assert.ok(unit in table, `Incompatible unit "${unit}" with "${targetUnit}" in "${prompt}"`);
      totalBase += val * table[unit];
    }
    assert.equal(totalBase % table[targetUnit], 0, `Non-integer unit conversion in "${prompt}"`);
    assert.equal(Number(q.correctAnswer), totalBase / table[targetUnit], `Unit conversion math error in "${prompt}"`);
    return;
  }

  // 5. Word problems: positive integer answer
  if (q.topic === 'word_problems') {
    assert.match(q.correctAnswer, /^\d+$/, `Word problem answer must be numeric: "${prompt}"`);
    assert.ok(Number(q.correctAnswer) > 0, `Word problem answer must be positive: "${prompt}"`);
    return;
  }

  // 6. Order of operations: evaluate with standard precedence & parentheses
  if (q.topic === 'order_ops') {
    const jsExpr = prompt.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-');
    assert.match(jsExpr, /^[0-9+\-*/() ]+$/, `Unexpected order_ops characters: "${prompt}"`);
    const evaluated = Function(`"use strict"; return (${jsExpr});`)() as number;
    assert.ok(Number.isInteger(evaluated) && evaluated >= 0, `Non-integer or negative order_ops: "${prompt}" = ${evaluated}`);
    assert.equal(Number(q.correctAnswer), evaluated, `Order of ops mismatch for "${prompt}"`);
    return;
  }

  // 7. Geometry: perimeter / area of rectangle or square with diagram
  if (q.topic === 'geometry') {
    assert.ok(q.diagram && q.diagram.type === 'rect', `Geometry question missing rect diagram: "${prompt}"`);
    const expected = q.diagram.ask === 'P'
      ? 2 * (q.diagram.w + q.diagram.h)
      : q.diagram.w * q.diagram.h;
    assert.equal(Number(q.correctAnswer), expected, `Geometry mismatch for "${prompt}"`);
    return;
  }

  // 8. Clock: analog clock diagram + 4 unique H:MM options
  if (q.topic === 'clock') {
    assert.ok(q.diagram && q.diagram.type === 'clock', `Clock question missing clock diagram: "${prompt}"`);
    const mm = q.diagram.minute < 10 ? `0${q.diagram.minute}` : `${q.diagram.minute}`;
    const expected = `${q.diagram.hour}:${mm}`;
    assert.equal(q.correctAnswer, expected, `Clock answer mismatch for "${prompt}"`);
    assert.ok(Array.isArray(q.options) && q.options.length === 4, `Clock must have 4 options: "${prompt}"`);
    assert.equal(new Set(q.options).size, 4, `Clock options must be unique: "${prompt}"`);
    assert.ok(q.options.includes(expected), `Clock options must include correct answer "${expected}"`);
    return;
  }

  assert.fail(`Unhandled math prompt format: "${prompt}" (topic=${q.topic})`);
}

const sb = loadLiveCurriculumSandbox();

test('Russian word bank audit: >= 32 words per topic, zero duplicates, valid orthography options', () => {
  const nonMixTopics = sb.RUSSIAN_TOPICS.map((t) => t.id).filter((id) => id !== 'mix');
  const seenIds = new Set<string>();
  const seenFullWordsGlobal = new Map<string, string>();
  const seenPromptsGlobal = new Map<string, string>();

  for (const topicId of nonMixTopics) {
    const words = sb.RUSSIAN_WORDS.filter((w) => w.topic === topicId);
    assert.ok(words.length >= 32, `Topic "${topicId}" has only ${words.length} words (expected >= 32)`);

    for (const w of words) {
      assert.ok(!seenIds.has(w.id), `Duplicate word id "${w.id}"`);
      seenIds.add(w.id);

      assert.ok(w.before.length > 0 || w.after.length > 0, `Word ${w.id} missing stem`);
      assert.ok(w.correct.length > 0, `Word ${w.id} missing correct answer`);
      assert.ok(w.hint.trim().length > 0, `Word ${w.id} missing hint`);
      assert.ok(w.rule.trim().length > 0, `Word ${w.id} missing rule`);
      assert.ok(w.options.length >= 2, `Word ${w.id} needs >= 2 options`);
      assert.ok(w.options.includes(w.correct), `Word ${w.id} options do not include correct "${w.correct}"`);
      assert.equal(new Set(w.options).size, w.options.length, `Word ${w.id} has duplicate options`);

      const promptKey = `${w.before}[?]${w.after}`;
      assert.ok(
        !seenPromptsGlobal.has(promptKey),
        `Duplicate visual prompt "${promptKey}" in "${w.id}" and "${seenPromptsGlobal.get(promptKey)}"`
      );
      seenPromptsGlobal.set(promptKey, w.id);

      const fullKey = sb.getNormalizedRussianWordKey(w);
      assert.ok(
        !seenFullWordsGlobal.has(fullKey),
        `Cross-topic duplicate word "${fullKey}" found in "${w.id}" and "${seenFullWordsGlobal.get(fullKey)}"`
      );
      seenFullWordsGlobal.set(fullKey, w.id);
    }
  }
});

test('Math static banks audit: WORD_PROBLEMS_BANK and UNITS_BANK >= 32 unique items with valid math', () => {
  assert.ok(sb.WORD_PROBLEMS_BANK.length >= 32, `WORD_PROBLEMS_BANK too small: ${sb.WORD_PROBLEMS_BANK.length}`);
  assert.ok(sb.UNITS_BANK.length >= 32, `UNITS_BANK too small: ${sb.UNITS_BANK.length}`);

  const wpPrompts = new Set<string>();
  for (const wp of sb.WORD_PROBLEMS_BANK) {
    assert.ok(!wpPrompts.has(wp.prompt), `Duplicate word problem: "${wp.prompt}"`);
    wpPrompts.add(wp.prompt);
    verifyMathExpressionAnswer({
      subject: 'math',
      topic: 'word_problems',
      prompt: wp.prompt,
      correctAnswer: wp.correctAnswer,
      hint: wp.hint,
      rule: wp.rule
    });
  }

  const unitPrompts = new Set<string>();
  for (const u of sb.UNITS_BANK) {
    assert.ok(!unitPrompts.has(u.prompt), `Duplicate unit item: "${u.prompt}"`);
    unitPrompts.add(u.prompt);
    verifyMathExpressionAnswer({
      subject: 'math',
      topic: 'units',
      prompt: u.prompt,
      correctAnswer: u.correctAnswer,
      hint: u.hint,
      rule: u.rule
    });
  }
});

test('Math add10 and add20 pools are complete and mathematically exact', () => {
  const add10 = sb.buildAdd10Pool();
  assert.equal(add10.length, 99, 'add10 should have 45 sums + 54 subtractions = 99 unique facts');
  assert.equal(new Set(add10.map((q) => q.prompt)).size, 99);
  for (const q of add10) verifyMathExpressionAnswer(q);

  const add20 = sb.buildAdd20Pool();
  assert.equal(add20.length, 72, 'add20 should have 36 sums + 36 subtractions = 72 unique facts');
  const prompts20 = new Set(add20.map((q) => q.prompt));
  assert.equal(prompts20.size, 72);
  // Ensure previously missing sums (a=2..5) are now included
  assert.ok(prompts20.has('2 + 9'), 'add20 must include 2 + 9');
  assert.ok(prompts20.has('3 + 8'), 'add20 must include 3 + 8');
  assert.ok(prompts20.has('5 + 6'), 'add20 must include 5 + 6');
  assert.ok(prompts20.has('11 − 2'), 'add20 must include 11 − 2');
  for (const q of add20) verifyMathExpressionAnswer(q);
});

test('Stress test: ALL Math topics x counts [10, 15, 20, 30] have zero duplicates and 100% accurate math', () => {
  const counts = [10, 15, 20, 30];
  const mathTopicIds = sb.MATH_TOPICS.map((t) => t.id);

  sb.state.selectedSubject = 'math';

  for (const topicId of mathTopicIds) {
    const tableOptions: Array<string | number> = topicId === 'mult' || topicId === 'div' ? ['all', 2, 3, 4, 5, 6, 7, 8, 9] : ['all'];

    for (const tbl of tableOptions) {
      for (const count of counts) {
        for (let trial = 0; trial < 10; trial++) {
          sb.state.selectedMathTopic = topicId;
          sb.state.selectedTableNum = tbl;
          sb.state.questionCount = count;

          const questions = sb.buildLessonQuestions(null);
          assert.equal(questions.length, count, `Wrong count for ${topicId} (tbl=${tbl})`);

          for (const q of questions) {
            verifyMathExpressionAnswer(q);
          }

          const isSingleTableMult30 = topicId === 'mult' && tbl !== 'all' && count > 21;
          if (isSingleTableMult30) {
            // Strict 0..10 multiplication table for one number has 21 unique prompts:
            // First 21 must be 100% unique, max frequency <= 2, and 0 adjacent repeats.
            const firstBag = questions.slice(0, 21).map((q) => q.prompt);
            assert.equal(new Set(firstBag).size, 21, `Single-table mult(${tbl}) first 21 must all be unique`);
            const freq = new Map<string, number>();
            for (let i = 0; i < questions.length; i++) {
              const p = questions[i].prompt;
              freq.set(p, (freq.get(p) || 0) + 1);
              if (i > 0) {
                assert.notEqual(p, questions[i - 1].prompt, `Adjacent duplicate in mult(${tbl}): ${p}`);
              }
            }
            for (const [p, f] of freq.entries()) {
              assert.ok(f <= 2, `Prompt "${p}" repeated ${f} times in mult(${tbl})`);
            }
          } else {
            const uniquePrompts = new Set(questions.map((q) => q.prompt));
            assert.equal(
              uniquePrompts.size,
              count,
              `Duplicate detected in math topic="${topicId}" table="${tbl}" count=${count} (unique=${uniquePrompts.size})`
            );
          }
        }
      }
    }
  }
});

test('Stress test: ALL Russian topics x counts [10, 15, 20, 30] have zero duplicate words and clean formatting', () => {
  const counts = [10, 15, 20, 30];
  const rusTopicIds = sb.RUSSIAN_TOPICS.map((t) => t.id);

  sb.state.selectedSubject = 'russian';

  for (const topicId of rusTopicIds) {
    for (const count of counts) {
      for (let trial = 0; trial < 10; trial++) {
        sb.state.selectedRussianTopic = topicId;
        sb.state.questionCount = count;

        const questions = sb.buildLessonQuestions(null);
        assert.equal(questions.length, count);

        const prompts = new Set<string>();
        for (const q of questions) {
          assert.ok(!prompts.has(q.prompt), `Duplicate Russian prompt "${q.prompt}" in topic="${topicId}" count=${count}`);
          prompts.add(q.prompt);
          assert.ok(q.options && q.options.includes(q.correctAnswer), `Missing correct option for "${q.prompt}"`);
          assert.ok(!/\([^)]*—[^)]*\)$/.test(q.rule), `Completed word in rule must not contain raw "—": "${q.rule}"`);

          if (q.topic === 'parts_of_speech') {
            assert.deepEqual(Array.from(q.options), ['сущ.', 'прил.', 'глагол'], 'parts_of_speech must keep canonical button order');
          }
          if (q.topic === 'prefix_prep') {
            assert.deepEqual(Array.from(q.options), ['слитно', 'раздельно'], 'prefix_prep must keep canonical button order');
          }
          if (q.topic === 'stress') {
            assert.ok(/[А-ЯЁ]/.test(q.correctAnswer) && /[а-яё]/.test(q.correctAnswer), `Stress answer must keep mixed-case stressed vowel: "${q.correctAnswer}"`);
            assert.notEqual(q.options[0], q.options[1], `Stress options must differ in stressed vowel: "${q.prompt}"`);
          }
        }
      }
    }
  }
});

test('3-option spelling word (заяц) shuffles option order across lessons', () => {
  sb.state.selectedSubject = 'russian';
  sb.state.selectedRussianTopic = 'dict';
  sb.state.questionCount = 30;

  const firstOptionSeen = new Set<string>();
  for (let i = 0; i < 40; i++) {
    const qs = sb.buildLessonQuestions(null);
    const hare = qs.find((q) => q.before === 'за' && q.after === 'ц');
    if (hare && hare.options) {
      firstOptionSeen.add(hare.options[0]);
    }
  }
  assert.ok(firstOptionSeen.size >= 2, `Expected 3-option word "заяц" to shuffle options, always got: ${[...firstOptionSeen].join(', ')}`);
});

test('sanitizeMistakesList preserves mistakes saved with correctAnswer and deduplicates', () => {
  const raw = [
    {
      subject: 'math',
      topic: 'mult',
      prompt: '7 × 8',
      correctAnswer: '56',
      userAnswer: '54',
      rule: 'Таблица умножения: 7 × 8 = 56',
      hint: '2–3 класс · Таблица умножения'
    },
    {
      subject: 'math',
      topic: 'mult',
      prompt: '7 × 8',
      correctAnswer: '56',
      userAnswer: '58',
      rule: 'Таблица умножения: 7 × 8 = 56',
      hint: '2–3 класс · Таблица умножения'
    },
    {
      subject: 'russian',
      topic: 'silent',
      prompt: 'со[ ? ]нце',
      before: 'со',
      after: 'нце',
      correctAnswer: 'л',
      options: ['л', '—'],
      rule: 'Проверочное слово — соЛнышко',
      hint: 'светит ярко'
    }
  ];

  const cleaned = sb.sanitizeMistakesList(raw);
  assert.equal(cleaned.length, 2, 'Should keep 2 unique mistakes and drop duplicate');
  assert.equal(cleaned[0].correctAnswer, '56');
  assert.equal(cleaned[1].correctAnswer, 'л');

  const reviewLesson = sb.buildLessonQuestions(cleaned);
  assert.equal(reviewLesson.length, 2);
  assert.equal(new Set(reviewLesson.map((q) => q.prompt)).size, 2);
});

test('Anti-repeat audit: zero commutative pairs (3+5 vs 5+3, 6×7 vs 7×6) and zero fact-family collisions in single lessons', () => {
  sb.resetTopicDeckHistory();
  sb.state.selectedSubject = 'math';
  const counts = [10, 15, 20, 30];
  const fullCanonicalTopics = ['add10', 'add20', 'add100', 'add1000', 'order_ops', 'geometry', 'clock', 'compare', 'equations', 'units', 'word_problems', 'mult', 'div', 'mix'];

  for (const topicId of fullCanonicalTopics) {
    for (const count of counts) {
      for (let trial = 0; trial < 8; trial++) {
        sb.state.selectedMathTopic = topicId;
        sb.state.selectedTableNum = 'all';
        sb.state.questionCount = count;

        const qs = sb.buildLessonQuestions(null);
        assert.equal(qs.length, count);

        const eqKeys = new Set<string>();
        const famKeys = new Set<string>();
        for (const q of qs) {
          const eqK = sb.getMathEquivalenceKey(q);
          assert.ok(!eqKeys.has(eqK), `Commutative/equivalent duplicate "${q.prompt}" (${eqK}) in ${topicId} count=${count}`);
          eqKeys.add(eqK);

          if (topicId === 'div' || topicId === 'mix') {
            const famK = sb.getMathFactFamilyKey(q);
            assert.ok(!famKeys.has(famK), `Fact-family collision "${q.prompt}" (${famK}) in ${topicId} count=${count}`);
            famKeys.add(famK);
          }
        }
      }
    }
  }
});

test('Anti-repeat spacing: single-table mult/div and small custom pools NEVER repeat adjacent or every-other-one (i+1, i+2, i+3)', () => {
  sb.resetTopicDeckHistory();
  sb.state.selectedSubject = 'math';

  // 1. Single-table mult (2..9) at count=10 -> 0 commutative pairs; at count=15/20/30 -> min spacing >= 3
  for (let tbl = 2; tbl <= 9; tbl++) {
    sb.state.selectedMathTopic = 'mult';
    sb.state.selectedTableNum = tbl;
    sb.state.questionCount = 10;
    const qs10 = sb.buildLessonQuestions(null);
    assert.equal(new Set(qs10.map((q) => sb.getMathEquivalenceKey(q))).size, 10, `mult(${tbl}) count=10 must have 0 commutative pairs`);

    for (const count of [15, 20, 30]) {
      sb.state.questionCount = count;
      const qs = sb.buildLessonQuestions(null);
      assert.equal(qs.length, count);
      for (let i = 0; i < qs.length; i++) {
        const curP = qs[i].prompt;
        const curEq = sb.getMathEquivalenceKey(qs[i]);
        for (let gap = 1; gap <= 3; gap++) {
          if (i + gap < qs.length) {
            assert.notEqual(qs[i + gap].prompt, curP, `mult(${tbl}) count=${count} exact repeat at gap=${gap}: ${curP}`);
            assert.notEqual(sb.getMathEquivalenceKey(qs[i + gap]), curEq, `mult(${tbl}) count=${count} commutative repeat at gap=${gap}: ${curP} vs ${qs[i + gap].prompt}`);
          }
        }
      }
    }
  }

  // 2. Single-table div (2..9) at count=10 -> 0 fact-family collisions; at count=15/20/30 -> 100% unique prompts & min family spacing >= 3
  for (let tbl = 2; tbl <= 9; tbl++) {
    sb.state.selectedMathTopic = 'div';
    sb.state.selectedTableNum = tbl;
    sb.state.questionCount = 10;
    const d10 = sb.buildLessonQuestions(null);
    assert.equal(new Set(d10.map((q) => sb.getMathFactFamilyKey(q))).size, 10, `div(${tbl}) count=10 must have 10 unique fact families`);

    for (const count of [15, 20, 30]) {
      sb.state.questionCount = count;
      const ds = sb.buildLessonQuestions(null);
      assert.equal(new Set(ds.map((q) => q.prompt)).size, count, `div(${tbl}) count=${count} must have 100% unique prompts`);
      for (let i = 0; i < ds.length; i++) {
        const curFam = sb.getMathFactFamilyKey(ds[i]);
        for (let gap = 1; gap <= 3; gap++) {
          if (i + gap < ds.length) {
            assert.notEqual(sb.getMathFactFamilyKey(ds[i + gap]), curFam, `div(${tbl}) count=${count} fact-family repeat at gap=${gap}`);
          }
        }
      }
    }
  }

  // 3. Small 5-item custom parent list repeated to 15 questions -> NEVER adjacent (i+1) or every-other-one (i+2) or i+3
  sb.state.selectedSubject = 'russian';
  sb.state.selectedRussianTopic = 'custom';
  sb.state.questionCount = 15;
  sb.state.customTasks.russianList = [
    { subject: 'russian', topic: 'custom', before: 'к', after: 'рова', prompt: 'к[ ? ]рова', correctAnswer: 'о', options: ['о', 'а'], hint: '1', rule: '1' },
    { subject: 'russian', topic: 'custom', before: 'с', after: 'бака', prompt: 'с[ ? ]бака', correctAnswer: 'о', options: ['о', 'а'], hint: '2', rule: '2' },
    { subject: 'russian', topic: 'custom', before: 'м', after: 'локо', prompt: 'м[ ? ]локо', correctAnswer: 'о', options: ['о', 'а'], hint: '3', rule: '3' },
    { subject: 'russian', topic: 'custom', before: 'л', after: 'сица', prompt: 'л[ ? ]сица', correctAnswer: 'и', options: ['и', 'е'], hint: '4', rule: '4' },
    { subject: 'russian', topic: 'custom', before: 'б', after: 'рёза', prompt: 'б[ ? ]рёза', correctAnswer: 'е', options: ['е', 'и'], hint: '5', rule: '5' }
  ];
  const customQs = sb.buildLessonQuestions(null);
  assert.equal(customQs.length, 15);
  for (let i = 0; i < customQs.length; i++) {
    for (let gap = 1; gap <= 3; gap++) {
      if (i + gap < customQs.length) {
        assert.notEqual(customQs[i + gap].prompt, customQs[i].prompt, `Small custom list repeated "${customQs[i].prompt}" at gap=${gap}`);
      }
    }
  }
  sb.state.customTasks.russianList = [];
});

test('Cross-lesson anti-repeat deck: 3 consecutive 10-question lessons have ZERO repeats across all Russian and finite Math topics', () => {
  sb.resetTopicDeckHistory();
  sb.state.questionCount = 10;

  // All Russian topics: 3 consecutive lessons of 10 = 30 distinct words (banks have 32+ words)
  sb.state.selectedSubject = 'russian';
  for (const topic of sb.RUSSIAN_TOPICS) {
    sb.state.selectedRussianTopic = topic.id;
    const seenAcross3 = new Set<string>();
    let lesson3Set = new Set<string>();

    for (let lessonNum = 1; lessonNum <= 3; lessonNum++) {
      const qs = sb.buildLessonQuestions(null);
      assert.equal(qs.length, 10);
      const currSet = new Set<string>();
      for (const q of qs) {
        assert.ok(!seenAcross3.has(q.prompt), `Cross-lesson repeat "${q.prompt}" in Russian "${topic.id}" lesson #${lessonNum}`);
        seenAcross3.add(q.prompt);
        currSet.add(q.prompt);
      }
      if (lessonNum === 3) lesson3Set = currSet;
    }

    // Lesson #4 wraps the 32-word deck: must NOT repeat ANY word from immediately preceding Lesson #3
    const lesson4 = sb.buildLessonQuestions(null);
    assert.equal(lesson4.length, 10);
    for (const q of lesson4) {
      assert.ok(!lesson3Set.has(q.prompt), `Deck wrap in Russian "${topic.id}" immediately repeated Lesson #3 word "${q.prompt}"`);
    }
  }

  // All finite Math topics with >= 30 canonical facts: 3 consecutive lessons of 10 = 30 distinct canonical facts
  sb.state.selectedSubject = 'math';
  sb.state.selectedTableNum = 'all';
  const finiteMathTopics = ['units', 'word_problems', 'geometry', 'clock', 'add10', 'add20', 'mult', 'div'];
  for (const topicId of finiteMathTopics) {
    sb.state.selectedMathTopic = topicId;
    const seenAcross3 = new Set<string>();
    for (let lessonNum = 1; lessonNum <= 3; lessonNum++) {
      const qs = sb.buildLessonQuestions(null);
      assert.equal(qs.length, 10);
      for (const q of qs) {
        const key = topicId === 'div' ? sb.getMathFactFamilyKey(q) : sb.getMathEquivalenceKey(q);
        assert.ok(!seenAcross3.has(key), `Cross-lesson repeat "${q.prompt}" (${key}) in Math "${topicId}" lesson #${lessonNum}`);
        seenAcross3.add(key);
      }
    }
  }
});

test('Russian Диктант-микс never places cognate word pairs (e.g. трава/травка, снег/снежок) in the same lesson', () => {
  sb.resetTopicDeckHistory();
  sb.state.selectedSubject = 'russian';
  sb.state.selectedRussianTopic = 'mix';
  sb.state.questionCount = 30;

  for (let trial = 0; trial < 40; trial++) {
    const qs = sb.buildLessonQuestions(null);
    assert.equal(qs.length, 30);
    const seenRoots = new Set<string>();
    for (const q of qs) {
      const rootKey = sb.getRussianRootGroup({
        id: '',
        topic: q.topic,
        before: q.before || '',
        correct: q.correctAnswer,
        after: q.after || '',
        options: q.options || [],
        hint: q.hint,
        rule: q.rule
      });
      assert.ok(!seenRoots.has(rootKey), `Cognate collision in Russian mix: "${q.prompt}" (${rootKey})`);
      seenRoots.add(rootKey);
    }
  }
});

test('Daily Mission builds 10 unique interleaved questions (5 math + 5 russian) with exact answers', () => {
  sb.resetTopicDeckHistory();
  for (let trial = 0; trial < 10; trial++) {
    const qs = sb.buildDailyMissionQuestions();
    assert.equal(qs.length, 10, 'Daily Mission must have exactly 10 questions');
    const mathQs = qs.filter((q) => q.subject === 'math');
    const rusQs = qs.filter((q) => q.subject === 'russian');
    assert.equal(mathQs.length, 5, 'Daily Mission must have 5 math questions');
    assert.equal(rusQs.length, 5, 'Daily Mission must have 5 russian questions');
    assert.equal(new Set(qs.map((q) => q.prompt)).size, 10, 'Daily Mission prompts must all be unique');
    for (const mq of mathQs) verifyMathExpressionAnswer(mq);
    for (const rq of rusQs) {
      assert.ok(rq.options && rq.options.includes(rq.correctAnswer), `Daily Mission russian answer missing: "${rq.prompt}"`);
    }
  }
});

test('Offline PWA cache versions stay synchronized between index.html and public/sw.js with Network-First guard', () => {
  const html = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');
  const sw = fs.readFileSync(path.resolve(process.cwd(), 'public/sw.js'), 'utf8');

  const htmlCacheMatch = html.match(/var PWA_CACHE_NAME\s*=\s*'([^']+)'/);
  const swCacheMatch = sw.match(/const CACHE_NAME\s*=\s*'([^']+)'/);
  assert.ok(htmlCacheMatch, 'PWA_CACHE_NAME not found in index.html');
  assert.ok(swCacheMatch, 'CACHE_NAME not found in public/sw.js');
  assert.equal(htmlCacheMatch[1], swCacheMatch[1], 'index.html and public/sw.js cache names must match');
  assert.equal(swCacheMatch[1], 'umnaya-shkola-pwa-v10', 'Cache version must be bumped to v10');
  assert.ok(sw.includes('event.data.cacheVersion === CACHE_NAME'), 'sw.js must reject stale unversioned HTML snapshots');
  assert.ok(sw.includes('if (!event.source || !event.source.url) return;'), 'sw.js must require verified same-origin message sender');
  assert.ok(sw.includes('NAVIGATION_NETWORK_TIMEOUT_MS'), 'sw.js must use Network-First with timeout fallback for HTML navigation');
});

test('All 6 UI themes (tracker, notebook, chalkboard, textbook, emerald, topaz) and Theme Picker modal exist', () => {
  const html = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');
  for (const id of ['tracker', 'notebook', 'chalkboard', 'textbook', 'emerald', 'topaz']) {
    assert.ok(html.includes(`data-ui-theme="${id}"`), `Missing theme choice card for "${id}"`);
  }
  assert.ok(html.includes('id="btn-open-themes"'), 'Desktop Theme Picker button missing');
  assert.ok(html.includes('id="btn-mobile-themes"'), 'Mobile Theme Picker button missing');
  assert.ok(html.includes('id="modal-themes"'), 'Theme Picker modal missing');
});

test('Security & privacy invariants across Web, Android, and Windows + Freeware Copyright footer', () => {
  const html = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');
  const androidManifest = fs.readFileSync(path.resolve(process.cwd(), 'android/app/src/main/AndroidManifest.xml'), 'utf8');
  const androidKt = fs.readFileSync(path.resolve(process.cwd(), 'android/app/src/main/java/ru/umnayashkola/app/MainActivity.kt'), 'utf8');
  const winVbs = fs.readFileSync(path.resolve(process.cwd(), 'installers/windows/launch.vbs'), 'utf8');

  // 1. Zero third-party font/CDN <link> tags & strict CSP present
  assert.equal(/<link[^>]+fonts\.(?:googleapis|gstatic)\.com/i.test(html), false, 'index.html must not connect to external Google Fonts');
  assert.ok(html.includes('http-equiv="Content-Security-Policy"'), 'index.html must declare a Content Security Policy');

  // 2. Android offline-only hardening
  assert.equal(androidManifest.includes('android.permission.INTERNET'), false, 'AndroidManifest must not request INTERNET permission');
  assert.ok(androidManifest.includes('android:allowBackup="false"'), 'AndroidManifest must disable backup extraction');
  assert.ok(androidKt.includes('setWebContentsDebuggingEnabled(false)'), 'MainActivity.kt must disable WebView debugging');
  assert.ok(androidKt.includes('ALLOWED_EXPORT_TYPES'), 'MainActivity.kt must allowlist exported file extensions');
  assert.ok(androidKt.includes('isSafePublicHttpsUrl'), 'MainActivity.kt must validate external HTTPS URLs');

  // 3. Windows launch.vbs encodes special path characters
  assert.ok(winVbs.includes('"%25"') && winVbs.includes('"%23"') && winVbs.includes('"%20"'), 'launch.vbs must URL-encode %, #, and spaces');

  // 4. Legal freeware & no-modification footer
  assert.ok(html.includes('id="app-legal-footer"'), 'Legal footer must be present');
  assert.ok(html.includes('абсолютно бесплатное приложение'), 'Legal footer must state app is completely free');
  assert.ok(html.includes('Гражданского кодекса РФ'), 'Legal footer must reference Russian Civil Code copyright protection');
});


