import { NavLink, useNavigate, Outlet } from 'react-router-dom';
import { Package, ClipboardList, UserRound, LogOut, Building2, Factory } from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import { PageHero } from '../../../components/UI';

export function AccountLayout() {
    const { user, logout } = useApp();
    const navigate = useNavigate();

    return (
        <>
            <PageHero 
                eyebrow="VIJAY WOOLLEN WORK CLIENT PORTAL" 
                title="Client Account & Orders" 
                description="Manage your institution profile, track wholesale uniform production, and monitor sample requests."
            />
            <section className="section account-section" style={{ background: '#f8fafc', padding: 'clamp(20px, 4vw, 40px) 0 80px' }}>
                <div className="container account-layout">
                    <aside className="account-sidebar">
                        <div className="account-user-header">
                            <div 
                                className="account-user-icon"
                                style={{
                                    background: 'linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%)',
                                    color: '#ffffff',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontWeight: '800',
                                    boxShadow: '0 4px 14px rgba(30, 58, 138, 0.25)',
                                    border: '3px solid #ffffff'
                                }}
                                title={user.name}
                            >
                                {user.name ? user.name.trim().charAt(0).toUpperCase() : 'U'}
                            </div>
                            <div className="account-user-meta">
                                <h3 style={{ fontSize: '17px', fontWeight: '800', color: '#0f172a', margin: '0 0 2px' }}>
                                    {user.name}
                                </h3>
                                {user.orgName && (
                                    <span style={{ fontSize: '12px', color: '#1e3a8a', fontWeight: '700', display: 'block', marginBottom: '2px' }}>
                                        {user.orgName}
                                    </span>
                                )}
                                <p style={{ fontSize: '12.5px', color: '#64748b', margin: 0 }}>{user.email}</p>
                            </div>
                        </div>

                        <nav className="account-nav">
                            <NavLink end to="/account">
                                <UserRound size={16} /> Profile
                            </NavLink>
                            <NavLink to="/account/orders">
                                <Package size={16} /> Wholesale Orders
                            </NavLink>
                            <NavLink to="/account/sample-requests">
                                <ClipboardList size={16} /> Sample Requests
                            </NavLink>
                            <button 
                                type="button"
                                onClick={async () => { await logout(); navigate('/'); }}
                                style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#ef4444', fontWeight: '600' }}
                            >
                                <LogOut size={16} /> Sign Out
                            </button>
                        </nav>
                    </aside>
                    <div className="account-main">
                        <Outlet />
                    </div>
                </div>
            </section>
        </>
    );
}
