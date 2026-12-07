import stylelint from 'stylelint';
import stylelintOrderPlugins from 'stylelint-order';
import configCreator from '../config/configCreator.js';

const propertiesOrderRuleName = 'order/properties-order';

const { rule: propertiesOrderRule } = stylelintOrderPlugins.find(
  (p) => p.ruleName === propertiesOrderRuleName,
);

// The delegated rule reports (and fixes) under its own name, and Stylelint's fix path reads
// `config.rules['order/properties-order']` without guarding against a missing entry. When the
// user enables only `plugin/rational-order`, register an empty entry for the duration of the
// synchronous delegated run so autofix does not throw, then restore the config.
const withPropertiesOrderRegistered = (postcssResult, run) => {
  const rules = postcssResult.stylelint?.config?.rules;
  if (!rules || rules[propertiesOrderRuleName] != null) {
    run();
    return;
  }
  const hadOwnEntry = Object.hasOwn(rules, propertiesOrderRuleName);
  const previous = rules[propertiesOrderRuleName];
  rules[propertiesOrderRuleName] = [];
  try {
    run();
  } finally {
    if (hadOwnEntry) {
      rules[propertiesOrderRuleName] = previous;
    } else {
      delete rules[propertiesOrderRuleName];
    }
  }
};

export const ruleName = 'plugin/rational-order';

const plugin = stylelint.createPlugin(
  ruleName,
  (enabled, options, context) =>
    (postcssRoot, postcssResult) => {
      const validOptions = stylelint.utils.validateOptions(
        postcssResult,
        ruleName,
        {
          actual: enabled,
          possible: [true, false],
        },
        {
          actual: options,
          optional: true,
          possible: {
            'border-in-box-model': [true, false],
            'empty-line-between-groups': [true, false],
          },
        },
      );
      if (!enabled || !validOptions) {
        return;
      }
      const expectation = configCreator(options);
      withPropertiesOrderRegistered(postcssResult, () => {
        propertiesOrderRule(expectation, undefined, context)(postcssRoot, postcssResult);
      });
    },
);

export default plugin;
