import React, { useState, useEffect } from 'react';

const SystemHealthWidget = () => {
    const [health, setHealth] = useState({ database: 'Checking...', uptime: '...' });
    const [responseTime, setResponseTime] = useState(0);

    const fetchHealth = async () => {
        const start = Date.now();
        try {
            const response = await fetch('http://localhost:5000/api/system/health');
            if (!response.ok) throw new Error('Network response was not ok');
            const data = await response.json();
            const end = Date.now();
            setHealth(data);
            setResponseTime(end - start);
        } catch (error) {
            console.error("Failed to fetch system health", error);
            setHealth({ database: 'Offline', uptime: 'Unknown' });
        }
    };

    useEffect(() => {
        fetchHealth(); // Initial fetch
        const interval = setInterval(fetchHealth, 10000); // Fetch every 10 seconds
        return () => clearInterval(interval);
    }, []);

    const isOnline = health.database === 'Online';

    return (
        <div style={{
            background: 'var(--card-bg)',
            border: '1px solid var(--border-color)',
            borderRadius: '12px',
            padding: '20px',
            boxShadow: 'var(--shadow-sm)',
            color: 'var(--text-primary)',
            display: 'flex',
            flexDirection: 'column',
            gap: '15px'
        }}>
            <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '10px' }}>
                <i className="fas fa-server" style={{ color: '#0ea5e9' }}></i>
                System Health & Server Status
            </h3>
            
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '15px' }}>
                
                {/* Database Status */}
                <div style={{ background: 'var(--bg-secondary)', padding: '15px', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <i className="fas fa-database" style={{ color: 'var(--text-secondary)' }}></i>
                        <span style={{ fontWeight: '500' }}>Database Status</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 'bold', color: isOnline ? '#10b981' : '#ef4444' }}>
                        {isOnline ? 'Online' : 'Offline'}
                        <div style={{
                            width: '10px', height: '10px', borderRadius: '50%',
                            background: isOnline ? '#10b981' : '#ef4444',
                            animation: 'blink 1.5s infinite alternate'
                        }}></div>
                    </div>
                </div>

                {/* Server Uptime */}
                <div style={{ background: 'var(--bg-secondary)', padding: '15px', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <i className="fas fa-clock" style={{ color: 'var(--text-secondary)' }}></i>
                        <span style={{ fontWeight: '500' }}>Server Uptime</span>
                    </div>
                    <div style={{ fontWeight: 'bold', color: '#0ea5e9' }}>
                        {health.uptime}
                    </div>
                </div>

                {/* API Response Time */}
                <div style={{ background: 'var(--bg-secondary)', padding: '15px', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <i className="fas fa-network-wired" style={{ color: 'var(--text-secondary)' }}></i>
                        <span style={{ fontWeight: '500' }}>Response Time</span>
                    </div>
                    <div style={{ fontWeight: 'bold', color: responseTime < 100 ? '#10b981' : responseTime < 300 ? '#f59e0b' : '#ef4444' }}>
                        {responseTime} ms
                    </div>
                </div>

            </div>

            <style>{`
                @keyframes blink {
                    0% { opacity: 0.3; }
                    100% { opacity: 1; box-shadow: 0 0 8px ${isOnline ? '#10b981' : '#ef4444'}; }
                }
            `}</style>
        </div>
    );
};

export default SystemHealthWidget;
