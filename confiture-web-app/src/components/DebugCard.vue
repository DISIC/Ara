<script setup lang="ts">
import { formatAuditType, formatRgaaVersion, getAuditReference, getCriteriaCount, isRgaa5 } from "guidelines";

import { ref } from "vue";
import { useNotifications } from "../composables/useNotifications";
import router from "../router";
import { useAccountStore, useDebugStore } from "../store";
import { AuditReference, AuditType, CreateDebugAuditRequestData } from "../types";
import DsfrField from "./ui/DsfrField.vue";

const notify = useNotifications();
const accountStore = useAccountStore();
const debugStore = useDebugStore();

const showDebugPanel = ref(false);

enum AuditCompletion {
  PRISTINE = "PRISTINE",
  ALMOST_COMPLETED = "ALMOST_COMPLETED",
  COMPLETED = "COMPLETED"
}

// Form data
const auditReferences = Object.values(AuditReference);
const selectedAuditType = ref(AuditType.FULL);
const selectedAuditReference = ref(AuditReference.RGAA_5_Web);
const auditorEmail = ref(accountStore.account?.email ?? "email@example.com");
const procedureName = ref("Ma procédure");
const auditCompletions = [
  { value: AuditCompletion.PRISTINE, label: "Vierge (0\u00A0%)" },
  { value: AuditCompletion.ALMOST_COMPLETED, label: "Quasi terminé (99\u00A0%)" },
  { value: AuditCompletion.COMPLETED, label: "Terminé (100\u00A0%)" }
];
const selectedAuditCompletion = ref(AuditCompletion.PRISTINE);
const fillStatement = ref(false);
const publicationDate = ref("");

// API call
async function createDebugAudit(isCustom: boolean = false) {
  const data: CreateDebugAuditRequestData = {
    procedureName: isCustom ? procedureName.value : `Audit ${Date.now()}`,
    auditReference: isCustom ?
      selectedAuditReference.value
      : AuditReference.RGAA_5_Web,
    auditType: isCustom ? selectedAuditType.value : AuditType.FULL,
    auditorEmail: auditorEmail.value,
    isComplete: isCustom
      ? selectedAuditCompletion.value === AuditCompletion.COMPLETED
      : false,
    isPristine: isCustom
      ? selectedAuditCompletion.value === AuditCompletion.PRISTINE
      : false,
    fillStatement: isCustom ? fillStatement.value : true,
    publicationDate: isCustom && publicationDate.value ?
        publicationDate.value.toString()
      : undefined
  };

  const audit = await debugStore.createDebugAudit(data);

  notify("success", "", `Audit de débug «&nbsp;${audit.procedureName}&nbsp;» créé`);
  return router.push({ name: "audit-generation", params: { uniqueId: audit.editUniqueId } });
}

function getAuditTypes(auditReference: AuditReference): AuditType[] {
  if (isRgaa5(auditReference)) {
    return [AuditType.FULL, AuditType.FAST];
  } else {
    return [AuditType.FULL, AuditType.FAST, AuditType.COMPLEMENTARY];
  }
};
</script>

<template>
  <div>
    <div class="debug-buttons fr-mb-2w">
      <button class="fr-btn" type="button" @click="createDebugAudit()">Créer un audit de test</button>
      <button :class="`fr-btn ${showDebugPanel ? 'fr-icon-arrow-up-s-line' : 'fr-icon-arrow-down-s-line'}`" @click="showDebugPanel = !showDebugPanel">
        {{ showDebugPanel ? 'Cacher' : 'Afficher' }} les options de création d’audit de test
      </button>
    </div>
    <div v-if="showDebugPanel" class="debug-container">
      <section class="fr-p-2w debug-card">
        <form @submit.prevent="createDebugAudit(true)">
          <DsfrField
            id="debug-audit-procedure-name"
            v-model="procedureName"
            label="Nom du site ou du service audité"
            required
          />

          <fieldset class="fr-fieldset fr-mb-1w" aria-labelledby="debug-audit-reference-legend">
            <legend id="debug-audit-reference-legend" class="fr-fieldset__legend--regular fr-fieldset__legend">Référentiel</legend>
            <div v-for="auditReference in auditReferences" :key="auditReference" class="fr-fieldset__element fr-fieldset__element--inline">
              <div class="fr-radio-group">
                <input
                  :id="`debug-audit-reference-${auditReference}`"
                  v-model="selectedAuditReference"
                  :value="auditReference"
                  required
                  type="radio"
                  name="debug-audit-reference"
                >
                <label class="fr-label" :for="`debug-audit-reference-${auditReference}`">{{ formatRgaaVersion(auditReference) }} &bull; {{ getAuditReference(auditReference) }}</label>
              </div>
            </div>
          </fieldset>

          <fieldset class="fr-fieldset fr-mb-1w" aria-labelledby="debug-audit-type-legend">
            <legend id="debug-audit-type-legend" class="fr-fieldset__legend--regular fr-fieldset__legend">Type d’audit</legend>
            <div v-for="auditType in getAuditTypes(selectedAuditReference)" :key="auditType" class="fr-fieldset__element fr-fieldset__element--inline">
              <div class="fr-radio-group">
                <input
                  :id="`debug-audit-type-${auditType}`"
                  v-model="selectedAuditType"
                  :value="auditType"
                  required
                  type="radio"
                  name="debug-audit-type"
                >
                <label class="fr-label" :for="`debug-audit-type-${auditType}`">{{ formatAuditType(auditType) }} ({{ getCriteriaCount(selectedAuditReference, auditType) }} critères)</label>
              </div>
            </div>
          </fieldset>

          <DsfrField
            id="debug-audit-email"
            v-model="auditorEmail"
            label="Adresse e-mail"
            type="email"
            required
          />

          <fieldset class="fr-fieldset fr-mb-1w" aria-labelledby="debug-audit-completion-legend">
            <legend id="debug-audit-completion-legend" class="fr-fieldset__legend--regular fr-fieldset__legend">Complétion de l’audit</legend>
            <div v-for="auditCompletion in auditCompletions" :key="auditCompletion.value" class="fr-fieldset__element fr-fieldset__element--inline">
              <div class="fr-radio-group">
                <input
                  :id="`debug-audit-completion-${auditCompletion.value}`"
                  v-model="selectedAuditCompletion"
                  :value="auditCompletion.value"
                  required
                  type="radio"
                  name="debug-audit-completion"
                >
                <label class="fr-label" :for="`debug-audit-completion-${auditCompletion.value}`">{{ auditCompletion.label }}</label>
              </div>
            </div>
          </fieldset>

          <div v-if="selectedAuditCompletion === AuditCompletion.COMPLETED" class="fr-mb-3w">
            <div class="fr-input-group">
              <label class="fr-label" for="debug-audit-date-publication">Date de publication</label>
              <input id="debug-audit-date-publication" v-model="publicationDate" type="date" class="fr-input">
            </div>
          </div>

          <div v-if="selectedAuditType === AuditType.FULL" class="fr-toggle fr-mb-3w">
            <input id="debug-audit-declaration" v-model="fillStatement" type="checkbox" class="fr-toggle__input">
            <label class="fr-toggle__label" for="debug-audit-declaration">Rédiger la déclaration</label>
          </div>

          <button class="fr-btn" type="submit">Créer un audit de test</button>
        </form>
      </section>
    </div>
  </div>
</template>

<style scoped>
.debug-buttons {
  display: flex;
  gap: 1px;
}

.debug-card {
  border: 1px solid;
  max-width: max-content;
}

:deep(#debug-audit-procedure-name-input),
:deep(#debug-audit-email-input) {
  max-width: 40ch;
}
</style>
