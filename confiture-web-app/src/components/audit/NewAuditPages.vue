<script lang="ts" setup>
import { nextTick, ref, watch } from "vue";

import { useDevMode } from "../../composables/useDevMode";
import { AuditPage, AuditReference, AuditType } from "../../types";
import PagesSample from "../audit/PagesSample.vue";
import FormWithValidation from "../validation/form-with-validation/FormWithValidation.vue";

const props = defineProps<{
  auditType: AuditType | null;
  auditReference: AuditReference | null;
  pages: Omit<AuditPage, "id" | "order">[];
}>();

const emit = defineEmits<{
  (e: "previous"): void;
  (e: "submit", payload: { pages: Omit<AuditPage, "id" | "order">[] }): void;
  (e: "change"): void;
}>();

const pages = ref(props.pages);

function goToPreviousStep() {
  emit("previous");
}

const pagesSampleRef = ref<InstanceType<typeof PagesSample>>();
/**
 * Create a new page and focus its name field.
 */
async function addPage() {
  pages.value.push({ name: "", url: "" });
  await nextTick();
  pagesSampleRef.value?.focusLastField();
}

function submitAuditPages() {
  emit("submit", { pages: pages.value });
}

watch(
  pages,
  () => {
    emit("change");
  },
  { deep: true }
);

// Dev mode
const isDevMode = useDevMode();

function fillSettings() {
  pages.value = [
    { name: "Accueil", url: "https://example.com" },
    { name: "Contact", url: "https://example.com/contact" }
  ];
}

const REQUIRED_LABEL = {
  [AuditReference.RGAA_4]: "Sauf mentions contraires, tous les champs sont obligatoires. L’échantillon doit posséder au moins une page.",
  [AuditReference.RGAA_5_Web]: "Sauf mentions contraires, tous les champs sont obligatoires. L’échantillon doit posséder au moins une page.",
  [AuditReference.RGAA_5_Mobile]: "Tous les champs sont obligatoires. L’échantillon doit posséder au moins un écran.",
  [AuditReference.RGAA_5_Document]: " Sauf mentions contraires, tous les champs sont obligatoires. L’échantillon doit posséder au moins un document."
};
</script>

<template>
  <FormWithValidation @submit="submitAuditPages">
    <div v-if="isDevMode" class="fr-mb-3w">
      <button class="fr-btn" type="button" @click="fillSettings">
        [DEV] Remplir les paramètres
      </button>
    </div>

    <p class="fr-text--sm notice">
      {{ REQUIRED_LABEL[props.auditReference || AuditReference.RGAA_4] }}
    </p>

    <PagesSample
      ref="pagesSampleRef"
      v-model="pages"
      class="fr-mb-3w"
      :audit-reference="auditReference"
    />

    <div class="fr-mb-6w add-page-button-wrapper">
      <button
        type="button"
        class="fr-btn fr-btn--secondary fr-btn--icon-left fr-icon-add-line fr-px-8w"
        @click="addPage"
      >
        <span v-if="auditReference === AuditReference.RGAA_5_Document">Ajouter un document</span>
        <span v-else-if="auditReference === AuditReference.RGAA_5_Mobile">Ajouter un écran</span>
        <span v-else>Ajouter une page</span>
      </button>
    </div>

    <div class="actions">
      <button
        type="button"
        class="fr-btn fr-btn--tertiary-no-outline fr-btn--icon-left fr-icon-arrow-left-s-line"
        @click="goToPreviousStep"
      >
        Étape précédente
      </button>

      <button
        type="submit"
        class="fr-btn fr-btn--icon-right fr-icon-arrow-right-s-line"
      >
        Étape suivante
      </button>
    </div>
  </FormWithValidation>
</template>

<style scoped>
.notice {
  color: var(--text-mention-grey);
}

.add-page-button-wrapper {
  text-align: center;
}

.actions {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
}
</style>
