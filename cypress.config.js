const { defineConfig } = require('cypress');

module.exports = defineConfig({
  viewportWidth: 1440,
  viewportHeight: 800,

  'cypress-watch-and-reload': {
    watch: ['src/**'],
  },

  e2e: {
    setupNodeEvents(on, config) {
      return require('./cypress/plugins/index.js')(on, config);
    },
    baseUrl: 'http://localhost:3000',
    specPattern: 'cypress/tests/{e2e,integration}/**/*.cy.{js,jsx,ts,tsx}',
  },

  component: {
    setupNodeEvents(on, config) {
      return config;
    },
    supportFile: 'cypress/support/components-testing.js',
    specPattern: 'cypress/tests/units/**/*.cy.{js,jsx,ts,tsx}',
    devServer: {
      framework: 'next',
      bundler: 'webpack',
    },
  },
});
