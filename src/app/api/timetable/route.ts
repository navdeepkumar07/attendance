import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getUserFromRequest } from '@/lib/auth'

export async function GET(req: NextRequest) {
    const user = await getUserFromRequest(req)
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const timetables = await prisma.timetable.findMany({
        include: { subject: true }
    })

    return NextResponse.json(timetables)
}

export async function POST(req: NextRequest) {
    const user = await getUserFromRequest(req)
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const dbUser = await prisma.user.findUnique({ where: { id: user.userId } })
    if (!dbUser || dbUser.role !== 'ADMIN') {
        return NextResponse.json({ error: 'Forbidden: Admins only' }, { status: 403 })
    }

    try {
        const { dayOfWeek, startTime, endTime, type, duration, subjectId } = await req.json()

        const subject = await prisma.subject.findUnique({
            where: { id: subjectId }
        })

        if (!subject) {
            return NextResponse.json({ error: 'Subject not found' }, { status: 404 })
        }

        const timetable = await prisma.timetable.create({
            data: {
                dayOfWeek,
                startTime,
                endTime,
                type,
                duration,
                subjectId
            },
            include: { subject: true }
        })

        return NextResponse.json(timetable)
    } catch (err: any) {
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}
