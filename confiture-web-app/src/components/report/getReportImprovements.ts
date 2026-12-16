import { findTopic } from "guidelines";
import { groupBy, mapValues, sortBy } from "lodash-es";
import { ReportStoreState } from "../../store";
import {
  AuditReferenceString,
  AuditReport,
  CriteriumResultStatus,
  ReportCriteriumResult
} from "../../types";
import { isTiptapDocumentEmpty } from "../../utils";

export type ReportImprovement = {
  id: number;
  url: string;
  order: number;
  name: string;
  topics: {
    number: number;
    name?: string;
    improvements: {
      criterium: number;
      comment: string | null;
      status: CriteriumResultStatus;
    }[];
  }[];
};

export function getReportImprovements(
  report: ReportStoreState
): ReportImprovement[] {
  const resultsGroupedByPage = {
    // include pages with no errors
    ...report.data?.context.samples.reduce<Record<string, []>>((acc, val) => {
      acc[val.id] = [];
      return acc;
    }, {}),

    ...groupBy(
      report.data?.results.filter((r) => {
        return (
          (r.status === CriteriumResultStatus.COMPLIANT &&
            !isTiptapDocumentEmpty(r.compliantComment)) ||
          (r.status === CriteriumResultStatus.NOT_APPLICABLE &&
            !isTiptapDocumentEmpty(r.notApplicableComment))
        );
      }),
      "pageId"
    )
  } as Record<number, AuditReport["results"]>;

  return sortBy(
    Object.entries(resultsGroupedByPage).map(([pageId, results]) => {
      return {
        id: Number(pageId),
        order: getPage(report, pageId).order,
        name: getPage(report, pageId).name,
        url: getPage(report, pageId).url,
        topics: sortBy(
          Object.values(
            mapValues(groupBy(results, "topic"), (results, topicNumber) => {
              // TODO: select audit reference (report.auditReference)
              return {
                number: Number(topicNumber),
                name: getTopicName(Number(topicNumber), "RGAA_4"),
                improvements: sortBy(
                  results.filter(hasImprovement).map(getImprovementObject),
                  "criterium"
                ) as ReportImprovement["topics"][0]["improvements"]
              };
            })
          ),
          "topic"
        )
      };
    }),
    (el) => el.order
  );
}

function getPage(report: ReportStoreState, pageId: number | string) {
  return report.data!.context.samples.find((p) => p.id === Number(pageId))!;
}

function getTopicName(topicNumber: number, reference: AuditReferenceString) {
  return findTopic(topicNumber, reference)?.title;
}

const hasImprovement = (r: ReportCriteriumResult) =>
  (r.status === CriteriumResultStatus.COMPLIANT && r.compliantComment) ||
  (r.status === CriteriumResultStatus.NOT_APPLICABLE && r.notApplicableComment);

const getImprovementObject = (r: ReportCriteriumResult) => {
  return {
    criterium: r.criterium,
    status: r.status,
    comment:
      r.status === CriteriumResultStatus.COMPLIANT
        ? r.compliantComment
        : r.notApplicableComment
  };
};
