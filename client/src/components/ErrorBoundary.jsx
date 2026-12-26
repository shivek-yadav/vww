import { Component } from 'react';
import { AlertTriangle, RotateCw, Home } from 'lucide-react';

/**
 * React Error Boundary: catches unexpected UI runtime crashes anywhere in the route tree
 * and renders a safe recovery panel instead of a blank screen.
 */
export class ErrorBoundary extends Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, error: null };
    }

    static getDerivedStateFromError(error) {
        return { hasError: true, error };
    }

    componentDidCatch(error, info) {
        console.error('[UI ErrorBoundary caught crash]:', error, info?.componentStack);
    }

    handleReset = () => {
        this.setState({ hasError: false, error: null });
    };

    render() {
        if (this.state.hasError) {
            return (
                <div
                    role="alert"
                    style={{
                        minHeight: '60vh',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '32px 20px',
                        background: '#f8fafc'
                    }}
                >
                    <div
                        style={{
                            maxWidth: '520px',
                            width: '100%',
                            background: '#ffffff',
                            border: '1.5px solid #fecaca',
                            borderRadius: '16px',
                            padding: '28px',
                            boxShadow: '0 12px 32px rgba(15,23,42,0.08)',
                            textAlign: 'center'
                        }}
                    >
                        <div
                            style={{
                                width: '56px',
                                height: '56px',
                                borderRadius: '50%',
                                background: '#fee2e2',
                                color: '#dc2626',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                marginBottom: '14px'
                            }}
                        >
                            <AlertTriangle size={28} />
                        </div>
                        <h2 style={{ margin: '0 0 8px', fontSize: '21px', fontWeight: '800', color: '#0f172a' }}>
                            Something went wrong on this screen
                        </h2>
                        <p style={{ margin: '0 0 18px', fontSize: '13.5px', color: '#475569', lineHeight: 1.55 }}>
                            An unexpected error occurred while rendering this section. Your cart and saved session are safe.
                        </p>
                        {this.state.error?.message && (
                            <div
                                style={{
                                    background: '#f8fafc',
                                    border: '1px solid #e2e8f0',
                                    borderRadius: '8px',
                                    padding: '8px 12px',
                                    fontSize: '12px',
                                    color: '#991b1b',
                                    fontFamily: 'monospace',
                                    marginBottom: '18px',
                                    wordBreak: 'break-word'
                                }}
                            >
                                {this.state.error.message}
                            </div>
                        )}
                        <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', flexWrap: 'wrap' }}>
                            <button
                                type="button"
                                onClick={this.handleReset}
                                style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    background: '#1e3a8a',
                                    color: '#ffffff',
                                    border: 'none',
                                    borderRadius: '8px',
                                    padding: '10px 18px',
                                    fontSize: '13px',
                                    fontWeight: '700',
                                    cursor: 'pointer'
                                }}
                            >
                                <RotateCw size={15} /> Try Again
                            </button>
                            <button
                                type="button"
                                onClick={() => window.location.assign('/')}
                                style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    background: '#f1f5f9',
                                    color: '#0f172a',
                                    border: '1px solid #cbd5e1',
                                    borderRadius: '8px',
                                    padding: '10px 18px',
                                    fontSize: '13px',
                                    fontWeight: '700',
                                    cursor: 'pointer'
                                }}
                            >
                                <Home size={15} /> Return Home
                            </button>
                        </div>
                    </div>
                </div>
            );
        }

        return this.props.children;
    }
}
