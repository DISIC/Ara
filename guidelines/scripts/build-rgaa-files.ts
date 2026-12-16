/**
 * This script generates, in the `guidelines/data/` folder, the RGAA files
 * shared by confiture-web-app and confiture-rest-api, based on the RGAA 4
 * and 5 repositories:
 *
 * - criteria-RGAA4.json and criteria-RGAA5-{web,mobile,document}.json, all
 *   using the common structure described in `rgaa-type.ts`;
 * - methodologies-RGAA4.json: a mapping of RGAA 4 test ids (ex: "1.2.3")
 *   with the associated methodology in Markdown.
 *
 * Run directly by Node (type stripping, Node >= 22.18), so only erasable
 * TypeScript syntax is allowed here (no enums, namespaces…).
 *
 * Usage:
 * - yarn generate:rgaa
 * or
 * - yarn workspace guidelines run build-rgaa-files
 */

import type {
  RgaaAppendix,
  RgaaCriteria,
  RgaaCriterion,
  RgaaWcagReference,
  RgaaTest
} from "../src/types/rgaa-types.ts";
import { exec as execCallback } from "node:child_process";
import { copyFile, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { promisify } from "node:util";

const exec = promisify(execCallback);

// Root of the `guidelines` package, whatever the current working directory
const PACKAGE_ROOT = path.join(import.meta.dirname, "..");
const DATA_DIR = path.join(PACKAGE_ROOT, "data");

// ---------------------------------------------------------------------------
// Source formats
// ---------------------------------------------------------------------------

/** RGAA 4 notes: paragraphs and `{ ul: ["- item", …] }` lists. */
type Rgaa4SourceNote = string | { ul: string[] };

/** `data/rgaa4/RGAA/criteres.json` */
interface Rgaa4Source {
  topics: {
    number: number;
    topic: string;
    criteria: {
      criterium: {
        number: number;
        title: string;
        /** ex: { "1": [title, ...conditions] } */
        tests: Record<string, string[]>;
        particularCases?: Rgaa4SourceNote[];
        technicalNote?: Rgaa4SourceNote[];
        referentiels?: { wcag?: string[]; techniques?: string[] }[];
      };
    }[];
  }[];
}

type Rgaa5ReferenceName = "web" | "mobile" | "bureautique";

/** `data/rgaa5/rgaa/data/5/criteres.json` */
interface Rgaa5Source {
  topics: {
    number: string;
    title: string;
    criteria: {
      number: string;
      title: string;
      referentiels: Partial<
        Record<Rgaa5ReferenceName, { tests: RgaaTest[]; appendix?: RgaaAppendix }>
      >;
    }[];
  }[];
}

interface Rgaa5Reference {
  /** Key of the references in the RGAA 5 source JSON */
  name: Rgaa5ReferenceName;
  /** Used in the generated file name: `criteria-RGAA5-${slug}.json` */
  slug: string;
}

const RGAA5_REFERENCES: Rgaa5Reference[] = [
  { name: "web", slug: "web" },
  { name: "mobile", slug: "mobile" },
  { name: "bureautique", slug: "document" }
];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

async function readJson<T>(filePath: string): Promise<T> {
  return JSON.parse(await readFile(filePath, "utf8")) as T;
}

async function writeJson(filePath: string, data: unknown): Promise<void> {
  await writeFile(filePath, `${JSON.stringify(data, null, 2)}\n`);
}

/** Removes undefined values and empty strings/arrays from an appendix. */
function compactAppendix(appendix: RgaaAppendix): RgaaAppendix | undefined {
  const entries = Object.entries(appendix).filter(
    ([, value]) =>
      value !== undefined &&
      value !== null &&
      value !== "" &&
      !(Array.isArray(value) && value.length === 0)
  );
  return entries.length ? Object.fromEntries(entries) : undefined;
}

/** Converts RGAA 4 notes to a markdown string, as in RGAA 5. */
function rgaa4NotesToMarkdown(
  notes: Rgaa4SourceNote[] | undefined
): string | undefined {
  if (!notes || !notes.length) {
    return undefined;
  }
  return notes
    .flatMap((note) => (typeof note === "string" ? [note] : note.ul))
    .join("\n\n");
}

/** "1.1.1 Non-text Content (A)" -> { reference, title, level } */
function parseRgaa4WcagReference(wcag: string): RgaaWcagReference {
  const match = wcag.match(/^(\S+)\s+(.+?)\s+\((A{1,3})\)$/);
  if (!match) {
    return { reference: wcag };
  }
  const [, reference, title, level] = match;
  return { reference, title, level };
}

// ---------------------------------------------------------------------------
// Conversions
// ---------------------------------------------------------------------------

function convertRgaa4Criteria(rgaa4: Rgaa4Source): RgaaCriteria {
  return {
    topics: rgaa4.topics.map((topic) => ({
      number: String(topic.number),
      title: topic.topic,
      criteria: topic.criteria.map(({ criterium }): RgaaCriterion => {
        const criterionNumber = `${topic.number}.${criterium.number}`;

        const tests = Object.entries(criterium.tests).map(
          ([testNumber, [title, ...conditions]]): RgaaTest => ({
            number: `${criterionNumber}.${testNumber}`,
            title,
            ...(conditions.length ? { conditions } : {})
          })
        );

        const references = criterium.referentiels ?? [];
        const wcag = references.find((r) => r.wcag)?.wcag ?? [];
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

function extractRgaa5Reference(
  rgaa5: Rgaa5Source,
  reference: Rgaa5ReferenceName
): RgaaCriteria {
  return {
    topics: rgaa5.topics
      .map((topic) => ({
        number: String(topic.number),
        title: topic.title,
        criteria: topic.criteria.flatMap((criterion): RgaaCriterion[] => {
          const data = criterion.referentiels[reference];
          if (!data) {
            return [];
          }
          const appendix = data.appendix && compactAppendix(data.appendix);
          return [
            {
              number: String(criterion.number),
              title: criterion.title,
              tests: data.tests.map((test) => ({
                number: String(test.number),
                title: test.title,
                ...(test.conditions?.length
                  ? { conditions: test.conditions }
                  : {})
              })),
              ...(appendix ? { appendix } : {})
            }
          ];
        })
      }))
      // Some topics have no criteria for a given reference (ex: document)
      .filter((topic) => topic.criteria.length)
  };
}

// ---------------------------------------------------------------------------
// Steps
// ---------------------------------------------------------------------------

async function cloneRgaaRepositories(): Promise<void> {
  const options = { cwd: PACKAGE_ROOT };

  await exec("rm -rf data/*", options);

  // RGAA 4
  await exec(
    "git clone https://github.com/DISIC/accessibilite.numerique.gouv.fr ./data/rgaa4",
    options
  );

  // RGAA 5
  await exec(
    "git clone https://github.com/DISIC/teleservice-conformite.git ./data/rgaa5",
    options
  );
}

async function generateCriteria(): Promise<void> {
  const rgaa4 = await readJson<Rgaa4Source>(
    path.join(DATA_DIR, "rgaa4/RGAA/criteres.json")
  );
  const rgaa5 = await readJson<Rgaa5Source>(
    path.join(DATA_DIR, "rgaa5/rgaa/data/5/criteres.json")
  );

  await Promise.all([
    writeJson(
      path.join(DATA_DIR, "criteria-RGAA4.json"),
      convertRgaa4Criteria(rgaa4)
    ),
    ...RGAA5_REFERENCES.map(({ name, slug }) =>
      writeJson(
        path.join(DATA_DIR, `criteria-RGAA5-${slug}.json`),
        extractRgaa5Reference(rgaa5, name)
      )
    )
  ]);
}

async function generateMethodologies(): Promise<void> {
  await copyFile(
    path.join(DATA_DIR, "rgaa4/RGAA/methodologies.json"),
    path.join(DATA_DIR, "methodologies-RGAA4.json")
  );
}

await cloneRgaaRepositories();
await generateCriteria();
await generateMethodologies();
