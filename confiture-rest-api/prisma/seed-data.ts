import { hash } from "bcrypt";
import { formatAuditType, getAllCriterionIds, getAuditFullReference, isRgaa5 } from "guidelines";
import { AuditReference, AuditType, CriterionResultStatus, CriterionResultUserImpact } from "../src/generated/prisma/client";
import { AuditCreateInput } from "../src/generated/prisma/models";

// Accounts (email / password) based on `DATABASE_SEEDS` env variable
export async function getRawAccounts() {
  return await Promise.all(process.env.DATABASE_SEEDS.split(",").map(async acc => {
    const [email, rawPassword] = acc.split(":");

    if (!email || !rawPassword) {
      throw new Error("Wrong seeds configuration (expected format: email:password");
    }

    return {
      email,
      password: await hash(rawPassword, 10)
    };
  }));
}

// 8 audits with 4 completed
function createRawAudit(
  auditType: AuditType,
  auditReference: AuditReference,
  options?: {
    finished?: boolean;
    pagesData?: { name: string; url: string; slug: string }[];
    statementDone?: boolean;
  }
): Omit<AuditCreateInput, "editUniqueId" | "consultUniqueId" | "auditTrace"> {
  const procedureName = ""
    + (formatAuditType(auditType)) + " " + getAllCriterionIds(auditReference).length + ", "
    + (options?.finished ? "terminé" : "en cours")
    + (options?.statementDone ? " avec déclaration" : "");
  let rawAuditData: Omit<AuditCreateInput, "editUniqueId" | "consultUniqueId" | "auditTrace"> = {
    creationDate: new Date(),
    auditType,
    auditReference,
    procedureName: `${procedureName} (${getAuditFullReference(auditReference)})`,
    auditorName: "Étienne Durand",
    transverseElementsPage: {
      create: {
        name: "Éléments transverses",
        url: "",
        slug: "elements-transverses"
      }
    },
    pages: {
      createMany: {
        data: options?.pagesData || [
          {
            name: "Accueil",
            url: "https://example.com",
            slug: "accueil"
          },
          {
            name: "Contact",
            url: "https://example.com/contact",
            slug: "contact"
          }
        ]
      }
    }
  };

  if (options?.finished) {
    rawAuditData = {
      ...rawAuditData,
      publicationDate: new Date()
    };
  }

  if (options?.statementDone) {
    rawAuditData = {
      ...rawAuditData,
      statementPublicationDate: new Date(),
      initiator: "Mairie de Paris",
      auditorOrganisation: "Ara Corp.",
      procedureUrl: "https://example.com",
      contactEmail: "help@example.com",
      contactFormUrl: "https://example.com/contact",
      technologies: ["HTML", "CSS", "JavaScript"],
      tools: ["Axe devtools", "Lighthouse"],
      environments: {
        createMany: {
          data: [
            {
              platform: "Ordinateur",
              operatingSystem: "MacOS",
              assistiveTechnology: "VoiceOver",
              browser: "Safari"
            }
          ]
        }
      }
    };
  }

  return rawAuditData;
}

function createRawAuditsByReference(reference: AuditReference) {
  let audits = [
    createRawAudit("FULL", reference),
    createRawAudit("FULL", reference, {
      statementDone: true
    }),
    createRawAudit("FULL", reference, {
      finished: true
    }),
    createRawAudit("FULL", reference, {
      finished: true,
      statementDone: true
    }),
    createRawAudit("FAST", reference),
    createRawAudit("FAST", reference, {
      finished: true
    })
  ];
  if (!isRgaa5(reference)) {
    audits = [
      ...audits,
      createRawAudit("COMPLEMENTARY", reference),
      createRawAudit("COMPLEMENTARY", reference, {
        finished: true
      })
    ];
  }
  return audits;
}

export function createRawAudits() {
  return (["RGAA_4", "RGAA_5_Web", "RGAA_5_Mobile", "RGAA_5_Document"] as const)
    .flatMap(createRawAuditsByReference);
}

export const rawCriteria = getAllCriterionIds("RGAA_4").map((c, i) => {
  const status = [
    CriterionResultStatus.COMPLIANT,
    CriterionResultStatus.NOT_APPLICABLE,
    CriterionResultStatus.NOT_COMPLIANT
  ][i % 3];

  return {
    status,
    notApplicableComment: status === CriterionResultStatus.NOT_APPLICABLE ?
      "Attention quand même si ça devient applicable"
      : null,
    compliantComment: status === CriterionResultStatus.COMPLIANT ?
      "Peut mieux faire"
      : null,
    notCompliantItems: status === CriterionResultStatus.NOT_COMPLIANT
      ? [
          {
            title: `Titre de l’erreur`,
            comment: `Une erreur ici`,
            quickWin: i % 7 === 0,
            userImpact: [
              CriterionResultUserImpact.MINOR,
              CriterionResultUserImpact.MAJOR,
              CriterionResultUserImpact.BLOCKING,
              null
            ][i % 4]
          }
        ]
      : undefined,
    topic: c.topic,
    criterium: c.criterium
  };
});
