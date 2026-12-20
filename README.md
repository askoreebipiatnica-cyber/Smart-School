<p align="center">
  <img src="docs/github-banner.png" alt="Умная Школа — Smart School (Математика и Русский язык · 1–4 класс)" width="100%" />
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Версия-2.1.6-168553?style=for-the-badge" alt="Version 2.1.6" />
  <img src="https://img.shields.io/badge/100%25_Offline-Без_интернета-0f766e?style=for-the-badge" alt="100% Offline" />
  <img src="https://img.shields.io/badge/Android_7%2B-Windows_·_Web_PWA-132944?style=for-the-badge" alt="Android, Windows, Web PWA" />
  <img src="https://img.shields.io/badge/Возраст-0%2B_Безопасно_для_детей-2563eb?style=for-the-badge" alt="0+ Child Safe" />
  <img src="https://img.shields.io/badge/Лицензия-Freeware_(Без_изменений)-d97706?style=for-the-badge" alt="Freeware No Modification" />
</p>

<p align="center">
  <a href="https://pay.cloudtips.ru/p/ac545b44" target="_blank" rel="noopener noreferrer">
    <img src="https://img.shields.io/badge/💝_Поддержать_проект_/_Donate-CloudTips-e11d48?style=for-the-badge" alt="Поддержать проект / Donate via CloudTips" />
  </a>
</p>

<p align="center">
  <a href="#-описание-продукта-ru">🇷🇺 Русский</a> ·
  <a href="#-product-overview-en">🇬🇧 English</a> ·
  <a href="#-демонстрация-функционала--live-demo">🎬 Демо / Demo</a> ·
  <a href="#-поддержать-проект--support-the-project">💝 Донат / Donate</a> ·
  <a href="#-правовая-информация-и-лицензия--legal-notice--license">⚖️ Правовая информация / Legal</a>
</p>

---

## 🎬 Демонстрация функционала / Live Demo

<p align="center">
  <img src="docs/demo.gif" alt="Демонстрация функций приложения Умная Школа: предметы, 6 тем оформления (день/ночь), уроки, шпаргалка и дневник" width="100%" />
</p>

---

## 🇷🇺 Описание продукта (RU)

**«Умная Школа»** — бесплатный офлайн-тренажёр по **математике** и **русскому языку** для учеников **1–4 классов** по программе **ФГОС РФ**. Приложение работает полностью локально на **Android**, **Windows** и в браузере (**Web PWA**): без регистрации, без рекламы, без подписок и без передачи каких-либо данных в сеть.

### Основные возможности

- **📐 Математика (14 тем):** счёт до 10, 20, 100 и 1000, сравнение чисел, уравнения с неизвестным, порядок действий и скобки, периметр и площадь, время на часах, единицы измерения, текстовые задачи, таблица умножения, деление и «Супер-микс».
- **✍️ Русский язык (12 тем):** безударные гласные, словарные слова, ЖИ–ШИ / ЧА–ЩА / ЧК–ЧН, парные и непроизносимые согласные, разделительные Ъ и Ь, удвоенные согласные, ударения, приставки и предлоги, части речи и разбор ошибок.
- **🎨 6 тем оформления (дневной и ночной режимы):** *Трекер*, *Школьная тетрадь*, *Классная доска и линейка*, *Учебник и пенал*, *Изумруд* и *Топаз*.
- **📓 Школьный дневник и мотивация:** профили для нескольких детей, ежедневная миссия, оценки по 5-балльной шкале ФГОС, календарь серии дней, значки, наряды для Совёнка и генерация грамоты («Сертификат за успехи» в PNG / печать).
- **📖 Шпаргалка и работа над ошибками:** интерактивная таблица Пифагора, правила русского языка и мягкий разбор каждой ошибки с паузой или в быстром режиме на темп.
- **👨‍👩‍👧 Инструменты для родителей и учителя:** конструктор собственных слов и примеров к диктанту, печать карточек формата A4 на 20 заданий, резервное копирование дневника в файл.
- **🔒 100% конфиденциальность:** нулевой сетевой трафик, отсутствие трекеров и рекламных SDK — весь прогресс хранится только на устройстве.

### Запуск и сборка

| Платформа | Как запустить |
| :--- | :--- |
| **Web / Браузер** | `npm install && npm run build` — готовая сборка в папке `dist/` (поддерживает установку как PWA). |
| **Windows (Portable)** | `npm run build:win` — создаёт автономный архив `public/downloads/UmnayaShkola-Windows.zip` с локальным запуском без установки. |
| **Android (APK / Android Studio)** | `npm run android:sync`, затем откройте папку `android/` в **Android Studio** и выполните сборку (поддерживается Android 7.0+ / API 24+). |

---

## 🇬🇧 Product Overview (EN)

