// jest.config.js

/* These packages are ES modules only, and Jest 27 runs CommonJS, so Babel
transforms them like the code of the app: the packages of the profile text
conversion (src/models/profileText.js), and d3, which the profile pages
import (their page data tests load the pages). Each other package in
node_modules is not transformed. */
const ES_MODULE_PACKAGES = [
  'unified',
  'bail',
  'trough',
  'is-plain-obj',
  'vfile',
  'vfile-[a-z-]+',
  'unist-util-[a-z-]+',
  'remark-[a-z-]+',
  'rehype-[a-z-]+',
  'mdast-util-[a-z-]+',
  'micromark',
  'micromark-[a-z-]+',
  'hast-util-[a-z0-9-]+',
  'hastscript',
  'property-information',
  'space-separated-tokens',
  'comma-separated-tokens',
  'web-namespaces',
  'zwitch',
  'html-void-elements',
  'stringify-entities',
  'character-entities',
  'character-entities-[a-z0-9-]+',
  'decode-named-character-reference',
  'trim-lines',
  'ccount',
  'escape-string-regexp',
  'markdown-table',
  'longest-streak',
  'd3',
  'd3-[a-z-]+',
  'internmap',
  'delaunator',
  'robust-predicates',
];

module.exports = {
  collectCoverageFrom: [
    '**/*.{js,jsx,ts,tsx}',
    '!**/*.d.ts',
    '!**/node_modules/**',
  ],
  moduleNameMapper: {
    /* Handle CSS imports (with CSS modules)
    https://jestjs.io/docs/webpack#mocking-css-modules */
    '^.+\\.module\\.(css|sass|scss)$': 'identity-obj-proxy',

    // Handle CSS imports (without CSS modules)
    '^.+\\.(css|sass|scss)$': '<rootDir>/__mocks__/styleMock.js',

    /* Handle image imports
    https://jestjs.io/docs/webpack#handling-static-assets */
    '^.+\\.(jpg|jpeg|png|gif|webp|svg)$': '<rootDir>/__mocks__/fileMock.js',
  },
  testPathIgnorePatterns: ['<rootDir>/node_modules/', '<rootDir>/.next/'],
  testEnvironment: 'jsdom',
  modulePaths: ['src'],
  transform: {
    /* Use babel-jest to transpile tests with the next/babel preset
    https://jestjs.io/docs/configuration#transform-objectstring-pathtotransformer--pathtotransformer-object */
    '^.+\\.(js|jsx|ts|tsx)$': ['babel-jest', { presets: ['next/babel'] }],
  },
  transformIgnorePatterns: [
    `/node_modules/(?!(?:${ES_MODULE_PACKAGES.join('|')})/)`,
    '^.+\\.module\\.(css|sass|scss)$',
  ],
  globalSetup: '<rootDir>/.jest/globalSetup.js',
  setupFilesAfterEnv: ['<rootDir>/.jest/setupFile.js'],
};
