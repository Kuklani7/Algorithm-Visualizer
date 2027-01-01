import { silentRecorder, type Recorder } from "@/engine/recorder";
import type { AlgorithmModule } from "@/types/algorithm";
import type { Fields, Operation, OperationSpec, OperationsField, ValuesOf } from "@/types/input";
import type { StepInput } from "@/types/step";
import type { View } from "@/types/view";

type WithLog<T, L> = T & { readonly log: L };

/** An `AlgorithmModule` whose input is a log of operations. */
interface StructureModule<F extends Fields, S> extends Pick<
  AlgorithmModule,
  "pseudocode" | "legend" | "facts"
> {
  readonly fields: WithLog<F, OperationsField>;
  run(values: WithLog<ValuesOf<F>, readonly Operation[]>, recorder: Recorder): S;
}

/** What an operation can use: its arguments and a way to report steps. */
export interface OperationContext {
  readonly int: (position: number) => number;
  readonly text: (position: number) => string;
  readonly step: (build: () => StepInput) => void;
}

interface StructureSpec<F extends Fields, S> {
  readonly pseudocode: AlgorithmModule["pseudocode"];
  readonly legend: AlgorithmModule["legend"];
  readonly facts?: AlgorithmModule["facts"];
  readonly fields: F;
  readonly operations: readonly (OperationSpec & {
    readonly run: (state: S, context: OperationContext) => void;
  })[];
  /** The example, e.g. "push 4; push 8". */
  readonly example: string;
  readonly create: (values: ValuesOf<F>) => S;
  readonly views: (state: S) => View[];
}

export const MAX_OPERATIONS = 80;
const EXAMPLE_HELP =
  "Every operation is added to a log. The structure is rebuilt from it, so the last operation can be replayed.";

export function parseLog(log: string, operations: readonly OperationSpec[]): Operation[] {
  return log.split(";").map((entry) => {
    const [op = "", ...args] = entry.trim().split(" ");
    const spec = operations.find((o) => o.id === op);
    return {
      op,
      args: args.map((arg, i) =>
        spec?.args[i]?.type === "int" ? Number(arg) : arg.replaceAll("_", " "),
      ),
    };
  });
}

/**
 * A data structure is the result of a log of operations. All but the last are applied
 * silently; the last one is recorded, which makes it replayable and deterministic.
 */
export function defineStructure<const F extends Fields, S>(
  spec: StructureSpec<F, S>,
): StructureModule<F, S> {
  const fields: WithLog<F, OperationsField> = {
    ...spec.fields,
    log: {
      type: "operations",
      label: "Operations",
      default: parseLog(spec.example, spec.operations),
      operations: spec.operations.map(({ id, label, args }) => ({ id, label, args })),
      maxLength: MAX_OPERATIONS,
      help: EXAMPLE_HELP,
    },
  };
  return {
    pseudocode: spec.pseudocode,
    legend: spec.legend,
    ...(spec.facts && { facts: spec.facts }),
    fields,
    run(values, recorder) {
      const state = spec.create(values);
      const { log } = values;
      const apply = ({ op, args }: Operation, target: Recorder) =>
        spec.operations
          .find((o) => o.id === op)
          ?.run(state, {
            int: (i) => Number(args[i] ?? 0),
            text: (i) => String(args[i] ?? ""),
            step: (build) => target.step(build),
          });
      for (const operation of log.slice(0, -1)) apply(operation, silentRecorder);
      const last = log[log.length - 1];
      if (last) apply(last, recorder);
      else
        recorder.step(() => ({
          op: "Empty",
          lines: [1],
          text: "Nothing has been stored yet. Run an operation to begin.",
          result: "Empty",
          views: spec.views(state),
        }));
      return state;
    },
  };
}

export const intArgument = (
  label: string,
  initial: number,
  min = -99,
  max = 999,
): OperationSpec["args"][number] => ({ label, type: "int", min, max, initial });
export const wordArgument = (
  label: string,
  initial: string,
  maxLength = 8,
): OperationSpec["args"][number] => ({ label, type: "text", maxLength, initial });
