import { getAuditCriterionIds, getLinkedCriteria } from "guidelines";
import { has, sample, setWith, unset } from "lodash-es";
import { defineStore } from "pinia";

import { api } from "../api";
import {
  Audit,
  CreateNotCompliantItemData,
  CriterionResultUserImpact,
  CriteriumResult,
  CriteriumResultStatus,
  ExampleImageFile,
  NotCompliantItem,
  UpdateNotCompliantItemData
} from "../types";
import { useAuditStore } from "./audit";
import { useFiltersStore } from "./filters";

type PageId = number;
type TopicNumber = number;
type CriteriumNumber = number;

const getLastRequestTimestampStorageKey = (auditId: string) =>
  `confiture:lastRequestTimestamp:${auditId}`;

interface ResultsStoreState {
  auditId: string | null;

  data: {
    [key: PageId]: {
      [key: TopicNumber]: {
        [key: CriteriumNumber]: CriteriumResult;
      };
    };
  } | null;

  /**
   * Store the statuses history when using the "Topic not applicable"
   * switch in case of a misclick.
   */
  previousStatuses: {
    [key: PageId]: {
      [key: TopicNumber]: {
        [key: CriteriumNumber]: CriteriumResultStatus;
      };
    };
  };

  /**
   * Store previous status of linked criteria to allow rollback.
   */
  previousLinkedCriteria: {
    [key: PageId]: {
      [key: TopicNumber]: {
        [key: CriteriumNumber]: CriteriumResult;
      };
    };
  };

  /**
   * Number of update requests actually loading.
   *
   * When 0, nothing is loading.
   * When 1 or more, there's something loading.
   */
  currentRequestCount: number;

  /**
   * Timestamp of the last moment `currentRequestCount` changed from a non-zero value to zero.
   */
  lastRequestSuccessEnd: number | null;
  lastRequestFailed: boolean;

  lastUpdatedTopic: number;

  // FIXME: refactor the way all requests are done
  abortController: AbortController | null;
}

