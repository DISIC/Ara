<script lang="ts" setup>
import { ref } from "vue";
import mobileIcon from "../../assets/dsfr-custom-icons/application-mobile.svg?no-inline";
import documentIcon from "../../assets/dsfr-custom-icons/bureautique.svg?no-inline";
import webIcon from "../../assets/dsfr-custom-icons/web.svg?no-inline";
import { REQUIRED } from "../../composables/validation.js";
import { AuditReference } from "../../types/index.js";
import FieldValidation from "../validation/FieldValidation.vue";
import FormWithValidation from "../validation/form-with-validation/FormWithValidation.vue";
import AuditReferenceRadio from "./AuditReferenceRadio.vue";

const props = defineProps<{
  auditReference: AuditReference | null;
}>();

const auditReference = ref(props.auditReference ?? null);

const emit = defineEmits<{
  (e: "submit", payload: { auditReference: AuditReference }): void;
}>();

function submitAuditReference() {
  emit("submit", {
    auditReference: auditReference.value as AuditReference
  });
}

defineExpose({ auditReference });
</script>
<template>
  <FormWithValidation @submit="submitAuditReference">

    <FieldValidation
      v-slot="{ error, focusRef }"
      :value="auditReference"
      :validation="[REQUIRED('Sélection obligatoire. Sélectionnez un référentiel.')]"
    >

      <div
        class="fr-mb-5w fr-input-group"
        :class="{ 'fr-input-group--error': !!error }"
      >
        <h3 id="RGAA_4" class="fr-h5 fr-mb-1v">RGAA 4</h3>
        <p id="rgaa4-version" class="fr-mb-3v fr-text--sm">Version <span class="fr-text--bold">en vigueur.</span></p>

        <div class="audit-reference-radios">
          <AuditReferenceRadio
            :ref="focusRef"
            v-model="auditReference"
            :value="AuditReference.RGAA_4"
            :checked="auditReference === AuditReference.RGAA_4"
            :is-error="!!error"
            described-by="rgaa4 rgaa4-version"
            label="Web"
            :icon="webIcon"
          >
            <template #description>
              <span class="fr-text--bold">Site consulté dans un navigateur</span> sur ordinateur, mobile ou tablette.
            </template>
          </AuditReferenceRadio>
        </div>

        <h3 id="rgaa5" class="fr-mt-4w fr-h5 fr-mb-1v">RGAA 5&nbsp;<span class="fr-badge fr-badge--sm fr-badge--info fr-badge--no-icon">bêta</span></h3>

        <p id="rgaa5-version" class="fr-mb-3v fr-text--sm">Version <span class="fr-text--bold">utilisable dès maintenant</span>. Entrera en vigueur par décret en 2027.</p>

        <div class="audit-reference-radios">
          <AuditReferenceRadio
            ref="auditReferenceRgaa5Web"
            v-model="auditReference"
            :value="AuditReference.RGAA_5_Web"
            :is-error="!!error"
            described-by="rgaa5 rgaa5-version"
            label="Web"
            :icon="webIcon"
          >
            <template #description>
              <span class="fr-text--bold">Site consulté dans un navigateur</span> sur ordinateur, mobile ou tablette.
            </template>
          </AuditReferenceRadio>

          <AuditReferenceRadio
            ref="auditReferenceRgaa5Mobile"
            v-model="auditReference"
            :value="AuditReference.RGAA_5_Mobile"
            described-by="rgaa5 rgaa5-version"
            label="App mobile"
            :icon="mobileIcon"
          >
            <template #description>
              <span class="fr-text--bold">Application native</span> IOS ou Android installée sur mobile ou tablette.
            </template>
          </AuditReferenceRadio>

          <AuditReferenceRadio
            ref="auditReferenceRgaa5Document"
            v-model="auditReference"
            :value="AuditReference.RGAA_5_Document"
            :is-error="!!error"
            described-by="rgaa5 rgaa5-version"
            label="Bureautique"
            :icon="documentIcon"
          >
            <template #description>
              <span class="fr-text--bold">Document bureautique :</span> texte, présentation, PDF, etc. Exception : formulaires PDF.
            </template>
          </AuditReferenceRadio>
        </div>
        <p
          v-if="error"
          id="audit-reference-error"
          class="fr-error-text"
        >
          {{ error }}
        </p>

      </div>
    </FieldValidation>

    <p class="fr-text--xs fr-hint-text fr-mb-0">
      <span class="fr-icon-information-line fr-icon--xs" aria-hidden="true" />
      La version du RGAA ne peut pas être modifiée après la création d'un audit.
    </p>

    <div class="actions">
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
h3 > span {
  vertical-align: middle;
}

.audit-reference-radios {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  gap: 1rem;

  @media (width < 36rem) {
    grid-template-columns: 1fr;
  }
}

.actions {
  margin-top: 0.5rem;
  display: flex;
  justify-content: right;
}
</style>
