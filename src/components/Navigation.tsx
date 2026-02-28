import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'

export default function Navigation() {
    const pathname = usePathname()
    const { user, logout } = useAuth()

    if (!user) return null

    const navItems = [
        { label: 'Calendar', path: '/' },
        { label: 'Subjects', path: '/subjects' },
    ]

    if (user.role === 'ADMIN') {
        navItems.push({ label: 'Admin', path: '/admin' })
    }

    return (
        <nav style={{
            position: 'fixed',
            bottom: 0,
            left: 0,
            right: 0,
            background: 'var(--bg-glass)',
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
            borderTop: '1px solid var(--border-color)',
            display: 'flex',
            justifyContent: 'space-around',
            padding: '1rem',
            zIndex: 1000
        }}>
            {navItems.map(item => {
                const isActive = pathname === item.path
                return (
                    <Link
                        key={item.path}
                        href={item.path}
                        style={{
                            color: isActive ? 'var(--primary)' : 'var(--text-secondary)',
                            fontWeight: isActive ? 600 : 400,
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            gap: '4px',
                            fontSize: '0.9rem',
                            transition: 'var(--transition)'
                        }}
                    >
                        {item.label}
                    </Link>
                )
            })}
        </nav>
    )
}
