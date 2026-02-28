'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/context/AuthContext'
import { useRouter } from 'next/navigation'
import Navigation from '@/components/Navigation'

export default function AdminPage() {
    const { user, loading } = useAuth()
    const router = useRouter()

    const [subjects, setSubjects] = useState<any[]>([])
    const [timetables, setTimetables] = useState<any[]>([])
    const [holidays, setHolidays] = useState<any[]>([])

    // Subject form
    const [subjectName, setSubjectName] = useState('')
    const [subjectCode, setSubjectCode] = useState('')
    const [subjectError, setSubjectError] = useState('')

    // Timetable form
    const [ttDay, setTtDay] = useState(1)
    const [ttStartTime, setTtStartTime] = useState('09:00')
    const [ttEndTime, setTtEndTime] = useState('10:00')
    const [ttType, setTtType] = useState('Lecture')
    const [ttDuration, setTtDuration] = useState(1)
    const [ttSubjectId, setTtSubjectId] = useState('')
    const [ttError, setTtError] = useState('')

    // Holiday form
    const [holidayDate, setHolidayDate] = useState('')
    const [holidayDesc, setHolidayDesc] = useState('')
    const [holidayError, setHolidayError] = useState('')

    useEffect(() => {
        if (!loading) {
            if (!user) {
                router.push('/login')
            } else if (user.role !== 'ADMIN') {
                router.push('/')
            } else {
                fetchSubjects()
                fetchTimetables()
                fetchHolidays()
            }
        }
    }, [user, loading, router])

    const fetchSubjects = async () => {
        const res = await fetch('/api/subjects')
        if (res.ok) {
            const data = await res.json()
            setSubjects(data)
            if (data.length > 0 && !ttSubjectId) {
                setTtSubjectId(data[0].id)
            }
        }
    }

    const fetchTimetables = async () => {
        const res = await fetch('/api/timetable')
        if (res.ok) {
            const data = await res.json()
            setTimetables(data)
        }
    }

    const fetchHolidays = async () => {
        const res = await fetch('/api/holidays')
        if (res.ok) {
            const data = await res.json()
            setHolidays(data)
        }
    }

    const handleAddSubject = async (e: React.FormEvent) => {
        e.preventDefault()
        setSubjectError('')
        try {
            const res = await fetch('/api/subjects', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name: subjectName, code: subjectCode })
            })
            if (res.ok) {
                setSubjectName('')
                setSubjectCode('')
                fetchSubjects()
            } else {
                const data = await res.json()
                setSubjectError(data.error || 'Failed to add subject')
            }
        } catch (err: any) {
            setSubjectError('An error occurred')
        }
    }

    const handleAddTimetable = async (e: React.FormEvent) => {
        e.preventDefault()
        setTtError('')
        if (!ttSubjectId) {
            setTtError('Please select a subject')
            return
        }
        try {
            const res = await fetch('/api/timetable', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    dayOfWeek: Number(ttDay),
                    startTime: ttStartTime,
                    endTime: ttEndTime,
                    type: ttType,
                    duration: Number(ttDuration),
                    subjectId: ttSubjectId
                })
            })
            if (res.ok) {
                fetchTimetables()
            } else {
                const data = await res.json()
                setTtError(data.error || 'Failed to add timetable entry')
            }
        } catch (err: any) {
            setTtError('An error occurred')
        }
    }

    const handleAddHoliday = async (e: React.FormEvent) => {
        e.preventDefault()
        setHolidayError('')
        if (!holidayDate || !holidayDesc) {
            setHolidayError('Please provide a date and description')
            return
        }
        try {
            const res = await fetch('/api/holidays', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    date: holidayDate,
                    description: holidayDesc
                })
            })
            if (res.ok) {
                setHolidayDate('')
                setHolidayDesc('')
                fetchHolidays()
            } else {
                const data = await res.json()
                setHolidayError(data.error || 'Failed to add holiday')
            }
        } catch (err: any) {
            setHolidayError('An error occurred')
        }
    }

    if (loading || !user || user.role !== 'ADMIN') return <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Loading...</div>

    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

    return (
        <div style={{ paddingBottom: '80px', minHeight: '100vh' }}>
            <header style={{ padding: '2rem 1.5rem', background: 'var(--bg-surface)', borderBottom: '1px solid var(--border-color)' }}>
                <h1 className="heading-2" style={{ margin: 0 }}>Admin Dashboard</h1>
                <p className="text-muted" style={{ marginTop: '0.5rem' }}>Manage subjects and class schedules for all students.</p>
            </header>

            <main style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                {/* Subjects Section */}
                <section className="glass-panel" style={{ padding: '1.5rem' }}>
                    <h2 style={{ fontSize: '1.25rem', marginBottom: '1.5rem' }}>Add Subject</h2>
                    <form onSubmit={handleAddSubject} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        {subjectError && <div style={{ color: 'var(--danger)', fontSize: '0.85rem' }}>{subjectError}</div>}
                        <div>
                            <label className="text-muted" style={{ display: 'block', marginBottom: '0.5rem' }}>Subject Name</label>
                            <input
                                type="text"
                                className="input-field"
                                value={subjectName}
                                onChange={(e) => setSubjectName(e.target.value)}
                                placeholder="e.g. Data Structures"
                                required
                            />
                        </div>
                        <div>
                            <label className="text-muted" style={{ display: 'block', marginBottom: '0.5rem' }}>Subject Code</label>
                            <input
                                type="text"
                                className="input-field"
                                value={subjectCode}
                                onChange={(e) => setSubjectCode(e.target.value)}
                                placeholder="e.g. CS201"
                                required
                            />
                        </div>
                        <button type="submit" className="btn-primary" style={{ marginTop: '0.5rem' }}>
                            Add Subject
                        </button>
                    </form>

                    {subjects.length > 0 && (
                        <div style={{ marginTop: '2rem' }}>
                            <h3 style={{ fontSize: '1rem', marginBottom: '1rem' }}>Existing Subjects</h3>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                {subjects.map(s => (
                                    <div key={s.id} style={{ padding: '0.75rem', background: 'rgba(255,255,255,0.05)', borderRadius: '8px', display: 'flex', justifyContent: 'space-between' }}>
                                        <span style={{ fontWeight: 600 }}>{s.name}</span>
                                        <span className="text-muted">{s.code}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </section>

                {/* Timetable Section */}
                <section className="glass-panel" style={{ padding: '1.5rem' }}>
                    <h2 style={{ fontSize: '1.25rem', marginBottom: '1.5rem' }}>Add Timetable Entry</h2>
                    <form onSubmit={handleAddTimetable} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        {ttError && <div style={{ color: 'var(--danger)', fontSize: '0.85rem' }}>{ttError}</div>}

                        <div>
                            <label className="text-muted" style={{ display: 'block', marginBottom: '0.5rem' }}>Subject</label>
                            <select className="input-field" value={ttSubjectId} onChange={(e) => setTtSubjectId(e.target.value)} required>
                                <option value="" disabled>Select Subject</option>
                                {subjects.map(s => <option key={s.id} value={s.id}>{s.name} ({s.code})</option>)}
                            </select>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                            <div>
                                <label className="text-muted" style={{ display: 'block', marginBottom: '0.5rem' }}>Day</label>
                                <select className="input-field" value={ttDay} onChange={(e) => setTtDay(Number(e.target.value))} required>
                                    {days.map((d, i) => <option key={i} value={i}>{d}</option>)}
                                </select>
                            </div>
                            <div>
                                <label className="text-muted" style={{ display: 'block', marginBottom: '0.5rem' }}>Type</label>
                                <select className="input-field" value={ttType} onChange={(e) => setTtType(e.target.value)} required>
                                    <option value="Lecture">Lecture</option>
                                    <option value="Lab">Lab</option>
                                </select>
                            </div>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                            <div>
                                <label className="text-muted" style={{ display: 'block', marginBottom: '0.5rem' }}>Start Time</label>
                                <input type="time" className="input-field" value={ttStartTime} onChange={(e) => setTtStartTime(e.target.value)} required />
                            </div>
                            <div>
                                <label className="text-muted" style={{ display: 'block', marginBottom: '0.5rem' }}>End Time</label>
                                <input type="time" className="input-field" value={ttEndTime} onChange={(e) => setTtEndTime(e.target.value)} required />
                            </div>
                        </div>

                        <div>
                            <label className="text-muted" style={{ display: 'block', marginBottom: '0.5rem' }}>Duration (Units)</label>
                            <input type="number" className="input-field" value={ttDuration} min={1} max={5} onChange={(e) => setTtDuration(Number(e.target.value))} required />
                        </div>

                        <button type="submit" className="btn-primary" style={{ marginTop: '0.5rem' }}>
                            Add Entry
                        </button>
                    </form>

                    {timetables.length > 0 && (
                        <div style={{ marginTop: '2rem' }}>
                            <h3 style={{ fontSize: '1rem', marginBottom: '1rem' }}>Existing Schedule</h3>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                                {timetables.map(t => (
                                    <div key={t.id} style={{ padding: '0.75rem', background: 'rgba(255,255,255,0.05)', borderRadius: '8px' }}>
                                        <div style={{ fontWeight: 600, marginBottom: '4px' }}>{t.subject.name} - {t.type}</div>
                                        <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                                            {days[t.dayOfWeek]} • {t.startTime} to {t.endTime} • {t.duration} units
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </section>

                {/* Holidays Section */}
                <section className="glass-panel" style={{ padding: '1.5rem' }}>
                    <h2 style={{ fontSize: '1.25rem', marginBottom: '1.5rem' }}>Manage Holidays</h2>
                    <form onSubmit={handleAddHoliday} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        {holidayError && <div style={{ color: 'var(--danger)', fontSize: '0.85rem' }}>{holidayError}</div>}

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '1rem' }}>
                            <div>
                                <label className="text-muted" style={{ display: 'block', marginBottom: '0.5rem' }}>Date</label>
                                <input
                                    type="date"
                                    className="input-field"
                                    value={holidayDate}
                                    onChange={(e) => setHolidayDate(e.target.value)}
                                    required
                                />
                            </div>
                            <div>
                                <label className="text-muted" style={{ display: 'block', marginBottom: '0.5rem' }}>Description</label>
                                <input
                                    type="text"
                                    className="input-field"
                                    value={holidayDesc}
                                    onChange={(e) => setHolidayDesc(e.target.value)}
                                    placeholder="e.g. National Holiday"
                                    required
                                />
                            </div>
                        </div>

                        <button type="submit" className="btn-primary" style={{ marginTop: '0.5rem' }}>
                            Add Holiday
                        </button>
                    </form>

                    {holidays.length > 0 && (
                        <div style={{ marginTop: '2rem' }}>
                            <h3 style={{ fontSize: '1rem', marginBottom: '1rem' }}>Custom Holidays</h3>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                {holidays.map(h => (
                                    <div key={h.id} style={{ padding: '0.75rem', background: 'rgba(255,255,255,0.05)', borderRadius: '8px', display: 'flex', justifyContent: 'space-between' }}>
                                        <span style={{ fontWeight: 600 }}>{new Date(h.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                                        <span className="text-muted">{h.description}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </section>
            </main>

            <Navigation />
        </div>
    )
}
