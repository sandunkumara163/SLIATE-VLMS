import React from 'react';

const SubjectProgressBar = ({ subjectName, completedHours, totalHours }) => {
  // If totalHours is not available or zero, we still show the bar but maxed at 100% or just a basic display
  const target = totalHours > 0 ? totalHours : 0;
  const percentage = target > 0 ? Math.min(Math.round((completedHours / target) * 100), 100) : 0;
  
  const isComplete = percentage >= 100;
  
  // Dynamic styles
  const barColor = isComplete ? '#10b981' : '#3b82f6'; // Emerald green if complete, otherwise blue
  const glowColor = isComplete ? 'rgba(16, 185, 129, 0.4)' : 'rgba(59, 130, 246, 0.4)';
  
  return (
    <div style={{
      background: 'var(--card-bg)',
      border: '1px solid var(--border-color)',
      borderRadius: '8px',
      padding: '15px 20px',
      marginBottom: '15px',
      boxShadow: '0 4px 6px rgba(0, 0, 0, 0.05)'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
        <h5 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <i className="fas fa-book" style={{ color: '#0369a1' }}></i>
          {subjectName}
        </h5>
        <span style={{ 
          fontSize: '0.85rem', 
          fontWeight: 'bold', 
          color: isComplete ? '#10b981' : 'var(--text-secondary)',
          background: isComplete ? 'rgba(16, 185, 129, 0.1)' : 'rgba(148, 163, 184, 0.1)',
          padding: '4px 10px',
          borderRadius: '20px'
        }}>
          {target > 0 ? `${completedHours} / ${target} Hours Completed - ${percentage}%` : `${completedHours} Hours Completed`}
        </span>
      </div>
      
      {target > 0 && (
        <div style={{ 
          width: '100%', 
          height: '10px', 
          background: 'var(--bg-secondary)', 
          borderRadius: '50px',
          overflow: 'hidden',
          boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.1)'
        }}>
          <div style={{
            width: `${percentage}%`,
            height: '100%',
            background: barColor,
            borderRadius: '50px',
            boxShadow: `0 0 10px ${glowColor}`,
            transition: 'width 1s ease-in-out, background-color 0.5s ease'
          }}></div>
        </div>
      )}
    </div>
  );
};

export default SubjectProgressBar;
