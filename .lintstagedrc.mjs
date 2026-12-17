// --no-warn-ignored option prevents lint-staged from displaying a warning
// because "yarn.lock" is ignored
const eslint = "eslint --no-warn-ignored --fix";
const stylelint = "stylelint --fix";

// note: `--fix` only apply automatic changes that are guaranteed to not break anything
// https://oxc.rs/docs/guide/usage/linter/automatic-fixes.html
const oxlint = "oxlint --type-aware --type-check --fix";
export default {
  "*.css": [stylelint],
  "*.vue": [stylelint, oxlint],
  "*.ts": [oxlint],
};
