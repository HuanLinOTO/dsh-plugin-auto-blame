/**
 * The `autoBlame` projection unit: folds `auto-blame/generating` and
 * `auto-blame/suggestions` session events into the latest state.
 * `generating: true` while the LLM call is in-flight; `generating: false`
 * with the suggestions array once results land. `null` before the first
 * generation and cleared on `turn/start`.
 *
 * @module @huanlin/dsh-plugin-auto-blame/projection
 */
/**
 * Minimal schema: the registry calls `stateSchema.parse(value)` to validate
 * persisted state before it seeds a fold, and `wire.viewSchema.parse(value)`
 * for the value before it leaves the host. Our `view` is the identity
 * (state IS the wire value), and the host-side `apply` already guarantees
 * the shape, so a pass-through validator is sufficient. Avoids pulling in
 * zod as a runtime dependency for a bundle-style plugin.
 */
const autoBlameSchema = {
    parse(value) {
        return value;
    },
}; // ProjectionDefinition's schemas are `ZodType`; `{ parse }` satisfies them at runtime.
/**
 * Pure fold: previous state + one committed event → next state. Returns the
 * same state reference for events that are not ours (an unchanged reference
 * produces zero downstream work per the projection contract). Exported for
 * direct unit testing.
 * @param state - the current projection state.
 * @param event - the next committed session event.
 * @returns the next state (same reference when the event is not ours).
 */
export function foldAutoBlame(state, event) {
    if (event.type === 'auto-blame/generating') {
        const payload = event.data;
        return { turn: payload.turn, generating: true, suggestions: [] };
    }
    if (event.type === 'auto-blame/suggestions') {
        const payload = event.data;
        return { turn: payload.turn, generating: false, suggestions: payload.suggestions };
    }
    if (event.type === 'turn/start')
        return null;
    return state;
}
/**
 * Register the `autoBlame` projection unit on the session-projection registry,
 * if the registry is composed. Headless assemblies without the seam stay
 * unaffected. `stateVersion: 3` — the state now carries a `generating` flag.
 * @param ctx - the host context that may carry `ctx.sessionProjections`.
 */
export function registerAutoBlameProjection(ctx) {
    ctx.inject(['sessionProjections'], (projectionCtx) => {
        projectionCtx.sessionProjections.register({
            key: 'autoBlame',
            stateSchema: autoBlameSchema,
            init: () => null,
            apply: foldAutoBlame,
            wire: { viewSchema: autoBlameSchema, view: (state) => state },
            stateVersion: 3,
        });
    });
}
