export interface WordItem {
  id: string;
  topic:
    | 'vowels'
    | 'dict'
    | 'combos'
    | 'consonants'
    | 'signs'
    | 'silent'
    | 'double_cons'
    | 'parts_of_speech';
  before: string;
  correct: string;
  after: string;
  options: string[];
  hint: string;
  rule: string;
}

export interface MathQuestion {
  id: string;
  subject: 'math';
  topic: string;
  prompt: string;
  correctAnswer: string;
  options?: string[];
  rule: string;
  hint: string;
}

export interface RussianQuestion {
  id: string;
  subject: 'russian';
  topic: string;
  before: string;
  after: string;
  prompt: string;
  correctAnswer: string;
  options: string[];
  rule: string;
  hint: string;
}

export type Question = MathQuestion | RussianQuestion;

export interface MistakeItem {
  id: string;
  subject: 'math' | 'russian';
  topic: string;
  prompt: string;
  userAnswer: string;
  correctAnswer: string;
  rule: string;
  hint: string;
  before?: string;
  after?: string;
  options?: string[];
  timestamp: number;
}

export interface GradeResult {
  grade: 5 | 4 | 3 | 2;
  percent: number;
  title: string;
  color: string;
}

export function escapeHtml(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function computePetRank(fivesCount: number): {
  title: string;
  accessory: string;
  nextAt: number | null;
} {
  const n = Math.max(0, Math.floor(fivesCount || 0));
  if (n >= 25) {
    return { title: 'Академик', accessory: '👑', nextAt: null };
  }
  if (n >= 15) {
    return { title: 'Магистр леса', accessory: '🎓', nextAt: 25 };
  }
  if (n >= 7) {
    return { title: 'Знаток', accessory: '👓', nextAt: 15 };
  }
  if (n >= 3) {
    return { title: 'Следопыт', accessory: '🧣', nextAt: 7 };
  }
  return { title: 'Новичок', accessory: '🌱', nextAt: 3 };
}

export function calculateFgosGrade(correct: number, total: number): {
  grade: 5 | 4 | 3 | 2;
  percent: number;
  title: string;
  badgeColor: string;
} {
  if (total <= 0) {
    return { grade: 2, percent: 0, title: 'Нужно потренироваться', badgeColor: '#C94A4A' };
  }
  const percent = Math.round((correct / total) * 100);
  if (percent >= 95) {
    return { grade: 5, percent, title: 'Отлично!', badgeColor: '#3D7A5A' };
  }
  if (percent >= 75) {
    return { grade: 4, percent, title: 'Хорошо!', badgeColor: '#3B6E8C' };
  }
  if (percent >= 50) {
    return { grade: 3, percent, title: 'Удовлетворительно', badgeColor: '#D99B26' };
  }
  return { grade: 2, percent, title: 'Нужно потренироваться', badgeColor: '#C94A4A' };
}

export type MathTopicId =
  | 'add10'
  | 'add20'
  | 'add100'
  | 'mult'
  | 'div'
  | 'compare'
  | 'equations'
  | 'units'
  | 'word_problems'
  | 'mix';

export function generateMathQuestion(
  topic: MathTopicId,
  tableNum: number | 'all' = 'all',
  seedRandom: () => number = Math.random
): MathQuestion {
  const randInt = (min: number, max: number) =>
    Math.floor(seedRandom() * (max - min + 1)) + min;

  let chosenTopic = topic;
  if (topic === 'mix') {
    const topics: Exclude<MathTopicId, 'mix'>[] = [
      'add10',
      'add20',
      'add100',
      'mult',
      'div',
      'compare',
      'equations',
      'units',
      'word_problems',
    ];
    chosenTopic = topics[randInt(0, topics.length - 1)];
  }

  if (chosenTopic === 'add10') {
    const isAdd = seedRandom() < 0.5;
    if (isAdd) {
      const a = randInt(1, 9);
      const b = randInt(1, 10 - a);
      const ans = a + b;
      return {
        id: `m-add10-${a}+${b}`,
        subject: 'math',
        topic: 'add10',
        prompt: `${a} + ${b}`,
        correctAnswer: String(ans),
        hint: '1 класс · Счёт в пределах 10',
        rule: `Состав числа ${ans}: ${a} + ${b} = ${ans}`,
      };
    } else {
      const a = randInt(2, 10);
      const b = randInt(1, a);
      const ans = a - b;
      return {
        id: `m-sub10-${a}-${b}`,
        subject: 'math',
        topic: 'add10',
        prompt: `${a} − ${b}`,
        correctAnswer: String(ans),
        hint: '1 класс · Вычитание до 10',
        rule: `Проверка сложением: ${ans} + ${b} = ${a}, значит ${a} − ${b} = ${ans}`,
      };
    }
  }

  if (chosenTopic === 'add20') {
    const isAdd = seedRandom() < 0.5;
    if (isAdd) {
      const a = randInt(6, 9);
      const minB = 11 - a;
      const b = randInt(minB, 9);
      const ans = a + b;
      const to10 = 10 - a;
      const rem = b - to10;
      return {
        id: `m-add20-${a}+${b}`,
        subject: 'math',
        topic: 'add20',
        prompt: `${a} + ${b}`,
        correctAnswer: String(ans),
        hint: '1–2 класс · Переход через десяток',
        rule: `Дополним до 10: ${a} + ${to10} = 10, и ещё + ${rem} = ${ans}`,
      };
    } else {
      const a = randInt(11, 18);
      const minB = a - 9;
      const b = randInt(minB, 9);
      const ans = a - b;
      const to10 = a - 10;
      const rem = b - to10;
      return {
        id: `m-sub20-${a}-${b}`,
        subject: 'math',
        topic: 'add20',
        prompt: `${a} − ${b}`,
        correctAnswer: String(ans),
        hint: '1–2 класс · Вычитание через десяток',
        rule: `Вычитаем по частям: ${a} − ${to10} = 10, затем 10 − ${rem} = ${ans}`,
      };
    }
  }

  if (chosenTopic === 'add100') {
    const isAdd = seedRandom() < 0.5;
    if (isAdd) {
      const a = randInt(12, 75);
      const b = randInt(11, 99 - a);
      const ans = a + b;
      const tensA = Math.floor(a / 10) * 10;
      const tensB = Math.floor(b / 10) * 10;
      const onesA = a % 10;
      const onesB = b % 10;
      return {
        id: `m-add100-${a}+${b}`,
        subject: 'math',
        topic: 'add100',
        prompt: `${a} + ${b}`,
        correctAnswer: String(ans),
        hint: '2 класс · Двузначные числа до 100',
        rule: `Десятки с десятками, единицы с единицами: (${tensA} + ${tensB}) + (${onesA} + ${onesB}) = ${ans}`,
      };
    } else {
      const a = randInt(25, 99);
      const b = randInt(11, a - 5);
      const ans = a - b;
      return {
        id: `m-sub100-${a}-${b}`,
        subject: 'math',
        topic: 'add100',
        prompt: `${a} − ${b}`,
        correctAnswer: String(ans),
        hint: '2 класс · Вычитание до 100',
        rule: `Проверка: ${ans} + ${b} = ${a}, значит ${a} − ${b} = ${ans}`,
      };
    }
  }

  if (chosenTopic === 'mult') {
    const a = tableNum === 'all' ? randInt(2, 9) : tableNum;
    const b = randInt(2, 9);
    const swap = seedRandom() < 0.5;
    const first = swap ? b : a;
    const second = swap ? a : b;
    const ans = first * second;
    return {
      id: `m-mult-${first}x${second}`,
      subject: 'math',
      topic: 'mult',
      prompt: `${first} × ${second}`,
      correctAnswer: String(ans),
      hint: `Таблица умножения · На число ${a}`,
      rule: `Таблица умножения: ${first} × ${second} = ${ans} (${first} взять ${second} раза)`,
    };
  }

  if (chosenTopic === 'compare') {
    const a = randInt(2, 9);
    const b = randInt(2, 9);
    const leftVal = a * b;
    const delta = randInt(-4, 4);
    const rightVal = Math.max(4, leftVal + delta);
    const sign = leftVal < rightVal ? '<' : leftVal > rightVal ? '>' : '=';
    return {
      id: `m-cmp-${a}x${b}-${rightVal}`,
      subject: 'math',
      topic: 'compare',
      prompt: `${a} × ${b} [ ? ] ${rightVal}`,
      correctAnswer: sign,
      options: ['<', '=', '>'],
      hint: '1–3 класс · Сравнение выражений (<, =, >)',
      rule: `Сначала вычислим: ${a} × ${b} = ${leftVal}. Сравниваем: ${leftVal} ${sign} ${rightVal}`,
    };
  }

  if (chosenTopic === 'equations') {
    const mode = randInt(0, 2);
    if (mode === 0) {
      const x = randInt(4, 25);
      const b = randInt(5, 25);
      const sum = x + b;
      return {
        id: `m-eq-add-${x}+${b}`,
        subject: 'math',
        topic: 'equations',
        prompt: `□ + ${b} = ${sum}`,
        correctAnswer: String(x),
        hint: '2–3 класс · Нахождение неизвестного слагаемого',
        rule: `Чтобы найти неизвестное слагаемое, нужно из суммы вычесть известное: ${sum} − ${b} = ${x}`,
      };
    }
    if (mode === 1) {
      const x = randInt(3, 18);
      const res = randInt(5, 20);
      const minuend = x + res;
      return {
        id: `m-eq-sub-${minuend}-${x}`,
        subject: 'math',
        topic: 'equations',
        prompt: `${minuend} − □ = ${res}`,
        correctAnswer: String(x),
        hint: '2–3 класс · Нахождение неизвестного вычитаемого',
        rule: `Чтобы найти вычитаемое, вычтем разность из уменьшаемого: ${minuend} − ${res} = ${x}`,
      };
    }
    const a = randInt(2, 9);
    const x = randInt(2, 9);
    const prod = a * x;
    return {
      id: `m-eq-mult-${a}x${x}`,
      subject: 'math',
      topic: 'equations',
      prompt: `${a} × □ = ${prod}`,
      correctAnswer: String(x),
      hint: '3 класс · Нахождение неизвестного множителя',
      rule: `Чтобы найти неизвестный множитель, разделим произведение на известный: ${prod} ÷ ${a} = ${x}`,
    };
  }

  if (chosenTopic === 'units') {
    const kind = randInt(0, 2);
    if (kind === 0) {
      const m = randInt(1, 5);
      const cm = randInt(5, 95);
      const totalCm = m * 100 + cm;
      return {
        id: `m-unit-m-${m}-${cm}`,
        subject: 'math',
        topic: 'units',
        prompt: `${m} м ${cm} см = ? см`,
        correctAnswer: String(totalCm),
        hint: '3–4 класс · Единицы длины (1 м = 100 см)',
        rule: `В 1 метре 100 см: ${m} × 100 + ${cm} = ${totalCm} см`,
      };
    }
    if (kind === 1) {
      const dm = randInt(2, 9);
      const cm = randInt(1, 9);
      const totalCm = dm * 10 + cm;
      return {
        id: `m-unit-dm-${dm}-${cm}`,
        subject: 'math',
        topic: 'units',
        prompt: `${dm} дм ${cm} см = ? см`,
        correctAnswer: String(totalCm),
        hint: '2–3 класс · Единицы длины (1 дм = 10 см)',
        rule: `В 1 дециметре 10 см: ${dm} × 10 + ${cm} = ${totalCm} см`,
      };
    }
    const h = randInt(1, 3);
    const min = randInt(10, 50);
    const totalMin = h * 60 + min;
    return {
      id: `m-unit-time-${h}-${min}`,
      subject: 'math',
      topic: 'units',
      prompt: `${h} ч ${min} мин = ? мин`,
      correctAnswer: String(totalMin),
      hint: '3–4 класс · Единицы времени (1 ч = 60 мин)',
      rule: `В 1 часе 60 минут: ${h} × 60 + ${min} = ${totalMin} мин`,
    };
  }

  if (chosenTopic === 'word_problems') {
    const kind = randInt(0, 1);
    if (kind === 0) {
      const boxes = randInt(3, 7);
      const perBox = randInt(4, 8);
      const total = boxes * perBox;
      return {
        id: `m-wp-pencils-${boxes}x${perBox}`,
        subject: 'math',
        topic: 'word_problems',
        prompt: `В ${boxes} коробках лежит по ${perBox} карандашей. Сколько всего карандашей?`,
        correctAnswer: String(total),
        hint: '2–3 класс · Текстовая задача на умножение',
        rule: `Умножим число коробок на количество в каждой: ${boxes} × ${perBox} = ${total}`,
      };
    }
    const squirrels = randInt(3, 6);
    const perSq = randInt(4, 9);
    const total = squirrels * perSq;
    return {
      id: `m-wp-nuts-${total}:${squirrels}`,
      subject: 'math',
      topic: 'word_problems',
      prompt: `Белочки разделили ${total} орехов поровну на ${squirrels} кучки. Сколько орехов в каждой кучке?`,
      correctAnswer: String(perSq),
      hint: '2–3 класс · Текстовая задача на деление',
      rule: `Разделим общее число орехов на количество кучек: ${total} ÷ ${squirrels} = ${perSq}`,
    };
  }

  // div (Multiplication and Division)
  const divisor = tableNum === 'all' ? randInt(2, 9) : tableNum;
  const quotient = randInt(2, 9);
  const dividend = divisor * quotient;
  const isDiv = seedRandom() < 0.65;
  if (isDiv) {
    return {
      id: `m-div-${dividend}:${divisor}`,
      subject: 'math',
      topic: 'div',
      prompt: `${dividend} ÷ ${divisor}`,
      correctAnswer: String(quotient),
      hint: '3 класс · Деление без остатка',
      rule: `Так как ${divisor} × ${quotient} = ${dividend}, то ${dividend} ÷ ${divisor} = ${quotient}`,
    };
  } else {
    return {
      id: `m-multdiv-${divisor}x${quotient}`,
      subject: 'math',
      topic: 'div',
      prompt: `${divisor} × ${quotient}`,
      correctAnswer: String(dividend),
      hint: '3 класс · Умножение и деление',
      rule: `Таблица умножения: ${divisor} × ${quotient} = ${dividend}`,
    };
  }
}

export const RUSSIAN_WORDS: WordItem[] = [
  // 1. Безударные гласные в корне (20 слов)
  { id: 'v1', topic: 'vowels', before: 'л', correct: 'е', after: 'сной', options: ['е', 'и'], hint: 'прилагательное (о лесе)', rule: 'Безударная гласная в корне: проверочное слово — лЕс' },
  { id: 'v2', topic: 'vowels', before: 'гр', correct: 'и', after: 'бной', options: ['и', 'е'], hint: 'суп из грибов', rule: 'Безударная гласная в корне: проверочное слово — грИб' },
  { id: 'v3', topic: 'vowels', before: 'в', correct: 'о', after: 'да', options: ['о', 'а'], hint: 'прозрачная жидкость', rule: 'Безударная гласная в корне: проверочное слово — вОды, вОдный' },
  { id: 'v4', topic: 'vowels', before: 'тр', correct: 'а', after: 'ва', options: ['а', 'о'], hint: 'зеленеет на лугу', rule: 'Безударная гласная в корне: проверочное слово — трАвы, трАвка' },
  { id: 'v5', topic: 'vowels', before: 'г', correct: 'о', after: 'ра', options: ['о', 'а'], hint: 'высокая вершина', rule: 'Безударная гласная в корне: проверочное слово — гОры, гОрка' },
  { id: 'v6', topic: 'vowels', before: 'с', correct: 'о', after: 'сна', options: ['о', 'а'], hint: 'хвойное дерево', rule: 'Безударная гласная в корне: проверочное слово — сОсны' },
  { id: 'v7', topic: 'vowels', before: 'з', correct: 'и', after: 'ма', options: ['и', 'е'], hint: 'снежное время года', rule: 'Безударная гласная в корне: проверочное слово — зИмы, зИмний' },
  { id: 'v8', topic: 'vowels', before: 'в', correct: 'е', after: 'сна', options: ['е', 'и'], hint: 'время таяния снега', rule: 'Безударная гласная в корне: проверочное слово — вЁсны' },
  { id: 'v9', topic: 'vowels', before: 'стр', correct: 'а', after: 'на', options: ['а', 'о'], hint: 'родное государство', rule: 'Безударная гласная в корне: проверочное слово — стрАны' },
  { id: 'v10', topic: 'vowels', before: 'з', correct: 'е', after: 'мля', options: ['е', 'и'], hint: 'наша планета и почва', rule: 'Безударная гласная в корне: проверочное слово — зЕмли' },
  { id: 'v11', topic: 'vowels', before: 'ст', correct: 'е', after: 'на', options: ['е', 'и'], hint: 'часть комнаты или дома', rule: 'Безударная гласная в корне: проверочное слово — стЕны, стЕнка' },
  { id: 'v12', topic: 'vowels', before: 'р', correct: 'е', after: 'ка', options: ['е', 'и'], hint: 'водный поток', rule: 'Безударная гласная в корне: проверочное слово — рЕки, рЕчка' },
  { id: 'v13', topic: 'vowels', before: 'м', correct: 'о', after: 'ряк', options: ['о', 'а'], hint: 'служит на корабле', rule: 'Безударная гласная в корне: проверочное слово — мОре' },
  { id: 'v14', topic: 'vowels', before: 'с', correct: 'а', after: 'ды', options: ['а', 'о'], hint: 'фруктовые деревья', rule: 'Безударная гласная в корне: проверочное слово — сАд, сАдик' },
  { id: 'v15', topic: 'vowels', before: 'м', correct: 'о', after: 'сты', options: ['о', 'а'], hint: 'переправы через реку', rule: 'Безударная гласная в корне: проверочное слово — мОст, мОстик' },
  { id: 'v16', topic: 'vowels', before: 'зв', correct: 'е', after: 'зда', options: ['е', 'и'], hint: 'светит в ночном небе', rule: 'Безударная гласная в корне: проверочное слово — звЁзды' },
  { id: 'v17', topic: 'vowels', before: 'пч', correct: 'е', after: 'ла', options: ['е', 'и'], hint: 'собирает сладкий мёд', rule: 'Безударная гласная в корне: проверочное слово — пчЁлы' },
  { id: 'v18', topic: 'vowels', before: 'цв', correct: 'е', after: 'ток', options: ['е', 'и'], hint: 'растёт на клумбе', rule: 'Безударная гласная в корне: проверочное слово — цвЕт, соцвЕтие' },
  { id: 'v19', topic: 'vowels', before: 'сн', correct: 'е', after: 'жок', options: ['е', 'и'], hint: 'пушистый белый комок', rule: 'Безударная гласная в корне: проверочное слово — снЕг' },
  { id: 'v20', topic: 'vowels', before: 'к', correct: 'о', after: 'льцо', options: ['о', 'а'], hint: 'украшение на пальце', rule: 'Безударная гласная в корне: проверочное слово — кОльца' },

  // 2. Словарные слова (22 слова)
  { id: 'd1', topic: 'dict', before: 'м', correct: 'е', after: 'дведь', options: ['е', 'и'], hint: 'лесной любитель мёда', rule: 'Словарное слово: написание буквы Е нужно запомнить (мЕдведь)' },
  { id: 'd2', topic: 'dict', before: 'с', correct: 'о', after: 'бака', options: ['о', 'а'], hint: 'верный четвероногий друг', rule: 'Словарное слово: пишется буква О — сОбака' },
  { id: 'd3', topic: 'dict', before: 'к', correct: 'о', after: 'рова', options: ['о', 'а'], hint: 'даёт полезное молоко', rule: 'Словарное слово: сочетание -ОРО- — кОрова' },
  { id: 'd4', topic: 'dict', before: 'в', correct: 'о', after: 'робей', options: ['о', 'а'], hint: 'маленькая городская птичка', rule: 'Словарное слово: сочетание -ОРО- — вОробей' },
  { id: 'd5', topic: 'dict', before: 'м', correct: 'о', after: 'роз', options: ['о', 'а'], hint: 'зимний холод за окном', rule: 'Словарное слово: сочетание -ОРО- — мОроз' },
  { id: 'd6', topic: 'dict', before: 'к', correct: 'а', after: 'рандаш', options: ['а', 'о'], hint: 'нужен для рисования и черчения', rule: 'Словарное слово: две буквы А — кАрандаш' },
  { id: 'd7', topic: 'dict', before: 'уч', correct: 'е', after: 'ник', options: ['е', 'и'], hint: 'ходит в школу за знаниями', rule: 'Словарное слово: суффикс -еник- — учЕник (учЕние)' },
  { id: 'd8', topic: 'dict', before: 'п', correct: 'а', after: 'льто', options: ['а', 'о'], hint: 'тёплая верхняя одежда', rule: 'Словарное слово: пишется буква А — пАльто' },
  { id: 'd9', topic: 'dict', before: 'ябл', correct: 'о', after: 'ко', options: ['о', 'а'], hint: 'румяный фрукт с дерева', rule: 'Словарное слово: пишется буква О — яблОко' },
  { id: 'd10', topic: 'dict', before: 'м', correct: 'а', after: 'шина', options: ['а', 'о'], hint: 'едет по дороге на колёсах', rule: 'Словарное слово: пишется буква А — мАшина' },
  { id: 'd11', topic: 'dict', before: 'м', correct: 'о', after: 'локо', options: ['о', 'а'], hint: 'белый полезный напиток', rule: 'Словарное слово: полногласие -ОЛО- — мОлоко' },
  { id: 'd12', topic: 'dict', before: 'х', correct: 'о', after: 'рошо', options: ['о', 'а'], hint: 'когда всё отлично и ладно', rule: 'Словарное слово: сочетание -ОРО- — хОрошо' },
  { id: 'd13', topic: 'dict', before: 'уч', correct: 'и', after: 'тель', options: ['и', 'е'], hint: 'ведёт уроки в классе', rule: 'Словарное слово: от слова учИть — учИтель' },
  { id: 'd14', topic: 'dict', before: 'р', correct: 'е', after: 'бята', options: ['е', 'и'], hint: 'дружные школьники', rule: 'Словарное слово: пишется буква Е — рЕбята' },
  { id: 'd15', topic: 'dict', before: 'д', correct: 'е', after: 'ревня', options: ['е', 'и'], hint: 'сельский посёлок с природой', rule: 'Словарное слово: пишется буква Е — дЕревня' },
  { id: 'd16', topic: 'dict', before: 'л', correct: 'и', after: 'сица', options: ['и', 'е'], hint: 'рыжая лесная плутовка', rule: 'Словарное слово: пишется буква И — лИсица' },
  { id: 'd17', topic: 'dict', before: 'з', correct: 'а', after: 'яц', options: ['а', 'я', 'е'], hint: 'длинноухий лесной житель', rule: 'Словарное слово: после ударной А пишется Я — заЯц' },
  { id: 'd18', topic: 'dict', before: 'пет', correct: 'у', after: 'х', options: ['у', 'ю'], hint: 'будит всех на рассвете', rule: 'Словарное слово: пЕтУх (первая Е безударная)' },
  { id: 'd19', topic: 'dict', before: 'т', correct: 'е', after: 'традь', options: ['е', 'и'], hint: 'в ней пишут классную работу', rule: 'Словарное слово: от греч. «тетра» (четыре) — тЕтрадь' },
  { id: 'd20', topic: 'dict', before: 'п', correct: 'е', after: 'нал', options: ['е', 'и'], hint: 'домик для ручек и ластика', rule: 'Словарное слово: пишется буква Е — пЕнал' },
  { id: 'd21', topic: 'dict', before: 'алф', correct: 'а', after: 'вит', options: ['а', 'о'], hint: 'все буквы по порядку', rule: 'Словарное слово: от названия букв «альфа» и «вита» — алфАвит' },
  { id: 'd22', topic: 'dict', before: 'к', correct: 'а', after: 'пуста', options: ['а', 'о'], hint: 'хрустящий овощ на грядке', rule: 'Словарное слово: пишется буква А — кАпуста' },

  // 3. Сочетания ЖИ–ШИ, ЧА–ЩА, ЧУ–ЩУ, ЧК–ЧН (20 слов)
  { id: 'c1', topic: 'combos', before: 'ж', correct: 'и', after: 'раф', options: ['и', 'ы'], hint: 'животное с самой длинной шеей', rule: 'Правило орфографии: ЖИ–ШИ пиши с буквой И!' },
  { id: 'c2', topic: 'combos', before: 'ш', correct: 'и', after: 'шка', options: ['и', 'ы'], hint: 'растёт на ели и сосне', rule: 'Правило орфографии: ЖИ–ШИ пиши с буквой И!' },
  { id: 'c3', topic: 'combos', before: 'малыш', correct: 'и', after: '', options: ['и', 'ы'], hint: 'маленькие дети', rule: 'Правило орфографии: ЖИ–ШИ пиши с буквой И!' },
  { id: 'c4', topic: 'combos', before: 'снеж', correct: 'и', after: 'нка', options: ['и', 'ы'], hint: 'резная зимняя звёздочка', rule: 'Правило орфографии: ЖИ–ШИ пиши с буквой И!' },
  { id: 'c5', topic: 'combos', before: 'ландыш', correct: 'и', after: '', options: ['и', 'ы'], hint: 'душистые весенние цветы', rule: 'Правило орфографии: ЖИ–ШИ пиши с буквой И!' },
  { id: 'c6', topic: 'combos', before: 'ч', correct: 'а', after: 'йник', options: ['а', 'я'], hint: 'кипятит воду на кухне', rule: 'Правило орфографии: ЧА–ЩА пиши с буквой А!' },
  { id: 'c7', topic: 'combos', before: 'рощ', correct: 'а', after: '', options: ['а', 'я'], hint: 'светлый берёзовый лесок', rule: 'Правило орфографии: ЧА–ЩА пиши с буквой А!' },
  { id: 'c8', topic: 'combos', before: 'ч', correct: 'а', after: 'шка', options: ['а', 'я'], hint: 'посуда для чая или какао', rule: 'Правило орфографии: ЧА–ЩА пиши с буквой А!' },
  { id: 'c9', topic: 'combos', before: 'площ', correct: 'а', after: 'дка', options: ['а', 'я'], hint: 'место для детских игр во дворе', rule: 'Правило орфографии: ЧА–ЩА пиши с буквой А!' },
  { id: 'c10', topic: 'combos', before: 'туч', correct: 'а', after: '', options: ['а', 'я'], hint: 'дождевое облако на небе', rule: 'Правило орфографии: ЧА–ЩА пиши с буквой А!' },
  { id: 'c11', topic: 'combos', before: 'ч', correct: 'у', after: 'до', options: ['у', 'ю'], hint: 'волшебное событие', rule: 'Правило орфографии: ЧУ–ЩУ пиши с буквой У!' },
  { id: 'c12', topic: 'combos', before: 'щ', correct: 'у', after: 'ка', options: ['у', 'ю'], hint: 'зубастая речная рыба', rule: 'Правило орфографии: ЧУ–ЩУ пиши с буквой У!' },
  { id: 'c13', topic: 'combos', before: 'ч', correct: 'у', after: 'лок', options: ['у', 'ю'], hint: 'длинный вязаный носок', rule: 'Правило орфографии: ЧУ–ЩУ пиши с буквой У!' },
  { id: 'c14', topic: 'combos', before: 'щ', correct: 'у', after: 'пальца', options: ['у', 'ю'], hint: 'есть у осьминога', rule: 'Правило орфографии: ЧУ–ЩУ пиши с буквой У!' },
  { id: 'c15', topic: 'combos', before: 'до', correct: 'чк', after: 'а', options: ['чк', 'чьк'], hint: 'девочка для мамы и папы', rule: 'Правило орфографии: ЧК–ЧН пишется без мягкого знака!' },
  { id: 'c16', topic: 'combos', before: 'ре', correct: 'чк', after: 'а', options: ['чк', 'чьк'], hint: 'небольшой водный поток', rule: 'Правило орфографии: ЧК–ЧН пишется без мягкого знака!' },
  { id: 'c17', topic: 'combos', before: 'бабо', correct: 'чк', after: 'а', options: ['чк', 'чьк'], hint: 'порхает над цветами', rule: 'Правило орфографии: ЧК–ЧН пишется без мягкого знака!' },
  { id: 'c18', topic: 'combos', before: 'но', correct: 'чн', after: 'ой', options: ['чн', 'чьн'], hint: 'относящийся к ночи', rule: 'Правило орфографии: ЧК–ЧН пишется без мягкого знака!' },
  { id: 'c19', topic: 'combos', before: 'солне', correct: 'чн', after: 'ый', options: ['чн', 'чьн'], hint: 'ясный тёплый день', rule: 'Правило орфографии: ЧК–ЧН пишется без мягкого знака!' },
  { id: 'c20', topic: 'combos', before: 'ру', correct: 'чк', after: 'а', options: ['чк', 'чьк'], hint: 'пишущий инструмент школьника', rule: 'Правило орфографии: ЧК–ЧН пишется без мягкого знака!' },

  // 4. Парные согласные в корне и на конце слова (18 слов)
  { id: 'p1', topic: 'consonants', before: 'ду', correct: 'б', after: '', options: ['б', 'п'], hint: 'могучее дерево с желудями', rule: 'Парная согласная: проверочное слово — дуБы' },
  { id: 'p2', topic: 'consonants', before: 'зу', correct: 'б', after: '', options: ['б', 'п'], hint: 'помогает жевать пищу', rule: 'Парная согласная: проверочное слово — зуБы, зуБик' },
  { id: 'p3', topic: 'consonants', before: 'сне', correct: 'г', after: '', options: ['г', 'к'], hint: 'укрывает землю зимой', rule: 'Парная согласная: проверочное слово — снеГа, снеГовик' },
  { id: 'p4', topic: 'consonants', before: 'моро', correct: 'з', after: '', options: ['з', 'с'], hint: 'щиплет щёки зимой', rule: 'Парная согласная: проверочное слово — мороЗы, мороЗный' },
  { id: 'p5', topic: 'consonants', before: 'ска', correct: 'з', after: 'ка', options: ['з', 'с'], hint: 'волшебная история для детей', rule: 'Парная согласная в корне: проверочное слово — скаЗочка' },
  { id: 'p6', topic: 'consonants', before: 'ло', correct: 'ж', after: 'ка', options: ['ж', 'ш'], hint: 'столовый прибор для супа', rule: 'Парная согласная в корне: проверочное слово — лоЖечка' },
  { id: 'p7', topic: 'consonants', before: 'ры', correct: 'б', after: 'ка', options: ['б', 'п'], hint: 'плавает в реке или аквариуме', rule: 'Парная согласная в корне: проверочное слово — рыБа, рыБолов' },
  { id: 'p8', topic: 'consonants', before: 'ша', correct: 'п', after: 'ка', options: ['п', 'б'], hint: 'тёплый головной убор', rule: 'Парная согласная в корне: проверочное слово — шаПочка' },
  { id: 'p9', topic: 'consonants', before: 'ко', correct: 'ш', after: 'ка', options: ['ш', 'ж'], hint: 'мурлычет на диване', rule: 'Парная согласная в корне: проверочное слово — коШечка' },
  { id: 'p10', topic: 'consonants', before: 'кру', correct: 'ж', after: 'ка', options: ['ж', 'ш'], hint: 'большая чашка с ручкой', rule: 'Парная согласная в корне: проверочное слово — круЖечка' },
  { id: 'p11', topic: 'consonants', before: 'бере', correct: 'г', after: '', options: ['г', 'к'], hint: 'край суши у реки или моря', rule: 'Парная согласная: проверочное слово — береГа' },
  { id: 'p12', topic: 'consonants', before: 'горо', correct: 'д', after: '', options: ['д', 'т'], hint: 'большой населённый пункт', rule: 'Парная согласная: проверочное слово — гороДа' },
  { id: 'p13', topic: 'consonants', before: 'са', correct: 'д', after: '', options: ['д', 'т'], hint: 'место, где растут яблони', rule: 'Парная согласная: проверочное слово — саДы, саДовник' },
  { id: 'p14', topic: 'consonants', before: 'хле', correct: 'б', after: '', options: ['б', 'п'], hint: 'всему голова на столе', rule: 'Парная согласная: проверочное слово — хлеБа, хлеБушек' },
  { id: 'p15', topic: 'consonants', before: 'гла', correct: 'з', after: 'ки', options: ['з', 'с'], hint: 'смотрят на мир', rule: 'Парная согласная: проверочное слово — глаЗа' },
  { id: 'p16', topic: 'consonants', before: 'улы', correct: 'б', after: 'ка', options: ['б', 'п'], hint: 'радостное выражение лица', rule: 'Парная согласная: проверочное слово — улыБаться' },
  { id: 'p17', topic: 'consonants', before: 'тра', correct: 'в', after: 'ка', options: ['в', 'ф'], hint: 'зелёный ковёр на полянке', rule: 'Парная согласная: проверочное слово — траВа, траВы' },
  { id: 'p18', topic: 'consonants', before: 'варе', correct: 'ж', after: 'ка', options: ['ж', 'ш'], hint: 'греет ладошку зимой', rule: 'Парная согласная: проверочное слово — вареЖечка' },

  // 5. Разделительные Ъ и Ь знаки (15 слов)
  { id: 's1', topic: 'signs', before: 'в', correct: 'ь', after: 'юга', options: ['ь', 'ъ'], hint: 'сильная снежная метель', rule: 'Разделительный Ь пишется в корне слова перед Ю (вЬюга)' },
  { id: 's2', topic: 'signs', before: 'с', correct: 'ъ', after: 'езд', options: ['ъ', 'ь'], hint: 'большое собрание или спуск с дороги', rule: 'Разделительный Ъ пишется после приставки С- перед Е (сЪезд)' },
  { id: 's3', topic: 'signs', before: 'об', correct: 'ъ', after: 'явление', options: ['ъ', 'ь'], hint: 'важное сообщение на стенде', rule: 'Разделительный Ъ пишется после приставки ОБ- перед Я' },
  { id: 's4', topic: 'signs', before: 'сем', correct: 'ь', after: 'я', options: ['ь', 'ъ'], hint: 'мама, папа, дети, бабушки и дедушки', rule: 'Разделительный Ь пишется в корне слова перед Я (семЬя)' },
  { id: 's5', topic: 'signs', before: 'под', correct: 'ъ', after: 'езд', options: ['ъ', 'ь'], hint: 'вход в многоквартирный дом', rule: 'Разделительный Ъ пишется после приставки ПОД- перед Е' },
  { id: 's6', topic: 'signs', before: 'лис', correct: 'ь', after: 'и', options: ['ь', 'ъ'], hint: 'следы хитрой лисы на снегу', rule: 'Разделительный Ь пишется перед окончанием -И (лисЬи)' },
  { id: 's7', topic: 'signs', before: 'дерев', correct: 'ь', after: 'я', options: ['ь', 'ъ'], hint: 'растут в густом лесу', rule: 'Разделительный Ь пишется в корне слова перед Я (деревЬя)' },
  { id: 's8', topic: 'signs', before: 'крыл', correct: 'ь', after: 'я', options: ['ь', 'ъ'], hint: 'помогают птицам летать', rule: 'Разделительный Ь пишется в корне слова перед Я (крылЬя)' },
  { id: 's9', topic: 'signs', before: 'с', correct: 'ъ', after: 'ел', options: ['ъ', 'ь'], hint: 'скушал вкусный обед', rule: 'Разделительный Ъ пишется после приставки С- перед Е (сЪел)' },
  { id: 's10', topic: 'signs', before: 'под', correct: 'ъ', after: 'ём', options: ['ъ', 'ь'], hint: 'восхождение в гору или пробуждение', rule: 'Разделительный Ъ пишется после приставки ПОД- перед Ё' },
  { id: 's11', topic: 'signs', before: 'руч', correct: 'ь', after: 'и', options: ['ь', 'ъ'], hint: 'журчат весной при таянии снега', rule: 'Разделительный Ь пишется в корне перед И (ручЬи)' },
  { id: 's12', topic: 'signs', before: 'друз', correct: 'ь', after: 'я', options: ['ь', 'ъ'], hint: 'верные товарищи', rule: 'Разделительный Ь пишется в корне слова перед Я (друзЬя)' },
  { id: 's13', topic: 'signs', before: 'об', correct: 'ъ', after: 'яснил', options: ['ъ', 'ь'], hint: 'понятно рассказал правило', rule: 'Разделительный Ъ пишется после приставки ОБ- перед Я' },
  { id: 's14', topic: 'signs', before: 'мурав', correct: 'ь', after: 'и', options: ['ь', 'ъ'], hint: 'трудолюбивые лесные насекомые', rule: 'Разделительный Ь пишется в корне перед И (муравЬи)' },
  { id: 's15', topic: 'signs', before: 'счаст', correct: 'ь', after: 'е', options: ['ь', 'ъ'], hint: 'большая радость на душе', rule: 'Разделительный Ь пишется в корне слова перед Е (счастЬе)' },

  // 6. Непроизносимые согласные (8 слов)
  { id: 'sil1', topic: 'silent', before: 'со', correct: 'л', after: 'нце', options: ['л', 'без буквы'], hint: 'ярко светит на небе', rule: 'Непроизносимая согласная Л: проверочное слово — соЛнышко' },
  { id: 'sil2', topic: 'silent', before: 'сер', correct: 'д', after: 'це', options: ['д', 'без буквы'], hint: 'бьётся в груди', rule: 'Непроизносимая согласная Д: проверочное слово — серДечко' },
  { id: 'sil3', topic: 'silent', before: 'звё', correct: 'зд', after: 'ный', options: ['зд', 'з'], hint: 'ночное небо со звёздами', rule: 'Непроизносимая согласная Д: проверочное слово — звеЗДа' },
  { id: 'sil4', topic: 'silent', before: 'радо', correct: 'ст', after: 'ный', options: ['ст', 'с'], hint: 'весёлый и счастливый', rule: 'Непроизносимая согласная Т: проверочное слово — радоСТЬ' },
  { id: 'sil5', topic: 'silent', before: 'ме', correct: 'ст', after: 'ный', options: ['ст', 'с'], hint: 'житель этого края', rule: 'Непроизносимая согласная Т: проверочное слово — меСТо' },
  { id: 'sil6', topic: 'silent', before: 'гру', correct: 'ст', after: 'ный', options: ['ст', 'с'], hint: 'печальный взгляд', rule: 'Непроизносимая согласная Т: проверочное слово — груСТЬ' },
  { id: 'sil7', topic: 'silent', before: 'прекра', correct: 'сн', after: 'ый', options: ['сн', 'стн'], hint: 'очень красивый', rule: 'Буквы Т нет: проверочное слово — прекраСен' },
  { id: 'sil8', topic: 'silent', before: 'чуде', correct: 'сн', after: 'ый', options: ['сн', 'стн'], hint: 'сказочный, удивительный', rule: 'Буквы Т нет: проверочное слово — чудеСа' },

  // 7. Удвоенные согласные (8 слов)
  { id: 'dc1', topic: 'double_cons', before: 'кла', correct: 'сс', after: '', options: ['сс', 'с'], hint: 'школьный кабинет и дружный коллектив', rule: 'Словарное слово с удвоенной согласной СС — клаСС' },
  { id: 'dc2', topic: 'double_cons', before: 'су', correct: 'бб', after: 'ота', options: ['бб', 'б'], hint: 'шестой день недели', rule: 'Словарное слово с удвоенной согласной ББ — суББота' },
  { id: 'dc3', topic: 'double_cons', before: 'а', correct: 'лл', after: 'ея', options: ['лл', 'л'], hint: 'дорожка в парке с деревьями', rule: 'Словарное слово с удвоенной согласной ЛЛ — аЛЛея' },
  { id: 'dc4', topic: 'double_cons', before: 'ру', correct: 'сс', after: 'кий', options: ['сс', 'с'], hint: 'родной язык', rule: 'Удвоенная СС на стыке корня и суффикса — руССкий' },
  { id: 'dc5', topic: 'double_cons', before: 'ка', correct: 'сс', after: 'а', options: ['сс', 'с'], hint: 'место покупки билетов', rule: 'Словарное слово с удвоенной согласной СС — каССа' },
  { id: 'dc6', topic: 'double_cons', before: 'шо', correct: 'сс', after: 'е', options: ['сс', 'с'], hint: 'широкая асфальтированная дорога', rule: 'Словарное слово с удвоенной согласной СС — шоССе' },
  { id: 'dc7', topic: 'double_cons', before: 'гру', correct: 'пп', after: 'а', options: ['пп', 'п'], hint: 'несколько человек вместе', rule: 'Словарное слово с удвоенной согласной ПП — груППа' },
  { id: 'dc8', topic: 'double_cons', before: 'па', correct: 'сс', after: 'ажир', options: ['сс', 'с'], hint: 'едет в поезде или автобусе', rule: 'Словарное слово с удвоенной согласной СС — паССажир' },

  // 8. Части речи (6 слов)
  { id: 'pos1', topic: 'parts_of_speech', before: 'тетрадь → ', correct: 'Сущ.', after: '', options: ['Сущ.', 'Прил.', 'Глагол'], hint: 'отвечает на вопрос «что?»', rule: 'Обозначает предмет и отвечает на вопрос «что?» — Имя существительное' },
  { id: 'pos2', topic: 'parts_of_speech', before: 'солнечный → ', correct: 'Прил.', after: '', options: ['Сущ.', 'Прил.', 'Глагол'], hint: 'отвечает на вопрос «какой?»', rule: 'Обозначает признак предмета и отвечает на вопрос «какой?» — Имя прилагательное' },
  { id: 'pos3', topic: 'parts_of_speech', before: 'читает → ', correct: 'Глагол', after: '', options: ['Сущ.', 'Прил.', 'Глагол'], hint: 'отвечает на вопрос «что делает?»', rule: 'Обозначает действие предмета и отвечает на вопрос «что делает?» — Глагол' },
  { id: 'pos4', topic: 'parts_of_speech', before: 'учитель → ', correct: 'Сущ.', after: '', options: ['Сущ.', 'Прил.', 'Глагол'], hint: 'отвечает на вопрос «кто?»', rule: 'Обозначает одушевлённый предмет (кто?) — Имя существительное' },
  { id: 'pos5', topic: 'parts_of_speech', before: 'пушистая → ', correct: 'Прил.', after: '', options: ['Сущ.', 'Прил.', 'Глагол'], hint: 'отвечает на вопрос «какая?»', rule: 'Обозначает признак предмета (какая?) — Имя прилагательное' },
  { id: 'pos6', topic: 'parts_of_speech', before: 'побежали → ', correct: 'Глагол', after: '', options: ['Сущ.', 'Прил.', 'Глагол'], hint: 'отвечает на вопрос «что сделали?»', rule: 'Обозначает действие предмета (что сделали?) — Глагол' },
];

export function parseCustomParentTask(rawLine: string): Question | null {
  const line = String(rawLine || '').trim();
  if (!line) return null;

  // Check if it's a Russian word with bracketed letter: e.g. "к[о]рова" or "м[о]локо | о,а | Словарное слово"
  const parts = line.split('|').map((s) => s.trim());
  const mainPart = parts[0];
  const bracketMatch = mainPart.match(/^(.*)\[(.+?)\](.*)$/);
  if (bracketMatch) {
    const before = bracketMatch[1];
    const correct = bracketMatch[2].trim().toLowerCase();
    const after = bracketMatch[3];
    const pairMap: Record<string, string[]> = {
      о: ['о', 'а'],
      а: ['а', 'о'],
      е: ['е', 'и'],
      и: ['и', 'е'],
      я: ['я', 'е'],
      б: ['б', 'п'],
      п: ['п', 'б'],
      в: ['в', 'ф'],
      ф: ['ф', 'в'],
      г: ['г', 'к'],
      к: ['к', 'г'],
      д: ['д', 'т'],
      т: ['т', 'д'],
      ж: ['ж', 'ш'],
      ш: ['ш', 'ж'],
      з: ['з', 'с'],
      с: ['с', 'з'],
      ъ: ['ъ', 'ь'],
      ь: ['ь', 'ъ'],
    };
    let options = parts[1]
      ? parts[1]
          .split(',')
          .map((o) => o.trim().toLowerCase())
          .filter(Boolean)
      : pairMap[correct] || [correct, correct === 'о' ? 'а' : 'о'];
    if (!options.includes(correct)) {
      options = [correct, ...options];
    }
    const rule =
      parts[2] || `Задание от родителей: правильное написание — ${before}${correct.toUpperCase()}${after}`;
    return {
      id: `custom-rus-${before}-${correct}-${after}`,
      subject: 'russian',
      topic: 'custom',
      before,
      after,
      prompt: `${before}[ ? ]${after}`,
      correctAnswer: correct,
      options,
      hint: 'Задание от родителей',
      rule,
    };
  }

  // Check if it's a Math equation with '=': e.g. "7 + 8 = 15"
  const eqIndex = mainPart.lastIndexOf('=');
  if (eqIndex > 0) {
    const expr = mainPart.slice(0, eqIndex).trim();
    const ans = mainPart.slice(eqIndex + 1).trim();
    if (expr && ans) {
      return {
        id: `custom-math-${expr}`,
        subject: 'math',
        topic: 'custom',
        prompt: expr,
        correctAnswer: ans,
        hint: 'Пример от родителей',
        rule: parts[1] || `Правильный ответ: ${expr} = ${ans}`,
      };
    }
  }

  return null;
}

export function generateRussianLesson(
  topic:
    | 'vowels'
    | 'dict'
    | 'combos'
    | 'consonants'
    | 'signs'
    | 'silent'
    | 'double_cons'
    | 'parts_of_speech'
    | 'mix',
  count: number,
  seedRandom: () => number = Math.random
): RussianQuestion[] {
  const pool =
    topic === 'mix'
      ? [...RUSSIAN_WORDS]
      : RUSSIAN_WORDS.filter((w) => w.topic === topic);

  // Shuffle pool
  const shuffled = [...pool];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(seedRandom() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  const result: RussianQuestion[] = [];
  for (let i = 0; i < count; i++) {
    const item = shuffled[i % shuffled.length];
    // Shuffle options copy
    const opts = [...item.options];
    if (seedRandom() < 0.5 && opts.length === 2) {
      [opts[0], opts[1]] = [opts[1], opts[0]];
    }
    result.push({
      id: `${item.id}-${i}`,
      subject: 'russian',
      topic: item.topic,
      before: item.before,
      after: item.after,
      prompt: `${item.before}[ ? ]${item.after}`,
      correctAnswer: item.correct,
      options: opts,
      rule: item.rule,
      hint: item.hint,
    });
  }
  return result;
}

export interface CertificateSummary {
  studentName: string;
  studentAvatar: string;
  petTitle: string;
  averageGradeText: string;
  lessonsCount: number;
  fivesCount: number;
  formattedDate: string;
}

export function buildCertificateSummary(params: {
  studentName: string;
  studentAvatar: string;
  fivesCount: number;
  diaryGrades: number[];
  date?: Date;
}): CertificateSummary {
  const rank = computePetRank(params.fivesCount || 0);
  const grades = (params.diaryGrades || []).filter((g) => g >= 2 && g <= 5);
  const avg =
    grades.length > 0
      ? (grades.reduce((acc, g) => acc + g, 0) / grades.length).toFixed(1)
      : '5.0';
  const d = params.date || new Date();
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();

  return {
    studentName: String(params.studentName || 'Ученик').trim() || 'Ученик',
    studentAvatar: String(params.studentAvatar || '🦉').trim() || '🦉',
    petTitle: `${rank.accessory} ${rank.title}`,
    averageGradeText: avg,
    lessonsCount: grades.length,
    fivesCount: Math.max(0, Math.floor(params.fivesCount || 0)),
    formattedDate: `${dd}.${mm}.${yyyy} г.`,
  };
}

export type InstallPlatform = 'android' | 'windows';

export function detectInstallPlatform(
  userAgent: string
): InstallPlatform {
  const ua = String(userAgent || '');
  if (/Android/i.test(ua)) {
    return 'android';
  }
  return 'windows';
}


