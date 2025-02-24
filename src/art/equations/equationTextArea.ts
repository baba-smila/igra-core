import $ from 'jquery';

// TODO: Add Prismlive support to the textareas
export function equationTextArea(
  input: HTMLTextAreaElement | HTMLInputElement,
  onChange: (value: string) => void,
) {
  $(input).on('keydown', (ev) => {
    ev.stopPropagation();

    if (ev.key == 'Enter' && ev.shiftKey) {
      ev.preventDefault();
      onChange(ev.target.value);
      return;
    }

    if (ev.key.in('ArrowUp', 'ArrowDown') && ev.shiftKey) {
      ev.preventDefault();

      const input = ev.target;
      const start = input.selectionStart;
      const value = input.value;

      // Get the strings before and after the cursor
      const before = value.slice(0, start);
      const after = value.slice(start);

      // Parse the numbers before and after the cursor
      const beforeMatch = /([\d\.-]+)$/.exec(before);
      const afterMatch = /^([\d\.-]+)/.exec(after);

      if (beforeMatch || afterMatch) {
        // Combine the numbers before and after the cursor into one number
        const number = parseFloat(
          (beforeMatch ? beforeMatch[1] : '') +
            (afterMatch ? afterMatch[1] : ''),
        );
        // Create a new number by increasing or decreasing the old number - the amount depends on the ctrl and shift keys
        const newNumber =
          ev.key == 'ArrowUp' ? number.incByStep() : number.decByStep();

        // Combine the strings before and after the cursor with the new number
        const newValue =
          before.slice(
            0,
            before.length - (beforeMatch ? beforeMatch[1].length : 0),
          ) +
          newNumber +
          after.slice(afterMatch ? afterMatch[1].length : 0);

        // Set the new value of the input
        input.value = newValue;

        // Set the cursor position to the end of the new number
        const numStr = number.toString();
        const newNumStr = newNumber.toString();
        input.setSelectionRange(
          start + newNumStr.length - numStr.length,
          start + newNumStr.length - numStr.length,
        );

        // Trigger the change event of the input
        $(input).trigger('change');
      }
    }
  });
}