**Smart School («Умная Школа»)** is a free, 100% offline primary school trainer for **Mathematics** and **Russian Language** designed for **Grades 1–4** (aligned with the Russian Federal State Educational Standard — FGOS). It runs natively on **Android**, **Windows**, and **Web PWA** with zero ads, zero accounts, zero paywalls, and zero data collection.

### Key Highlights

- **📐 14 Mathematics Topics:** counting up to 10 / 20 / 100 / 1000, comparisons, missing-number equations, order of operations, perimeter & area, analog clock reading, units of measure, word problems, multiplication & division tables, and Super-Mix.
- **✍️ 12 Russian Language Topics:** unstressed vowels, dictionary words, spelling rules (ЖИ–ШИ, ЧА–ЩА, ЧК–ЧН), paired & silent consonants, hard/soft signs (Ъ/Ь), double consonants, word stress, prefixes & prepositions, and parts of speech.
- **🎨 6 Custom Themes (Light & Dark Modes):** *Tracker*, *School Notebook*, *Chalkboard & Ruler*, *Textbook & Pencil Case*, *Emerald*, and *Topaz*.
- **📓 School Diary & Gamification:** multi-child local profiles, daily mission tracker, 5-point FGOS grading, streak calendar, achievement badges, owl mascot outfits, and printable/PNG achievement certificates.
- **📖 Interactive Cheatsheet & Parent Tools:** interactive Pythagoras multiplication table, grammar rules reference, custom dictation/math builder, A4 printable 20-task worksheets, and local JSON diary backup.
- **🔒 100% Offline & Child-Safe (0+):** zero third-party requests, zero analytics, zero advertisements — all student progress stays strictly on the device.

### Quick Start & Build

```bash
# 1. Install dependencies
npm install

# 2. Build production web bundle (dist/)
npm run build

# 3. Sync Android project (open android/ in Android Studio)
npm run android:sync

# 4. Build Windows portable archive
npm run build:win
```

---

## 💝 Поддержать проект / Support the Project

**«Умная Школа»** полностью бесплатна, не содержит рекламы, скрытых подписок и платных ограничений. Если тренажёр помогает вашему ребёнку или ученикам — вы можете добровольно поддержать автора и развитие проекта:

**Smart School** is completely free with no ads or locked features. If it helps your child or students learn, you can voluntarily support ongoing development:

<p align="center">
  <a href="https://pay.cloudtips.ru/p/ac545b44" target="_blank" rel="noopener noreferrer">
    <img src="https://img.shields.io/badge/💝_Поблагодарить_автора_/_Support_via_CloudTips-e11d48?style=for-the-badge" alt="Поблагодарить автора через CloudTips" />
  </a>
</p>

---

## ⚖️ Правовая информация и лицензия / Legal Notice & License

### 🇷🇺 Условия использования и распространения

1. **Бесплатное распространение (Freeware):** программа **«Умная Школа»** является абсолютно бесплатным программным обеспечением и свободно распространяется в исходном (неизменном) виде для личного, семейного и некоммерческого учебного использования.
2. **Запрет на внесение изменений:** любые изменения исходного кода, графического оформления, тем, учебных баз, текстов, конфигурации или состава файлов приложения **запрещены**.
3. **Запрещённые действия:** без письменного разрешения правообладателя запрещаются модификация, переработка, декомпиляция, обратное проектирование, переупаковка (включая пересборку APK/EXE под другим именем или подписью), удаление или изменение сведений об авторстве, а также коммерческое использование, продажа или встраивание рекламы.
4. **Правовое основание:** исключительные права на программу для ЭВМ и все её компоненты охраняются в соответствии с **частью четвёртой Гражданского кодекса Российской Федерации (ст. 1229, 1261, 1270, 1301 ГК РФ)** и международными соглашениями об охране авторского права.
5. **Отказ от гарантий:** программа предоставляется на условиях **«как есть» («AS IS»)** без каких-либо прямых или подразумеваемых гарантий.

### 🇬🇧 Terms of Use & Distribution

1. **Freeware Distribution:** **Smart School («Умная Школа»)** is completely free software and may be freely used and redistributed **only in its original, unmodified form** for personal, family, and non-commercial educational purposes.
2. **No Modifications Allowed:** Any modification of the source code, UI themes, illustrations, educational content, configuration, or bundled files is **strictly prohibited**.
3. **Prohibited Actions:** Without prior written permission from the copyright holder, you may not modify, create derivative works, decompile, reverse-engineer, repackage (including re-signing or renaming APK/desktop builds), remove or alter copyright/attribution notices, insert advertisements, or use the software for commercial sale or monetization.
4. **Legal Basis:** All exclusive rights are protected under **Part 4 of the Civil Code of the Russian Federation (Articles 1229, 1261, 1270, 1301)** and applicable international copyright treaties.
5. **Disclaimer:** The software is provided **"AS IS"**, without warranty of any kind, express or implied.

Полный текст условий доступен в файле [`LICENSE`](./LICENSE).  
© Умная Школа (Smart School). Все права защищены / All Rights Reserved.
