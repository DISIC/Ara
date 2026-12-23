import {
  getCriteriumNumber,
  getTopicNumber,
  getRgaaTopics,
  RgaaCriterion,
  RgaaTopic,
  getAuditCriterionIds
} from "guidelines";
import { defineStore } from "pinia";
import { CriteriumResultStatus } from "../types";
import { useAuditStore } from "./audit";
import { useResultsStore } from "./results";

export interface FilteredCriterion extends RgaaCriterion {
  /** ex: 12 for criterion "1.12" */
  criteriumNumber: number;
  status?: CriteriumResultStatus;
}

export interface FilteredTopic extends Omit<RgaaTopic, "criteria"> {
  /** ex: 1 for topic "1" */
  topicNumber: number;
  criteria: FilteredCriterion[];
}

interface FiltersStoreState {
  search: string;
  hideEvaluatedCriteria: boolean;
  hideTestsAndReferences: boolean;
  newEvaluatedCriteria: string[];
  complianceLevels: CriteriumResultStatus[];
}

export const useFiltersStore = defineStore("filters", {
  state: (): FiltersStoreState => ({
    search: "",
    hideEvaluatedCriteria: false,
    hideTestsAndReferences: false,
    newEvaluatedCriteria: [],
    complianceLevels: []
  }),
  getters: {
    /** Filter topics by topic name and by search. */
    filteredTopics(): FilteredTopic[] {
      const resultStore = useResultsStore();
      const auditStore = useAuditStore();
      const search = this.search.toLowerCase();
      const criterionIds = getAuditCriterionIds(auditStore.currentAudit!);
      if (!criterionIds.length) {
        return [];
      }

      // Add numeric topic/criterium ids (used by audit results) and status
      let filteredTopics: FilteredTopic[] = getRgaaTopics(auditStore.currentAudit!.auditReference).map((t) => {
        const topicNumber = getTopicNumber(t);
        return {
          ...t,
          topicNumber,
          criteria: t.criteria.map((c) => {
            const criteriumNumber = getCriteriumNumber(c);
            return {
              ...c,
              criteriumNumber,
              status:
                resultStore.data?.[auditStore.currentPageId!]?.[topicNumber]?.[
                  criteriumNumber
                ]?.status
            };
          })
        };
      });

      /**
       * Filter based on:
       * - already evaluated criteria
       * - which are not in newEvaluatedCriteria
       */
      if (this.hideEvaluatedCriteria && resultStore.data) {
        filteredTopics = filteredTopics.map((t) => ({
          ...t,
          criteria: t.criteria.filter(
            (c) =>
              c.status === CriteriumResultStatus.NOT_TESTED ||
              this.newEvaluatedCriteria.includes(
                `${auditStore.currentPageId}.${t.topicNumber}.${c.criteriumNumber}`
              )
          )
        }));
      }

      /**
       * Filter based on search on:
       * - topic title ("Images")
       * - criteria title ("Dans chaque page web, l’ouverture…")
       * - audit type (fast, complementary, full)
       * - result (compliant, not compliant, not applicable)
       */
      filteredTopics = filteredTopics.map((t) => ({
        ...t,
        criteria: t.criteria.filter(
          (c) =>
            // audit type filter
            // FIXME: check if a fallback is needed
            // "auditStore.currentAudit?.auditType ?? AuditType.FULL;"
            !!criterionIds.find(
              (fc) =>
                fc.criterium === c.criteriumNumber && fc.topic === t.topicNumber
            ) &&
            // status
            (this.complianceLevels.length
              ? !!c.status && this.complianceLevels.includes(c.status)
              : true) &&
            // search filter
            (c.title.toLowerCase().includes(search) ||
              t.title.toLowerCase().includes(search))
        )
      }));

      return filteredTopics.filter((t) => t.criteria.length);
    },
    hasNoResultsFromSearch(): boolean {
      if (!this.search) {
        return false;
      }

      const search = this.search.toLowerCase();

      return !this.filteredTopics.some((t) => {
        return (
          t.title.toLowerCase().includes(search) ||
          t.criteria.some((c) => c.title.toLowerCase().includes(search))
        );
      });
    },
    hasNoResultsFromComplianceLevel(): boolean {
      if (!this.complianceLevels.length) {
        return false;
      }

      const auditStore = useAuditStore();
      const resultStore = useResultsStore();

      const pageResults = resultStore.data?.[auditStore.currentPageId!];

      return Object.values(pageResults!)
        .map((topic) => {
          return Object.values(topic).map((c) => c.status);
        })
        .flat(2)
        .every((status) => {
          return !this.complianceLevels.includes(status);
        });
    },
    hasNoResultsFromEvaluated(): boolean {
      if (!this.hideEvaluatedCriteria) {
        return false;
      }

      const auditStore = useAuditStore();
      const resultStore = useResultsStore();

      const pageResults = resultStore.data?.[auditStore.currentPageId!];

      return Object.values(pageResults!)
        .map((topic) => {
          return Object.values(topic).map((c) => c.status);
        })
        .flat(2)
        .every((status) => {
          return status !== CriteriumResultStatus.NOT_TESTED;
        });
    }
  },
  actions: {
    updateEvaluatedCriteria() {
      this.newEvaluatedCriteria = [];
    }
  }
});
