import type { Issue } from "@/types/algorithm";
import type { Field, Fields, FieldValue, Values } from "@/types/input";

/** Checks a value against the limits its field declares. Returns a message or null. */
export function fieldProblem(field: Field, value: FieldValue): string | null {
  const { label } = field;
  const outside = (n: number, { min, max }: { min: number; max: number }, name = label) =>
    !Number.isInteger(n)
      ? `${name} must be a whole number.`
      : n < min || n > max
        ? `${name} must be between ${min} and ${max}. You entered ${n}.`
        : null;
  const first = <T>(items: readonly T[], test: (item: T, i: number) => string | null) => {
    for (const [i, item] of items.entries()) {
      const problem = test(item, i);
      if (problem) return problem;
    }
    return null;
  };

  switch (field.type) {
    case "int":
      return outside(value as number, field);
    case "ints": {
      const list = value as typeof field.default;
      if (list.length > field.maxLength)
        return `${label} can have at most ${field.maxLength} values so that each stays readable. You entered ${list.length}.`;
      if (list.length < field.minLength)
        return `${label} needs at least ${field.minLength} ${field.minLength === 1 ? "value" : "values"}.`;
      return first(list, (n) => outside(n, field, `Each value in ${label.toLowerCase()}`));
    }
    case "text": {
      const length = [...(value as string)].length;
      return length > field.maxLength
        ? `${label} can have at most ${field.maxLength} characters. You entered ${length}.`
        : null;
    }
    case "select":
      return field.options.some((o) => o.value === value)
        ? null
        : `${label} is not a known option.`;
    case "toggle":
      return null;
    case "rows": {
      const rows = value as typeof field.default;
      if (rows.length > field.maxLength)
        return `${label} can have at most ${field.maxLength} rows.`;
      return first(rows, (row, i) =>
        first(field.columns, (column) =>
          outside(
            row[column.key] ?? NaN,
            column,
            `${column.label} of ${field.rowName.toLowerCase()} ${i + 1}`,
          ),
        ),
      );
    }
    case "matrix": {
      const matrix = value as typeof field.default;
      const width = matrix[0]?.length ?? 0;
      if (width === 0) return `${label} needs at least one row and one column.`;
      if (matrix.some((row) => row.length !== width))
        return `Every row of ${label.toLowerCase()} must have the same length.`;
      if (matrix.length > field.maxRows || width > field.maxColumns)
        return `${label} can be at most ${field.maxRows} rows by ${field.maxColumns} columns.`;
      return first(matrix.flat(), (n) => outside(n, field, "Each cost"));
    }
    case "grid": {
      const { walls } = value as typeof field.default;
      return walls.length > field.maxRows || (walls[0]?.length ?? 0) > field.maxColumns
        ? `${label} can be at most ${field.maxRows} rows by ${field.maxColumns} columns.`
        : null;
    }
    case "graph": {
      const { graph } = value as typeof field.default;
      return graph.vertices.length > field.maxVertices
        ? `This visualization is limited to ${field.maxVertices} vertices to stay readable. Your graph has ${graph.vertices.length}.`
        : null;
    }
    case "operations":
      return (value as typeof field.default).length > field.maxLength
        ? `The operation log is full (${field.maxLength} operations). Reset to the example to continue.`
        : null;
  }
}

export function validateFields(fields: Fields, values: Values): Issue | null {
  for (const [key, field] of Object.entries(fields)) {
    const message = fieldProblem(field, values[key] ?? field.default);
    if (message) return { message };
  }
  return null;
}
