import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getUserFromRequest } from '@/lib/auth'

export async function GET() {
    const holidays = await prisma.holiday.findMany({
        orderBy: { date: 'asc' }
    })
    return NextResponse.json(holidays)
}

export async function POST(req: NextRequest) {
    const user = await getUserFromRequest(req)
    if (!user || user.role !== 'ADMIN') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    try {
        const body = await req.json()
        const { date, description } = body // date expected as YYYY-MM-DD string

        if (!date || !description) return NextResponse.json({ error: 'Missing parameters' }, { status: 400 })

        // Check if a holiday already exists on this date
        const parsedDate = new Date(date)
        const check = await prisma.holiday.findFirst({
            where: { date: parsedDate }
        })

        if (check) {
            return NextResponse.json({ error: 'A holiday already exists on this date.' }, { status: 400 })
        }

        const holiday = await prisma.holiday.create({
            data: {
                date: parsedDate,
                description
            }
        })

        return NextResponse.json(holiday, { status: 201 })
    } catch (e) {
        return NextResponse.json({ error: 'Failed to create holiday' }, { status: 500 })
    }
}
