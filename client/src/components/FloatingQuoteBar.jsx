import { Link } from 'react-router-dom';
import { ShoppingBag, ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { money } from '../api';

export function FloatingQuoteBar() {
    const { cart, cartCount, cartSubtotal, settings } = useApp();
    if (!cart || cart.length === 0) return null;

    const symbol = settings?.currencySymbol || '₹';

    return (
        <div className="vww-floating-cart" role="region" aria-label="Active wholesale quote summary">
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: '#1e3a8a', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <ShoppingBag size={19} />
                </div>
                <div style={{ minWidth: 0 }}>
                    <strong style={{ display: 'block', fontSize: '13.5px', color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {cart.length} {cart.length === 1 ? 'Lot' : 'Lots'} · {cartCount} Pieces
                    </strong>
                    <span style={{ fontSize: '12px', color: '#64748b', fontWeight: '600' }}>
                        Est. Total: <strong style={{ color: '#1e3a8a' }}>{money(cartSubtotal, symbol)}</strong>
                    </span>
                </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                <Link
                    to="/cart"
                    style={{ padding: '9px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#f8fafc', color: '#0f172a', fontSize: '12.5px', fontWeight: '700', textDecoration: 'none' }}
                >
                    View Cart
                </Link>
                <Link
                    to="/checkout"
                    style={{ padding: '9px 16px', borderRadius: '8px', background: '#1e3a8a', color: '#ffffff', fontSize: '12.5px', fontWeight: '700', display: 'inline-flex', alignItems: 'center', gap: '6px', textDecoration: 'none' }}
                >
                    Checkout <ArrowRight size={14} />
                </Link>
            </div>
        </div>
    );
}
