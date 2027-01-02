"use client";

import {
  coresOf,
  LIMITS,
  pointsOf,
  presetConfig,
  PRESETS,
  type BenchmarkConfig,
  type PresetId,
} from "@/benchmark/config";
import { FAMILIES, getFamily } from "@/benchmark/families";
import { INPUT_CLASS, NumberInput } from "@/components/inputs/draft-input";
import { Button } from "@/components/ui/button";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { cx } from "@/utils/format";

const SELECT = cx(INPUT_CLASS, "h-9 w-full font-sans");

interface ConfigurationProps {
  config: BenchmarkConfig;
  preset: PresetId | "custom";
  onChange: (config: BenchmarkConfig, preset: PresetId | "custom") => void;
}

export function Configuration({ config, preset, onChange }: ConfigurationProps) {
  const family = getFamily(config.family) ?? FAMILIES[0];
  if (!family) return null;
  const update = (patch: Partial<BenchmarkConfig>) => onChange({ ...config, ...patch }, "custom");
  const categories = [...new Set(FAMILIES.map((f) => f.category))];
  const distribution = family.distributions.find((d) => d.id === config.distribution);
  const selected = new Set(config.cores);
  const isDensity = config.sweep === "density";
  const sizes = pointsOf(config);

  const number = (
    label: string,
    value: number,
    limits: { readonly min: number; readonly max: number },
    set: (n: number) => void,
  ) => (
    <label className="block min-w-0 space-y-1">
      <span className="block text-xs text-muted">{label}</span>
      <NumberInput value={value} {...limits} onCommit={set} className="w-full" />
    </label>
  );

  return (
    <div className="space-y-5 text-sm">
      <label className="block space-y-1 font-medium">
        <span>Problem</span>
        <select
          value={family.id}
          onChange={(e) => {
            const next = getFamily(e.target.value);
            if (next)
              onChange(
                presetConfig(next, preset === "custom" ? "quick" : preset),
                preset === "custom" ? "quick" : preset,
              );
          }}
          className={SELECT}
        >
          {categories.map((category) => (
            <optgroup key={category} label={category}>
              {FAMILIES.filter((f) => f.category === category).map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </label>

      <fieldset>
        <legend className="font-medium">Algorithms, up to {LIMITS.algorithms}</legend>
        <div className="mt-1.5 space-y-1.5">
          {family.cores.map((core) => {
            const reason = core.unsupported?.[config.distribution];
            const isOn = selected.has(core.id);
            return (
              <label key={core.id} className="flex items-start gap-2">
                <input
                  type="checkbox"
                  checked={isOn}
                  disabled={!isOn && (Boolean(reason) || selected.size >= LIMITS.algorithms)}
                  onChange={() =>
                    onChange(
                      {
                        ...config,
                        cores: isOn
                          ? config.cores.filter((id) => id !== core.id)
                          : [...config.cores, core.id],
                      },
                      preset,
                    )
                  }
                  className="mt-0.5 size-4 shrink-0 accent-primary"
                />
                <span>
                  {core.name} <span className="font-mono text-xs text-muted">{core.time}</span>
                  {reason && <span className="block text-xs text-muted">{reason}</span>}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <label className="block space-y-1">
        <span className="font-medium">Data</span>
        <select
          value={config.distribution}
          onChange={(e) => {
            const id = e.target.value;
            const kept = coresOf(config).filter((c) => !c.unsupported?.[id]);
            // Algorithms that cannot handle the new data are cleared, which the list shows.
            onChange({ ...config, distribution: id, cores: kept.map((c) => c.id) }, preset);
          }}
          className={SELECT}
        >
          {family.distributions.map((d) => (
            <option key={d.id} value={d.id}>
              {d.label}
            </option>
          ))}
        </select>
        <span className="block text-xs leading-relaxed text-muted">{distribution?.help}</span>
      </label>

      <fieldset>
        <legend className="mb-1.5 font-medium">Effort</legend>
        <div className="flex flex-wrap gap-1.5">
          {(Object.keys(PRESETS) as PresetId[]).map((id) => (
            <Button
              key={id}
              aria-pressed={preset === id}
              variant={preset === id ? "primary" : "outline"}
              onClick={() => onChange(presetConfig(family, id, config), id)}
            >
              {PRESETS[id].label}
            </Button>
          ))}
          <Button
            aria-pressed={preset === "custom"}
            variant={preset === "custom" ? "primary" : "outline"}
            onClick={() => onChange(config, "custom")}
          >
            Custom
          </Button>
        </div>
      </fieldset>

      {family.hasDensity && (
        <fieldset>
          <legend className="mb-1.5 font-medium">What grows</legend>
          <SegmentedControl
            label="What grows"
            value={config.sweep}
            options={[
              { value: "size", label: "Vertices" },
              { value: "density", label: "Density" },
            ]}
            onChange={(sweep) => update({ sweep })}
          />
        </fieldset>
      )}

      <details open={preset === "custom"}>
        <summary className="font-medium">
          Sizes and trials
          <span className="ml-1 font-normal text-muted">
            {isDensity
              ? `(${sizes.length} densities)`
              : `(${sizes.length} ${sizes.length === 1 ? "size" : "sizes"}, ${config.trials} trials)`}
          </span>
        </summary>
        <div className="mt-2 grid grid-cols-2 gap-3">
          {isDensity ? (
            number(family.sizeName, config.max, family.size, (max) => update({ max }))
          ) : (
            <>
              {number(`${family.sizeName}, from`, config.min, family.size, (min) =>
                update({ min }),
              )}
              {number("to", config.max, family.size, (max) => update({ max }))}
              <label className="block space-y-1">
                <span className="block text-xs text-muted">Growth</span>
                <select
                  value={config.growth}
                  onChange={(e) =>
                    update(
                      e.target.value === "log"
                        ? { growth: "log", increment: 2 }
                        : {
                            growth: "linear",
                            increment: Math.max(1, Math.round((config.max - config.min) / 5)),
                          },
                    )
                  }
                  className={SELECT}
                >
                  <option value="linear">Linear, add</option>
                  <option value="log">Logarithmic, multiply by</option>
                </select>
              </label>
              {number(
                config.growth === "linear" ? "Increment" : "Factor",
                config.increment,
                config.growth === "linear" ? { min: 1, max: family.size.max } : { min: 2, max: 10 },
                (increment) => update({ increment }),
              )}
            </>
          )}
          {number("Trials", config.trials, LIMITS.trials, (trials) => update({ trials }))}
          {number("Warm-up runs", config.warmups, LIMITS.warmups, (warmups) => update({ warmups }))}
          {number("Seed", config.seed, { min: 0, max: 999_999 }, (seed) => update({ seed }))}
          {number("Time limit (s)", config.timeout, LIMITS.timeout, (timeout) =>
            update({ timeout }),
          )}
          {family.hasDensity && !isDensity && (
            <label className="col-span-2 block space-y-1">
              <span className="block text-xs text-muted">Density</span>
              <select
                value={config.density}
                onChange={(e) => update({ density: Number(e.target.value) })}
                className={SELECT}
              >
                {[
                  [0, "As few edges as possible"],
                  [0.05, "Sparse, 5% of all edges"],
                  [0.2, "20% of all edges"],
                  [0.5, "Dense, 50% of all edges"],
                  [1, "Complete, all edges"],
                ].map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
        <p className="mt-2 text-xs leading-relaxed text-muted">
          The time limit applies to one timed batch. An algorithm that exceeds it is left out at
          larger sizes.
        </p>
      </details>
      {family.note && <p className="text-xs leading-relaxed text-muted">{family.note}</p>}
    </div>
  );
}
