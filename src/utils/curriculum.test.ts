import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCertificateSummary,
  calculateFgosGrade,
  computePetRank,
  detectInstallPlatform,
  escapeHtml,
  generateMathQuestion,
  generateRussianLesson,
  parseCustomParentTask,
  RUSSIAN_WORDS,
} from './curriculum';

test('FGOS grading scale matches Russian primary school standards', () => {
  assert.equal(calculateFgosGrade(20, 20).grade, 5);
  assert.equal(calculateFgosGrade(19, 20).grade, 5); // 95%
  assert.equal(calculateFgosGrade(18, 20).grade, 4); // 90%
  assert.equal(calculateFgosGrade(15, 20).grade, 4); // 75%
  assert.equal(calculateFgosGrade(14, 20).grade, 3); // 70%
  assert.equal(calculateFgosGrade(10, 20).grade, 3); // 50%
  assert.equal(calculateFgosGrade(9, 20).grade, 2);  // 45%
});

test('Math addition/subtraction up to 10 never produces negative answers or >10', () => {
  for (let i = 0; i < 100; i++) {
    const q = generateMathQuestion('add10');
    const ans = Number(q.correctAnswer);
    assert.ok(ans >= 0 && ans <= 10, `Out of range answer: ${ans} for ${q.prompt}`);
  }
});

test('Math division produces exact integer quotients with zero remainder', () => {
  for (let i = 0; i < 100; i++) {
    const q = generateMathQuestion('div', 7);
    const ans = Number(q.correctAnswer);
    assert.ok(Number.isInteger(ans) && ans >= 2, `Invalid answer: ${ans}`);
  }
});

test('New math topics (compare, equations, units, word_problems) generate valid questions', () => {
  const cmp = generateMathQuestion('compare');
  assert.ok(['<', '=', '>'].includes(cmp.correctAnswer));
  assert.deepEqual(cmp.options, ['<', '=', '>']);

  const eq = generateMathQuestion('equations');
  assert.ok(eq.prompt.includes('□'));
  assert.ok(Number(eq.correctAnswer) > 0);

  const unit = generateMathQuestion('units');
  assert.ok(Number(unit.correctAnswer) > 0);

  const wp = generateMathQuestion('word_problems');
  assert.ok(Number(wp.correctAnswer) > 0);
});

test('Russian dictionary contains at least 115 words across all 8 topics', () => {
  assert.ok(RUSSIAN_WORDS.length >= 115, `Expected >=115 words, got ${RUSSIAN_WORDS.length}`);
  const topics = new Set(RUSSIAN_WORDS.map((w) => w.topic));
  assert.deepEqual(
    topics,
    new Set([
      'vowels',
      'dict',
      'combos',
      'consonants',
      'signs',
      'silent',
      'double_cons',
      'parts_of_speech',
    ])
  );
  for (const w of RUSSIAN_WORDS) {
    assert.ok(w.options.includes(w.correct), `Word ${w.id} options missing correct letter`);
  }
});

test('generateRussianLesson returns requested number of questions for new topics', () => {
  const lesson = generateRussianLesson('silent', 10);
  assert.equal(lesson.length, 10);
  assert.equal(lesson[0].subject, 'russian');
});

test('parseCustomParentTask parses Russian bracket words and Math equations and escapeHtml sanitizes XSS', () => {
  const rus = parseCustomParentTask('к[о]рова');
  assert.ok(rus && rus.subject === 'russian');
  assert.equal(rus.correctAnswer, 'о');
  assert.ok(rus.options.includes('о') && rus.options.includes('а'));

  const math = parseCustomParentTask('15 + 25 = 40');
  assert.ok(math && math.subject === 'math');
  assert.equal(math.prompt, '15 + 25');
  assert.equal(math.correctAnswer, '40');

  assert.equal(escapeHtml('<script>alert(1)</script>'), '&lt;script&gt;alert(1)&lt;/script&gt;');
  assert.equal(computePetRank(25).accessory, '👑');
  assert.equal(computePetRank(15).accessory, '🎓');
  assert.equal(computePetRank(7).accessory, '👓');
  assert.equal(computePetRank(3).accessory, '🧣');
  assert.equal(computePetRank(0).accessory, '🌱');
});

test('buildCertificateSummary formats student pet title, average grade, and date', () => {
  const cert = buildCertificateSummary({
    studentName: 'Маша',
    studentAvatar: '🦊',
    fivesCount: 8,
    diaryGrades: [5, 5, 4, 5],
    date: new Date(2026, 10, 9),
  });
  assert.equal(cert.studentName, 'Маша');
  assert.equal(cert.studentAvatar, '🦊');
  assert.equal(cert.petTitle, '👓 Знаток');
  assert.equal(cert.averageGradeText, '4.8');
  assert.equal(cert.lessonsCount, 4);
  assert.equal(cert.formattedDate, '09.11.2026 г.');
});

test('detectInstallPlatform distinguishes Android and Windows', () => {
  assert.equal(
    detectInstallPlatform('Mozilla/5.0 (Linux; Android 14; Pixel 8) Chrome/126.0'),
    'android'
  );
  assert.equal(
    detectInstallPlatform('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/126.0'),
    'windows'
  );
});


