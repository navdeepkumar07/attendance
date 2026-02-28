'use client'

import { useAuth } from '@/context/AuthContext'
import { usePathname } from 'next/navigation'

export default function Header({ title, description }: { title: string, description?: string }) {
    const { user, logout } = useAuth()
    const pathname = usePathname()

    if (!user || pathname === '/login' || pathname === '/signup') return null

    return (
        <header style={{ padding: '1.5rem', background: 'var(--bg-surface)', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div style={{ flex: 1 }}>
                <h1 className="heading-2" style={{ margin: 0, fontSize: '1.5rem' }}>{title}</h1>
                {description && <p className="text-muted" style={{ marginTop: '0.5rem', fontSize: '0.9rem' }}>{description}</p>}
            </div>

            <button
                onClick={logout}
                style={{
                    padding: '0.5rem 1rem',
                    background: 'rgba(239, 71, 111, 0.1)',
                    color: 'var(--danger)',
                    border: '1px solid rgba(239, 71, 111, 0.3)',
                    borderRadius: '8px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    fontSize: '0.85rem',
                    transition: 'var(--transition)',
                    marginLeft: '1rem'
                }}
            >
                Logout
            </button>
        </header>
    )
}
