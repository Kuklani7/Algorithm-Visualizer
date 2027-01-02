/** Reads input values that come from a link or a file. Nothing is trusted or repaired. */
import { z } from "zod";
import { fieldProblem } from "@/engine/validate";
import type { Field, Fields, FieldValue, Values } from "@/types/input";
import { importGraph } from "@/utils/graph-json";

export class SessionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SessionError";
  }
}

const number = z.number().int().safe();
const position = z.tuple([number, number]);
const grid = z
  .object({
    walls: z.array(z.array(z.boolean()).min(2).max(40)).min(2).max(40),
    start: position,
    goal: position,
  })
  .refine(({ walls }) => walls.every((row) => row.length === walls[0]?.length))
  .refine(({ walls, start, goal }) =>
    [start, goal].every(([r, c]) => walls[r]?.[c] !== undefined && r >= 0 && c >= 0),
  );

function readOperations(field: Extract<Field, { type: "operations" }>, raw: unknown) {
  const log = z
    .array(
      z.object({
        op: z.string().max(40),
        args: z.array(z.union([z.string().max(60), z.number()])).max(6),
      }),
    )
    .max(field.maxLength)
    .parse(raw);
  for (const { op, args } of log) {
    const spec = field.operations.find((o) => o.id === op);
    if (!spec || spec.args.length !== args.length)
      throw new SessionError(`${field.label} contains an operation that does not exist here.`);
    spec.args.forEach((arg, i) => {
      const value = args[i];
      const isValid =
        arg.type === "text"
          ? typeof value === "string" && value.length <= (arg.maxLength ?? 60)
          : typeof value === "number" &&
            Number.isInteger(value) &&
            value >= (arg.min ?? -999) &&
            value <= (arg.max ?? 999);
      if (!isValid) throw new SessionError(`${arg.label} of ${spec.label} is not valid.`);
    });
  }
  return log;
}

function read(field: Field, raw: unknown): FieldValue {
  switch (field.type) {
    case "int":
      return number.parse(raw);
    case "ints":
      return z.array(number).max(field.maxLength).parse(raw);
    case "text":
    case "select":
      return z.string().max(2000).parse(raw);
    case "toggle":
      return z.boolean().parse(raw);
    case "rows": {
      const shape = Object.fromEntries(field.columns.map((c) => [c.key, number]));
      return z.array(z.object(shape)).max(field.maxLength).parse(raw);
    }
    case "matrix":
      return z.array(z.array(number).max(field.maxColumns)).max(field.maxRows).parse(raw);
    case "grid":
      return grid.parse(raw);
    case "graph":
      return importGraph(JSON.stringify(raw));
    case "operations":
      return readOperations(field, raw);
  }
}

/** Throws a `SessionError` with a readable reason when the value does not fit the field. */
export function parseValue(field: Field, raw: unknown): FieldValue {
  let value: FieldValue;
  try {
    value = read(field, raw);
  } catch (error) {
    if (error instanceof z.ZodError) throw new SessionError(`${field.label} is not valid.`);
    throw new SessionError(error instanceof Error ? error.message : `${field.label} is not valid.`);
  }
  const problem = fieldProblem(field, value);
  if (problem) throw new SessionError(problem);
  return value;
}

/** Missing values get the default. Values of unknown fields are ignored. */
export function parseValues(fields: Fields, raw: Readonly<Record<string, unknown>>): Values {
  return Object.fromEntries(
    Object.entries(fields).map(([key, field]) => [
      key,
      Object.hasOwn(raw, key) ? parseValue(field, raw[key]) : field.default,
    ]),
  );
}
