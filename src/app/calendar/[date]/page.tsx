'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import Header from '@/components/Header'

export default function DayViewPage() {
    const { date } = useParams()
    const router = useRouter()
    const { user, isSimulationMode, simulatedClasses, setSimulatedClasses } = useAuth()

    // We expect date to be a YYYY-MM-DD string
    const dateStr = typeof date === 'string' ? date : Array.isArray(date) ? date[0] : ''
    const displayDate = new Date(dateStr)
    const validDate = !isNaN(displayDate.getTime())

    const [dayDetails, setDayDetails] = useState<any>(null)
    const [isLoading, setIsLoading] = useState(true)
    const [rescheduleData, setRescheduleData] = useState<{ timetableId: string, subjectName: string } | null>(null)
    const [newDate, setNewDate] = useState('')
    const [newStartTime, setNewStartTime] = useState('')
    const [newEndTime, setNewEndTime] = useState('')

    useEffect(() => {
        if (!validDate || !user) return

        const fetchDetails = async () => {
            setIsLoading(true)
            try {
                // Fetch existing logic ported from page.tsx fetchDayDetails()
                const res = await fetch(`/api/dashboard?date=${dateStr}`)
                if (res.ok) {
                    const data = await res.json()

                    if (isSimulationMode) {
                        data.classes = data.classes.map((c: any) => {
                            const sim = simulatedClasses.find(s => s.date === dateStr && s.timetableId === c.timetableId)
                            if (sim) return { ...c, status: sim.status }
                            return c
                        })
                    }

                    setDayDetails(data)
                }
            } catch (error) {
                console.error("Failed to load day details", error)
            } finally {
                setIsLoading(false)
            }
        }

        fetchDetails()
    }, [dateStr, user, isSimulationMode, simulatedClasses])

    const handleMarkAttendance = async (timetableId: string, subjectId: string, duration: number, type: string, newStatus: string) => {
        if (!validDate || !dayDetails) return

        const activeDateStr = [
            displayDate.getFullYear(),
            String(displayDate.getMonth() + 1).padStart(2, '0'),
            String(displayDate.getDate()).padStart(2, '0')
        ].join('-')

        const todayStr = [
            new Date().getFullYear(),
            String(new Date().getMonth() + 1).padStart(2, '0'),
            String(new Date().getDate()).padStart(2, '0')
        ].join('-')

        if (activeDateStr > todayStr && !isSimulationMode) {
            alert('You cannot mark attendance for future dates unless you are in Simulation Mode.')
            return
        }

        const previousClasses = [...dayDetails.classes]

        // Optimistic
        setDayDetails({
            ...dayDetails,
            classes: dayDetails.classes.map((c: any) =>
                c.timetableId === timetableId ? { ...c, status: newStatus } : c
            )
        })

        if (isSimulationMode) {
            const existingIndex = simulatedClasses.findIndex(s => s.date === activeDateStr && s.timetableId === timetableId)
            let newSimulated = [...simulatedClasses]
            if (existingIndex >= 0) {
                newSimulated[existingIndex].status = newStatus
            } else {
                newSimulated.push({ date: activeDateStr, timetableId, subjectId, duration, type, status: newStatus })
            }
            setSimulatedClasses(newSimulated)
            return
        }

        try {
            const res = await fetch('/api/attendance', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    date: activeDateStr,
                    subjectId,
                    type,
                    duration,
                    status: newStatus
                })
            })

            if (!res.ok) {
                setDayDetails({ ...dayDetails, classes: previousClasses })
            }
        } catch {
            setDayDetails({ ...dayDetails, classes: previousClasses })
        }
    }

    const handleAdminAction = async (timetableId: string, action: 'CANCEL' | 'RESCHEDULE', rescheduleOptions?: any) => {
        if (!validDate) return

        if (action === 'CANCEL') {
            const isConfirm = window.confirm(`Are you sure you want to cancel this class? This affects all users.`)
            if (!isConfirm) return
        }

        try {
            const res = await fetch('/api/admin/schedule', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    timetableId,
                    date: dateStr,
                    action,
                    ...(rescheduleOptions || {})
                })
            })

            if (res.ok) {
                setRescheduleData(null)
                // Reload page data
                window.location.reload()
            } else {
                alert('Failed to update class schedule.')
            }
        } catch {
            alert('An error occurred while updating class schedule.')
        }
    }

    const navigateDay = (offset: number) => {
        const nextDate = new Date(displayDate)
        nextDate.setDate(nextDate.getDate() + offset)
        const nextStr = [
            nextDate.getFullYear(),
            String(nextDate.getMonth() + 1).padStart(2, '0'),
            String(nextDate.getDate()).padStart(2, '0')
        ].join('-')
        router.push(`/calendar/${nextStr}`)
    }

    if (!validDate) {
        return <div style={{ padding: '2rem', textAlign: 'center' }}>Invalid Date Format</div>
    }

    return (
        <div style={{ paddingBottom: '80px', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
            <Header title="Day View" />

            <main style={{ padding: '1.5rem', flex: 1, maxWidth: '800px', margin: '0 auto', width: '100%' }}>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                    <button
                        onClick={() => router.push('/')}
                        style={{ padding: '0.6rem 1rem', background: 'var(--bg-glass)', border: '1px solid var(--border-color)', borderRadius: '8px', cursor: 'pointer', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600 }}
                    >
                        ← Back to Calendar
                    </button>

                    {isSimulationMode && (
                        <span style={{ background: 'var(--primary)', color: 'white', padding: '0.4rem 0.8rem', borderRadius: '99px', fontSize: '0.8rem', fontWeight: 600 }}>
                            🔮 Simulation Mode Active
                        </span>
                    )}
                </div>

                <div className="glass-panel" style={{ padding: '2rem' }}>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2.5rem' }}>
                        <button onClick={() => navigateDay(-1)} style={{ padding: '0.75rem', background: 'var(--bg-surface)', border: '1px solid var(--border-color)', borderRadius: '50%', cursor: 'pointer', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', width: '40px', height: '40px', transition: 'var(--transition)' }}>
                            ◀
                        </button>

                        <h2 className="heading-1" style={{ fontSize: '1.75rem', margin: 0, textAlign: 'center', flex: 1 }}>
                            {displayDate.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
                        </h2>

                        <button onClick={() => navigateDay(1)} style={{ padding: '0.75rem', background: 'var(--bg-surface)', border: '1px solid var(--border-color)', borderRadius: '50%', cursor: 'pointer', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', width: '40px', height: '40px', transition: 'var(--transition)' }}>
                            ▶
                        </button>
                    </div>

                    {isLoading ? (
                        <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading schedule...</div>
                    ) : dayDetails?.isHoliday ? (
                        <div style={{ padding: '3rem', textAlign: 'center', background: 'rgba(255, 209, 102, 0.1)', borderRadius: '12px', border: '1px solid var(--warning)' }}>
                            <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🎉</div>
                            <h3 className="heading-2" style={{ color: 'var(--warning)', marginBottom: '0.5rem' }}>{dayDetails.holiday.description}</h3>
                            <p className="text-muted">No classes scheduled for today.</p>
                        </div>
                    ) : dayDetails?.classes?.length === 0 ? (
                        <div style={{ padding: '3rem', textAlign: 'center', background: 'rgba(0,0,0,0.02)', borderRadius: '12px', border: '1px dashed var(--border-color)' }}>
                            <div style={{ fontSize: '2.5rem', marginBottom: '1rem', opacity: 0.5 }}>📅</div>
                            <h4 style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>Free Day!</h4>
                            <p className="text-muted">No classes recorded for this date.</p>
                        </div>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            {dayDetails?.classes?.map((c: any) => {
                                const displayStatus = c.status

                                return (
                                    <div key={c.timetableId} style={{ padding: '1.5rem', border: '1px solid var(--border-color)', borderRadius: '12px', background: 'var(--bg-surface)', display: 'flex', flexDirection: 'column', gap: '1rem', transition: 'transform 0.2s', boxShadow: 'var(--shadow-sm)' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                            <div>
                                                <h3 style={{ fontWeight: 700, fontSize: '1.25rem', marginBottom: '6px', color: 'var(--text-primary)' }}>{c.subject.name}</h3>
                                                <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                                                    <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                        ⏱️ {c.startTime}
                                                    </span>
                                                    <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                        ⏳ {c.duration} {c.duration === 1 ? 'hr' : 'hrs'}
                                                    </span>
                                                    <span style={{ fontSize: '0.9rem', background: 'rgba(0,0,0,0.05)', padding: '2px 8px', borderRadius: '4px', color: 'var(--text-secondary)' }}>
                                                        {c.type}
                                                    </span>
                                                </div>
                                            </div>
                                            <span style={{
                                                padding: '0.4rem 1rem',
                                                borderRadius: '99px',
                                                fontSize: '0.85rem',
                                                fontWeight: 700,
                                                background: displayStatus === 'Present' ? 'rgba(6, 214, 160, 0.15)' : displayStatus === 'Absent' ? 'rgba(239, 71, 111, 0.15)' : 'rgba(0,0,0,0.05)',
                                                color: displayStatus === 'Present' ? 'var(--success)' : displayStatus === 'Absent' ? 'var(--danger)' : 'var(--text-secondary)',
                                                border: `1px solid ${displayStatus === 'Present' ? 'var(--success)' : displayStatus === 'Absent' ? 'var(--danger)' : 'var(--border-color)'}`
                                            }}>
                                                {displayStatus || 'Unmarked'}
                                            </span>
                                        </div>

                                        <div style={{ display: 'flex', gap: '1rem', marginTop: '0.5rem' }}>
                                            <button
                                                onClick={() => handleMarkAttendance(c.timetableId, c.subject.id, c.duration, c.type, 'Present')}
                                                style={{
                                                    flex: 1, padding: '0.75rem', borderRadius: '8px',
                                                    background: displayStatus === 'Present' ? 'var(--success)' : 'transparent',
                                                    color: displayStatus === 'Present' ? '#fff' : 'var(--success)',
                                                    border: `2px solid var(--success)`, fontSize: '0.95rem', fontWeight: 600, cursor: 'pointer', transition: 'var(--transition)'
                                                }}>
                                                Present
                                            </button>
                                            <button
                                                onClick={() => handleMarkAttendance(c.timetableId, c.subject.id, c.duration, c.type, 'Absent')}
                                                style={{
                                                    flex: 1, padding: '0.75rem', borderRadius: '8px',
                                                    background: displayStatus === 'Absent' ? 'var(--danger)' : 'transparent',
                                                    color: displayStatus === 'Absent' ? '#fff' : 'var(--danger)',
                                                    border: `2px solid var(--danger)`, fontSize: '0.95rem', fontWeight: 600, cursor: 'pointer', transition: 'var(--transition)'
                                                }}>
                                                Absent
                                            </button>
                                        </div>

                                        {user?.role === 'ADMIN' && (
                                            <div style={{ display: 'flex', gap: '1rem', marginTop: '0.5rem', paddingTop: '1rem', borderTop: '1px solid var(--border-color)' }}>
                                                <button
                                                    onClick={() => handleAdminAction(c.timetableId, 'CANCEL')}
                                                    style={{ flex: 1, padding: '0.6rem', border: '1px solid var(--danger)', color: 'var(--danger)', borderRadius: '8px', background: 'transparent', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600, transition: 'var(--transition)' }}
                                                >
                                                    Cancel Class
                                                </button>
                                                <button
                                                    onClick={() => setRescheduleData({ timetableId: c.timetableId, subjectName: c.subject.name })}
                                                    style={{ flex: 1, padding: '0.6rem', border: '1px solid var(--primary)', color: 'var(--primary)', borderRadius: '8px', background: 'transparent', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600, transition: 'var(--transition)' }}
                                                >
                                                    Reschedule Class
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                )
                            })}
                        </div>
                    )}
                </div>

                {rescheduleData && (
                    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, backdropFilter: 'blur(4px)' }}>
                        <div className="glass-panel" style={{ padding: '2rem', width: '90%', maxWidth: '450px' }}>
                            <h3 className="heading-2" style={{ margin: '0 0 0.5rem 0', fontSize: '1.25rem' }}>Reschedule Class</h3>
                            <p className="text-muted" style={{ marginBottom: '1.5rem', fontSize: '0.9rem' }}>{rescheduleData.subjectName}</p>

                            <div className="form-group" style={{ marginBottom: '1rem' }}>
                                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.85rem', fontWeight: 600 }}>New Date</label>
                                <input type="date" value={newDate} onChange={e => setNewDate(e.target.value)} style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'var(--bg-glass)', color: 'var(--text-primary)' }} />
                            </div>

                            <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem' }}>
                                <div style={{ flex: 1 }}>
                                    <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.85rem', fontWeight: 600 }}>Start Time</label>
                                    <input type="time" value={newStartTime} onChange={e => setNewStartTime(e.target.value)} style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'var(--bg-glass)', color: 'var(--text-primary)' }} />
                                </div>
                                <div style={{ flex: 1 }}>
                                    <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.85rem', fontWeight: 600 }}>End Time</label>
                                    <input type="time" value={newEndTime} onChange={e => setNewEndTime(e.target.value)} style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'var(--bg-glass)', color: 'var(--text-primary)' }} />
                                </div>
                            </div>

                            <div style={{ display: 'flex', gap: '1rem' }}>
                                <button onClick={() => setRescheduleData(null)} style={{ flex: 1, padding: '0.75rem', border: '1px solid var(--text-secondary)', background: 'transparent', color: 'var(--text-secondary)', borderRadius: '8px', cursor: 'pointer', fontWeight: 600 }}>Cancel</button>
                                <button
                                    onClick={() => handleAdminAction(rescheduleData.timetableId, 'RESCHEDULE', { newDate, newStartTime, newEndTime })}
                                    style={{ flex: 1, padding: '0.75rem', border: 'none', background: 'var(--primary)', color: 'white', borderRadius: '8px', cursor: 'pointer', fontWeight: 600 }}
                                >
                                    Confirm Reschedule
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </main>
        </div>
    )
}
