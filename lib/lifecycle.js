/**
 * Compaction policy application for temporary skills.
 *
 * @module dsh-find-skill/lifecycle
 */
/**
 * Apply a compaction policy for one session's temporary skills.
 * @param policy - configured policy (keep | dispose | ask).
 * @param owner - the session id owning the skills.
 * @param disposeOwned - session-scoped disposal function.
 * @param ask - user question used only by the 'ask' policy; must fail closed.
 * @returns a promise settling when the policy was applied.
 */
export async function applyCompactPolicy(policy, owner, disposeOwned, ask) {
    if (policy === 'dispose') {
        await disposeOwned(owner);
        return;
    }
    if (policy === 'ask') {
        // Fail closed: any ask error keeps the skills.
        try {
            if (await ask())
                await disposeOwned(owner);
        }
        catch {
            // keep
        }
    }
}
