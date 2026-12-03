/**
 * This scripts generates a JSON file containing all RGAA criteria based
 * on the RGAA 4 and 5 repositories.
 *
 * For RGAA 4, it contains a mapping of test ids (ex: "1.2.3")
 * with the associated methodology in Markdown.
 */

const child_process = require("node:child_process");
const util = require("node:util");
const path = require("path");
const fs = require("fs").promises;

const exec = util.promisify(child_process.exec);

async function cloneRgaaRepositories() {
  await exec("rm -rf data/*");

  // RGAA 4
  await exec(
    "git clone https://github.com/DISIC/accessibilite.numerique.gouv.fr ./data/rgaa4"
  );

  // RGAA 5
  await exec(
    "git clone https://github.com/DISIC/teleservice-conformite.git ./data/rgaa5"
  );
}

async function generateMethodologies() {
  const METHODOLOGIES_SOURCE = path.join(
    __dirname,
    "..",
    "./data/rgaa4/RGAA/methodologies.json"
  );

  const METHODOLOGIES_DESTINATION = path.join(
    __dirname,
    "..",
    "./data/methodologies-RGAA4.json"
  );

  await fs.copyFile(METHODOLOGIES_SOURCE, METHODOLOGIES_DESTINATION);
}

/*
 * Common criteria structure shared by RGAA 4 and RGAA 5 (one file per
 * referentiel):
 *
 * {
 *   topics: [{
 *     number: "1",
 *     title: "Images",
 *     criteria: [{
 *       number: "1.1",
 *       title: "…",
 *       tests: [{ number: "1.1.1", title: "…", conditions?: ["…"] }],
 *       appendix?: {
 *         particularCases?: "markdown",
 *         technicalNotes?: "markdown",
 *         references?: [{ reference: "1.1.1", title: "Non-text Content", level: "A" }],
 *         techniques?: ["H36", …]
 *       }
 *     }]
 *   }]
 * }
 */

const RGAA5_REFERENTIELS = [
  {
    name: "web",
    slug: "web"
  },
  {
    name: "mobile",
    slug: "mobile"
  },
  {
    name: "bureautique",
    slug: "document"
  }
];

async function readJson(filePath) {
  return JSON.parse(await fs.readFile(filePath, "utf8"));
}

async function writeJson(filePath, data) {
  await fs.writeFile(filePath, JSON.stringify(data, null, 2) + "\n");
}

/** Removes undefined values and empty arrays/objects from an appendix. */
function compactAppendix(appendix) {
  const entries = Object.entries(appendix).filter(
    ([, value]) =>
      value !== undefined &&
      value !== null &&
      value !== "" &&
      !(Array.isArray(value) && value.length === 0)
  );
  return entries.length ? Object.fromEntries(entries) : undefined;
}

/**
 * RGAA 4 notes are arrays of paragraphs and `{ ul: ["- item", …] }` lists.
 * Converts them to a markdown string, as in RGAA 5.
 */
function rgaa4NotesToMarkdown(notes) {
  if (!notes || !notes.length) {
    return undefined;
  }
  return notes
    .flatMap((note) => (typeof note === "string" ? [note] : note.ul))
    .join("\n\n");
}

/** "1.1.1 Non-text Content (A)" -> { reference, title, level } */
function parseRgaa4WcagReference(wcag) {
  const match = wcag.match(/^(\S+)\s+(.+?)\s+\((A{1,3})\)$/);
  if (!match) {
    return { reference: wcag };
  }
  const [, reference, title, level] = match;
  return { reference, title, level };
}

function convertRgaa4Criteria(rgaa4) {
  return {
    topics: rgaa4.topics.map((topic) => ({
      number: String(topic.number),
      title: topic.topic,
      criteria: topic.criteria.map(({ criterium }) => {
        const criterionNumber = `${topic.number}.${criterium.number}`;

        const tests = Object.entries(criterium.tests).map(
          ([testNumber, [title, ...conditions]]) => ({
            number: `${criterionNumber}.${testNumber}`,
            title,
            ...(conditions.length ? { conditions } : {})
          })
        );

        const references = criterium.references || [];
        const wcag = references.find((r) => r.wcag)?.wcag || [];
        const techniques = references.find((r) => r.techniques)?.techniques;

        const appendix = compactAppendix({
          particularCases: rgaa4NotesToMarkdown(criterium.particularCases),
          technicalNotes: rgaa4NotesToMarkdown(criterium.technicalNote),
          references: wcag.map(parseRgaa4WcagReference),
          techniques
        });

        return {
          number: criterionNumber,
          title: criterium.title,
          tests,
          ...(appendix ? { appendix } : {})
        };
      })
    }))
  };
}

function extractRgaa5Referentiel(rgaa5, referentiel) {
  return {
    topics: rgaa5.topics
      .map((topic) => ({
        number: String(topic.number),
        title: topic.title,
        criteria: topic.criteria
          .filter((criterion) => criterion.referentiels?.[referentiel])
          .map((criterion) => {
            const { tests, appendix } = criterion.referentiels[referentiel];
            const compactedAppendix = appendix && compactAppendix(appendix);
            return {
              number: String(criterion.number),
              title: criterion.title,
              tests: tests.map((test) => ({
                number: String(test.number),
                title: test.title,
                ...(test.conditions?.length
                  ? { conditions: test.conditions }
                  : {})
              })),
              ...(compactedAppendix ? { appendix: compactedAppendix } : {})
            };
          })
      }))
      // Some topics have no criteria for a given referentiel (ex: document)
      .filter((topic) => topic.criteria.length)
  };
}

async function generateCriteria() {
  const root = path.join(__dirname, "..");

  const rgaa4 = await readJson(
    path.join(root, "./data/rgaa4/RGAA/criteres.json")
  );
  const rgaa5 = await readJson(
    path.join(root, "./data/rgaa5/rgaa/data/5/criteres.json")
  );

  await Promise.all([
    writeJson(
      path.join(root, "./data/criteria-RGAA4.json"),
      convertRgaa4Criteria(rgaa4)
    ),
    ...RGAA5_REFERENTIELS.map((refObject) =>
      writeJson(
        path.join(root, `./data/criteria-RGAA5-${refObject.slug}.json`),
        extractRgaa5Referentiel(rgaa5, refObject.name)
      )
    )
  ]);
}

(async function main() {
  await cloneRgaaRepositories();
  await generateMethodologies();
  await generateCriteria();
})();
