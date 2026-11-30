import { useId, type ComponentProps } from "react";
import { Field, counterFor, errorId } from "./Field";
import styles from "./Field.module.css";

type TextFieldProps = Omit<ComponentProps<"input">, "id"> & {
  label: string;
  error?: string;
  /** Shows a `length/maxLength` counter; needs a controlled string `value`. */
  showCount?: boolean;
};

export function TextField({ label, error, showCount, ...props }: TextFieldProps) {
  const id = useId();

  return (
    <Field
      id={id}
      label={label}
      error={error}
      count={counterFor(showCount, props.maxLength, props.value)}
    >
      <input
        {...props}
        id={id}
        className={`${styles.control} ${styles.input}`}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId(id) : undefined}
      />
    </Field>
  );
}
