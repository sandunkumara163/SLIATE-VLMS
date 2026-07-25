import React from 'react';

const QuickActionsWidget = ({ onExportApps, onExportPayments, onNewAnnouncement }) => {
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
            gap: '15px',
            height: '100%', // Ensure it stretches if grid item
        }}>
            <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '10px' }}>
                <i className="fas fa-bolt" style={{ color: '#facc15' }}></i>
                Quick Actions
            </h3>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '5px' }}>
                <button 
                    className="quick-action-btn"
                    onClick={onExportApps}
                >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div className="icon-box" style={{ background: 'rgba(56, 189, 248, 0.1)', color: '#38bdf8' }}>
                            <i className="fas fa-file-csv"></i>
                        </div>
                        <span>⬇️ Export Today's Applications (CSV)</span>
                    </div>
                    <i className="fas fa-chevron-right" style={{ color: 'var(--text-secondary)' }}></i>
                </button>

                <button 
                    className="quick-action-btn"
                    onClick={onExportPayments}
                >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div className="icon-box" style={{ background: 'rgba(74, 222, 128, 0.1)', color: '#4ade80' }}>
                            <i className="fas fa-file-invoice-dollar"></i>
                        </div>
                        <span>⬇️ Export Recent Payments (CSV)</span>
                    </div>
                    <i className="fas fa-chevron-right" style={{ color: 'var(--text-secondary)' }}></i>
                </button>

                <button 
                    className="quick-action-btn"
                    onClick={onNewAnnouncement}
                >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div className="icon-box" style={{ background: 'rgba(248, 113, 113, 0.1)', color: '#f87171' }}>
                            <i className="fas fa-bullhorn"></i>
                        </div>
                        <span>➕ Add New Announcement</span>
                    </div>
                    <i className="fas fa-chevron-right" style={{ color: 'var(--text-secondary)' }}></i>
                </button>
            </div>

            <style>{`
                .quick-action-btn {
                    background: var(--bg-secondary);
                    border: 1px solid var(--border-color);
                    border-radius: 8px;
                    padding: 12px 15px;
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    color: var(--text-primary);
                    cursor: pointer;
                    transition: all 0.2s ease;
                    text-align: left;
                    font-size: 0.95rem;
                    font-weight: 500;
                    width: 100%;
                }
                .quick-action-btn:hover {
                    background: var(--sidebar-hover);
                    border-color: var(--accent-blue);
                    transform: translateY(-2px);
                    box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
                }
                .icon-box {
                    width: 36px;
                    height: 36px;
                    border-radius: 8px;
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    font-size: 1.1rem;
                }
            `}</style>
        </div>
    );
};

export default QuickActionsWidget;
