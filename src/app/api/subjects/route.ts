import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getUserFromRequest } from '@/lib/auth'

export async function GET(req: NextRequest) {
    const user = await getUserFromRequest(req)
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const subjects = await prisma.subject.findMany()

    return NextResponse.json(subjects)
}

export async function POST(req: NextRequest) {
    const user = await getUserFromRequest(req)
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const dbUser = await prisma.user.findUnique({ where: { id: user.userId } })
    if (!dbUser || dbUser.role !== 'ADMIN') {
        return NextResponse.json({ error: 'Forbidden: Admins only' }, { status: 403 })
    }

    try {
        const { name, code } = await req.json()
        if (!name || !code) {
            return NextResponse.json({ error: 'Missing name or code' }, { status: 400 })
        }

        const subject = await prisma.subject.create({
            data: {
                name,
                code
            }
        })

        return NextResponse.json(subject)
    } catch (err: any) {
        if (err.code === 'P2002') {
            return NextResponse.json({ error: 'Subject already exists' }, { status: 400 })
        }
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}
