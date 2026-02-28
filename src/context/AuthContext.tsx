'use client'

import React, { createContext, useContext, useState, useEffect } from 'react'

export interface User {
    id: string;
    name: string;
    email: string;
    role?: string;
    department?: string | null;
    semester?: number | null;
}

interface AuthContextType {
    user: User | null;
    loading: boolean;
    login: (token: string, userData: User) => void;
    logout: () => void;
    checkAuth: () => Promise<void>;

    // Global Simulation State
    isSimulationMode: boolean;
    setIsSimulationMode: (val: boolean) => void;
    simulatedClasses: { date: string, timetableId: string, subjectId: string, duration: number, type: string, status: string }[];
    setSimulatedClasses: (classes: any[]) => void;
    baseStats: any[];
    setBaseStats: (stats: any[]) => void;
}

const AuthContext = createContext<AuthContextType>({
    user: null,
    loading: true,
    login: () => { },
    logout: () => { },
    checkAuth: async () => { },
    isSimulationMode: false,
    setIsSimulationMode: () => { },
    simulatedClasses: [],
    setSimulatedClasses: () => { },
    baseStats: [],
    setBaseStats: () => { },
})

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [user, setUser] = useState<User | null>(null)
    const [loading, setLoading] = useState(true)

    const [isSimulationMode, setIsSimulationMode] = useState(false)
    const [simulatedClasses, setSimulatedClasses] = useState<{ date: string, timetableId: string, subjectId: string, duration: number, type: string, status: string }[]>([])
    const [baseStats, setBaseStats] = useState<any[]>([])

    const checkAuth = async () => {
        try {
            const res = await fetch('/api/auth/me')
            if (res.ok) {
                const data = await res.json()
                setUser(data.user)
            } else {
                setUser(null)
            }
        } catch (err) {
            setUser(null)
        } finally {
            setLoading(false)
        }
    }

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
        checkAuth()
    }, [])

    const login = (token: string, userData: User) => {
        // Note: token is stored in httpOnly cookie by the server
        setUser(userData)
    }

    const logout = async () => {
        await fetch('/api/auth/logout', { method: 'POST' })
        setUser(null)
        window.location.href = '/login'
    }

    return (
        <AuthContext.Provider value={{
            user, loading, login, logout, checkAuth,
            isSimulationMode, setIsSimulationMode,
            simulatedClasses, setSimulatedClasses,
            baseStats, setBaseStats
        }}>
            {children}
        </AuthContext.Provider>
    )
}

export const useAuth = () => useContext(AuthContext)
