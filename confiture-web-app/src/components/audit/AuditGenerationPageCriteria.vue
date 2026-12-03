<script setup lang="ts">
import { computed, onMounted, ref } from "vue";

import { useTopicAccordions } from "../../composables/useTopicAccordionsStatus";
import { useAuditStore, useFiltersStore, useResultsStore } from "../../store";
import { AuditPage } from "../../types";
import TopLink from "../ui/TopLink.vue";
import AuditGenerationCriterium from "./AuditGenerationCriterium.vue";
import NotApplicableSwitch from "./NotApplicableSwitch.vue";
import TransverseElementsList from "./TransverseElementsList.vue";

const props = defineProps<{
  page: AuditPage;
  auditUniqueId: string;
}>();

const store = useFiltersStore();
const auditStore = useAuditStore();
const resultsStore = useResultsStore();

const transversePageId = computed(() => {
  return auditStore.currentAudit?.transverseElementsPage.id;
});

const noResults = computed(() => {
  if (store.hasNoResultsFromEvaluated) {
    return {
      title: "Tous les critères évalués ont été masqués",
      description:
        "Veuillez décocher le filtre \"Masquer les critères évalués\" pour afficher de nouveau les critères."
    };
  } else if (store.hasNoResultsFromComplianceLevel) {
    return {
      title: "Aucun critère ne correspond à vos filtres",
      description: [
        "Consultez les autres pages de l’échantillon",
        "Modifiez les filtres"
      ]
    };
  } else if (store.hasNoResultsFromSearch && !store.hideEvaluatedCriteria) {
    return {
      title: "Aucun résultat ne correspond à votre recherche",
      description:
        "Le système de recherche par mots clés s'applique uniquement à l’intitulé des critères."
    };
  } else {
    return {
      title: "Tous les critères évalués ont été masqués",
      description:
        "Veuillez décocher le filtre \"Masquer les critères évalués\" pour afficher de nouveau les critères."
    };
  }
});

const notApplicableSwitchRefs =
  ref<Record<number, InstanceType<typeof NotApplicableSwitch> | null>>({});

// put ref in notApplicableSwitchRefs record based on given topic number
const refFn =
  (topicNumber: number) =>
    (el: any) =>
      notApplicableSwitchRefs.value[topicNumber] =
        el as InstanceType<typeof NotApplicableSwitch>;

const {
  retrieveStatusFromLocalStorage,
  toggleStatus,
  saveStatusToLocalStorage,
  isTopicHidden
} = useTopicAccordions();

function toggleTopic(value: boolean, topic: number) {
  toggleStatus(props.auditUniqueId, props.page.id, topic, !value);
  saveStatusToLocalStorage();
}

// Set topic accordions status on page load
onMounted(() => {
  retrieveStatusFromLocalStorage();
});
</script>

<template>
  <h2 class="fr-sr-only">{{ page.name }}</h2>

  <div v-if="page.id !== transversePageId" class="fr-mb-3w page-url">
    <a class="fr-link fr-link--sm" :href="page.url" target="_blank" rel="noreferrer noopener">
      {{ page.url }}<span class="fr-sr-only">&nbsp;(nouvelle fenêtre)</span>
    </a>
  </div>

  <TransverseElementsList v-else class="fr-mb-3w" />

  <template v-if="store.filteredTopics.length">
    <section
      v-for="topic in store.filteredTopics"
      :key="topic.topicNumber"
      class="fr-mb-6w topic-section"
    >
      <div class="fr-mb-3w topic-header">
        <h3
          :id="`topic_${topic.topicNumber}`"
          :class="[
            'fr-my-0 fr-mr-auto topic-heading',
            {
              'topic-heading--hidden': resultsStore.topicIsNotApplicable(
                page.id,
                topic.topicNumber
              )
            }
          ]"
          tabindex="-1"
        >
          {{ topic.number }}. {{ topic.title }}
        </h3>
        <NotApplicableSwitch
          :ref="refFn(topic.topicNumber)"
          class="na-toggle"
          :page-id="page.id"
          :topic-number="topic.topicNumber"
          :topic-title="topic.title"
          @toggle="toggleTopic(!$event, topic.topicNumber)"
        />
        <button
          class="fr-btn fr-btn--secondary fr-btn--sm toggle-topic-button"
          :class="isTopicHidden(auditUniqueId, page.id, topic.topicNumber) ? 'fr-icon-arrow-down-s-line' : 'fr-icon-arrow-up-s-line'"
          @click="toggleTopic(
            isTopicHidden(auditUniqueId, page.id, topic.topicNumber),
            topic.topicNumber
          )"
        >
          {{ isTopicHidden(auditUniqueId, page.id, topic.topicNumber) ? 'Afficher' : 'Masquer' }} les critères de la thématique {{ topic.title }}
        </button>
      </div>
      <template
        v-if="!isTopicHidden(auditUniqueId, page.id, topic.topicNumber)"
      >
        <ol class="fr-p-0 fr-m-0">
          <AuditGenerationCriterium
            v-for="(criterium, i) in topic.criteria"
            :key="criterium.number"
            :page="page"
            :class="{ 'fr-mb-3w': i !== topic.criteria.length - 1 }"
            :criterium="criterium"
            :criterium-number="criterium.criteriumNumber"
            :topic-number="topic.topicNumber"
            :audit-unique-id="auditUniqueId"
          />
        </ol>

        <div class="fr-grid-row fr-grid-row--right">
          <TopLink target="audit-tabs" top-margin="1.5rem" />
        </div>
      </template>
    </section>
  </template>

  <div aria-live="polite" role="alert">
    <section v-if="!store.filteredTopics.length">
      <h2 class="fr-h6 fr-mb-3v">
        {{ noResults.title }}
      </h2>
      <ul v-if="Array.isArray(noResults.description)">
        <li v-for="(el, i) in noResults.description" :key="i">{{ el }}</li>
      </ul>
      <p v-else>{{ noResults.description }}</p>

      <template
        v-if="
          store.hasNoResultsFromSearch &&
            !store.hideEvaluatedCriteria &&
            !store.hasNoResultsFromEvaluated &&
            !store.hasNoResultsFromComplianceLevel
        "
      >
        <p><strong>Suggestions&nbsp;:</strong></p>
        <ul>
          <li>Vérifiez l’orthographe des termes de recherche</li>
          <li>Essayez un autre mot</li>
        </ul>
      </template>
    </section>
  </div>
</template>

<style scoped>
.optional-notice {
  color: var(--text-mention-grey);
}

.page-url {
  text-align: right;
  min-height: 2.75rem;
}

.topic-section {
  container-type: inline-size;
}

.topic-header {
  display: grid;
  grid-template-columns: 1fr auto auto;
  gap: 1rem;
  justify-content: end;
  align-items: center;
  grid-template-areas: "title na toggle";

  @container (width < 48rem) {
    justify-content: start;
    grid-template-columns: 1fr auto;
    grid-template-areas:
      "title toggle"
      "na na";
  }
}

.topic-heading {
  color: var(--text-action-high-blue-france);
  scroll-margin: 7.5rem;
  grid-area: title;

  &.topic-heading--hidden {
    color: var(--grey-625-425);
  }
}

.na-toggle {
  grid-area: na;
  justify-self: start;
}

.toggle-topic-button {
  grid-area: toggle;
}
</style>
