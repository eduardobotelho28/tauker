import { useId, type ComponentProps } from "react";
import { Field, counterFor, errorId } from "./Field";
import styles from "./Field.module.css";

type TextAreaProps = Omit<ComponentProps<"textarea">, "id"> & {
  label: string;
  error?: string;
  /** Shows a `length/maxLength` counter; needs a controlled string `value`. */
  showCount?: boolean;
};

export function TextArea({ label, error, showCount, ...props }: TextAreaProps) {
  const id = useId();

  return (
    <Field
      id={id}
      label={label}
      error={error}
      count={counterFor(showCount, props.maxLength, props.value)}
    >
      <textarea
        {...props}
        id={id}
        className={`${styles.control} ${styles.textarea}`}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId(id) : undefined}
      />
    </Field>
  );
}
