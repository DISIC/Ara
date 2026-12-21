<script lang="ts" setup>
import { computed, nextTick, ref, toRaw, watch } from "vue";
import { useRoute } from "vue-router";

import FullAuditIcon from "../../assets/dsfr-custom-icons/audit-complet.svg?no-inline";
import PartialAuditIcon from "../../assets/dsfr-custom-icons/audit-partiel.svg?no-inline";
import { usePreviousRoute } from "../../composables/usePreviousRoute";
import { EMAIL, REQUIRED } from "../../composables/validation";
import router from "../../router";
import { useAccountStore } from "../../store/account";
import { Audit, AuditPage, AuditReference, AuditType, UpdateAuditRequestData } from "../../types";
import { formatEmail, getAuditReference, formatAuditType, formatRgaaVersion } from "../../utils";
import BackLink from "../ui/BackLink.vue";
import DsfrField from "../ui/DsfrField.vue";
import TopLink from "../ui/TopLink.vue";
import DsfrFieldWithValidation from "../validation/DsfrFieldWithValidation.vue";
import FormWithValidation from "../validation/form-with-validation/FormWithValidation.vue";
import AuditTypeRadioShort from "./AuditTypeRadioShort.vue";
import PagesSample from "./PagesSample.vue";

const props = defineProps<{
  audit: Audit;
}>();

const emit = defineEmits<{
  (
    e: "submit",
    payload: {
      auditType: AuditType;
      procedureName: string;
      pages: Omit<AuditPage, "id" | "order">[];
      auditorName: string;
      auditorEmail: string;
    }
  ): void;
  (e: "change"): void;
}>();

defineExpose({
  onSubmit
});

const auditTypes = computed(() => [
  AuditType.FULL,
  ...props.audit.auditType === AuditType.COMPLEMENTARY
    ? [AuditType.COMPLEMENTARY]
    : [],
  AuditType.FAST
]);

const LABEL_FIELD = {
  [AuditReference.RGAA_4]: "Nom du site ou du service à auditer",
  [AuditReference.RGAA_5_Web]: "Nom du site ou du service à auditer",
  [AuditReference.RGAA_5_Mobile]: "Nom de l'application mobile à auditer",
  [AuditReference.RGAA_5_Document]: "Nom du document ou de l’ensemble de documents à auditer"
};

const HINT_LABEL_FIELD = {
  [AuditReference.RGAA_4]: "Exemples : Service-Public, Demande de permis de conduire",
  [AuditReference.RGAA_5_Web]: "Exemples : Service-Public, Demande de permis de conduire",
  [AuditReference.RGAA_5_Mobile]: "Exemples : Passe culture, Météo-France",
  [AuditReference.RGAA_5_Document]: "Exemples : Rapport annuel (ODT), Kit de communication (ensemble de documents PDF)"
};

const route = useRoute();
const previousRoute = usePreviousRoute();
const accountStore = useAccountStore();

const auditType = ref(props.audit?.auditType);
const procedureName = ref(props.audit?.procedureName || "");
const pages = ref<UpdateAuditRequestData["pages"]>(structuredClone(toRaw(props.audit?.pages)));
const auditorEmail = ref(props.audit?.auditorEmail || "");
const auditorName = ref(props.audit?.auditorName ?? "");

const pagesSampleRef = ref<InstanceType<typeof PagesSample>>();

const hasDataChanged = ref(false);

/**
 * Create a new page and focus its name field.
 */
async function addPage() {
  pages.value.push({ name: "", url: "" });
  await nextTick();
  pagesSampleRef.value?.focusLastField();
}

function onSubmit() {
  emit("submit", {
    auditType: auditType.value!,
    procedureName: procedureName.value,
    pages: pages.value.map((p) => ({ ...p, url: p.url })),
    auditorName: auditorName.value,
    auditorEmail: formatEmail(auditorEmail.value)
  });
}

function onChange() {
  hasDataChanged.value = true;
  emit("change");
}

watch(
  pages,
  () => {
    onChange();
  },
  { deep: true }
);
const backLinkLabel = computed(() => {
  switch (previousRoute.route?.name) {
    case "account-dashboard":
      return "Retour à mes audits";
    case "audit-overview":
      return "Retour au tableau de bord de l’audit";
    default:
      return "Retour à mon audit";
  }
});

const currentProcedureName = procedureName.value;
</script>

