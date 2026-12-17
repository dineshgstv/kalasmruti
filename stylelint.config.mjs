/** @type {import('stylelint').Config} */
const config = {
  extends: ['stylelint-config-standard', 'stylelint-config-css-modules'],
  rules: {
    'selector-class-pattern': null,
    'custom-property-pattern': null,
    'declaration-block-no-redundant-longhand-properties': null,
    'media-feature-range-notation': 'prefix',
    'import-notation': 'string',
    'value-keyword-case': ['lower', { ignoreProperties: ['composes'] }],
  },
  overrides: [
    {
      files: ['src/**/*.module.css'],
      rules: { 'color-no-hex': true, 'color-named': 'never' },
    },
  ],
};

export default config;
