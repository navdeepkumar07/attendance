import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getUserFromRequest } from '@/lib/auth'

export async function GET(req: NextRequest) {
    const user = await getUserFromRequest(req)
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { searchParams } = new URL(req.url)
    const monthStr = searchParams.get('month') // 0-11
    const yearStr = searchParams.get('year') // YYYY

    if (!monthStr || !yearStr) return NextResponse.json({ error: 'Month and year required' }, { status: 400 })

    const month = parseInt(monthStr)
    const year = parseInt(yearStr)

    const startDate = new Date(year, month, 1)
    const endDate = new Date(year, month + 1, 0) // last day of month

    const subjects = await prisma.subject.findMany({
        select: { id: true }
    })
    const subjectIds = subjects.map(s => s.id)

    const sessions = await prisma.classSession.findMany({
        where: {
            userId: user.userId,
            date: {
                gte: startDate,
                lte: endDate
            }
        },
        include: { attendance: true }
    })

    const formattedSessions = sessions.map(s => ({
        ...s,
        date: [
            s.date.getFullYear(),
            String(s.date.getMonth() + 1).padStart(2, '0'),
            String(s.date.getDate()).padStart(2, '0')
        ].join('-') + 'T00:00:00.000Z'
    }))

    const holidays = await prisma.holiday.findMany({
        where: {
            date: {
                gte: startDate,
                lte: endDate
            }
        }
    })

    const formattedHolidays = holidays.map(h => ({
        ...h,
        date: [
            h.date.getFullYear(),
            String(h.date.getMonth() + 1).padStart(2, '0'),
            String(h.date.getDate()).padStart(2, '0')
        ].join('-') + 'T00:00:00.000Z'
    }))

    // Inject weekends as holidays for the requested month
    const existingHolidayDates = new Set(formattedHolidays.map(h => h.date.split('T')[0]))
    const generatedHolidays = [...formattedHolidays]

    // Iterate through all days in the requested month
    for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
        const dayOfWeek = d.getDay()
        // If it's Saturday (6) or Sunday (0)
        if (dayOfWeek === 0 || dayOfWeek === 6) {
            const dateStr = [
                d.getFullYear(),
                String(d.getMonth() + 1).padStart(2, '0'),
                String(d.getDate()).padStart(2, '0')
            ].join('-')
            if (!existingHolidayDates.has(dateStr)) {
                generatedHolidays.push({
                    id: `weekend-${dateStr}`,
                    date: dateStr + 'T00:00:00.000Z',
                    description: 'Weekend'
                } as any)
            }
        }
    }

    const timetables = await prisma.timetable.findMany()

    return NextResponse.json({ sessions: formattedSessions, holidays: generatedHolidays, timetables })
}
