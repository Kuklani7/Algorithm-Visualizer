/**
 * Counts requests in the memory of one server instance. That slows down a single person, but
 * it is no hard limit on costs: several instances do not know of each other. The spending
 * limit of the API account is the reliable one.
 */
export class RequestLimiter {
  readonly #times = new Map<string, number[]>();
  #day = "";
  #today = 0;

  constructor(
    private readonly options: {
      readonly perWindow: number;
      readonly windowMs: number;
      readonly perDay: number;
    },
    private readonly now: () => number = Date.now,
  ) {}

  /** Seconds to wait, or 0 when the request may go ahead. It is counted in that case. */
  take(who: string): number {
    const now = this.now();
    const day = new Date(now).toISOString().slice(0, 10);
    if (day !== this.#day) {
      this.#day = day;
      this.#today = 0;
    }
    if (this.#today >= this.options.perDay)
      return Math.ceil((Date.parse(`${day}T00:00:00Z`) + 86_400_000 - now) / 1000);
    const start = now - this.options.windowMs;
    for (const [key, times] of this.#times) {
      const recent = times.filter((t) => t > start);
      if (recent.length === 0) this.#times.delete(key);
      else this.#times.set(key, recent);
    }
    const own = this.#times.get(who) ?? [];
    if (own.length >= this.options.perWindow)
      return Math.ceil(((own[0] ?? now) + this.options.windowMs - now) / 1000);
    this.#times.set(who, [...own, now]);
    this.#today++;
    return 0;
  }
}
