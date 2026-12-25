<script setup lang="ts">
import { getCriteriumTitle } from "guidelines";
import {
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
</script>

<template>
  <div>
    <p class="fr-text--lg fr-text--bold criterium-title fr-mb-2w">
      {{ topic }}.{{ criterium }}&nbsp;–
      <span
        v-html="getCriteriumTitle(
          topic, criterium, report.auditReference)"
      />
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
