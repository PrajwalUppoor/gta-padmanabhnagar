import { create } from "zustand";

export type MissionType = 'story' | 'side' | 'random';

export type MissionObjective = {
  id: string;
  text: string;
  targetLat?: number;
  targetLng?: number;
  completed: boolean;
};

export type Mission = {
  id: string;
  title: string;
  type: MissionType;
  objectives: MissionObjective[];
  currentObjectiveIndex: number;
  timeLimit?: number; // in seconds
  rewardCash?: number;
};

type MissionStore = {
  activeMission: Mission | null;
  missionTimeRemaining: number | null;
  isMissionComplete: boolean;
  startMission: (mission: Mission) => void;
  completeObjective: (objectiveId: string) => void;
  failMission: () => void;
  finishMission: () => void;
  tickTimer: (delta: number) => void;
};

export const useMissionStore = create<MissionStore>((set, get) => ({
  activeMission: null,
  missionTimeRemaining: null,
  isMissionComplete: false,
  
  startMission: (mission) => set({
    activeMission: mission,
    missionTimeRemaining: mission.timeLimit || null,
    isMissionComplete: false,
  }),
  
  completeObjective: (objectiveId) => set((state) => {
    if (!state.activeMission) return state;
    
    const newObjectives = state.activeMission.objectives.map(obj => 
      obj.id === objectiveId ? { ...obj, completed: true } : obj
    );
    
    const allCompleted = newObjectives.every(obj => obj.completed);
    let newIndex = state.activeMission.currentObjectiveIndex;
    
    if (newObjectives[newIndex]?.completed) {
      newIndex++;
    }
    
    return {
      activeMission: {
        ...state.activeMission,
        objectives: newObjectives,
        currentObjectiveIndex: newIndex,
      },
      isMissionComplete: allCompleted,
    };
  }),
  
  failMission: () => set({
    activeMission: null,
    missionTimeRemaining: null,
    isMissionComplete: false,
  }),
  
  finishMission: () => set((state) => {
    // Add logic to give reward via carStore here if needed
    // We'd probably need to import useCarStore and call setCash
    return {
      activeMission: null,
      missionTimeRemaining: null,
      isMissionComplete: false,
    };
  }),
  
  tickTimer: (delta) => set((state) => {
    if (state.missionTimeRemaining !== null && state.missionTimeRemaining > 0) {
      const newTime = state.missionTimeRemaining - delta;
      if (newTime <= 0) {
        // Time up, fail mission
        return {
          activeMission: null,
          missionTimeRemaining: null,
          isMissionComplete: false,
        };
      }
      return { missionTimeRemaining: newTime };
    }
    return state;
  }),
}));
