/**
 * Runs a per-item async action across a selection and reports each outcome.
 *
 * Courses and batches have no bulk API, so a bulk action is N requests. The
 * backend rejects deletes with a 409 when dependent records exist, which means
 * partial success is the normal case rather than an edge case — every result is
 * therefore captured individually instead of failing the whole run.
 *
 * Requests are run in small waves so a large selection cannot flood the API.
 */

/** A dependent record that is blocking the action on its parent. */
export interface BulkBlocker {
  label: string;
  /** Short qualifier shown beside the label, e.g. a status. */
  meta?: string;
}

export interface BulkItemOutcome {
  id: number;
  label: string;
  ok: boolean;
  error?: string;
  /**
   * Named dependents behind a failure. The API reports only counts ("1
   * batch(es)"), so the caller attaches the actual records it already holds to
   * make the blocker actionable.
   */
  blockers?: BulkBlocker[];
  blockersLabel?: string;
}

export interface BulkTarget {
  id: number;
  label: string;
}

export async function runBulk(
  targets: BulkTarget[],
  action: (id: number) => Promise<unknown>,
  concurrency = 4
): Promise<BulkItemOutcome[]> {
  const outcomes: BulkItemOutcome[] = [];

  for (let i = 0; i < targets.length; i += concurrency) {
    const wave = targets.slice(i, i + concurrency);
    const settled = await Promise.all(
      wave.map(async (target): Promise<BulkItemOutcome> => {
        try {
          await action(target.id);
          return { id: target.id, label: target.label, ok: true };
        } catch (err: unknown) {
          return {
            id: target.id,
            label: target.label,
            ok: false,
            error:
              err instanceof Error
                ? err.message
                : "An unexpected error occurred.",
          };
        }
      })
    );
    outcomes.push(...settled);
  }

  return outcomes;
}