export const useResultsStore = defineStore("results", {
  state: (): ResultsStoreState => {
    return {
      auditId: null,
      data: null,
      previousStatuses: {},
      previousLinkedCriteria: {},
      currentRequestCount: 0,
      lastRequestSuccessEnd: null,
      lastRequestFailed: false,
      lastUpdatedTopic: 1,
      abortController: null
    };
  },

  getters: {
    /**
     * @returns A single criterium result if it is available, undefined otherwise.
     */
    getCriteriumResult() {
      return (pageId: number, topicNumber: number, criteriumNumber: number) => {
        if (
          !this.data ||
          !this.data[pageId] ||
          !this.data[pageId][topicNumber] ||
          !this.data[pageId][topicNumber][criteriumNumber]
        ) {
          return;
        }

        return this.data[pageId][topicNumber][criteriumNumber];
      };
    },

    /**
     * @returns A getter returning all the results concerning a particular topic on a particular audited page.
     */
    getTopicResults() {
      return (pageId: number, topicNumber: number) => {
        if (
          !this.data ||
          !this.data[pageId] ||
          !this.data[pageId][topicNumber]
        ) {
          return [];
        }

        return Object.values(this.data[pageId][topicNumber]);
      };
    },

    /**
     * @returns Every results in a list. Or undefined if the data is not fetched yet.
     */
    allResults(): CriteriumResult[] | undefined {
      if (!this.data) {
        return;
      }
      return Object.values(this.data)
        .map((page) => Object.values(page).map((topic) => Object.values(topic)))
        .flat(2);
    },

    /**
     * @returns True when every criterium (transverse excluded) in the audit have been tested (status is different from NOT_TESTED)
     */
    everyCriteriumAreTested(): boolean {
      const auditStore = useAuditStore();
      const transversePageId =
        auditStore.currentAudit?.transverseElementsPage!.id;

      return !(
        this.allResults
          ?.filter((r) => r.pageId !== transversePageId)
          .some((r) => r.status === CriteriumResultStatus.NOT_TESTED) ?? true
      );
    },

    testedCriteriumCount(): number | undefined {
      return this.allResults?.filter(
        (r) => r.status !== CriteriumResultStatus.NOT_TESTED
      ).length;
    },

    /**
     * @returns Number of pages in the audit
     */
    pagesCount(): number {
      return this.data ? Object.keys(this.data).length : 0;
    },

    isLoading(): boolean {
      return this.currentRequestCount > 0;
    },

    /**
     * Ratio of tested criteria over total number of criteria.
     * Transverse criteria are excluded.
     *
     * `0.5` means half of the audit criteria have been tested.
     */
    auditProgress(): number {
      if (!this.data) {
        return 0;
      }

      const auditStore = useAuditStore();
      const transversePageId =
        auditStore.currentAudit?.transverseElementsPage!.id;

      const r = Object.values(this.data)
        .flatMap(Object.values)
        .flatMap(Object.values)
        .filter((cr) => cr.pageId !== transversePageId) as CriteriumResult[];

      const total = r.length;

      const testedCriteria = r.filter(
        (t) => t.status !== CriteriumResultStatus.NOT_TESTED
      ).length;

      return testedCriteria / total;
    },

    /**
     * @returns true if all topic's criteria are NA for a given page.
     */
    topicIsNotApplicable() {
      return (pageId: number, topic: number) => {
        return this.getTopicResults(pageId, topic).every(
          (r) => r.status === CriteriumResultStatus.NOT_APPLICABLE
        );
      };
    }
  },

  actions: {
    async fetchResults(uniqueId: string) {
      const response = (await api
        .get(`/api/audits/${uniqueId}/results`, {
          // large audits can take a while to fetch on slow connections
          timeout: 15_000
        })
        .json()) as CriteriumResult[];

      const data: ResultsStoreState["data"] = {};

      response.forEach((r) => {
        if (!(r.pageId in data)) {
          data[r.pageId] = {};
        }

        if (!(r.topic in data[r.pageId])) {
          data[r.pageId][r.topic] = {};
        }

        data[r.pageId][r.topic][r.criterium] = r;
      });

      const storageKey = getLastRequestTimestampStorageKey(uniqueId);
      this.lastRequestSuccessEnd =
        Number(localStorage.getItem(storageKey)) || null;

      this.auditId = uniqueId;
      this.data = data;
    },

    async updateResults(uniqueId: string, updates: CriteriumResult[]) {
      if (!this.data) {
        return;
      }

      this.updateLinkedCriteria(updates);

      const previousResults: CriteriumResult[] = [];

      updates.forEach((update) => {
        if (!this.data) {
          return;
        }

        previousResults.push(
          this.data[update.pageId][update.topic][update.criterium]
        );

        // Update UI immediately, rollbacks later if update fails.
        this.data[update.pageId][update.topic][update.criterium] = update;
      });

      const auditStore = useAuditStore();
      if (auditStore.currentAudit) {
        auditStore.updateCurrentAuditEditionDate();
      }

      // update filter store to record evaluated criteria
      const filterStore = useFiltersStore();
      if (filterStore.hideEvaluatedCriteria) {
        filterStore.newEvaluatedCriteria = [
          ...new Set([
            ...filterStore.newEvaluatedCriteria,
            ...updates.map((u) => {
              return `${u.pageId}.${u.topic}.${u.criterium}`;
            })
          ])
        ];
      }

      // Called when update fails, and UI must rollback to the previous result states
      const rollbackResults = () => {
        previousResults.forEach((result) => {
          if (!this.data) {
            return;
          }
          this.data[result.pageId][result.topic][result.criterium] = result;
        });
      };

      this.increaseCurrentRequestCount();

      await api
        .patch(`/api/audits/${uniqueId}/results`, {
          json: {
            data: updates
          }
        })
        .catch((err) => {
          rollbackResults();
          throw err;
        })
        .finally(() => {
          this.decreaseCurrentRequestCount();
        });
    },

    async updateLinkedCriteria(updates: CriteriumResult[]) {
      const auditStore = useAuditStore();
      const linkedCriteria = getLinkedCriteria(auditStore.currentAudit!.auditReference);

      // update linked criteria if any
      const updatedCritResult = updates[0];
      const currentCritStatus = this.getCriteriumResult(updatedCritResult.pageId, updatedCritResult.topic, updatedCritResult.criterium)?.status;
      const topicAndCriterium: string =
        `${updatedCritResult.topic}.${updatedCritResult.criterium}`;

      if (
        !(has(linkedCriteria, topicAndCriterium) &&
        updates.length === 1 &&
        // checks if result status has been updated
        updatedCritResult.status !== currentCritStatus)
      ) {
        // nothing to do
        return;
      }

      let linkedUpdates: CriteriumResult[] = [];

      const linkedCriteriaForCriterion = linkedCriteria[topicAndCriterium];

      if (updatedCritResult.status === CriteriumResultStatus.NOT_APPLICABLE) {
        // save previous status of linked criteria
        linkedCriteriaForCriterion.forEach(c => {
          const [topic, criterium] = c.split(".").map(Number);

          setWith(
            this.previousLinkedCriteria,
            [updatedCritResult.pageId, topic, criterium],
            this.getCriteriumResult(updatedCritResult.pageId, topic, criterium),
            Object
          );
        });

        // apply status to linked criteria
        if (auditStore.currentAudit) {
          linkedUpdates = linkedCriteriaForCriterion.filter(c => this.isInCriteriaList(c, auditStore.currentAudit!)).map((update) => {
            const [topic, criterium] = update.split(".").map(Number);

            return {
              ...this.getCriteriumResult(updatedCritResult.pageId, topic, criterium)!,
              status: CriteriumResultStatus.NOT_APPLICABLE,
              topic,
              criterium
            };
          });
        }
      } else if (currentCritStatus === CriteriumResultStatus.NOT_APPLICABLE) {
        // rollback old status on linked criteria
        linkedCriteriaForCriterion.forEach((c) => {
          const [topic, criterium] = c.split(".").map(Number);

          const u = this.previousLinkedCriteria[updatedCritResult.pageId]?.[topic]?.[criterium];
          const currentStatus = this.getCriteriumResult(updatedCritResult.pageId, topic, criterium)?.status;

          const addUpdate = u && (u.status === currentStatus || currentStatus === CriteriumResultStatus.NOT_APPLICABLE);

          if (addUpdate) {
            linkedUpdates.push(u);
          }
        });
      }

      updates.push(...linkedUpdates);
    },

    /**
     * Send a batch of updates to the API setting the status of every
     * criterium of a particular topic in a particular audited page to the
     * given value.
     *
     * Also save the current status values in order to revert the change if needed.
     */
    async setTopicStatus(
      uniqueId: string,
      pageId: number,
      topicNumber: number,
      status: CriteriumResultStatus
    ) {
      const results = this.getTopicResults(pageId, topicNumber);

      if (status === CriteriumResultStatus.NOT_APPLICABLE) {
        results.forEach((r) => {
          setWith(
            this.previousStatuses,
            [r.pageId, r.topic, r.criterium],
            r.status,
            Object
          );
        });
      }

      const updates = results.map((r) => ({
        ...r,
        status
      }));

      await this.updateResults(uniqueId, updates);
    },

    /**
     * Send a batch of updates to the API setting the status of every
     * criterium of a particular topic in a particular audited page to the
     * values they had at the time of calling setTopicStatus().
     *
     * If there are no previous values saved, all statuses are set to NOT_TESTED.
     */
    async revertTopicStatus(
      uniqueId: string,
      pageId: number,
      topicNumber: number
    ) {
      if (has(this.previousStatuses, [pageId, topicNumber])) {
        const updates = Object.entries(
          this.previousStatuses[pageId][topicNumber]
        ).map(([criterium, status]) => {
          return {
            ...this.getCriteriumResult(pageId, topicNumber, Number(criterium))!,
            status
          };
        });
        await this.updateResults(uniqueId, updates);
        unset(this.previousStatuses, [pageId, topicNumber]);
      } else {
        await this.setTopicStatus(
          uniqueId,
          pageId,
          topicNumber,
          CriteriumResultStatus.NOT_TESTED
        );
      }
    },

    async uploadExampleImage(
      uniqueId: string,
      pageId: number,
      topic: number,
      criterium: number,
      file: File
    ) {
      const formData = new FormData();
      formData.set("pageId", pageId.toString());
      formData.set("topic", topic.toString());
      formData.set("criterium", criterium.toString());
      // To handle non-ascii characters, we encode the filename here and decode it on the back
      formData.set("image", file, encodeURI(file.name));

      this.increaseCurrentRequestCount();

      const exampleImage = (await api
        .post(`/api/audits/${uniqueId}/results/examples`, {
          body: formData
        })
        .json()
        .finally(() => {
          this.decreaseCurrentRequestCount();
        })) as ExampleImageFile;

      const result = this.data![pageId][topic][criterium];

      if (result) {
        result.exampleImages.push(exampleImage);
      }
    },

    async deleteExampleImage(
      uniqueId: string,
      pageId: number,
      topic: number,
      criterium: number,
      exampleId: number
    ) {
      this.increaseCurrentRequestCount();

      await api
        .delete(`/api/audits/${uniqueId}/results/examples/${exampleId}`)
        .finally(() => {
          this.decreaseCurrentRequestCount();
        });

      const result = this.data![pageId][topic][criterium];

      if (result) {
        const exampleIndex = result.exampleImages.findIndex(
          (ex) => ex.id === exampleId
        );

        result.exampleImages.splice(exampleIndex, 1);
      }
    },

    increaseCurrentRequestCount() {
      this.currentRequestCount++;
    },

    /**
     * When `currentRequestCount` changes from a non-zero value to zero, save a timestamp to the store and localstorage
     */
    decreaseCurrentRequestCount() {
      this.currentRequestCount--;

      if (this.currentRequestCount === 0) {
        this.lastRequestSuccessEnd = Date.now();
        const key = getLastRequestTimestampStorageKey(this.auditId!);
        localStorage.setItem(key, this.lastRequestSuccessEnd.toString());
      }
    },

    /**
     * Check if criterium is included in the criterium list depending on audit type
     */
    isInCriteriaList(topicAndCriterium: string, audit: Audit): boolean {
      const [topic, criterium] = topicAndCriterium.split(".").map(Number);
      const criterionIds = getAuditCriterionIds(audit);
      if (!criterionIds.length) {
        return false;
      }
      return criterionIds.some(cr => cr.topic === topic && cr.criterium === criterium);
    },

    /**
     * @returns true if all page criteria are ≠ NOT_TESTED
     */
    isPageCompleted(pageId: number): boolean {
      return this.allResults?.filter(r => r.pageId === pageId).every(r => r.status !== CriteriumResultStatus.NOT_TESTED) ?? false;
    },

    /**
     * Fill the entire audit with random values for debugging purpose.
     */
    async DEV_fillResults(uniqueId: string) {
      const auditStore = useAuditStore();
      const updates =
        this.allResults?.map((r) => ({
          ...r,
          status: sample([
            CriteriumResultStatus.COMPLIANT,
            CriteriumResultStatus.NOT_COMPLIANT,
            CriteriumResultStatus.NOT_APPLICABLE
          ])!,
          compliantComment: sample(["Commentaire conforme", "Rien"])!,
          notApplicableComment: sample(["Commentaire non-applicable", "Rien"])!,
          notCompliantItems: [
            {
              title: sample(["Titre non conforme", "Pas de titre"])!,
              comment: sample(["Commentaire non conforme", "Rien"])!,
              userImpact: sample(CriterionResultUserImpact)!,
              quickWin: false
            } as NotCompliantItem
          ]
        })) ?? [];

      await this.updateResults(uniqueId, updates);
      await auditStore.publishAudit(uniqueId);
    },

    async createNotCompliantItem(
      uniqueId: string,
      // FIXME: pageId is required to update store after request
      pageId: number,
      slug: string,
      topic: number,
      criterium: number,
      notCompliantItem: CreateNotCompliantItemData | null = null
    ): Promise<NotCompliantItem> {
      const createdItem = await api
        .post(`/api/audits/${uniqueId}/pages/${slug}/results/${topic}.${criterium}/not-compliant-items`, {
          ...(notCompliantItem && { json: notCompliantItem })
        })
        .json<NotCompliantItem>();

      // update result in store
      this.data?.[pageId][topic][criterium].notCompliantItems.push(createdItem);

      return createdItem;
    },

    async updateNotCompliantItem(
      uniqueId: string,
      // FIXME: pageId is required to update store after request
      pageId: number,
      slug: string,
      topic: number,
      criterium: number,
      notCompliantItemId: number,
      notCompliantItem: UpdateNotCompliantItemData
    ): Promise<NotCompliantItem | void> {
      this.increaseCurrentRequestCount();

      const updatedItem = await api
        .patch(`/api/audits/${uniqueId}/pages/${slug}/results/${topic}.${criterium}/not-compliant-items/${notCompliantItemId}`, {
          json: notCompliantItem,
          signal: this.abortController?.signal
        }).json<NotCompliantItem>().catch((error) => {
          if (error.name === "AbortError") {
            return;
          }
        }).finally(() => {
          this.decreaseCurrentRequestCount();
        });

      if (updatedItem) {
      // update result in store
        const idx = this.data?.[pageId][topic][criterium].notCompliantItems.findIndex(item => item.id === notCompliantItemId) ?? -1;
        if (idx !== -1) {
          this.data?.[pageId][topic][criterium].notCompliantItems.splice(idx, 1, updatedItem);
        }
      }

      return updatedItem;
    },

    async deleteNotCompliantItem(
      uniqueId: string,
      // FIXME: pageId is required to update store after request
      pageId: number,
      slug: string,
      topic: number,
      criterium: number,
      notCompliantItemId: number
    ): Promise<void> {
      await api
        .delete(`/api/audits/${uniqueId}/pages/${slug}/results/${topic}.${criterium}/not-compliant-items/${notCompliantItemId}`);

      // update result in store
      const idx = this.data?.[pageId][topic][criterium].notCompliantItems.findIndex(item => item.id === notCompliantItemId) ?? -1;
      if (idx !== -1) {
        this.data?.[pageId][topic][criterium].notCompliantItems.splice(idx, 1);
      }
    },

    abortRequest() {
      this.abortController?.abort();
      this.abortController = new AbortController();
    }
  }
});
