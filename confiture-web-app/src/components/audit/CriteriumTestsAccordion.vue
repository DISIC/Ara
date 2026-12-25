<script setup lang="ts">
import { getTestMethodology, RgaaCriterion } from "guidelines";
import { marked } from "marked";
import { useAuditStore } from "../../store/audit.ts";
import CriteriumAppendix from "./CriteriumAppendix.vue";
import LazyAccordion from "./LazyAccordion.vue";

const props = defineProps<{
  criterium: RgaaCriterion;
}>();

const auditStore = useAuditStore();

const testsHtml = props.criterium.tests.map((test) =>
  marked.parse(
    [test.title, ...(test.conditions ?? []).map((c) => `- ${c}`)].join("\n")
  )
);

const methodologiesHtml = props.criterium.tests.map(
  function (test) {
    const reference = auditStore.currentAudit!.auditReference;
    return marked.parse(getTestMethodology(reference, test.number) ?? "");
  }
);
</script>

<template>
  <LazyAccordion
    :title="`Tests et références du critère ${criterium.number}`"
    disclose-color="var(--background-default-grey)"
  >
    <template v-for="(test, i) in criterium.tests" :key="test.number">
      <div class="criterium-test">
        <strong>{{ test.number }}</strong>
        <div v-html="testsHtml[i]" />
      </div>

      <LazyAccordion
        v-if="methodologiesHtml[i]"
        :title="`Méthodologie du test ${test.number}`"
        :class="{ 'fr-mb-4w': i !== criterium.tests.length - 1 }"
      >
        <div class="criterium-test-methodology" v-html="methodologiesHtml[i]" />
      </LazyAccordion>
    </template>

    <!-- Particular cases -->
    <CriteriumAppendix
      v-if="criterium.appendix?.particularCases"
      singular-title="Cas particulier"
      plural-title="Cas particuliers"
      :markdown="criterium.appendix.particularCases"
    />

    <!-- Technical notes -->
    <CriteriumAppendix
      v-if="criterium.appendix?.technicalNotes"
      singular-title="Note technique"
      plural-title="Notes techniques"
      :markdown="criterium.appendix.technicalNotes"
    />
  </LazyAccordion>
</template>

<style scoped>
.criterium-test {
  display: grid;
  grid-template-columns: 3rem 1fr;
}

/* Fixes ol numbering used by dsfr to only show the test number. */
.criterium-test-methodology :deep(ol > li::marker) {
  content: counter(li-counter) ". ";
}
</style>
