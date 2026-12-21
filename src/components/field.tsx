"use client";

import { Children, cloneElement, isValidElement, useId, type ReactElement, type ReactNode } from "react";

type ControlProps = {
  id?: string;
  "aria-invalid"?: boolean | "true" | "false";
  "aria-describedby"?: string;
};

export function Field({
  label,
  hint,
  error,
  invalid,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  invalid?: boolean;
  children: ReactNode;
}) {
  const generatedId = useId();
  const child = Children.only(children);
  const childProps = isValidElement<ControlProps>(child) ? child.props : undefined;
  const controlId = childProps?.id ?? generatedId;
  const hintId = hint ? `${controlId}-hint` : undefined;
  const errorId = error ? `${controlId}-error` : undefined;
  const describedBy = [childProps?.["aria-describedby"], hintId, errorId].filter(Boolean).join(" ") || undefined;
  const control = isValidElement<ControlProps>(child)
    ? cloneElement(child as ReactElement<ControlProps>, {
        id: controlId,
        "aria-invalid": error || invalid ? true : childProps?.["aria-invalid"],
        "aria-describedby": describedBy,
      })
    : children;

  return (
    <div className="block min-w-0">
      <label htmlFor={controlId} className="mb-1.5 block text-sm font-medium text-forest-900">
        {label}
      </label>
      {control}
      {hint ? (
        <span id={hintId} className="mt-1.5 block text-xs leading-relaxed text-muted">
          {hint}
        </span>
      ) : null}
      {error ? (
        <span id={errorId} className="mt-1.5 block text-xs leading-relaxed text-danger" role="alert">
          {error}
        </span>
      ) : null}
    </div>
  );
}
