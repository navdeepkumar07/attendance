import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getUserFromRequest } from '@/lib/auth'

export async function POST(req: NextRequest) {
    const user = await getUserFromRequest(req)
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    try {
        const { date, subjectId, type, duration, status } = await req.json()
        const [year, month, day] = date.split('-').map(Number)
        const sessionDate = new Date(year, month - 1, day)
        const startOfDay = new Date(sessionDate.getFullYear(), sessionDate.getMonth(), sessionDate.getDate())

        // 1. Find or create ClassSession for this date and subject
        let session = await prisma.classSession.findFirst({
            where: {
                date: startOfDay,
                subjectId,
                userId: user.userId
            }
        })

        if (!session) {
            session = await prisma.classSession.create({
                data: {
                    date: startOfDay,
                    type,
                    duration,
                    subjectId,
                    userId: user.userId
                }
            })
        }

        // 2. Upsert AttendanceRecord
        const record = await prisma.attendanceRecord.upsert({
            where: { classSessionId: session.id },
            update: { status },
            create: {
                status,
                classSessionId: session.id,
                userId: user.userId
            }
        })

        return NextResponse.json({ session, record })
    } catch (err: any) {
        console.error(err)
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}

export async function GET(req: NextRequest) {
    const user = await getUserFromRequest(req)
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    // Compute analytics
    const subjects = await prisma.subject.findMany()

    const sessions = await prisma.classSession.findMany({
        where: { userId: user.userId },
        include: { attendance: true }
    })

    // Calculate global stats
    let totalConductedUnits = 0
    let totalAttendedUnits = 0

    const subjectStats = subjects.map(sub => {
        const subSessions = sessions.filter(s => s.subjectId === sub.id)

        let subConducted = 0
        let subAttended = 0

        subSessions.forEach(s => {
            subConducted += s.duration
            if (s.attendance?.status === 'Present') {
                subAttended += s.duration
            }
        })

        totalConductedUnits += subConducted
        totalAttendedUnits += subAttended

        const percentage = subConducted === 0 ? 0 : (subAttended / subConducted) * 100

        // Units required to reach 75% threshold
        // (Attended + X) / (Conducted + X) = 0.75
        // Attended + X = 0.75*Conducted + 0.75*X
        // 0.25*X = 0.75*Conducted - Attended
        // X = 3*Conducted - 4*Attended
        const unitsTo75 = Math.max(0, Math.ceil(3 * subConducted - 4 * subAttended))

        return {
            subject: sub,
            conducted: subConducted,
            attended: subAttended,
            percentage,
            unitsTo75
        }
    })

    const globalPercentage = totalConductedUnits === 0 ? 0 : (totalAttendedUnits / totalConductedUnits) * 100

    return NextResponse.json({
        global: {
            conducted: totalConductedUnits,
            attended: totalAttendedUnits,
            percentage: globalPercentage
        },
        subjects: subjectStats
    })
}
