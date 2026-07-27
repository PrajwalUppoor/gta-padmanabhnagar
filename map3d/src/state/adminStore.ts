import { create } from "zustand";

export interface GamePhysicsConfig {
  gravity: number;
  playerWalkSpeed: number;
  playerSprintSpeed: number;
  carTopSpeed: number;
  carAcceleration: number;
  carDriftFactor: number;
  wantedDecayRate: number;
  dayNightSpeed: number;
}

export interface AdminMission {
  id: string;
  title: string;
  description: string;
  rewardCash: number;
  rewardRespect: number;
  targetLat: number;
  targetLng: number;
  objectiveType: "reach_location" | "eliminate" | "deliver";
  isActive: boolean;
}

export interface AdminState {
  // Admin panel visibility
  isAdminOpen: boolean;
  activeTab: "physics" | "missions" | "assets" | "environment" | "economy" | "ai";
  
  // Game Config & Physics
  physics: GamePhysicsConfig;
  
  // Missions
  missions: AdminMission[];
  
  // Environment
  timeOfDay: "morning" | "noon" | "sunset" | "night";
  fogDensity: number;
  rainEnabled: boolean;
  streetLightsOn: boolean;
  
  // Economy
  hospitalFee: number;
  repairCost: number;
  missionRewardMultiplier: number;
  
  // AI Controls
  pedestrianDensity: number;
  trafficDensity: number;
  policeAggressiveLevel: number;
  
  // Actions
  setIsAdminOpen: (open: boolean) => void;
  setActiveTab: (tab: AdminState["activeTab"]) => void;
  updatePhysics: (newPhysics: Partial<GamePhysicsConfig>) => void;
  setTimeOfDay: (time: AdminState["timeOfDay"]) => void;
  setFogDensity: (density: number) => void;
  setRainEnabled: (enabled: boolean) => void;
  setStreetLightsOn: (on: boolean) => void;
  updateEconomy: (economy: { hospitalFee?: number; repairCost?: number; missionRewardMultiplier?: number }) => void;
  updateAI: (ai: { pedestrianDensity?: number; trafficDensity?: number; policeAggressiveLevel?: number }) => void;
  fetchAdminConfig: () => Promise<void>;
  saveAdminConfig: () => Promise<void>;
  addMission: (mission: AdminMission) => Promise<void>;
  deleteMission: (id: string) => Promise<void>;
}

export const useAdminStore = create<AdminState>((set, get) => ({
  isAdminOpen: false,
  activeTab: "physics",
  
  physics: {
    gravity: 9.81,
    playerWalkSpeed: 5.0,
    playerSprintSpeed: 9.0,
    carTopSpeed: 120,
    carAcceleration: 25,
    carDriftFactor: 0.95,
    wantedDecayRate: 0.05,
    dayNightSpeed: 1.0,
  },
  
  missions: [
    {
      id: "mission_1",
      title: "Padmanabhanagar Delivery",
      description: "Deliver hot Masala Dosa from CTR to Banashankari Metro Station before time runs out!",
      rewardCash: 10000,
      rewardRespect: 50,
      targetLat: 12.921,
      targetLng: 77.561,
      objectiveType: "reach_location",
      isActive: true,
    },
    {
      id: "mission_2",
      title: "BMTC Bus Escort",
      description: "Escort the BMTC Electric Bus through 27th Main Road traffic without collision.",
      rewardCash: 25000,
      rewardRespect: 100,
      targetLat: 12.925,
      targetLng: 77.565,
      objectiveType: "deliver",
      isActive: true,
    }
  ],
  
  timeOfDay: "noon",
  fogDensity: 0.002,
  rainEnabled: false,
  streetLightsOn: false,
  
  hospitalFee: 5000,
  repairCost: 2000,
  missionRewardMultiplier: 1.5,
  
  pedestrianDensity: 15,
  trafficDensity: 10,
  policeAggressiveLevel: 2,
  
  setIsAdminOpen: (open) => set({ isAdminOpen: open }),
  setActiveTab: (tab) => set({ activeTab: tab }),
  
  updatePhysics: (newPhysics) =>
    set((state) => ({ physics: { ...state.physics, ...newPhysics } })),
    
  setTimeOfDay: (time) => set({ timeOfDay: time, streetLightsOn: time === "night" || time === "sunset" }),
  setFogDensity: (density) => set({ fogDensity: density }),
  setRainEnabled: (enabled) => set({ rainEnabled: enabled }),
  setStreetLightsOn: (on) => set({ streetLightsOn: on }),
  
  updateEconomy: (economy) =>
    set((state) => ({
      hospitalFee: economy.hospitalFee ?? state.hospitalFee,
      repairCost: economy.repairCost ?? state.repairCost,
      missionRewardMultiplier: economy.missionRewardMultiplier ?? state.missionRewardMultiplier,
    })),
    
  updateAI: (ai) =>
    set((state) => ({
      pedestrianDensity: ai.pedestrianDensity ?? state.pedestrianDensity,
      trafficDensity: ai.trafficDensity ?? state.trafficDensity,
      policeAggressiveLevel: ai.policeAggressiveLevel ?? state.policeAggressiveLevel,
    })),
    
  fetchAdminConfig: async () => {
    try {
      const res = await fetch("/api/admin/config");
      if (res.ok) {
        const data = await res.json();
        if (data.physics) set({ physics: data.physics });
        if (data.missions) set({ missions: data.missions });
        if (data.environment) {
          set({
            timeOfDay: data.environment.timeOfDay || "noon",
            fogDensity: data.environment.fogDensity || 0.002,
            rainEnabled: !!data.environment.rainEnabled,
            streetLightsOn: !!data.environment.streetLightsOn,
          });
        }
      }
    } catch (e) {
      console.warn("Could not fetch admin config from backend, using local defaults.");
    }
  },
  
  saveAdminConfig: async () => {
    try {
      const state = get();
      await fetch("/api/admin/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          physics: state.physics,
          environment: {
            timeOfDay: state.timeOfDay,
            fogDensity: state.fogDensity,
            rainEnabled: state.rainEnabled,
            streetLightsOn: state.streetLightsOn,
          },
          economy: {
            hospitalFee: state.hospitalFee,
            repairCost: state.repairCost,
            missionRewardMultiplier: state.missionRewardMultiplier,
          },
          ai: {
            pedestrianDensity: state.pedestrianDensity,
            trafficDensity: state.trafficDensity,
            policeAggressiveLevel: state.policeAggressiveLevel,
          }
        }),
      });
    } catch (e) {
      console.error("Failed to save admin config to database:", e);
    }
  },
  
  addMission: async (mission) => {
    set((state) => ({ missions: [...state.missions, mission] }));
    try {
      await fetch("/api/admin/missions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(mission),
      });
    } catch (e) {
      console.error("Failed to save mission to server:", e);
    }
  },
  
  deleteMission: async (id) => {
    set((state) => ({ missions: state.missions.filter((m) => m.id !== id) }));
    try {
      await fetch(`/api/admin/missions?id=${id}`, { method: "DELETE" });
    } catch (e) {
      console.error("Failed to delete mission on server:", e);
    }
  },
}));