<template>
  <BackLink
    :label="backLinkLabel"
    :to="{
      name: previousRoute.route?.name || 'audit-generation',
      params: {
        ...previousRoute.route?.params,
        uniqueId: route.params.uniqueId
      }
    }"
  />

  <FormWithValidation class="content" @submit="onSubmit">
    <h1 class="fr-mb-3v">Paramètres de l’audit</h1>
    <p class="fr-text--xl fr-mb-3v">{{ currentProcedureName }}</p>
    <p class="fr-text--md fr-mb-6w reference">{{ getAuditReference(audit.auditReference) }} &bull; {{ formatAuditType(audit.auditType) }} &bull; {{ formatRgaaVersion(audit.auditReference) }}</p>

    <p class="fr-text--sm fr-mb-3w notice">
      Sauf mentions contraires, tous les champs sont obligatoires.
    </p>

    <DsfrFieldWithValidation
      id="procedure-name"
      v-model="procedureName"
      class="fr-mb-4w"
      :label="LABEL_FIELD[audit.auditReference]"
      :hint="HINT_LABEL_FIELD[audit.auditReference]"
      required
      :validation="[REQUIRED('Champ obligatoire. Saisissez le nom du site ou du service à auditer.')]"
      @update:model-value="onChange"
    />

    <h2 class="fr-h4 fr-mb-3w">Type d’audit</h2>
    <div class="fr-mb-4w audits">
      <AuditTypeRadioShort
        v-for="type in auditTypes"
        :key="type"
        v-model="auditType"
        class="audit-type"
        :value="type"
        :audit-reference="audit.auditReference"
        :icon-url="type === AuditType.FULL ? FullAuditIcon : PartialAuditIcon"
        @update:model-value="onChange"
      />
    </div>

    <h2 class="fr-h4">Échantillon audité</h2>
    <PagesSample ref="pagesSampleRef" v-model="pages" class="fr-mb-3w" :audit-reference="audit.auditReference" />

    <div class="fr-mb-6w add-page-button-wrapper">
      <button
        type="button"
        class="fr-btn fr-btn--secondary fr-btn--icon-left fr-icon-add-line fr-px-8w"
        @click="addPage"
      >
        Ajouter une page
      </button>
    </div>

    <fieldset
      v-if="!(accountStore.account || audit.auditor?.isVerified)"
      class="fr-p-0 fr-mt-4w auditor-fields"
    >
      <legend>
        <h2 class="fr-h4">Informations personnelles</h2>
      </legend>

      <DsfrField
        id="procedure-auditor-name"
        v-model="auditorName"
        label="Prénom et nom (optionnel)"
        hint="Sera affiché dans le rapport d’audit pour permettre à la personne qui a demandé l’audit de vous identifier en cas de question."
        @update:model-value="onChange"
      />

      <DsfrFieldWithValidation
        id="procedure-auditor-email"
        v-model="auditorEmail"
        class="fr-mb-0"
        label="Adresse e-mail"
        hint="Format attendu&nbsp;: nom@domaine.fr"
        type="email"
        required
        :validation="[
          REQUIRED('Champ obligatoire. Saisissez votre adresse e-mail.'),
          EMAIL('Le format de l’adresse e-mail est incorrect. Veuillez saisir une adresse e-mail au format\u00A0: nom@domaine.fr')
        ]"
        @update:model-value="onChange"
      />
    </fieldset>

    <div>
      <button class="fr-btn fr-mt-6w" type="submit" :disabled="!hasDataChanged">
        Enregistrer les modifications
      </button>

      <button
        class="fr-btn fr-btn--tertiary-no-outline fr-ml-2w"
        type="button"
        @click="router.back()"
      >
        Annuler
      </button>
    </div>

    <div class="top-link">
      <TopLink class="fr-ml-auto" />
    </div>
  </FormWithValidation>
</template>

<style scoped>
.content {
  max-width: 49.5rem;
  margin: 0 auto;
}

.reference,
.notice {
  color: var(--text-mention-grey);
}

.audits {
  display: flex;
  flex-wrap: wrap;
  gap: 1rem;
}

.audit-type {
  flex: 1 1 0;
}

.add-page-button-wrapper {
  text-align: center;
}

.auditor-fields {
  border: none;
  max-width: 33rem;
}

.top-link {
  display: flex;
  justify-content: end;
}
</style>
