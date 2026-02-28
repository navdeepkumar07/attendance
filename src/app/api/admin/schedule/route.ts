import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getUserFromRequest } from '@/lib/auth'

export async function POST(req: NextRequest) {
    const user = await getUserFromRequest(req)
    if (!user || user.role !== 'ADMIN') {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    try {
        const body = await req.json()
        const { timetableId, date, action, newDate, newStartTime, newEndTime } = body

        if (!timetableId || !date || !action) {
            return NextResponse.json({ error: 'Missing fields' }, { status: 400 })
        }

        const [year, month, day] = date.split('-').map(Number)
        const originalDate = new Date(year, month - 1, day)
        // ensure start of day
        const startOfOriginalDate = new Date(originalDate.getFullYear(), originalDate.getMonth(), originalDate.getDate())

        let exception = await prisma.classException.findFirst({
            where: {
                timetableId,
                date: startOfOriginalDate
            }
        })

        if (action === 'CANCEL') {
            if (exception) {
                exception = await prisma.classException.update({
                    where: { id: exception.id },
                    data: { isCancelled: true, isRescheduled: false, newDate: null, newStartTime: null, newEndTime: null }
                })
            } else {
                exception = await prisma.classException.create({
                    data: {
                        timetableId,
                        date: startOfOriginalDate,
                        isCancelled: true,
                        isRescheduled: false
                    }
                })
            }
        } else if (action === 'RESCHEDULE') {
            if (!newDate || !newStartTime || !newEndTime) {
                return NextResponse.json({ error: 'Missing reschedule fields' }, { status: 400 })
            }
            const [nyear, nmonth, nday] = newDate.split('-').map(Number)
            const rescheduledDate = new Date(nyear, nmonth - 1, nday)
            const startOfRescheduledDate = new Date(rescheduledDate.getFullYear(), rescheduledDate.getMonth(), rescheduledDate.getDate())

            if (exception) {
                exception = await prisma.classException.update({
                    where: { id: exception.id },
                    data: {
                        isCancelled: false,
                        isRescheduled: true,
                        newDate: startOfRescheduledDate,
                        newStartTime,
                        newEndTime
                    }
                })
            } else {
                exception = await prisma.classException.create({
                    data: {
                        timetableId,
                        date: startOfOriginalDate,
                        isCancelled: false,
                        isRescheduled: true,
                        newDate: startOfRescheduledDate,
                        newStartTime,
                        newEndTime
                    }
                })
            }
        } else {
            return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
        }

        return NextResponse.json({ success: true, exception })
    } catch (error) {
        console.error('Schedule Exception Error:', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}
