<script setup lang="ts">
import { marked } from "marked";

import { findCriterion } from "references";
import { CriteriumResultStatus } from "../../types";
import { formatStatus, isTiptapDocumentEmpty } from "../../utils";
import TiptapRenderer from "../tiptap/TiptapRenderer.vue";

defineProps<{
  topic: number;
  criterium: number;
  comment: string;
  status: CriteriumResultStatus;
}>();

function getCriteriumTitle(topicNumber: number, criteriumNumber: number) {
  return marked.parseInline(
    findCriterion(topicNumber, criteriumNumber)?.title ?? ""
  );
}
</script>

<template>
  <div>
    <p class="fr-text--lg fr-text--bold criterium-title fr-mb-2w">
      {{ topic }}.{{ criterium }}&nbsp;–
      <span v-html="getCriteriumTitle(topic, criterium)" />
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
