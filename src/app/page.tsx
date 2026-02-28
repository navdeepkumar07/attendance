'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/context/AuthContext'
import { useRouter } from 'next/navigation'
import Navigation from '@/components/Navigation'
import Header from '@/components/Header'

export default function CalendarPage() {
    const {
        user, loading,
        isSimulationMode, setIsSimulationMode,
        simulatedClasses, setSimulatedClasses,
        baseStats, setBaseStats
    } = useAuth()
    const router = useRouter()

    const [currentDate, setCurrentDate] = useState(new Date())
    const [calendarData, setCalendarData] = useState<{ sessions: any[], holidays: any[], timetables: any[] }>({ sessions: [], holidays: [], timetables: [] })

    useEffect(() => {
        if (isSimulationMode) {
            fetch('/api/attendance')
                .then(res => res.ok ? res.json() : { subjects: [] })
                .then(data => setBaseStats(data.subjects || []))
        } else {
            setSimulatedClasses([])
        }
    }, [isSimulationMode])

    useEffect(() => {
        if (!loading && !user) router.push('/login')
    }, [user, loading, router])

    useEffect(() => {
        if (user) {
            fetchMonthData(currentDate.getMonth(), currentDate.getFullYear())
        }
    }, [user, currentDate])

    const fetchMonthData = async (month: number, year: number) => {
        const res = await fetch(`/api/calendar?month=${month}&year=${year}`)
        if (res.ok) {
            const data = await res.json()
            setCalendarData(data)
        }
    }

    const getDaysInMonth = (month: number, year: number) => {
        return new Date(year, month + 1, 0).getDate()
    }

    const getFirstDayOfMonth = (month: number, year: number) => {
        return new Date(year, month, 1).getDay()
    }

    const prevMonth = () => {
        setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1))
    }

    const nextMonth = () => {
        setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1))
    }

    const renderCalendar = () => {
        const year = currentDate.getFullYear()
        const month = currentDate.getMonth()
        const daysInMonth = getDaysInMonth(month, year)
        const firstDay = getFirstDayOfMonth(month, year)

        const days = []

        for (let i = 0; i < firstDay; i++) {
            days.push(<div key={`empty-${i}`} className="calendar-day empty" style={{ borderRight: '1px solid var(--border-color)', borderBottom: '1px solid var(--border-color)', background: 'var(--bg-main)' }}></div>)
        }

        for (let d = 1; d <= daysInMonth; d++) {
            const dateContent = new Date(year, month, d)
            // Timezone safe ISO string equivalent for comparison
            const dateString = [
                year,
                String(month + 1).padStart(2, '0'),
                String(d).padStart(2, '0')
            ].join('-')

            const todayStr = [
                new Date().getFullYear(),
                String(new Date().getMonth() + 1).padStart(2, '0'),
                String(new Date().getDate()).padStart(2, '0')
            ].join('-')

            const isToday = todayStr === dateString

            const holiday = calendarData.holidays.find((h: any) => h.date.split('T')[0] === dateString)

            const daySessions = calendarData.sessions.filter((s: any) => s.date.split('T')[0] === dateString)
            let finalSessions = [...daySessions]

            if (isSimulationMode) {
                const sims = simulatedClasses.filter(s => s.date === dateString)
                sims.forEach(sim => {
                    finalSessions.push({ attendance: { status: sim.status } })
                })
            }
            let dayColor = 'transparent'
            let statusIndicator = null
            let isSolidGreen = false
            let isSolidYellow = false

            if (holiday) {
                dayColor = 'var(--warning)'
                isSolidYellow = true
                statusIndicator = <div style={{ width: '4px', height: '4px', borderRadius: '50%', background: 'rgba(0,0,0,0.5)' }}></div>
            } else if (finalSessions.length > 0) {
                const totalSessions = finalSessions.length
                const presentCount = finalSessions.filter(s => s.attendance?.status === 'Present').length
                const absentCount = finalSessions.filter(s => s.attendance?.status === 'Absent').length
                const unmarkedCount = finalSessions.filter(s => !s.attendance?.status).length

                if (unmarkedCount === totalSessions) {
                    dayColor = 'transparent'
                } else if (unmarkedCount === 0) {
                    dayColor = 'var(--success)'
                    isSolidGreen = true
                    statusIndicator = <div style={{ width: '4px', height: '4px', borderRadius: '50%', background: '#fff' }}></div>
                } else if (presentCount === daySessions.length - unmarkedCount && presentCount > 0) {
                    dayColor = 'rgba(6, 214, 160, 0.15)'
                    statusIndicator = <div style={{ width: '4px', height: '4px', borderRadius: '50%', background: 'var(--success)' }}></div>
                } else if (absentCount === daySessions.length - unmarkedCount && absentCount > 0) {
                    dayColor = 'rgba(239, 71, 111, 0.15)'
                    statusIndicator = <div style={{ width: '4px', height: '4px', borderRadius: '50%', background: 'var(--danger)' }}></div>
                } else {
                    dayColor = 'rgba(255, 209, 102, 0.15)'
                    statusIndicator = <div style={{ width: '4px', height: '4px', borderRadius: '50%', background: 'var(--warning)' }}></div>
                }
            } else {
                // If there are no sessions recorded, check if this day *should* have classes according to timetables
                const dayOfWeek = dateContent.getDay()
                const dayTimetables = calendarData.timetables?.filter((t: any) => t.dayOfWeek === dayOfWeek) || []

                if (dayTimetables.length > 0) {
                    statusIndicator = <div style={{ width: '4px', height: '4px', borderRadius: '50%', background: 'var(--text-secondary)' }}></div>
                }
            }

            days.push(
                <div
                    key={`day-${d}`}
                    onClick={() => router.push(`/calendar/${dateString}`)}
                    style={{
                        minHeight: '80px',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'flex-start',
                        justifyContent: 'flex-start',
                        cursor: 'pointer',
                        borderRadius: '0',
                        background: dayColor,
                        color: (isSolidGreen ? '#fff' : (isSolidYellow ? '#1e1e24' : 'inherit')),
                        borderRight: '1px solid var(--border-color)',
                        borderBottom: '1px solid var(--border-color)',
                        borderTop: isToday ? `2px solid var(--primary)` : 'none',
                        fontWeight: isToday ? 600 : 400,
                        fontSize: '0.9rem',
                        transition: 'background-color 0.2s',
                        position: 'relative',
                        padding: '0.5rem'
                    }}
                    onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = 'var(--bg-glass)'
                    }}
                    onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = dayColor
                    }}
                >
                    <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        width: '28px',
                        height: '28px',
                        borderRadius: '50%',
                        background: isToday ? 'var(--primary)' : 'transparent',
                        color: isToday ? '#fff' : 'inherit',
                        fontWeight: isToday ? 600 : 'inherit'
                    }}>
                        {d}
                    </span>
                    <div style={{ position: 'absolute', bottom: '8px', left: '0', right: '0', display: 'flex', justifyContent: 'center' }}>
                        {statusIndicator}
                    </div>
                </div>
            )
        }

        return (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', flex: 1, borderTop: '1px solid var(--border-color)', borderLeft: '1px solid var(--border-color)', borderRadius: '8px', overflow: 'hidden' }}>
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                    <div key={day} style={{ textAlign: 'center', fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600, padding: '0.75rem 0', borderRight: '1px solid var(--border-color)', borderBottom: '1px solid var(--border-color)', background: 'var(--bg-surface)' }}>
                        {day}
                    </div>
                ))}
                {days}
            </div>
        )
    }

    const renderSimulationResults = () => {
        if (!isSimulationMode) return null

        // Merge base stats with simulated classes
        const simStats = baseStats.map(stat => {
            let conducted = stat.conducted
            let attended = stat.attended

            const relevantSims = simulatedClasses.filter(s => s.subjectId === stat.subject.id)
            for (const sim of relevantSims) {
                conducted += sim.duration
                if (sim.status === 'Present') {
                    attended += sim.duration
                }
            }

            const percentage = conducted > 0 ? (attended / conducted) * 100 : 0
            return {
                ...stat,
                conducted,
                attended,
                percentage
            }
        })

        return (
            <div className="glass-panel fade-in" style={{ padding: '1.5rem', marginTop: '1.5rem', border: '1px solid var(--primary)' }}>
                <h3 className="heading-2" style={{ fontSize: '1.1rem', marginBottom: '1rem', color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span>🔮</span> Projected Attendance
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    {simStats.length === 0 && <p className="text-muted" style={{ fontSize: '0.9rem' }}>No base stats available.</p>}
                    {simStats.map(stat => (
                        <div key={stat.subject.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.02)', padding: '0.75rem', borderRadius: '6px' }}>
                            <div>
                                <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>{stat.subject.name}</div>
                                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                                    {stat.attended} / {stat.conducted} units
                                </div>
                            </div>
                            <div style={{ fontWeight: 700, color: stat.percentage >= 75 ? 'var(--success)' : 'var(--danger)', fontSize: '1.1rem' }}>
                                {stat.percentage.toFixed(1)}%
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        )
    }

    if (loading || !user) return <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Loading...</div>

    return (
        <div style={{ paddingBottom: '80px', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
            <Header title="Calendar" />

            <main style={{ padding: '1.5rem', flex: 1, height: 'calc(100vh - 80px)' }}>
                <div className="glass-panel" style={{ padding: '1rem', flex: 1, display: 'flex', flexDirection: 'column' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                            <div style={{ display: 'flex', alignItems: 'center' }}>
                                <button onClick={prevMonth} style={{ padding: '0.5rem', background: 'transparent', cursor: 'pointer', color: 'var(--text-primary)' }}>
                                    ◀
                                </button>
                                <h2 style={{ fontSize: '1.25rem', fontWeight: 600, margin: '0 0.5rem', minWidth: '150px', textAlign: 'center' }}>
                                    {currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                                </h2>
                                <button onClick={nextMonth} style={{ padding: '0.5rem', background: 'transparent', cursor: 'pointer', color: 'var(--text-primary)' }}>
                                    ▶
                                </button>
                            </div>
                        </div>

                        <button
                            onClick={() => setIsSimulationMode(!isSimulationMode)}
                            style={{
                                padding: '0.5rem 1rem',
                                borderRadius: '8px',
                                background: isSimulationMode ? 'var(--primary)' : 'rgba(255,255,255,0.05)',
                                color: isSimulationMode ? '#fff' : 'var(--text-primary)',
                                border: `1px solid ${isSimulationMode ? 'var(--primary)' : 'var(--border-color)'}`,
                                cursor: 'pointer',
                                fontWeight: 600,
                                fontSize: '0.85rem',
                                transition: 'var(--transition)',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.5rem'
                            }}
                        >
                            <span>{isSimulationMode ? 'Exit Simulation' : '🔮 Simulate Future'}</span>
                        </button>
                    </div>

                    {renderCalendar()}
                </div>

                <div style={{ marginTop: '2rem' }}>
                    {renderSimulationResults()}
                </div>
            </main>

            <Navigation />
        </div>
    )
}
