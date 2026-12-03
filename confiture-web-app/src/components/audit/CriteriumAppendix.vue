<script setup lang="ts">
import { marked } from "marked";
import { computed } from "vue";

import { pluralize } from "../../utils";

const props = defineProps<{
  singularTitle: string;
  pluralTitle: string;
  /** Markdown: paragraphs and "- " list items separated by blank lines. */
  markdown: string;
}>();

const isListItem = (block: string) => /^[-*] /.test(block);

/**
 * Splits the markdown into blocks: each paragraph is a block, consecutive
 * list items are grouped into a single (tight) list block.
 */
const blocks = computed(() =>
  props.markdown
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter(Boolean)
    .reduce<string[]>((acc, block) => {
      const previous = acc[acc.length - 1];
      if (previous && isListItem(previous) && isListItem(block)) {
        acc[acc.length - 1] = `${previous}\n${block}`;
      } else {
        acc.push(block);
      }
      return acc;
    }, [])
);

const title = computed(() =>
  pluralize(props.singularTitle, props.pluralTitle, blocks.value.length)
);

const blocksHtml = computed(() =>
  blocks.value.map((block) => marked.parse(block))
);
</script>

<template>
  <div class="fr-mt-4w">
    <h5 class="fr-text--lg fr-mb-2w">
      {{ title }}
    </h5>
    <div class="fr-m-0 fr-p-0 criterium-appendix">
      <div v-for="(blockHtml, i) in blocksHtml" :key="i" v-html="blockHtml" />
    </div>
  </div>
</template>

<style scoped>
.criterium-appendix > div:not(:last-child) {
  margin-bottom: 1rem;
}

.criterium-appendix :deep(p),
.criterium-appendix :deep(ul) {
  margin-bottom: 0;
}
</style>
