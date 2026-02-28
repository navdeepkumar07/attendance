import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
    console.log('Seeding the database...')

    // Create a default user
    const hashedPassword = await bcrypt.hash('password123', 10)
    const user = await prisma.user.upsert({
        where: { email: 'student@college.edu' },
        update: {},
        create: {
            name: 'John Doe',
            email: 'student@college.edu',
            password: hashedPassword,
            department: 'Computer Science',
            semester: 4,
        },
    })

    // Create Subjects
    const math = await prisma.subject.upsert({
        where: { name: 'Discrete Mathematics' },
        update: {},
        create: {
            name: 'Discrete Mathematics',
            code: 'CS201',
        },
    })

    const pns = await prisma.subject.upsert({
        where: { name: 'Probability & Statistics' },
        update: {},
        create: {
            name: 'Probability & Statistics',
            code: 'CS202',
        },
    })

    const dsLab = await prisma.subject.upsert({
        where: { name: 'Data Structures Lab' },
        update: {},
        create: {
            name: 'Data Structures Lab',
            code: 'CS203L',
        },
    })

    // Create Timetable definitions
    // Math: Monday, Wednesday 10:00 - 11:00 (1 hour)
    await prisma.timetable.create({
        data: { dayOfWeek: 1, startTime: '10:00', endTime: '11:00', type: 'Lecture', duration: 1, subjectId: math.id }
    })
    await prisma.timetable.create({
        data: { dayOfWeek: 3, startTime: '10:00', endTime: '11:00', type: 'Lecture', duration: 1, subjectId: math.id }
    })

    // P&S: Tuesday, Thursday 11:00 - 12:00 (1 hour)
    await prisma.timetable.create({
        data: { dayOfWeek: 2, startTime: '11:00', endTime: '12:00', type: 'Lecture', duration: 1, subjectId: pns.id }
    })

    // DS Lab: Friday 14:00 - 16:00 (2 hours)
    await prisma.timetable.create({
        data: { dayOfWeek: 5, startTime: '14:00', endTime: '16:00', type: 'Lab', duration: 2, subjectId: dsLab.id }
    })

    // Create a Holiday
    const today = new Date()
    await prisma.holiday.upsert({
        where: { date: new Date(today.getFullYear(), today.getMonth(), 1) }, // 1st of current month
        update: {},
        create: {
            date: new Date(today.getFullYear(), today.getMonth(), 1),
            description: 'Monthly Break'
        }
    })

    console.log('Seeding finished.')
}

main()
    .catch((e) => {
        console.error(e)
        process.exit(1)
    })
    .finally(async () => {
        await prisma.$disconnect()
    })
