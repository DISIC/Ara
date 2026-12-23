<script setup lang="ts">
import { useRouter } from "vue-router";

import DebugCard from "../components/DebugCard.vue";
import PageMeta from "../components/PageMeta";
import { useDevMode } from "../composables/useDevMode";
import { useAccountStore } from "../store";

const router = useRouter();
const isDevMode = useDevMode();

// Redirect connected user to his account
const accountStore = useAccountStore();

if (accountStore.account) {
  router.push({ name: "account-dashboard" });
}

const steps = [
  {
    title: "1. Paramétrer l’audit",
    description: "Choisissez le type d’audit et renseignez l’échantillon à auditer."
  },
  {
    title: "2. Auditer le service",
    description: "Évaluez les critères du RGAA sur l’ensemble de l’échantillon."
  },
  {
    title: "3. Rédiger la déclaration",
    description: "Évaluez les critères du RGAA sur l’ensemble de l’échantillon."
  }
];
</script>

<template>
  <!-- TODO: mettre à jour la description meta -->
  <PageMeta
    title="Accueil"
    description="Avec Ara, vous évaluez manuellement les 106 critères du RGAA, générez un rapport d’audit et une déclaration d’accessibilité"
  />

  <DebugCard v-if="isDevMode" />

  <section class="fr-mt-9w">
    <h1 ref="headingRef">Je réalise un audit d’accessibilité numérique avec Ara</h1>
    <p class="fr-text--lg">
      Ara permet aux auditeurs et auditrices de réaliser des audits
      <abbr title="référentiel général d’amélioration de l’accessibilité">RGAA</abbr>
      de <strong>sites web, d'applications mobiles et de documents bureautiques.</strong>
    </p>

    <p class="fr-mb-0">
      Basé sur le <strong>RGAA version 4</strong> et <strong>version 5</strong> en bêta :
    </p>
    <ul>
      <li>Estimez un niveau d’accessibilité grâce à l’audit partiel </li>
      <li>Mesurez la conformité au RGAA grâce à l’audit complet</li>
      <li>Générez votre rapport d’audit et votre déclaration d’accessibilité</li>
    </ul>

    <div class="cta-with-message fr-mt-5w fr-mb-7w">
      <p class="fr-mb-0">
        <span
          class="fr-icon-warning-line fr-icon--sm"
          aria-hidden="true"
        ></span>
        <strong>
          Ara n’audite pas automatiquement votre site.<br />
          Une bonne connaissance de la méthode technique du RGAA est nécessaire.
        </strong>
      </p>
      <RouterLink :to="{ name: 'create-audit' }" class="fr-btn">
        Je réalise un audit
      </RouterLink>
    </div>

    <h2 class="fr-h5">Quelles étapes m’attendent&#8239;?</h2>
    <div class="fr-grid-row fr-grid-row--gutters">
      <div v-for="step in steps" :key="step.title" class="fr-col">
        <div class="fr-p-4w step-wrapper">
          <h3 class="fr-text--lg fr-mb-0">
            {{ step.title }}
          </h3>
          <p class="fr-mb-0">{{ step.description }}</p>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.cta-with-message {
  display: flex;
  flex-direction: column-reverse;
  gap: 0.75rem;

  p {
    display: flex;
    gap: 0.75rem;
  }
}

.steps {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  gap: 1.5rem;
}

.step-wrapper {
  border: 1px solid var(--border-default-grey);
  height: 100%;
}
</style>
