import React, { useEffect, useState } from 'react';
import { useMissionStore } from '@/state/missionStore';
import { useCarStore } from '@/state/carStore';

export function MissionUI() {
  const activeMission = useMissionStore(state => state.activeMission);
  const missionTimeRemaining = useMissionStore(state => state.missionTimeRemaining);
  const isMissionComplete = useMissionStore(state => state.isMissionComplete);
  const finishMission = useMissionStore(state => state.finishMission);
  const { setCash, cash } = useCarStore();
  
  const [showReward, setShowReward] = useState(false);
  const [rewardAmount, setRewardAmount] = useState(0);

  useEffect(() => {
    if (isMissionComplete && activeMission) {
      setShowReward(true);
      setRewardAmount(activeMission.rewardCash || 0);
      setCash(cash + (activeMission.rewardCash || 0));
      
      const timer = setTimeout(() => {
        setShowReward(false);
        finishMission();
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [isMissionComplete, activeMission, setCash, cash, finishMission]);

  if (!activeMission && !showReward) return null;

  return (
    <div style={{
      position: 'absolute',
      left: '20px',
      top: '50%',
      transform: 'translateY(-50%)',
      width: '300px',
      background: 'rgba(0, 0, 0, 0.7)',
      border: '2px solid rgba(255, 255, 255, 0.2)',
      borderRadius: '8px',
      padding: '16px',
      color: 'white',
      fontFamily: 'monospace',
      pointerEvents: 'none',
      zIndex: 10,
    }}>
      {showReward ? (
        <div style={{ textAlign: 'center' }}>
          <h2 style={{ color: '#fbbf24', margin: '0 0 10px 0', fontSize: '24px' }}>MISSION PASSED!</h2>
          <p style={{ margin: '0', fontSize: '18px' }}>Reward: <span style={{ color: '#10b981' }}>₹{rewardAmount}</span></p>
        </div>
      ) : activeMission && (
        <>
          <div style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.3)', paddingBottom: '8px', marginBottom: '12px' }}>
            <h3 style={{ margin: '0', color: '#fbbf24', fontSize: '16px', textTransform: 'uppercase' }}>
              {activeMission.title}
            </h3>
            {missionTimeRemaining !== null && (
              <div style={{ color: missionTimeRemaining < 30 ? '#ef4444' : 'white', fontSize: '18px', fontWeight: 'bold', marginTop: '4px' }}>
                ⏱ {Math.floor(missionTimeRemaining / 60).toString().padStart(2, '0')}:
                {Math.floor(missionTimeRemaining % 60).toString().padStart(2, '0')}
              </div>
            )}
          </div>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {activeMission.objectives.map((obj, index) => (
              <div 
                key={obj.id} 
                style={{ 
                  display: 'flex', 
                  alignItems: 'flex-start',
                  opacity: obj.completed ? 0.5 : (index === activeMission.currentObjectiveIndex ? 1 : 0.3),
                  textDecoration: obj.completed ? 'line-through' : 'none'
                }}
              >
                <span style={{ marginRight: '8px', color: obj.completed ? '#10b981' : (index === activeMission.currentObjectiveIndex ? '#fbbf24' : 'white') }}>
                  {obj.completed ? '✓' : (index === activeMission.currentObjectiveIndex ? '▶' : '○')}
                </span>
                <span style={{ fontSize: '14px', lineHeight: '1.4' }}>{obj.text}</span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default MissionUI;
