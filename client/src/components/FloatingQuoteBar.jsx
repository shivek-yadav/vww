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
            <div className="vww-floating-cart-info" style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                <div className="vww-floating-cart-icon" style={{ width: '38px', height: '38px', borderRadius: '10px', background: '#1e3a8a', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <ShoppingBag size={18} />
                </div>
                <div style={{ minWidth: 0 }}>
                    <strong style={{ display: 'block', fontSize: '13px', color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {cart.length} {cart.length === 1 ? 'Lot' : 'Lots'} · {cartCount} pcs
                    </strong>
                    <span style={{ fontSize: '12px', color: '#64748b', fontWeight: '600', whiteSpace: 'nowrap' }}>
                        Total: <strong style={{ color: '#1e3a8a' }}>{money(cartSubtotal, symbol)}</strong>
                    </span>
                </div>
            </div>

            <div className="vww-floating-cart-actions" style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                <Link
                    to="/cart"
                    style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#f8fafc', color: '#0f172a', fontSize: '12px', fontWeight: '700', textDecoration: 'none', whiteSpace: 'nowrap' }}
                >
                    Cart
                </Link>
                <Link
                    to="/checkout"
                    style={{ padding: '8px 14px', borderRadius: '8px', background: '#1e3a8a', color: '#ffffff', fontSize: '12px', fontWeight: '700', display: 'inline-flex', alignItems: 'center', gap: '5px', textDecoration: 'none', whiteSpace: 'nowrap' }}
                >
                    Checkout <ArrowRight size={14} />
                </Link>
            </div>
        </div>
    );
}
