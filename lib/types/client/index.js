/**
 * dsh-auto-blame — browser half.
 *
 * Two registrations:
 *   - `conversation.composer.dock` list slot (id `dsh-auto-blame`, order 60) —
 *     renders three click-to-send cynical follow-up bubbles. The host
 *     generates them from the last three surface messages via an LLM call on
 *     `agent/turn-stopping` (gated by the `enabled` settings flag); the
 *     `autoBlame` projection cell carries them to the client through the
 *     standard-kit `useProjection` seat. When the host `enabled` flag is
 *     false, no LLM call runs, the projection stays null, and this component
 *     renders nothing — the gate is host-side, not client-side.
 *   - `settings.section` list slot (id `dsh-auto-blame`, order 70) — the
 *     master `enabled` toggle. Reads/writes through the `/auto-blame` RPC
 *     channel, which the host persists to `$DSH_HOME/settings.yaml`.
 *
 * A click feeds the suggestion text to the input machine — the same path the
 * InputBar uses: `inputActions.setDraft(text)` then `inputActions.submit()`.
 *
 * @module @huanlin/dsh-plugin-auto-blame/client
 */
import { SuggestionBubbles } from "./SuggestionBubbles.js";
import { AutoBlameSection } from "./AutoBlameSection.js";
import { en, NS, zh } from "./locales.js";
import { dicts } from "./dictionaries.js";
/** Required services: slots + locale + connection (for the settings RPC). */
export const inject = ['slots', 'locale', 'connection'];
/**
 * Client plugin body: register the suggestion bubbles in the composer dock
 * and the master toggle in the settings dialog.
 * @param ctx - client root context.
 */
export function apply(ctx) {
    ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'dsh-auto-blame: dictionaries');
    // Opt-in third-language overrides through @huanlin/dsh-plugin-better-locale.
    // Activation-order-safe: ctx.get('betterLocale') is a non-reactive read, so
    // if better-locale activates after us, the initial read returns undefined.
    // We subscribe to ctx.locale — better-locale bumps its revision on activation
    // (persisted override) and on every override switch — and re-check on each bump.
    ctx.effect(() => {
        let dispose;
        const sync = () => {
            dispose?.();
            dispose = undefined;
            const store = ctx.get('betterLocale');
            if (store !== undefined) {
                dispose = store.register(NS, dicts);
            }
        };
        sync();
        const unsubscribe = ctx.locale.subscribe(sync);
        return () => {
            unsubscribe();
            dispose?.();
        };
    }, 'dsh-auto-blame: better-locale override dicts');
    // `ctx.connection` is typed as HostConnectionHandle (host-side merge) when
    // the host connection package is also in the type graph; in a real client
    // build only the client merge is present and the cast is a no-op.
    const connection = ctx.connection;
    // The dock is the band under the composer card; the bubbles render there
    // and stick with the composer across chat scrolling. The dock is session-
    // scoped, so hero mode (no session) naturally hides it.
    ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register({
        name: 'conversation.composer.dock',
        id: 'dsh-auto-blame',
        order: 60,
        locale: NS,
    }, SuggestionBubbles));
    // The settings page: one row with the `enabled` master switch. Reads/
    // writes through the `/auto-blame` RPC channel; the host persists to
    // settings.yaml and gates the turn-stopping LLM call on the same flag.
    const settingsInjected = () => ({
        rpc: connection.rpc,
    });
    ctx.slots.inject('settings.section', () => ctx.slots.register({
        name: 'settings.section',
        id: 'dsh-auto-blame',
        order: 70,
        label: () => ctx.locale.bind(NS)('settings.nav'),
        locale: NS,
        inject: settingsInjected,
    }, AutoBlameSection));
}
