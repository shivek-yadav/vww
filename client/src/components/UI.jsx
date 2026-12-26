import { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Leaf, Star, Plus, Flame, Award, Check, RotateCw } from 'lucide-react';
import { api, money, photoFallback } from '../api';
import { useApp } from '../context/AppContext';
import toast from 'react-hot-toast';
import { getCachedFetch, setCachedFetch, dedupeFetch } from '../utils/fetchCache';

export function useFetch(url, initial = []) {
    const cachedInit = url ? getCachedFetch(url) : null;
    const [data, setData] = useState(() => cachedInit ?? initial);
    const [loading, setLoading] = useState(Boolean(url && !cachedInit));
    const [error, setError] = useState('');
    const [refresh, setRefresh] = useState(0);
    const hasLoadedRef = useRef(Boolean(cachedInit));

    useEffect(() => {
        if (!url) {
            setLoading(false);
            return;
        }
        const forceBypass = refresh > 0;
        if (!forceBypass) {
            const cached = getCachedFetch(url);
            if (cached !== null) {
                hasLoadedRef.current = true;
                setData(cached);
                setLoading(false);
                setError('');
                return;
            }
        }
        let live = true;
        // Never blank existing data with a loading spinner during background refreshes
        if (!hasLoadedRef.current) {
            setLoading(true);
        }
        dedupeFetch(url, () => api.get(url)).then(r => {
            if (live) {
                const payload = r.data.data;
                hasLoadedRef.current = true;
                setCachedFetch(url, payload);
                setData(payload);
                setError('');
            }
        }).catch(e => {
            if (live)
                setError(e.message);
        }).finally(() => {
            if (live)
                setLoading(false);
        });
        return () => { live = false; };
    }, [url, refresh]);

    return { data, loading, error, reload: () => setRefresh(n => n + 1), setData };
}
export function SectionTitle({ eyebrow, title, description, center = false }) { return <div className={`section-heading ${center ? 'center' : ''}`}><div className="eyebrow"><span className="eyebrow-rule"/>{eyebrow}</div><h2>{title}</h2>{description && <p>{description}</p>}</div>; }
export function PageHero({ eyebrow, title, description, image }) {
    return (
        <section
            className="page-hero"
            style={{
                backgroundImage: `linear-gradient(110deg, rgba(7, 16, 36, 0.95) 0%, rgba(15, 31, 68, 0.9) 55%, rgba(15, 23, 42, 0.88) 100%), url("${image || '/vww/branding/Vijay Woollen Works Apparel Solutions.png'}")`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                borderBottom: '1px solid rgba(148, 163, 184, 0.2)'
            }}
        >
            <div className="container">
                <div className="eyebrow light"><span className="eyebrow-rule" />{eyebrow}</div>
                <h1 style={{ color: '#ffffff', textShadow: '0 2px 14px rgba(0,0,0,0.45)' }}>{title}</h1>
                {description && <p style={{ color: '#e2e8f0', textShadow: '0 1px 8px rgba(0,0,0,0.35)' }}>{description}</p>}
                <div className="hero-breadcrumb"><Link to="/">Home</Link><span>/</span><span>{title}</span></div>
            </div>
        </section>
    );
}
export function Loading({ label = 'Loading Vijay Woollen Work catalog...' }) { return <div className="loading-state"><span className="spinner"/>{label}</div>; }
export function ErrorState({ message, onRetry }) {
    return (
        <div className="empty-state" role="alert">
            <h3>We couldn&apos;t load this just yet.</h3>
            <p>{message || 'Please check your internet connection or try again.'}</p>
            {typeof onRetry === 'function' && (
                <button
                    type="button"
                    onClick={onRetry}
                    style={{
                        marginTop: '14px',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        background: '#1e3a8a',
                        color: '#ffffff',
                        border: 'none',
                        borderRadius: '8px',
                        padding: '10px 18px',
                        fontSize: '13.5px',
                        fontWeight: '700',
                        cursor: 'pointer'
                    }}
                >
                    <RotateCw size={15} /> Try Again
                </button>
            )}
        </div>
    );
}
export function Empty({ title = 'Nothing here yet', text = 'Come back soon for updated knitwear & uniform lines.' }) { return <div className="empty-state"><h3>{title}</h3><p>{text}</p></div>; }
export function Status({ value }) { return <span className={`status status-${value}`}>{String(value || 'pending').replaceAll('_', ' ')}</span>; }
export function FoodCard({ item }) {
    const { addCart, settings, cart } = useApp();
    const inCartItem = cart?.find(x => x.id === item._id);
    const inCartQty = inCartItem?.quantity || 0;

    return (
        <article className={`food-card ${!item.available ? 'is-sold-out' : ''}`}>
            <div className="food-image-wrap">
                <img loading="lazy" src={item.image || photoFallback} alt={item.name} />
                <div className="food-tags">
                    <span className="food-tag veg"><Award size={12} /> Factory Direct</span>
                    {item.popular && <span className="food-tag best">Bestseller</span>}
                    {item.featured && <span className="food-tag chef"><Award size={12} /> Top Line</span>}
                </div>
                {!item.available && (
                    <div className="sold-out-overlay">
                        <span>Out of Stock</span>
                    </div>
                )}
            </div>
            <div className="food-body">
                <div className="food-overline">
                    {item.category?.name || 'School & Winter Uniform'}
                    {item.prepMinutes ? ` · MOQ ${item.prepMinutes} pcs` : ''}
                </div>
                <h3>{item.name}</h3>
                <p>{item.description}</p>
                <div className="food-bottom">
                    <strong className="food-price">{money(item.price, settings?.currencySymbol || '₹')}</strong>
                    <button
                        className={`icon-add ${inCartQty > 0 ? 'in-cart' : ''}`}
                        type="button"
                        disabled={!item.available}
                        onClick={() => {
                            addCart(item);
                            toast.success(`${item.name} added to cart!`);
                        }}
                        title={item.available ? 'Add to cart' : 'Currently unavailable'}
                    >
                        {item.available ? (
                            inCartQty > 0 ? (
                                <><Check size={16} /><span>In Cart ({inCartQty})</span></>
                            ) : (
                                <><Plus size={17} /><span>Add</span></>
                            )
                        ) : (
                            <span>Sold out</span>
                        )}
                    </button>
                </div>
            </div>
        </article>
    );
}
export function GoldButton({ children, to, className = '', ...props }) { return to ? <Link className={`btn btn-gold ${className}`} to={to}>{children}<ArrowUpRight size={17}/></Link> : <button className={`btn btn-gold ${className}`} {...props}>{children}</button>; }
export function OutlineButton({ children, to, className = '', ...props }) { return to ? <Link className={`btn btn-outline ${className}`} to={to}>{children}<ArrowRight size={17}/></Link> : <button className={`btn btn-outline ${className}`} {...props}>{children}</button>; }
export function Stars({ count = 5 }) { return <span className="stars">{Array.from({ length: count }, (_, i) => <Star size={15} fill="currentColor" key={i}/>)}</span>; }
