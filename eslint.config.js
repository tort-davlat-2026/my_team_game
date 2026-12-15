import js from '@eslint/js';
import globals from 'globals';

// ESLint "flat" sozlamasi
export default [
  {
    // .claude/ va .github/jamoa-bot/ — o'qituvchining hook, skill va bot fayllari (o'yin kodi emas)
    ignores: ['dist/**', 'node_modules/**', 'coverage/**', 'public/**', '.claude/**', '.github/jamoa-bot/**'],
  },
  js.configs.recommended,
  {
    // Umumiy: brauzer + Node global'lari (view, tools, testlar uchun)
    files: ['**/*.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: { ...globals.browser, ...globals.node },
    },
    rules: {
      'no-unused-vars': ['warn', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
    },
  },
  {
    // SIMULYATSIYA: Phaser, window, document, Math.random, Date.now TAQIQLANADI.
    // Sabab: simulyatsiya Node'da ham ishlashi va bir xil urug' bilan aynan bir xil natija berishi kerak.
    // Davlat zonalari (src/countries) va xarita rejasi (src/xarita) ham simulyatsiya ichida ishlaydi (AI, baza).
    files: ['src/sim/**/*.js', 'src/countries/**/*.js', 'src/xarita/**/*.js'],
    languageOptions: {
      globals: { ...globals.es2021 },
    },
    rules: {
      'no-restricted-imports': ['error', {
        paths: [{ name: 'phaser', message: "src/sim ichida Phaser taqiqlangan. Chizish src/view da." }],
        patterns: [{ group: ['phaser/*'], message: "src/sim ichida Phaser taqiqlangan." }],
      }],
      'no-restricted-globals': ['error',
        { name: 'window', message: "src/sim ichida window taqiqlangan." },
        { name: 'document', message: "src/sim ichida document taqiqlangan." },
        { name: 'Phaser', message: "src/sim ichida Phaser taqiqlangan." },
        { name: 'performance', message: "Vaqt world.tick dan olinadi." },
      ],
      'no-restricted-properties': ['error',
        { object: 'Math', property: 'random', message: "Tasodif faqat world.rng dan." },
        { object: 'Date', property: 'now', message: "Vaqt faqat world.tick dan." },
      ],
    },
  },
];
