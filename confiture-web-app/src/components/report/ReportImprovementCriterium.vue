<script setup lang="ts">
import { findCriterion } from "guidelines";
import { marked } from "marked";
import {
  AuditReferenceString,
  AuditReport,
  CriteriumResultStatus
} from "../../types";
import { formatStatus, isTiptapDocumentEmpty } from "../../utils";
import TiptapRenderer from "../tiptap/TiptapRenderer.vue";

defineProps<{
  report: AuditReport;
  topic: number;
  criterium: number;
  comment: string;
  status: CriteriumResultStatus;
}>();

function getCriteriumTitle(
  topicNumber: number,
  criteriumNumber: number,
  reference: AuditReferenceString
) {
  return marked.parseInline(
    findCriterion(topicNumber, criteriumNumber, reference)?.title ?? ""
  );
}

// TODO: select audit reference
// const reference = report.auditReference;
</script>

<template>
  <div>
    <p class="fr-text--lg fr-text--bold criterium-title fr-mb-2w">
      {{ topic }}.{{ criterium }}&nbsp;–
      <span v-html="getCriteriumTitle(topic, criterium, 'RGAA_4')" />
    </p>

    <p
      class="fr-badge fr-badge--sm fr-badge--no-icon fr-mb-3w"
      :class="
        status === CriteriumResultStatus.COMPLIANT
          ? 'fr-badge--success'
          : undefined
      "
    >
      {{ formatStatus(status) }}
    </p>

    <TiptapRenderer
      v-if="comment && !isTiptapDocumentEmpty(comment)"
      :document="comment"
    />
  </div>
</template>
