import { CloudUpload, Loader2, Check, AlertTriangle, RotateCw, X } from 'lucide-react';
import { flushPendingWrites, retryDeadLetters, dismissDeadLetters, useSyncQueue } from '../utils/syncQueue';

export function SyncStatusPill() {
    const { pendingCount, pendingLabels, deadLetterCount, secondsLeft, flushing } = useSyncQueue();

    if (pendingCount === 0 && deadLetterCount === 0 && !flushing) return null;

    if (pendingCount === 0 && !flushing && deadLetterCount > 0) {
        return (
            <div
                role="alert"
                style={{
                    position: 'fixed',
                    bottom: '16px',
                    left: '16px',
                    zIndex: 950,
                    background: '#7f1d1d',
                    color: '#ffffff',
                    border: '1px solid rgba(254, 202, 202, 0.45)',
                    borderRadius: '12px',
                    padding: '10px 14px',
                    boxShadow: '0 12px 30px rgba(15, 23, 42, 0.35)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    maxWidth: 'min(440px, calc(100vw - 32px))',
                    fontSize: '12.5px'
                }}
            >
                <AlertTriangle size={16} color="#fecaca" style={{ flexShrink: 0 }} />
                <div style={{ minWidth: 0, flex: 1 }}>
                    <strong style={{ display: 'block', fontSize: '12.5px' }}>
                        {deadLetterCount} change(s) failed to sync
                    </strong>
                    <small style={{ color: '#fecaca', fontSize: '11px', display: 'block' }}>
                        Saved in offline retry queue
                    </small>
                </div>
                <button
                    type="button"
                    onClick={() => retryDeadLetters()}
                    style={{
                        background: '#ffffff',
                        color: '#7f1d1d',
                        border: 'none',
                        borderRadius: '7px',
                        padding: '6px 10px',
                        fontSize: '11.5px',
                        fontWeight: '700',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px'
                    }}
                >
                    <RotateCw size={12} /> Retry
                </button>
                <button
                    type="button"
                    onClick={() => dismissDeadLetters()}
                    aria-label="Dismiss failed sync notice"
                    style={{ background: 'none', border: 'none', color: '#fecaca', padding: '4px', cursor: 'pointer' }}
                >
                    <X size={14} />
                </button>
            </div>
        );
    }

    return (
        <div
            role="status"
            aria-live="polite"
            style={{
                position: 'fixed',
                bottom: '16px',
                left: '16px',
                zIndex: 950,
                background: '#0f172a',
                color: '#ffffff',
                border: '1px solid rgba(148, 163, 184, 0.35)',
                borderRadius: '12px',
                padding: '10px 14px',
                boxShadow: '0 12px 30px rgba(15, 23, 42, 0.35)',
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                maxWidth: 'min(420px, calc(100vw - 32px))',
                fontSize: '12.5px'
            }}
        >
            {flushing ? (
                <Loader2 size={16} color="#38bdf8" className="animate-spin" style={{ flexShrink: 0 }} />
            ) : (
                <CloudUpload size={16} color="#fbbf24" style={{ flexShrink: 0 }} />
            )}

            <div style={{ minWidth: 0, flex: 1 }}>
                <strong style={{ display: 'block', fontSize: '12.5px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {flushing
                        ? 'Pushing saved changes to server...'
                        : `Saved locally · Syncing in ${secondsLeft}s`}
                </strong>
                {!flushing && pendingLabels.length > 0 && (
                    <small style={{ color: '#94a3b8', fontSize: '11px', display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        Queued ({pendingCount}): {pendingLabels.join(', ')}
                    </small>
                )}
            </div>

            {!flushing && pendingCount > 0 && (
                <button
                    type="button"
                    onClick={() => flushPendingWrites()}
                    style={{
                        background: '#2563eb',
                        color: '#ffffff',
                        border: 'none',
                        borderRadius: '7px',
                        padding: '6px 10px',
                        fontSize: '11.5px',
                        fontWeight: '700',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        flexShrink: 0
                    }}
                >
                    <Check size={12} /> Sync Now
                </button>
            )}
        </div>
    );
}
