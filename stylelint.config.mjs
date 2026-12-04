const colorLonghands = [
  "color",
  "background-color",
  "border-color",
  "border-top-color",
  "border-right-color",
  "border-bottom-color",
  "border-left-color",
  "outline-color",
  "fill",
  "stroke",
  "text-decoration-color",
];

const paddingLonghands = [
  "padding",
  "padding-top",
  "padding-right",
  "padding-bottom",
  "padding-left",
];

export default {
  extends: ["stylelint-config-standard", "stylelint-config-css-modules"],
  ignoreFiles: [
    "src/styles/themes/**",
    "src/styles/global/theming.css",
    "src/styles/global/prose-scope.css",
    "src/styles/stylelint-custom-properties.css",
  ],
  plugins: [
    "stylelint-value-no-unknown-custom-properties",
    "stylelint-declaration-strict-value",
  ],
  rules: {
    "block-no-empty": true,
    "csstools/value-no-unknown-custom-properties": [
      true,
      {
        importFrom: [
          "src/styles/themes/index.css",
          "src/styles/stylelint-custom-properties.css",
        ],
      },
    ],
    "custom-property-pattern": null,
    "declaration-property-value-no-unknown": [
      true,
      {
        ignoreProperties: {
          "container-type": ["style"],
        },
      },
    ],
    "keyframes-name-pattern": null,
    "scale-unlimited/declaration-strict-value": [
      [...colorLonghands, ...paddingLonghands],
      {
        expandShorthand: true,
        ignoreFunctions: true,
        ignoreValues: [
          "transparent",
          "inherit",
          "initial",
          "unset",
          "revert",
          "revert-layer",
          "currentColor",
          "currentcolor",
          "none",
          "0",
          "0px",
          "1px",
        ],
        ignoreVariables: true,
      },
    ],
    "selector-class-pattern": null,
  },
};
