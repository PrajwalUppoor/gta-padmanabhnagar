import React, { useState } from "react";
import { useAdminStore } from "@/state/adminStore";
import {
  Sliders,
  Target,
  Car,
  Sun,
  DollarSign,
  Users,
  X,
  Save,
  Plus,
  Trash2,
  Check,
  ShieldAlert,
  CloudRain,
} from "lucide-react";

export function AdminGameEngine() {
  const {
    isAdminOpen,
    setIsAdminOpen,
    activeTab,
    setActiveTab,
    physics,
    updatePhysics,
    missions,
    addMission,
    deleteMission,
    timeOfDay,
    setTimeOfDay,
    fogDensity,
    setFogDensity,
    rainEnabled,
    setRainEnabled,
    streetLightsOn,
    setStreetLightsOn,
    hospitalFee,
    repairCost,
    missionRewardMultiplier,
    updateEconomy,
    pedestrianDensity,
    trafficDensity,
    policeAggressiveLevel,
    updateAI,
    saveAdminConfig,
  } = useAdminStore();

  const [newMission, setNewMission] = useState({
    title: "",
    description: "",
    rewardCash: 15000,
    targetLat: 12.921,
    targetLng: 77.561,
    objectiveType: "reach_location" as const,
  });

  const [savedSuccess, setSavedSuccess] = useState(false);

  if (!isAdminOpen) return null;

  const handleSave = async () => {
    await saveAdminConfig();
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2000);
  };

  const handleCreateMission = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMission.title.trim()) return;
    await addMission({
      id: `mission_${Date.now()}`,
      title: newMission.title,
      description: newMission.description,
      rewardCash: Number(newMission.rewardCash),
      rewardRespect: 50,
      targetLat: Number(newMission.targetLat),
      targetLng: Number(newMission.targetLng),
      objectiveType: newMission.objectiveType,
      isActive: true,
    });
    setNewMission({
      title: "",
      description: "",
      rewardCash: 15000,
      targetLat: 12.921,
      targetLng: 77.561,
      objectiveType: "reach_location",
    });
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(3, 7, 18, 0.85)",
        backdropFilter: "blur(12px)",
        zIndex: 99999,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px",
        fontFamily: "'Inter', system-ui, sans-serif",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: "1100px",
          height: "85vh",
          backgroundColor: "#0f172a",
          border: "2px solid #1e293b",
          borderRadius: "16px",
          display: "flex",
          flexDirection: "column",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.75), 0 0 30px rgba(56, 189, 248, 0.15)",
          overflow: "hidden",
        }}
      >
        {/* Top Header */}
        <div
          style={{
            padding: "20px 28px",
            borderBottom: "1px solid #1e293b",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            background: "linear-gradient(to right, #0f172a, #1e293b)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div
              style={{
                width: "40px",
                height: "40px",
                borderRadius: "10px",
                backgroundColor: "#38bdf8",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#0f172a",
                fontWeight: "bold",
              }}
            >
              ⚙️
            </div>
            <div>
              <h2
                style={{
                  color: "#f8fafc",
                  margin: 0,
                  fontSize: "20px",
                  fontWeight: 800,
                  letterSpacing: "0.5px",
                }}
              >
                ADMIN GAME ENGINE DASHBOARD
              </h2>
              <p style={{ color: "#94a3b8", margin: 0, fontSize: "12px" }}>
                GTA Padmanabhanagar • Runtime Customization & Mission Creator
              </p>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <button
              onClick={handleSave}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                padding: "10px 18px",
                borderRadius: "8px",
                border: "none",
                backgroundColor: savedSuccess ? "#22c55e" : "#38bdf8",
                color: "#0f172a",
                fontWeight: "bold",
                fontSize: "13px",
                cursor: "pointer",
                transition: "all 0.2s ease",
              }}
            >
              {savedSuccess ? <Check size={16} /> : <Save size={16} />}
              {savedSuccess ? "CONFIG SAVED!" : "SAVE ALL CONFIGS"}
            </button>

            <button
              onClick={() => setIsAdminOpen(false)}
              style={{
                padding: "8px",
                borderRadius: "8px",
                border: "1px solid #334155",
                backgroundColor: "transparent",
                color: "#94a3b8",
                cursor: "pointer",
              }}
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Body Container */}
        <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
          {/* Sidebar Tabs */}
          <div
            style={{
              width: "240px",
              borderRight: "1px solid #1e293b",
              padding: "16px 12px",
              display: "flex",
              flexDirection: "column",
              gap: "6px",
              backgroundColor: "#090d16",
            }}
          >
            {[
              { id: "physics", label: "Physics & Rules", icon: Sliders },
              { id: "missions", label: "Missions & Waypoints", icon: Target },
              { id: "assets", label: "Assets & Vehicles", icon: Car },
              { id: "environment", label: "Environment & Weather", icon: Sun },
              { id: "economy", label: "Economy & Shops", icon: DollarSign },
              { id: "ai", label: "Pedestrians & Traffic AI", icon: Users },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "12px",
                    padding: "12px 16px",
                    borderRadius: "10px",
                    border: "none",
                    backgroundColor: isActive ? "#38bdf8" : "transparent",
                    color: isActive ? "#0f172a" : "#94a3b8",
                    fontWeight: isActive ? 700 : 500,
                    fontSize: "13px",
                    cursor: "pointer",
                    textAlign: "left",
                    transition: "all 0.15s ease",
                  }}
                >
                  <Icon size={18} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Main Tab Content */}
          <div
            style={{
              flex: 1,
              padding: "24px 32px",
              overflowY: "auto",
              backgroundColor: "#0f172a",
              color: "#f8fafc",
            }}
          >
            {/* PHYSICS TAB */}
            {activeTab === "physics" && (
              <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
                <h3 style={{ fontSize: "18px", fontWeight: 700, margin: 0, color: "#38bdf8" }}>
                  🎮 Physics & Gameplay Parameters
                </h3>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                    gap: "20px",
                  }}
                >
                  {/* Player Walk Speed */}
                  <div style={{ backgroundColor: "#1e293b", padding: "16px", borderRadius: "10px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                      <span style={{ fontSize: "13px", color: "#cbd5e1" }}>Player Walk Speed</span>
                      <span style={{ fontSize: "13px", color: "#38bdf8", fontWeight: "bold" }}>
                        {physics.playerWalkSpeed} m/s
                      </span>
                    </div>
                    <input
                      type="range"
                      min={2}
                      max={15}
                      step={0.5}
                      value={physics.playerWalkSpeed}
                      onChange={(e) => updatePhysics({ playerWalkSpeed: parseFloat(e.target.value) })}
                      style={{ width: "100%", accentColor: "#38bdf8" }}
                    />
                  </div>

                  {/* Player Sprint Speed */}
                  <div style={{ backgroundColor: "#1e293b", padding: "16px", borderRadius: "10px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                      <span style={{ fontSize: "13px", color: "#cbd5e1" }}>Player Sprint Speed</span>
                      <span style={{ fontSize: "13px", color: "#38bdf8", fontWeight: "bold" }}>
                        {physics.playerSprintSpeed} m/s
                      </span>
                    </div>
                    <input
                      type="range"
                      min={5}
                      max={25}
                      step={0.5}
                      value={physics.playerSprintSpeed}
                      onChange={(e) => updatePhysics({ playerSprintSpeed: parseFloat(e.target.value) })}
                      style={{ width: "100%", accentColor: "#38bdf8" }}
                    />
                  </div>

                  {/* Car Top Speed */}
                  <div style={{ backgroundColor: "#1e293b", padding: "16px", borderRadius: "10px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                      <span style={{ fontSize: "13px", color: "#cbd5e1" }}>Vehicle Top Speed</span>
                      <span style={{ fontSize: "13px", color: "#38bdf8", fontWeight: "bold" }}>
                        {physics.carTopSpeed} km/h
                      </span>
                    </div>
                    <input
                      type="range"
                      min={40}
                      max={220}
                      step={5}
                      value={physics.carTopSpeed}
                      onChange={(e) => updatePhysics({ carTopSpeed: parseFloat(e.target.value) })}
                      style={{ width: "100%", accentColor: "#38bdf8" }}
                    />
                  </div>

                  {/* Car Acceleration */}
                  <div style={{ backgroundColor: "#1e293b", padding: "16px", borderRadius: "10px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                      <span style={{ fontSize: "13px", color: "#cbd5e1" }}>Vehicle Acceleration</span>
                      <span style={{ fontSize: "13px", color: "#38bdf8", fontWeight: "bold" }}>
                        {physics.carAcceleration} m/s²
                      </span>
                    </div>
                    <input
                      type="range"
                      min={5}
                      max={60}
                      step={1}
                      value={physics.carAcceleration}
                      onChange={(e) => updatePhysics({ carAcceleration: parseFloat(e.target.value) })}
                      style={{ width: "100%", accentColor: "#38bdf8" }}
                    />
                  </div>

                  {/* Gravity */}
                  <div style={{ backgroundColor: "#1e293b", padding: "16px", borderRadius: "10px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                      <span style={{ fontSize: "13px", color: "#cbd5e1" }}>Gravity</span>
                      <span style={{ fontSize: "13px", color: "#38bdf8", fontWeight: "bold" }}>
                        {physics.gravity} m/s²
                      </span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={30}
                      step={0.5}
                      value={physics.gravity}
                      onChange={(e) => updatePhysics({ gravity: parseFloat(e.target.value) })}
                      style={{ width: "100%", accentColor: "#38bdf8" }}
                    />
                  </div>

                  {/* Wanted Decay Rate */}
                  <div style={{ backgroundColor: "#1e293b", padding: "16px", borderRadius: "10px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                      <span style={{ fontSize: "13px", color: "#cbd5e1" }}>Police Wanted Cooldown Rate</span>
                      <span style={{ fontSize: "13px", color: "#38bdf8", fontWeight: "bold" }}>
                        {physics.wantedDecayRate} /s
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.01}
                      max={0.5}
                      step={0.01}
                      value={physics.wantedDecayRate}
                      onChange={(e) => updatePhysics({ wantedDecayRate: parseFloat(e.target.value) })}
                      style={{ width: "100%", accentColor: "#38bdf8" }}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* MISSIONS TAB */}
            {activeTab === "missions" && (
              <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
                <h3 style={{ fontSize: "18px", fontWeight: 700, margin: 0, color: "#38bdf8" }}>
                  🎯 Missions & Waypoint Manager
                </h3>

                {/* Create New Mission Form */}
                <form
                  onSubmit={handleCreateMission}
                  style={{
                    backgroundColor: "#1e293b",
                    padding: "20px",
                    borderRadius: "12px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "14px",
                  }}
                >
                  <h4 style={{ margin: 0, fontSize: "14px", color: "#f8fafc", fontWeight: 700 }}>
                    ➕ Add New Custom Mission
                  </h4>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                    <div>
                      <label style={{ fontSize: "11px", color: "#94a3b8", display: "block" }}>Mission Title</label>
                      <input
                        type="text"
                        placeholder="e.g., Silk Board Traffic Rush"
                        value={newMission.title}
                        onChange={(e) => setNewMission({ ...newMission, title: e.target.value })}
                        style={{
                          width: "100%",
                          padding: "8px 12px",
                          borderRadius: "6px",
                          border: "1px solid #334155",
                          backgroundColor: "#0f172a",
                          color: "#fff",
                          fontSize: "13px",
                          boxSizing: "border-box",
                        }}
                        required
                      />
                    </div>

                    <div>
                      <label style={{ fontSize: "11px", color: "#94a3b8", display: "block" }}>Reward (₹)</label>
                      <input
                        type="number"
                        value={newMission.rewardCash}
                        onChange={(e) => setNewMission({ ...newMission, rewardCash: Number(e.target.value) })}
                        style={{
                          width: "100%",
                          padding: "8px 12px",
                          borderRadius: "6px",
                          border: "1px solid #334155",
                          backgroundColor: "#0f172a",
                          color: "#fff",
                          fontSize: "13px",
                          boxSizing: "border-box",
                        }}
                      />
                    </div>
                  </div>

                  <div>
                    <label style={{ fontSize: "11px", color: "#94a3b8", display: "block" }}>Description</label>
                    <input
                      type="text"
                      placeholder="Brief mission details..."
                      value={newMission.description}
                      onChange={(e) => setNewMission({ ...newMission, description: e.target.value })}
                      style={{
                        width: "100%",
                        padding: "8px 12px",
                        borderRadius: "6px",
                        border: "1px solid #334155",
                        backgroundColor: "#0f172a",
                        color: "#fff",
                        fontSize: "13px",
                        boxSizing: "border-box",
                      }}
                    />
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "12px" }}>
                    <div>
                      <label style={{ fontSize: "11px", color: "#94a3b8", display: "block" }}>Target Latitude</label>
                      <input
                        type="number"
                        step="0.0001"
                        value={newMission.targetLat}
                        onChange={(e) => setNewMission({ ...newMission, targetLat: Number(e.target.value) })}
                        style={{
                          width: "100%",
                          padding: "8px 12px",
                          borderRadius: "6px",
                          border: "1px solid #334155",
                          backgroundColor: "#0f172a",
                          color: "#fff",
                          fontSize: "13px",
                          boxSizing: "border-box",
                        }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: "11px", color: "#94a3b8", display: "block" }}>Target Longitude</label>
                      <input
                        type="number"
                        step="0.0001"
                        value={newMission.targetLng}
                        onChange={(e) => setNewMission({ ...newMission, targetLng: Number(e.target.value) })}
                        style={{
                          width: "100%",
                          padding: "8px 12px",
                          borderRadius: "6px",
                          border: "1px solid #334155",
                          backgroundColor: "#0f172a",
                          color: "#fff",
                          fontSize: "13px",
                          boxSizing: "border-box",
                        }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: "11px", color: "#94a3b8", display: "block" }}>Objective Type</label>
                      <select
                        value={newMission.objectiveType}
                        onChange={(e) => setNewMission({ ...newMission, objectiveType: e.target.value as any })}
                        style={{
                          width: "100%",
                          padding: "8px 12px",
                          borderRadius: "6px",
                          border: "1px solid #334155",
                          backgroundColor: "#0f172a",
                          color: "#fff",
                          fontSize: "13px",
                          boxSizing: "border-box",
                        }}
                      >
                        <option value="reach_location">Reach Location</option>
                        <option value="deliver">Deliver Package</option>
                        <option value="eliminate">Eliminate Target</option>
                      </select>
                    </div>
                  </div>

                  <button
                    type="submit"
                    style={{
                      padding: "10px",
                      borderRadius: "6px",
                      border: "none",
                      backgroundColor: "#38bdf8",
                      color: "#0f172a",
                      fontWeight: "bold",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "6px",
                    }}
                  >
                    <Plus size={16} /> CREATE MISSION
                  </button>
                </form>

                {/* Existing Missions List */}
                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                  <h4 style={{ margin: 0, fontSize: "14px", color: "#94a3b8" }}>ACTIVE MISSIONS LIST</h4>
                  {missions.map((m) => (
                    <div
                      key={m.id}
                      style={{
                        backgroundColor: "#1e293b",
                        padding: "14px 18px",
                        borderRadius: "8px",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: "bold", fontSize: "14px", color: "#f8fafc" }}>{m.title}</div>
                        <div style={{ fontSize: "12px", color: "#94a3b8", marginTop: "2px" }}>{m.description}</div>
                        <div style={{ fontSize: "11px", color: "#22c55e", marginTop: "4px" }}>
                          Reward: ₹{m.rewardCash.toLocaleString()} • Coords: ({m.targetLat}, {m.targetLng})
                        </div>
                      </div>

                      <button
                        onClick={() => deleteMission(m.id)}
                        style={{
                          padding: "8px",
                          borderRadius: "6px",
                          border: "1px solid #ef4444",
                          backgroundColor: "rgba(239, 68, 68, 0.1)",
                          color: "#ef4444",
                          cursor: "pointer",
                        }}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ASSETS & VEHICLES TAB */}
            {activeTab === "assets" && (
              <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
                <h3 style={{ fontSize: "18px", fontWeight: 700, margin: 0, color: "#38bdf8" }}>
                  🚗 Vehicle Models & Asset Spawner
                </h3>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "16px" }}>
                  {[
                    { name: "Tata Safari 2021", file: "2021_tata_safari.glb", type: "SUV" },
                    { name: "Auto Rickshaw (Green)", file: "auto_rickshaw_green.glb", type: "3-Wheeler" },
                    { name: "Royal Enfield Bullet", file: "bike_-_royal_enfield.glb", type: "Motorcycle" },
                    { name: "BMTC Electric Bus", file: "bmtc-bus-pnagar.glb", type: "Public Transport" },
                    { name: "Maruti Suzuki Alto K10", file: "2024_maruti_suzuki_alto_k10_vxi.glb", type: "Hatchback" },
                    { name: "Hyundai Creta 2023", file: "2023_hyundai_creta.glb", type: "SUV" },
                    { name: "Maruti 800 Retro", file: "maruti_800_ac.glb", type: "Classic" },
                    { name: "Tata Nano", file: "tata_nano.glb", type: "Compact" },
                  ].map((v, i) => (
                    <div
                      key={i}
                      style={{
                        backgroundColor: "#1e293b",
                        padding: "14px",
                        borderRadius: "10px",
                        border: "1px solid #334155",
                      }}
                    >
                      <div style={{ fontSize: "14px", fontWeight: "bold", color: "#f8fafc" }}>{v.name}</div>
                      <div style={{ fontSize: "11px", color: "#38bdf8", marginTop: "2px" }}>Category: {v.type}</div>
                      <div style={{ fontSize: "10px", color: "#64748b", marginTop: "6px", fontFamily: "monospace" }}>
                        {v.file}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ENVIRONMENT & WEATHER TAB */}
            {activeTab === "environment" && (
              <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
                <h3 style={{ fontSize: "18px", fontWeight: 700, margin: 0, color: "#38bdf8" }}>
                  🌤 Environment, Lighting & Weather Controls
                </h3>

                {/* Time of Day */}
                <div>
                  <label style={{ fontSize: "13px", color: "#cbd5e1", display: "block", marginBottom: "10px" }}>
                    Select Time of Day
                  </label>
                  <div style={{ display: "flex", gap: "12px" }}>
                    {(["morning", "noon", "sunset", "night"] as const).map((t) => (
                      <button
                        key={t}
                        onClick={() => setTimeOfDay(t)}
                        style={{
                          flex: 1,
                          padding: "12px",
                          borderRadius: "8px",
                          border: timeOfDay === t ? "2px solid #38bdf8" : "1px solid #334155",
                          backgroundColor: timeOfDay === t ? "rgba(56, 189, 248, 0.15)" : "#1e293b",
                          color: timeOfDay === t ? "#38bdf8" : "#cbd5e1",
                          fontWeight: "bold",
                          textTransform: "uppercase",
                          cursor: "pointer",
                        }}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Fog Density */}
                <div style={{ backgroundColor: "#1e293b", padding: "16px", borderRadius: "10px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                    <span style={{ fontSize: "13px", color: "#cbd5e1" }}>Atmospheric Fog Density</span>
                    <span style={{ fontSize: "13px", color: "#38bdf8", fontWeight: "bold" }}>{fogDensity}</span>
                  </div>
                  <input
                    type="range"
                    min={0.0005}
                    max={0.01}
                    step={0.0005}
                    value={fogDensity}
                    onChange={(e) => setFogDensity(parseFloat(e.target.value))}
                    style={{ width: "100%", accentColor: "#38bdf8" }}
                  />
                </div>

                {/* Toggles */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                  <button
                    onClick={() => setRainEnabled(!rainEnabled)}
                    style={{
                      padding: "16px",
                      borderRadius: "10px",
                      border: rainEnabled ? "2px solid #38bdf8" : "1px solid #334155",
                      backgroundColor: rainEnabled ? "rgba(56, 189, 248, 0.15)" : "#1e293b",
                      color: rainEnabled ? "#38bdf8" : "#94a3b8",
                      fontWeight: "bold",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "10px",
                    }}
                  >
                    <CloudRain size={20} /> Monsoon Rain: {rainEnabled ? "ENABLED" : "DISABLED"}
                  </button>

                  <button
                    onClick={() => setStreetLightsOn(!streetLightsOn)}
                    style={{
                      padding: "16px",
                      borderRadius: "10px",
                      border: streetLightsOn ? "2px solid #fbbf24" : "1px solid #334155",
                      backgroundColor: streetLightsOn ? "rgba(251, 191, 36, 0.15)" : "#1e293b",
                      color: streetLightsOn ? "#fbbf24" : "#94a3b8",
                      fontWeight: "bold",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "10px",
                    }}
                  >
                    <Sun size={20} /> Street Lights: {streetLightsOn ? "ON" : "OFF"}
                  </button>
                </div>
              </div>
            )}

            {/* ECONOMY TAB */}
            {activeTab === "economy" && (
              <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
                <h3 style={{ fontSize: "18px", fontWeight: 700, margin: 0, color: "#38bdf8" }}>
                  💰 Economy & Shop Settings
                </h3>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "16px" }}>
                  <div style={{ backgroundColor: "#1e293b", padding: "16px", borderRadius: "10px" }}>
                    <label style={{ fontSize: "12px", color: "#94a3b8", display: "block" }}>
                      Hospital Wasted Fee (₹)
                    </label>
                    <input
                      type="number"
                      value={hospitalFee}
                      onChange={(e) => updateEconomy({ hospitalFee: Number(e.target.value) })}
                      style={{
                        width: "100%",
                        padding: "8px",
                        borderRadius: "6px",
                        border: "1px solid #334155",
                        backgroundColor: "#0f172a",
                        color: "#fff",
                        marginTop: "6px",
                        fontSize: "14px",
                        boxSizing: "border-box",
                      }}
                    />
                  </div>

                  <div style={{ backgroundColor: "#1e293b", padding: "16px", borderRadius: "10px" }}>
                    <label style={{ fontSize: "12px", color: "#94a3b8", display: "block" }}>
                      Vehicle Repair Cost (₹)
                    </label>
                    <input
                      type="number"
                      value={repairCost}
                      onChange={(e) => updateEconomy({ repairCost: Number(e.target.value) })}
                      style={{
                        width: "100%",
                        padding: "8px",
                        borderRadius: "6px",
                        border: "1px solid #334155",
                        backgroundColor: "#0f172a",
                        color: "#fff",
                        marginTop: "6px",
                        fontSize: "14px",
                        boxSizing: "border-box",
                      }}
                    />
                  </div>

                  <div style={{ backgroundColor: "#1e293b", padding: "16px", borderRadius: "10px" }}>
                    <label style={{ fontSize: "12px", color: "#94a3b8", display: "block" }}>
                      Mission Payout Multiplier
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={missionRewardMultiplier}
                      onChange={(e) => updateEconomy({ missionRewardMultiplier: Number(e.target.value) })}
                      style={{
                        width: "100%",
                        padding: "8px",
                        borderRadius: "6px",
                        border: "1px solid #334155",
                        backgroundColor: "#0f172a",
                        color: "#fff",
                        marginTop: "6px",
                        fontSize: "14px",
                        boxSizing: "border-box",
                      }}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* AI TAB */}
            {activeTab === "ai" && (
              <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
                <h3 style={{ fontSize: "18px", fontWeight: 700, margin: 0, color: "#38bdf8" }}>
                  👥 Pedestrians & Police Traffic AI
                </h3>

                <div style={{ backgroundColor: "#1e293b", padding: "16px", borderRadius: "10px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                    <span style={{ fontSize: "13px", color: "#cbd5e1" }}>Pedestrian Density Count</span>
                    <span style={{ fontSize: "13px", color: "#38bdf8", fontWeight: "bold" }}>
                      {pedestrianDensity}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={50}
                    value={pedestrianDensity}
                    onChange={(e) => updateAI({ pedestrianDensity: parseInt(e.target.value) })}
                    style={{ width: "100%", accentColor: "#38bdf8" }}
                  />
                </div>

                <div style={{ backgroundColor: "#1e293b", padding: "16px", borderRadius: "10px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                    <span style={{ fontSize: "13px", color: "#cbd5e1" }}>Traffic Vehicle Density</span>
                    <span style={{ fontSize: "13px", color: "#38bdf8", fontWeight: "bold" }}>{trafficDensity}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={30}
                    value={trafficDensity}
                    onChange={(e) => updateAI({ trafficDensity: parseInt(e.target.value) })}
                    style={{ width: "100%", accentColor: "#38bdf8" }}
                  />
                </div>

                <div style={{ backgroundColor: "#1e293b", padding: "16px", borderRadius: "10px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                    <span style={{ fontSize: "13px", color: "#cbd5e1" }}>Police Aggressiveness Level</span>
                    <span style={{ fontSize: "13px", color: "#ef4444", fontWeight: "bold" }}>
                      Level {policeAggressiveLevel}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={5}
                    value={policeAggressiveLevel}
                    onChange={(e) => updateAI({ policeAggressiveLevel: parseInt(e.target.value) })}
                    style={{ width: "100%", accentColor: "#ef4444" }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
