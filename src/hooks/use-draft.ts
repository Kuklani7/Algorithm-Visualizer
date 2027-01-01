import { useState } from "react";

/**
 * Text being typed into a field. It is replaced when the committed value changes from
 * elsewhere, for example through undo, but never while an invalid draft is being edited.
 */
export function useDraft<T>(value: T, format: (value: T) => string) {
  const [state, setState] = useState({ value, text: format(value) });
  if (state.value !== value) setState({ value, text: format(value) });
  return {
    text: state.value === value ? state.text : format(value),
    /** `next` is the value the text stands for, or undefined while it is invalid. */
    setText: (text: string, next?: T) =>
      setState({ value: next === undefined ? value : next, text }),
  };
}
