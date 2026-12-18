<script setup lang="ts">
import { computed, useId } from "vue";
import CodingIcon from "../../assets/dsfr-custom-icons/coding.svg";
import { AuditReference, AuditType } from "../../types";
import { getCriteriaCount } from "../../utils";
import DsfrArtwork from "../ui/DsfrArtwork.vue";

const props = defineProps<{
  value: AuditType;
  modelValue: AuditType | null;
  auditReference: AuditReference | null;
  iconUrl: string;
}>();

defineEmits<{
  "update:modelValue": [value: AuditType];
}>();

const isChecked = computed(() => props.value === props.modelValue);

const id = useId();
const inputId = `input-${id}`;
const descriptionId = `description-${id}`;
</script>

<template>
  <div :class="['wrapper', { checked: isChecked }]">
    <!-- Allow click on the whole radio square -->
    <div class="radio-layer" @click="$emit('update:modelValue', value)" />

    <div class="radio-body fr-p-1w">
      <div class="radio-content">
        <div class="fr-radio-group fr-radio-group--sm">
          <input
            :id="inputId"
            ref="inputRef"
            class="radio-input"
            type="radio"
            name="audit-type"
            :value="value"
            :checked="isChecked"
            required
            :aria-describedby="descriptionId"
            @change="
              $emit('update:modelValue', ($event.target as HTMLInputElement).value as AuditType)
            "
          />
          <label
            class="fr-label fr-text--xl fr-text--bold fr-mb-0"
            :for="inputId"
          >
            {{ value === AuditType.FULL ? "Audit complet" : "Audit partiel" }}
          </label>
        </div>
        <div class="fr-pl-4w">
          <p :id="descriptionId" class="fr-text--sm fr-hint-text fr-mb-0">{{ getCriteriaCount(value, auditReference) }} critères</p>
        </div>
      </div>
      <div class="radio-img fr-pl-1w">
        <DsfrArtwork :file-path="iconUrl" />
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

.wrapper.checked .radio-img {
  --border-default-grey: var(--background-default-grey-hover);
}

.radio-layer {
  position: absolute;
  inset: 0;
}

.radio-content {
  flex: 75%;
  padding: 0.5rem;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.radio-img {
  flex: 15%;
  border-inline-start: 1px solid var(--border-default-grey);
}

.radio-body {
  display: flex;
  flex-direction: row;
  width: 100%;
}

.radio-input {
  /* When the browser scrolls to the required input from the bottom of the form, show the entire "radio block" */
  scroll-margin-top: 6rem;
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
