import { defineComponent } from 'vue';
import { SelectContent, SelectItem, SelectItemIndicator, SelectItemText, SelectPortal, SelectRoot, SelectTrigger, SelectValue, SelectViewport } from 'reka-ui';
import './DialogSelect.scss';

export interface DialogSelectOption {
  value: string;
  label: string;
}

export const DialogSelect = defineComponent(
  (props: {
    label: string;
    value: string;
    options: DialogSelectOption[];
    disabled?: boolean;
    change: (value: string) => void;
  }) => () => (
    <SelectRoot modelValue={props.value} disabled={props.disabled}
      {...{ 'onUpdate:modelValue': (value: string) => props.change(value) }}>
      <SelectTrigger class="igra-select-trigger" aria-label={props.label}
        {...{ title: props.options.find((option) => option.value === props.value)?.label }}>
        <SelectValue class="igra-select-value" placeholder="Select an option" />
        <span class="igra-select-chevron" aria-hidden="true" />
      </SelectTrigger>
      <SelectPortal>
        <SelectContent class="igra-select-content" position="popper" sideOffset={5}>
          <SelectViewport class="igra-select-viewport">
            {props.options.map((option) => (
              <SelectItem class="igra-select-item" value={option.value} key={option.value}>
                <SelectItemText>{option.label}</SelectItemText>
                <SelectItemIndicator class="igra-select-check" aria-hidden="true">✓</SelectItemIndicator>
              </SelectItem>
            ))}
          </SelectViewport>
        </SelectContent>
      </SelectPortal>
    </SelectRoot>
  ),
  { props: ['label', 'value', 'options', 'disabled', 'change'] },
);
