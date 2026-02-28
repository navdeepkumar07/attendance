'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/context/AuthContext'
import { useRouter } from 'next/navigation'
import Navigation from '@/components/Navigation'
import Header from '@/components/Header'
import ProgressBar from '@/components/ProgressBar'

export default function SubjectsPage() {
    const { user, loading } = useAuth()
    const router = useRouter()
    const [stats, setStats] = useState<any>(null)

    const [allSubjects, setAllSubjects] = useState<any[]>([])

    useEffect(() => {
        if (!loading && !user) router.push('/login')
    }, [user, loading, router])

    useEffect(() => {
        if (user) {
            fetchStats()
        }
    }, [user])

    const fetchStats = async () => {
        const [statsRes, subsRes] = await Promise.all([
            fetch('/api/attendance'),
            fetch('/api/subjects')
        ])

        if (statsRes.ok) setStats((await statsRes.json()).subjects)
        if (subsRes.ok) setAllSubjects(await subsRes.json())
    }

    if (loading || !user) return <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Loading...</div>

    return (
        <div style={{ paddingBottom: '80px', minHeight: '100vh' }}>
            <Header title="Subject Analytics" description="View detailed attendance statistics for each subject." />

            <main style={{ padding: '1.5rem' }}>
                {stats && stats.length === 0 ? (
                    <div className="glass-panel" style={{ padding: '2rem', textAlign: 'center' }}>
                        <p className="text-muted">No subjects enrolled yet.</p>
                    </div>
                ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                        {stats?.map((subStat: any) => {
                            const { subject, conducted, attended, percentage, unitsTo75 } = subStat
                            const isSafe = percentage >= 75

                            return (
                                <div key={subject.id} className="glass-panel fade-in" style={{ padding: '1.5rem' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                                        <div>
                                            <h3 style={{ fontWeight: 600, fontSize: '1.1rem', marginBottom: '4px' }}>{subject.name}</h3>
                                            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{subject.code}</p>
                                        </div>
                                        <div style={{ textAlign: 'right' }}>
                                            <span style={{ fontWeight: 700, color: isSafe ? 'var(--success)' : 'var(--danger)', fontSize: '1.5rem' }}>
                                                {percentage.toFixed(1)}%
                                            </span>
                                        </div>
                                    </div>

                                    <ProgressBar progress={percentage} color={isSafe ? 'var(--success)' : 'var(--danger)'} height="8px" />

                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '1rem', fontSize: '0.85rem' }}>
                                        <div style={{ display: 'flex', flexDirection: 'column' }}>
                                            <span className="text-muted">Conducted</span>
                                            <span style={{ fontWeight: 600, marginTop: '4px' }}>{conducted} units</span>
                                        </div>
                                        <div style={{ display: 'flex', flexDirection: 'column' }}>
                                            <span className="text-muted">Attended</span>
                                            <span style={{ fontWeight: 600, marginTop: '4px' }}>{attended} units</span>
                                        </div>
                                    </div>

                                    {!isSafe && unitsTo75 > 0 && (
                                        <div style={{ marginTop: '1.5rem', padding: '1rem', background: 'rgba(239, 71, 111, 0.1)', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                            <span style={{ fontSize: '1.25rem' }}>⚠️</span>
                                            <p style={{ fontSize: '0.85rem', color: 'var(--danger)', margin: 0, fontWeight: 500 }}>
                                                You need to attend <strong>{unitsTo75}</strong> more consecutive units to reach the 75% threshold.
                                            </p>
                                        </div>
                                    )}
                                    {isSafe && conducted > 0 && (
                                        <div style={{ marginTop: '1.5rem', padding: '1rem', background: 'rgba(6, 214, 160, 0.1)', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                            <span style={{ fontSize: '1.25rem' }}>✅</span>
                                            <p style={{ fontSize: '0.85rem', color: 'var(--success)', margin: 0, fontWeight: 500 }}>
                                                You have healthy attendance in this subject. Keep it up!
                                            </p>
                                        </div>
                                    )}
                                </div>
                            )
                        })}
                    </div>
                )}

                {/* All Offered Subjects Panel */}
                <div style={{ marginTop: '2.5rem' }}>
                    <h2 style={{ fontSize: '1.25rem', marginBottom: '1rem', fontWeight: 600 }}>All Subjects Offered</h2>
                    {allSubjects.length === 0 ? (
                        <div className="glass-panel" style={{ padding: '1.5rem', textAlign: 'center' }}>
                            <p className="text-muted">No subjects added by admin.</p>
                        </div>
                    ) : (
                        <div className="glass-panel" style={{ padding: '1rem' }}>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: '0.75rem' }}>
                                {allSubjects.map(sub => (
                                    <div key={sub.id} style={{ padding: '0.75rem', background: 'rgba(255,255,255,0.03)', borderRadius: '6px', textAlign: 'center' }}>
                                        <div style={{ fontSize: '0.85rem', fontWeight: 600 }}>{sub.name}</div>
                                        <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', marginTop: '4px' }}>{sub.code}</div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </main>

            <Navigation />
        </div>
    )
}
