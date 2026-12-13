module.exports = {
  env: {
    browser: true,
    es2022: true,
    node: true,
  },
  parserOptions: {
    ecmaVersion: 'latest',
    sourceType: 'module',
  },
  // services/shopSettingsFile.js uses a JSON import attribute ESLint 8 can't parse.
  ignorePatterns: ['exports/**', 'node_modules/**', 'dist/**', 'server/node_modules/**', 'services/shopSettingsFile.js'],
  rules: {
    'no-unused-vars': ['warn', { argsIgnorePattern: '^_', ignoreRestSiblings: true }],
    'no-undef': 'error',
    'no-debugger': 'error',
  },
};
