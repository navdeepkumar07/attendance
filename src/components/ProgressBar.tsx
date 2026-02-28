export default function ProgressBar({
    progress,
    color = 'var(--primary)',
    height = '8px'
}: {
    progress: number;
    color?: string;
    height?: string;
}) {
    const safeProgress = Math.min(100, Math.max(0, progress))

    return (
        <div style={{
            width: '100%',
            height,
            background: 'var(--border-color)',
            borderRadius: '999px',
            overflow: 'hidden'
        }}>
            <div style={{
                width: `${safeProgress}%`,
                height: '100%',
                background: color,
                transition: 'width 0.5s cubic-bezier(0.25, 0.8, 0.25, 1)',
                borderRadius: '999px'
            }} />
        </div>
    )
}
