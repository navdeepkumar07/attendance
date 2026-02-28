import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getUserFromRequest } from '@/lib/auth'

export async function GET(req: NextRequest) {
    const user = await getUserFromRequest(req)
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { searchParams } = new URL(req.url)
    const dateStr = searchParams.get('date') // e.g. YYYY-MM-DD
    if (!dateStr) return NextResponse.json({ error: 'Date is required' }, { status: 400 })

    const [year, month, day] = dateStr.split('-').map(Number)
    const date = new Date(year, month - 1, day)
    // Check if holiday
    const startOfDay = new Date(date.getFullYear(), date.getMonth(), date.getDate())

    const holiday = await prisma.holiday.findFirst({
        where: { date: startOfDay }
    })

    if (holiday) {
        return NextResponse.json({ isHoliday: true, holiday, classes: [] })
    }

    const dayOfWeek = date.getDay() // 0 = Sunday, 1 = Monday, etc.

    if (dayOfWeek === 0 || dayOfWeek === 6) {
        return NextResponse.json({
            isHoliday: true,
            holiday: { description: 'Weekend' },
            classes: []
        })
    }
    // Get timetables for this user for this day
    const subjects = await prisma.subject.findMany({
        select: { id: true }
    })
    const subjectIds = subjects.map(s => s.id)

    const timetables = await prisma.timetable.findMany({
        where: {
            dayOfWeek,
            subjectId: { in: subjectIds }
        },
        include: { subject: true }
    })

    // Fetch exceptions that impact today
    const exceptionsOnDate = await prisma.classException.findMany({
        where: {
            OR: [
                { date: startOfDay }, // Modifications to today's standard classes
                { newDate: startOfDay } // Classes moved TO today
            ]
        },
        include: {
            timetable: { include: { subject: true } }
        }
    })

    // Filter out classes that were cancelled or moved away
    let effectiveClasses: any[] = timetables.filter(t => {
        const exception = exceptionsOnDate.find((ex: any) => ex.timetableId === t.id && ex.date.getTime() === startOfDay.getTime())
        if (exception && (exception.isCancelled || exception.isRescheduled)) {
            return false
        }
        return true
    })

    // Add classes moved to today
    const incomingClasses = exceptionsOnDate.filter((ex: any) => ex.isRescheduled && ex.newDate?.getTime() === startOfDay.getTime())
    const additionalClasses = incomingClasses.map((ex: any) => ({
        ...ex.timetable,
        startTime: ex.newStartTime || ex.timetable.startTime,
        endTime: ex.newEndTime || ex.timetable.endTime,
        isException: true // Mark so UI knows
    }))

    effectiveClasses = [...effectiveClasses, ...additionalClasses]

    // For each effective class, check if there's a ClassSession & AttendanceRecord for this date
    const classes = await Promise.all(effectiveClasses.map(async (t) => {
        const session = await prisma.classSession.findFirst({
            where: {
                subjectId: t.subjectId,
                date: startOfDay,
                userId: user.userId,
            },
            include: { attendance: true }
        })

        return {
            timetableId: t.id,
            subject: t.subject,
            type: t.type,
            duration: t.duration,
            startTime: t.startTime,
            endTime: t.endTime,
            sessionId: session?.id || null,
            status: session?.attendance?.status || null, // 'Present', 'Absent', or null
            isException: t.isException || false,
        }
    }))

    return NextResponse.json({ isHoliday: false, classes })
}
