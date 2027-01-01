import type { GraphInput } from "./graph";

export type Row = Readonly<Record<string, number>>;

export interface GridInput {
  readonly walls: readonly (readonly boolean[])[];
  readonly start: readonly [number, number];
  readonly goal: readonly [number, number];
}

export interface Operation {
  readonly op: string;
  readonly args: readonly (string | number)[];
}

export interface OperationSpec {
  readonly id: string;
  readonly label: string;
  readonly args: readonly {
    readonly label: string;
    readonly type: "int" | "text";
    readonly min?: number;
    readonly max?: number;
    readonly maxLength?: number;
    readonly initial: string | number;
  }[];
}

interface BaseField<T> {
  readonly label: string;
  readonly default: T;
  readonly help?: string;
}

export interface IntField extends BaseField<number> {
  readonly type: "int";
  readonly min: number;
  readonly max: number;
  /** Name of an `ints` field to pick present and absent example values from. */
  readonly pickFrom?: string;
}
export interface IntsField extends BaseField<readonly number[]> {
  readonly type: "ints";
  readonly min: number;
  readonly max: number;
  readonly minLength: number;
  readonly maxLength: number;
  /** Always generate sorted arrays, for algorithms that need them. */
  readonly sorted?: boolean;
}
export interface TextField extends BaseField<string> {
  readonly type: "text";
  readonly maxLength: number;
}
export interface SelectField extends BaseField<string> {
  readonly type: "select";
  readonly options: readonly { readonly value: string; readonly label: string }[];
}
export interface ToggleField extends BaseField<boolean> {
  readonly type: "toggle";
}
export interface RowsField extends BaseField<readonly Row[]> {
  readonly type: "rows";
  /** Singular name of a row, e.g. "Item". */
  readonly rowName: string;
  readonly columns: readonly {
    readonly key: string;
    readonly label: string;
    readonly min: number;
    readonly max: number;
  }[];
  readonly maxLength: number;
}
export interface MatrixField extends BaseField<readonly (readonly number[])[]> {
  readonly type: "matrix";
  readonly maxRows: number;
  readonly maxColumns: number;
  readonly min: number;
  readonly max: number;
}
export interface GridField extends BaseField<GridInput> {
  readonly type: "grid";
  readonly maxRows: number;
  readonly maxColumns: number;
  /** Whether start and goal can be moved. */
  readonly endpoints: boolean;
}
export interface GraphField extends BaseField<GraphInput> {
  readonly type: "graph";
  readonly weighted: boolean;
  readonly needsSource: boolean;
  readonly needsTarget: boolean;
  readonly maxVertices: number;
}
export interface OperationsField extends BaseField<readonly Operation[]> {
  readonly type: "operations";
  readonly operations: readonly OperationSpec[];
  readonly maxLength: number;
}

export type Field =
  | IntField
  | IntsField
  | TextField
  | SelectField
  | ToggleField
  | RowsField
  | MatrixField
  | GridField
  | GraphField
  | OperationsField;
export type FieldValue = Field["default"];
export type Fields = Readonly<Record<string, Field>>;

export type ValuesOf<F extends Fields> = { readonly [K in keyof F]: ValueOf<F[K]> };
type ValueOf<F extends Field> =
  Extract<Field, { type: F["type"] }> extends BaseField<infer T> ? T : never;
export type Values = Readonly<Record<string, FieldValue>>;
