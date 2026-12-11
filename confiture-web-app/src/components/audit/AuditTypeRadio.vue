<script setup lang="ts">
import { computed, ref, useId } from "vue";

import CodingIcon from "../../assets/dsfr-custom-icons/coding.svg";
import { AuditReference, AuditType } from "../../types";
import { getCriteriaCount, formatRgaaVersion } from "../../utils";
import DsfrArtwork from "../ui/DsfrArtwork.vue";

const props = defineProps<{
  value: AuditType;
  modelValue: string | null;
  goals: string[];
  isError?: boolean;
  label: string;
  tag?: string;
  auditReference: AuditReference;
  describedBy?: string;
}>();

defineEmits(["update:modelValue"]);

const inputRef = ref<HTMLInputElement>();

defineExpose({
  inputRef,
  focus() {
    inputRef.value?.focus();
  }
});

const id = useId();
const getGoalId = (_goal: string, i: number) => `goal-${i}-${id}`;
// String used to describe input with goals, requirement and error if any
const ariaDescribedBy = computed(() =>
  `${props.describedBy ?? ""} ${props.goals.map(getGoalId).join(" ")} ${props.isError ? " audit-type-error" : ""}`
);

const isChecked = computed(() => props.value === props.modelValue);
</script>

<template>
  <div :class="['wrapper', { 'checked': isChecked, 'is-error': isError }]">
    <!-- Allow click on the whole radio square -->
    <div class="radio-layer" @click="$emit('update:modelValue', value)" />

    <div class="radio-header">
      <span
        v-if="tag"
        :class="[
          'fr-badge fr-badge--sm fr-badge--no-icon',
          {
            'fr-badge--yellow-moutarde': tag === 'Valeur légale'
          }
        ]"
      >{{ tag }}</span>

      <DsfrArtwork class="fr-m-auto" :file-path="CodingIcon" />

    </div>

    <div class="radio-body fr-p-4w">
      <div class="fr-radio-group fr-radio-group--sm">
        <input
          :id="`audit-type-${value}`"
          ref="inputRef"
          class="radio-input"
          type="radio"
          name="audit-type"
          :value="value"
          :checked="isChecked"
          required
          :aria-describedby="ariaDescribedBy"
          @change="
            $emit('update:modelValue', ($event.target as HTMLInputElement).value)
          "
        />
        <label
          :for="`audit-type-${value}`"
          class="fr-label fr-text--bold fr-h5 fr-mb-0 radio-label"
        >
          {{ value === AuditType.FULL ? "Audit complet" : "Audit partiel" }}
        </label>
      </div>
      <div class="fr-pl-4w">
        <p class="fr-mb-1v fr-text--medium">{{ label.replace("RGAA", formatRgaaVersion(auditReference)) }}</p>
        <p class="fr-text--xs fr-hint-text fr-mb-3w">{{ getCriteriaCount(value, auditReference) }} critères</p>

        <ul class="fr-m-0 fr-mb-2w fr-p-0">
          <li
            v-for="(goal, i) in goals"
            :id="getGoalId(goal, i)"
            :key="goal"
            class="list-item fr-pb-0"
            :class="{ 'fr-mb-2v': i !== goals.length - 1 }"
          >
            <span
              v-if="goals.length > 1"
              class="fr-icon-check-line fr-icon--sm fr-mr-1w list-item-icon"
              aria-hidden="true"
            />
            {{ goal.replace("RGAA", formatRgaaVersion(auditReference)) }}
          </li>
        </ul>
      </div>
    </div>
  </div>
</template>

<style scoped>
.wrapper {
  flex-direction: column;
  border: 1px solid var(--border-default-grey);
  position: relative;
  cursor: pointer;
}

.wrapper:hover {
  background-color: var(--background-default-grey-hover);
}

.wrapper.checked {
  --border-default-grey: var(--border-plain-blue-france);
}

.radio-layer {
  position: absolute;
  inset: 0;
}

.radio-header {
  height: 9rem;
  background-color: var(--background-alt-blue-france);
  display: flex;
}

.wrapper:hover .radio-header {
  background-color: var(--background-action-low-blue-france);
}

.radio-header .fr-badge {
  position: absolute;
  inset-block-start: 1rem;
  inset-inline-start: 1rem;
}

.radio-header svg {
  width: 6rem;
  height: 6rem;
}

.is-error .radio-label {
  color: var(--text-default-error);
}

.radio-input {
  /* When the browser scrolls to the required input from the bottom of the form, show the entire "radio block" */
  scroll-margin-top: 6rem;
}

.fr-text--medium {
  font-weight: 500;
}

.list-item {
  display: flex;
  align-items: first baseline;
  gap: 0.5rem;
}

.list-item-icon {
  background-color: var(--background-contrast-info);
  color: var(--text-default-info);
  height: 1.5rem;
  width: 1.5rem;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

/* Override DSFR radio input position to align with a larger label */
.fr-radio-group--sm input[type="radio"] + label {
  background-position:
    0 0.5rem,
    0 0.5rem !important;
  padding-left: 2rem;
}

.fr-radio-group--sm input[type="radio"] + label::before {
  top: 0.5rem;
  margin-left: -2rem;
}
</style>
