/**
 * @file Convert SVG exported from Figma to be used as a DSFR artwork.
 *
 * @example
 * ```sh
 * # write converted file to stdout
 * node convert-figma-svg-to-dsfr.js ./assets/dsfr-custom-icons/images.svg
 *
 * # write to file
 * node convert-figma-svg-to-dsfr.js ./assets/dsfr-custom-icons/images.svg --write
 * ```
 *
 * See: https://www.systeme-de-design.gouv.fr/version-courante/fr/fondamentaux/pictogramme#ajout-de-pictogrammes
 */

const { readFileSync } = require("fs");
const { writeFileSync } = require("node:fs");
const { resolve } = require("node:path");

const svgRegex = /^\s*<svg.*$/gim;
const majorRegex = /^\s*<path.*fill="#000091".*$/gim;
const minorRegex = /^\s*<path.*fill="#E1000F".*$/gim;
const decorativeRegex = /^\s*<path.*fill="#ECECFE".*$/gim;
const fillRegex = /fill=".*"/i;

/**
 * @param {string} line
 * @returns {string}
 */
const removeFillAttribute = line => line.replace(fillRegex, "");

/**
  * @param {string} source
  * @returns {string}
  */
function convertSvg(source) {
  const majorPathLines = source.match(majorRegex)?.map(removeFillAttribute) ?? [];
  const minorPathLines = source.match(minorRegex)?.map(removeFillAttribute) ?? [];
  const decorativePathLines = source.match(decorativeRegex)?.map(removeFillAttribute) ?? [];
  const svgLine = source.match(svgRegex).at(0);
  const result = `${svgLine}
  <symbol id="artwork-decorative">
    <g>
      ${decorativePathLines.join("\n")}
    </g>
  </symbol>
  <symbol id="artwork-minor">
    <g>
      ${minorPathLines.join("\n")}
    </g>
  </symbol>
  <symbol id="artwork-major">
    <g>
      ${majorPathLines.join("\n")}
    </g>
  </symbol>
</svg>`;
  return result;
}

/**
  * @param {string} source
  * @returns {boolean}
  */
function isConverted(source) {
  return source.includes("<symbol id=\"artwork-decorative\">")
    || source.includes("<symbol id=\"artwork-major\">")
    || source.includes("<symbol id=\"artwork-minor\">");
}

function main() {
  const filePaths = process.argv
    .slice(2)
    .filter(arg => !arg.startsWith("-"))
    .map(relativePath => resolve(process.cwd(), relativePath));

  const options = process.argv
    .slice(2)
    .filter(arg => arg.startsWith("-"));

  const writeFiles = options.includes("--write") || options.includes("-w");

  for (let i = 0; i < filePaths.length; i++) {
    const filePath = filePaths[i];
    const content = readFileSync(filePath, { encoding: "utf-8" });
    if (isConverted(content)) {
      console.error(filePath, "file likely already converted. skipping");
      continue;
    }
    const result = convertSvg(content);
    if (writeFiles) {
      writeFileSync(filePath, result, { encoding: "utf-8" });
    } else {
      console.log(result);
    }
  }
}

main();
