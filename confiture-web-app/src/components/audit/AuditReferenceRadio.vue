<script setup lang="ts">
import { computed, useId, useTemplateRef } from "vue";
import { AuditReference } from "../../types";
import DsfrArtwork from "../ui/DsfrArtwork.vue";

const props = defineProps<{
  value: AuditReference;
  modelValue: AuditReference | null;
  isError?: boolean;
  describedBy: string;
  label: string;
  icon: string;
}>();

defineEmits<{
  "update:modelValue": [value: AuditReference];
}>();

const inputRef = useTemplateRef("inputRef");

defineExpose({
  inputRef,
  focus() {
    inputRef.value?.focus();
  }
});

const id = useId();
const inputId = `input-${id}`;
const descriptionId = `description-${id}`;

const isChecked = computed(() => props.value === props.modelValue);
</script>

<template>
  <div :class="[' wrapper', { 'checked': isChecked, 'is-error': isError }]">

    <!-- Allow click on the whole radio square -->
    <div class="radio-layer" @click="$emit('update:modelValue', value)" />

    <div class="radio-header">
      <DsfrArtwork class="fr-m-auto" :file-path="icon" />
    </div>

    <div class="radio-body fr-p-4w" @click="$emit('update:modelValue', value)">

      <div class="fr-radio-group fr-radio-group--sm">
        <input
          :id="inputId"
          ref="inputRef"
          class="radio-input"
          type="radio"
          name="audit-reference"
          :value="value"
          :checked="isChecked"
          required
          :aria-describedby="`${props.describedBy} ${descriptionId} ${(props.isError ? 'audit-reference-error' : '')}`"
          :data-cy="`audit-reference-${value}`"
          @change="$emit('update:modelValue', ($event.target as HTMLInputElement).value as AuditReference)"
        />

        <label class="fr-label radio-label fr-h6 fr-mb-1w" :for="inputId">{{ label }}</label>

        <p :id="descriptionId" class="fr-text--xs fr-mb-0 fr-hint-text">
          <slot name="description"></slot>
        </p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.wrapper {
  position: relative;
  border: 1px solid var(--border-default-grey);
  cursor: pointer;
}

.wrapper:hover {
  background-color: var(--background-default-grey-hover);
}

.wrapper.checked {
  --border-default-grey: var(--border-plain-blue-france);
}

.radio-header {
  height: 7.5rem;
  display: flex;
  background-color: var(--background-alt-blue-france);
}

.wrapper:hover .radio-header {
  background-color: var(--background-action-low-blue-france);
}

svg {
  width: 6rem;
  height: 6rem;
}

.radio-layer {
  position: absolute;
  inset: 0;
}

.is-error .radio-label {
  color: var(--text-default-error);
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
}
</style>
