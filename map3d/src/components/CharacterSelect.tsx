import React from "react";
import { useCarStore } from "@/state/carStore";
import { User, Shield, Bike, Truck, Check, X, Sparkles } from "lucide-react";

export interface CharacterOption {
  id: string;
  name: string;
  role: string;
  model: string;
  desc: string;
  badge: string;
  color: string;
  icon: any;
  stats: {
    sprintBonus: string;
    healthBonus: string;
    respectBonus: string;
  };
}

export const CHARACTERS: CharacterOption[] = [
  {
    id: "citizen",
    name: "Prajwal (Local Citizen)",
    role: "Resident",
    model: "/human.glb",
    desc: "South Bangalore local resident. Knows every narrow cross road and shortcut in Padmanabhanagar.",
    badge: "STANDARD",
    color: "#38bdf8",
    icon: User,
    stats: { sprintBonus: "+0%", healthBonus: "100 HP", respectBonus: "1.0x" },
  },
  {
    id: "police",
    name: "Inspector Kumar",
    role: "Bengaluru City Police",
    model: "/human.glb",
    desc: "Duty officer from Banashankari Police Station. Wanted star cooldown is 50% faster.",
    badge: "POLICE BONUS",
    color: "#ef4444",
    icon: Shield,
    stats: { sprintBonus: "+15%", healthBonus: "120 HP", respectBonus: "1.5x" },
  },
  {
    id: "auto_driver",
    name: "Manja (Namma Auto)",
    role: "Auto Driver",
    model: "/human.glb",
    desc: "Veteran Auto Rickshaw driver. Auto Rickshaw driving speed & maneuverability +25%.",
    badge: "BOOST VEHICLE",
    color: "#f59e0b",
    icon: Truck,
    stats: { sprintBonus: "+10%", healthBonus: "100 HP", respectBonus: "1.2x" },
  },
  {
    id: "delivery",
    name: "Ramesh (Swiggy Hero)",
    role: "Delivery Partner",
    model: "/human.glb",
    desc: "Express delivery runner. Earns 2x cash reward on all delivery missions.",
    badge: "2X CASH",
    color: "#22c55e",
    icon: Bike,
    stats: { sprintBonus: "+25%", healthBonus: "100 HP", respectBonus: "2.0x" },
  },
];

export function CharacterSelect() {
  const {
    isCharacterSelectOpen,
    setIsCharacterSelectOpen,
    selectedCharacter,
    setSelectedCharacter,
  } = useCarStore();

  if (!isCharacterSelectOpen) return null;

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
          maxWidth: "960px",
          backgroundColor: "#0f172a",
          border: "2px solid #1e293b",
          borderRadius: "16px",
          display: "flex",
          flexDirection: "column",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.8), 0 0 30px rgba(56, 189, 248, 0.15)",
          overflow: "hidden",
        }}
      >
        {/* Header */}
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
              <Sparkles size={22} />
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
                SELECT CHARACTER & ROLE
              </h2>
              <p style={{ color: "#94a3b8", margin: 0, fontSize: "12px" }}>
                Choose your avatar persona and special perks in Padmanabhanagar
              </p>
            </div>
          </div>

          <button
            onClick={() => setIsCharacterSelectOpen(false)}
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

        {/* Character Cards Grid */}
        <div
          style={{
            padding: "24px",
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
            gap: "16px",
          }}
        >
          {CHARACTERS.map((char) => {
            const Icon = char.icon;
            const isSelected = selectedCharacter === char.model && char.id === "citizen"; // Or matched by ID/model

            return (
              <div
                key={char.id}
                onClick={() => setSelectedCharacter(char.model)}
                style={{
                  backgroundColor: isSelected ? "rgba(56, 189, 248, 0.1)" : "#1e293b",
                  border: isSelected ? `2px solid ${char.color}` : "1px solid #334155",
                  borderRadius: "12px",
                  padding: "18px",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  cursor: "pointer",
                  transition: "all 0.2s ease",
                  position: "relative",
                }}
              >
                {/* Badge */}
                <span
                  style={{
                    position: "absolute",
                    top: "12px",
                    right: "12px",
                    backgroundColor: char.color,
                    color: "#0f172a",
                    fontSize: "9px",
                    fontWeight: 900,
                    padding: "3px 8px",
                    borderRadius: "12px",
                    letterSpacing: "0.5px",
                  }}
                >
                  {char.badge}
                </span>

                <div>
                  <div
                    style={{
                      width: "48px",
                      height: "48px",
                      borderRadius: "12px",
                      backgroundColor: "rgba(255, 255, 255, 0.05)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: char.color,
                      marginBottom: "12px",
                    }}
                  >
                    <Icon size={26} />
                  </div>

                  <h3 style={{ margin: "0 0 2px 0", fontSize: "15px", color: "#f8fafc", fontWeight: 700 }}>
                    {char.name}
                  </h3>
                  <div style={{ fontSize: "11px", color: char.color, fontWeight: "bold", marginBottom: "8px" }}>
                    {char.role}
                  </div>
                  <p style={{ fontSize: "11px", color: "#94a3b8", lineHeight: 1.4, margin: "0 0 14px 0" }}>
                    {char.desc}
                  </p>
                </div>

                <div>
                  {/* Stats */}
                  <div
                    style={{
                      backgroundColor: "rgba(15, 23, 42, 0.6)",
                      padding: "8px 10px",
                      borderRadius: "6px",
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: "10px",
                      color: "#cbd5e1",
                      marginBottom: "12px",
                    }}
                  >
                    <span>Sprint: {char.stats.sprintBonus}</span>
                    <span>Payout: {char.stats.respectBonus}</span>
                  </div>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedCharacter(char.model);
                      setIsCharacterSelectOpen(false);
                    }}
                    style={{
                      width: "100%",
                      padding: "8px",
                      borderRadius: "6px",
                      border: "none",
                      backgroundColor: isSelected ? char.color : "#334155",
                      color: isSelected ? "#0f172a" : "#f8fafc",
                      fontWeight: "bold",
                      fontSize: "12px",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "6px",
                    }}
                  >
                    {isSelected ? <Check size={14} /> : null}
                    {isSelected ? "ACTIVE AVATAR" : "SELECT ROLE"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
