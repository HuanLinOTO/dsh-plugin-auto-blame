import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
/**
 * AutoBlameSection — the `dsh-auto-blame` settings page: a master toggle.
 *
 * Registered as a `settings.section` slot entry. One row: the `enabled`
 * switch and its description. Styled with inline rules, mirroring
 * dsh-anti-ads's section — every colour is inherited or a neutral alpha so
 * the page follows the host's light and dark themes without knowing which
 * one is on.
 *
 * The toggle writes through the `/auto-blame` RPC channel
 * (`auto-blame/settings.set`), which the host persists through the settings
 * seam to `$DSH_HOME/settings.yaml`. The host's `agent/turn-stopping`
 * listener reads the same flag on the next turn and skips the LLM call
 * entirely when false — no token cost, no projection event, no bubbles.
 * This is a true host-side gate, not a client-side hide.
 *
 * @module @huanlin/dsh-plugin-auto-blame/client/AutoBlameSection
 */
import { useEffect, useState } from 'react';
const sectionStyle = {
    display: 'flex',
    flexDirection: 'column',
};
const rowStyle = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 24,
    padding: '14px 0',
    borderTop: '1px solid rgba(128, 128, 128, 0.22)',
};
const labelStyle = { fontSize: 15, lineHeight: 1.4 };
const blurbStyle = { fontSize: 13, lineHeight: 1.5, opacity: 0.55, marginTop: 2 };
const noteStyle = {
    marginTop: 14,
    padding: '10px 12px',
    borderRadius: 8,
    background: 'rgba(128, 128, 128, 0.12)',
    fontSize: 13,
    lineHeight: 1.6,
    opacity: 0.8,
};
const loadingStyle = { fontSize: 13, opacity: 0.55, padding: '14px 0' };
const errorStyle = {
    fontSize: 13,
    opacity: 0.7,
    padding: '10px 12px',
    borderRadius: 8,
    background: 'rgba(192, 64, 64, 0.12)',
    marginBottom: 8,
};
/** A pill switch, same shape as dsh-anti-ads's section uses. */
function Toggle({ on, label, onToggle, disabled }) {
    return (_jsx("button", { type: "button", role: "switch", "aria-checked": on, "aria-label": label, onClick: onToggle, disabled: disabled, style: {
            flex: '0 0 auto',
            position: 'relative',
            width: 44,
            height: 26,
            padding: 0,
            border: 0,
            borderRadius: 13,
            background: on ? '#2f6fed' : 'rgba(128, 128, 128, 0.35)',
            transition: 'background 160ms ease',
            cursor: disabled ? 'not-allowed' : 'pointer',
            opacity: disabled ? 0.5 : 1,
        }, children: _jsx("span", { "aria-hidden": "true", style: {
                position: 'absolute',
                top: 3,
                left: on ? 21 : 3,
                width: 20,
                height: 20,
                borderRadius: '50%',
                background: '#fff',
                boxShadow: '0 1px 3px rgba(0, 0, 0, 0.3)',
                transition: 'left 160ms ease',
            } }) }));
}
/**
 * Render the auto-blame settings page.
 *
 * Loads the current `enabled` value through RPC on mount; the toggle writes
 * through RPC and optimistically updates the local state. A failed load
 * falls back to `true` (a freshly installed plugin runs) and surfaces the
 * error so the user knows the host round-trip failed.
 * @param props - settings.section runtime share + locale + inject.
 * @returns the section content column.
 */
export function AutoBlameSection({ rpc, t }) {
    const [enabled, setEnabled] = useState(undefined);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(undefined);
    const [writing, setWriting] = useState(false);
    useEffect(() => {
        void (async () => {
            setLoading(true);
            setError(undefined);
            try {
                const result = await rpc.call('/auto-blame', 'settings.get', {});
                setEnabled(result.ok ? result.value.enabled : true);
                if (!result.ok)
                    setError(result.error.message);
            }
            catch (err) {
                // Network/transport failure: fall back to enabled=true so the page
                // still renders and the user can retry toggling.
                setEnabled(true);
                setError(err instanceof Error ? err.message : String(err));
            }
            finally {
                setLoading(false);
            }
        })();
    }, [rpc]);
    const toggle = async () => {
        if (enabled === undefined || writing)
            return;
        const next = !enabled;
        setWriting(true);
        setError(undefined);
        try {
            const result = await rpc.call('/auto-blame', 'settings.set', { enabled: next });
            if (result.ok) {
                setEnabled(result.value.enabled);
            }
            else {
                setError(result.error.message);
            }
        }
        catch (err) {
            setError(err instanceof Error ? err.message : String(err));
        }
        finally {
            setWriting(false);
        }
    };
    if (loading) {
        return (_jsx("section", { style: sectionStyle, children: _jsx("div", { style: loadingStyle, children: "\u2026" }) }));
    }
    return (_jsxs("section", { style: sectionStyle, children: [error !== undefined && _jsx("div", { style: errorStyle, children: error }), _jsxs("div", { style: rowStyle, children: [_jsxs("div", { children: [_jsx("div", { style: labelStyle, children: t('settings.enabled.label') }), _jsx("div", { style: blurbStyle, children: t('settings.enabled.description') })] }), _jsx(Toggle, { on: enabled === true, label: t('settings.enabled.label'), onToggle: () => void toggle(), disabled: writing })] }), enabled === false && (_jsx("div", { style: noteStyle, children: t('settings.disabled.note') }))] }));
}
