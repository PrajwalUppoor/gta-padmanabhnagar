import React, { useEffect, useState, useRef } from "react";
import { useCarStore } from "@/state/carStore";
import { useMissionStore } from "@/state/missionStore";
import { Key, Shield, Eye, Flame, Trash2, Zap, Cloud, Compass, Star, Heart, DollarSign } from "lucide-react";

// List of available cheat codes
const CHEAT_CODES = [
  { code: "hesooyam", name: "HEAL & CASH", desc: "Refills health to 100 & adds ₹250,000 cash" },
  { code: "baguvix", name: "GOD MODE", desc: "Toggle invincibility (ignore damage)" },
  { code: "leavemealone", name: "CLEAR WANTED LEVEL", desc: "Sets wanted level to 0 stars" },
  { code: "bringiton", name: "MAX WANTED LEVEL", desc: "Sets wanted level to 5 stars" },
  { code: "speedfreak", name: "SUPER SPEED", desc: "Toggle 2.5x speed/accel for walking/sprint/vehicles" },
  { code: "rocketman", name: "JETPACK", desc: "Toggle flying (Space: Up, Shift: Down)" },
  { code: "jetpack", name: "JETPACK", desc: "Toggle flying (Space: Up, Shift: Down)" },
  // Spawners
  { code: "panzer", name: "SPAWN BMW M3", desc: "Spawns a luxury BMW M3 vehicle" },
  { code: "spawnauto", name: "SPAWN AUTO", desc: "Spawns an Auto Rickshaw" },
  { code: "spawnbus", name: "SPAWN BMTC BUS", desc: "Spawns a BMTC Bus" },
  { code: "spawncreta", name: "SPAWN CRETA", desc: "Spawns a Hyundai Creta" },
  { code: "spawnpolice", name: "SPAWN POLICE", desc: "Spawns a Police Cruiser" },
  { code: "spawnamber", name: "SPAWN AMBULANCE", desc: "Spawns an Ambulance" },
  { code: "spawntaxi", name: "SPAWN TAXI", desc: "Spawns a Taxi Cab" },
  // Teleports
  { code: "gta-home", name: "TELEPORT HOME", desc: "Teleports to spawn coords" },
  { code: "gta-park", name: "TELEPORT PARK", desc: "Teleports to Padmanabhanagar Park" },
  { code: "gta-bmtc", name: "TELEPORT BUS STAND", desc: "Teleports to BMTC Bus Depot" },
  { code: "gta-devegowda", name: "TELEPORT DEVEGOWDA", desc: "Teleports to Devegowda Petrol Bunk" },
  { code: "gta-temple", name: "TELEPORT TEMPLE", desc: "Teleports to local temple" },
  // Missions
  { code: "startmission", name: "TEST MISSION", desc: "Starts a test pizza delivery mission" },
];

export function CheatConsole() {
  const [isOpen, setIsOpen] = useState(false);
  const [activeNotification, setActiveNotification] = useState<string | null>(null);
  const [typedBuffer, setTypedBuffer] = useState("");
  const notificationTimeout = useRef<any>(null);

  // Store actions
  const health = useCarStore((state) => state.health);
  const setHealth = useCarStore((state) => state.setHealth);
  const wantedStars = useCarStore((state) => state.wantedStars);
  const setWantedStars = useCarStore((state) => state.setWantedStars);
  const cash = useCarStore((state) => state.cash);
  const setCash = useCarStore((state) => state.setCash);
  
  const godMode = useCarStore((state) => state.godMode);
  const setGodMode = useCarStore((state) => state.setGodMode);
  const superSpeed = useCarStore((state) => state.superSpeed);
  const setSuperSpeed = useCarStore((state) => state.setSuperSpeed);
  const jetpack = useCarStore((state) => state.jetpack);
  const setJetpack = useCarStore((state) => state.setJetpack);
  
  const teleportTo = useCarStore((state) => state.teleportTo);
  const addCustomVehicle = useCarStore((state) => state.addCustomVehicle);
  const playerCoords = useCarStore((state) => state.playerCoords);

  // Mission actions
  const startMission = useMissionStore((state) => state.startMission);

  // Trigger notification popup
  const showNotification = (cheatName: string) => {
    if (notificationTimeout.current) clearTimeout(notificationTimeout.current);
    setActiveNotification(cheatName);
    notificationTimeout.current = setTimeout(() => {
      setActiveNotification(null);
    }, 3000);
  };

  // Activate cheat function
  const activateCheat = (code: string) => {
    console.log("🎮 ACTIVATING CHEAT:", code);
    switch (code) {
      case "hesooyam":
        setHealth(100);
        setCash(cash + 250000);
        showNotification("HESOOYAM (HEALTH & CASH +₹250k)");
        break;
      case "baguvix":
        setGodMode(!godMode);
        showNotification(`GOD MODE: ${!godMode ? "ON" : "OFF"}`);
        break;
      case "leavemealone":
        setWantedStars(0);
        showNotification("LEAVEMEALONE (WANTED LEVEL CLEARED)");
        break;
      case "bringiton":
        setWantedStars(5);
        showNotification("BRINGITON (MAX WANTED LEVEL)");
        break;
      case "speedfreak":
        setSuperSpeed(!superSpeed);
        showNotification(`SUPER SPEED: ${!superSpeed ? "ON" : "OFF"}`);
        break;
      case "rocketman":
      case "jetpack":
        setJetpack(!jetpack);
        showNotification(`JETPACK: ${!jetpack ? "ON" : "OFF"}`);
        break;
      // Spawners
      case "panzer":
        addCustomVehicle({
          id: `spawned_bmw_${Date.now()}`,
          type: "bmw",
          model: "/bmw.glb",
          lat: playerCoords.lat + 0.0001,
          lng: playerCoords.lng + 0.0001,
          rotation: 0,
          scale: 1.5,
          yOffset: 0.0,
          label: "Spawned BMW M3"
        });
        showNotification("SPAWNED BMW M3");
        break;
      case "spawnauto":
        addCustomVehicle({
          id: `spawned_auto_${Date.now()}`,
          type: "auto",
          model: "/auto.glb",
          lat: playerCoords.lat + 0.0001,
          lng: playerCoords.lng + 0.0001,
          rotation: 0,
          scale: 3.5,
          yOffset: 0.6,
          label: "Spawned Auto Rickshaw"
        });
        showNotification("SPAWNED AUTO RICKSHAW");
        break;
      case "spawnbus":
        addCustomVehicle({
          id: `spawned_bus_${Date.now()}`,
          type: "bus",
          model: "/bus.glb",
          lat: playerCoords.lat + 0.0001,
          lng: playerCoords.lng + 0.0001,
          rotation: 0,
          scale: 3.8,
          yOffset: 1.2,
          label: "Spawned BMTC Bus"
        });
        showNotification("SPAWNED BMTC BUS");
        break;
      case "spawncreta":
        addCustomVehicle({
          id: `spawned_creta_${Date.now()}`,
          type: "creta",
          model: "/creta.glb",
          lat: playerCoords.lat + 0.0001,
          lng: playerCoords.lng + 0.0001,
          rotation: 0,
          scale: 0.015,
          yOffset: 0.1,
          label: "Spawned Hyundai Creta"
        });
        showNotification("SPAWNED HYUNDAI CRETA");
        break;
      case "spawnpolice":
        addCustomVehicle({
          id: `spawned_police_${Date.now()}`,
          type: "police",
          model: "/police.glb",
          lat: playerCoords.lat + 0.0001,
          lng: playerCoords.lng + 0.0001,
          rotation: 0,
          scale: 0.015,
          yOffset: 0.1,
          label: "Spawned Police Cruiser"
        });
        showNotification("SPAWNED POLICE CRUISER");
        break;
      case "spawnamber":
        addCustomVehicle({
          id: `spawned_amber_${Date.now()}`,
          type: "ambulance",
          model: "/ambulance.glb",
          lat: playerCoords.lat + 0.0001,
          lng: playerCoords.lng + 0.0001,
          rotation: 0,
          scale: 0.015,
          yOffset: 0.1,
          label: "Spawned Ambulance"
        });
        showNotification("SPAWNED AMBULANCE");
        break;
      case "spawntaxi":
        addCustomVehicle({
          id: `spawned_taxi_${Date.now()}`,
          type: "taxi",
          model: "/taxi.glb",
          lat: playerCoords.lat + 0.0001,
          lng: playerCoords.lng + 0.0001,
          rotation: 0,
          scale: 0.015,
          yOffset: 0.1,
          label: "Spawned Taxi Cab"
        });
        showNotification("SPAWNED TAXI CAB");
        break;
      // Teleports
      case "gta-home":
        teleportTo({ lat: 12.9215237, lng: 77.5602068 });
        showNotification("TELEPORTED TO SPAWN POINT");
        break;
      case "gta-park":
        teleportTo({ lat: 12.9192, lng: 77.5582 });
        showNotification("TELEPORTED TO PADMANABHANAGAR PARK");
        break;
      case "gta-bmtc":
        teleportTo({ lat: 12.9090, lng: 77.5610 });
        showNotification("TELEPORTED TO BMTC BUS STAND");
        break;
      case "gta-devegowda":
        teleportTo({ lat: 12.9235, lng: 77.5562 });
        showNotification("TELEPORTED TO DEVEGOWDA PETROL BUNK");
        break;
      case "gta-temple":
        teleportTo({ lat: 12.9150, lng: 77.5620 });
        showNotification("TELEPORTED TO SRI RAMA TEMPLE");
        break;
      case "startmission":
        startMission({
          id: `mission_${Date.now()}`,
          title: "Pizza Delivery",
          type: "side",
          timeLimit: 120, // 2 mins
          rewardCash: 500,
          currentObjectiveIndex: 0,
          objectives: [
            { id: "obj1", text: "Go to the Pizza Shop", targetLat: 12.9230, targetLng: 77.5590, completed: false },
            { id: "obj2", text: "Deliver to Customer", targetLat: 12.9190, targetLng: 77.5610, completed: false }
          ]
        });
        showNotification("MISSION STARTED: PIZZA DELIVERY");
        break;
      default:
        break;
    }
  };

  const typedBufferRef = useRef("");

  // Global trigger helper for automation & cheat listener
  (window as any).__triggerCheat = activateCheat;

  useEffect(() => {

    const handleKeyDown = (e: KeyboardEvent) => {
      // Toggle Cheat Menu with backquote key ~ / `
      if (e.code === "Backquote" || e.key === "`" || e.key === "~" || e.key === "Backquote") {
        setIsOpen((prev) => !prev);
        e.preventDefault();
        return;
      }

      // Ignore single character captures if typing in input boxes
      const activeEl = document.activeElement;
      if (activeEl && (activeEl.tagName === "INPUT" || activeEl.tagName === "TEXTAREA")) {
        return;
      }

      // Capture single alphanumeric key presses
      if (e.key.length === 1 && /[a-zA-Z0-9\-]/.test(e.key)) {
        typedBufferRef.current = (typedBufferRef.current + e.key.toLowerCase()).slice(-20);

        // Check buffer ending with any of our cheat codes
        for (const c of CHEAT_CODES) {
          if (typedBufferRef.current.endsWith(c.code)) {
            activateCheat(c.code);
            typedBufferRef.current = ""; // reset
            break;
          }
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [health, cash, godMode, superSpeed, jetpack, playerCoords]);

  return (
    <>
      {/* Retro GTA style notification overlay */}
      {activeNotification && (
        <div id="cheat-notification-banner" style={{
          position: "absolute",
          top: "80px",
          left: "50%",
          transform: "translateX(-50%)",
          backgroundColor: "rgba(34, 197, 94, 0.95)",
          color: "#052e16",
          padding: "12px 28px",
          borderRadius: "4px",
          fontWeight: 900,
          fontSize: "18px",
          letterSpacing: "2px",
          boxShadow: "0 8px 30px rgba(34, 197, 94, 0.4), 0 0 10px rgba(255, 255, 255, 0.3)",
          border: "2px solid #ffffff",
          zIndex: 99999,
          pointerEvents: "none",
          fontFamily: "monospace",
          animation: "slideDown 0.3s cubic-bezier(0.16, 1, 0.3, 1)",
          textTransform: "uppercase",
        }}>
          💡 CHEAT ACTIVATED: {activeNotification}
          <style>{`
            @keyframes slideDown {
              from { transform: translate(-50%, -20px); opacity: 0; }
              to { transform: translate(-50%, 0); opacity: 1; }
            }
          `}</style>
        </div>
      )}

      {/* Floating Cheat Menu Trigger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        style={{
          position: "absolute",
          bottom: "24px",
          right: "24px",
          zIndex: 9999,
          backgroundColor: isOpen ? "#f43f5e" : "#fbbf24",
          color: "#0f172a",
          border: "none",
          borderRadius: "50%",
          width: "50px",
          height: "50px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          cursor: "pointer",
          boxShadow: "0 4px 15px rgba(0,0,0,0.5)",
          transition: "all 0.2s ease",
          pointerEvents: "auto"
        }}
        title="Toggle Cheats (Hotkey: ~)"
      >
        <Key size={24} />
      </button>

      {/* Retro styled GUI Cheat Console */}
      {isOpen && (
        <div style={{
          position: "absolute",
          top: "50%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          width: "560px",
          maxHeight: "75vh",
          backgroundColor: "rgba(15, 23, 42, 0.98)",
          border: "3px solid #fbbf24",
          borderRadius: "8px",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.8)",
          zIndex: 99999,
          display: "flex",
          flexDirection: "column",
          fontFamily: "monospace",
          color: "#f8fafc",
          pointerEvents: "auto",
          overflow: "hidden"
        }}>
          {/* Header */}
          <div style={{
            padding: "16px 20px",
            backgroundColor: "#fbbf24",
            color: "#0f172a",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}>
            <h2 style={{ margin: 0, fontSize: "18px", fontWeight: "900", letterSpacing: "1px", display: "flex", alignItems: "center", gap: 8 }}>
              ⚙️ TESTING CHEATS CONSOLE
            </h2>
            <button
              onClick={() => setIsOpen(false)}
              style={{
                background: "transparent",
                border: "none",
                fontSize: "20px",
                fontWeight: "bold",
                color: "#0f172a",
                cursor: "pointer",
              }}
            >
              ✕
            </button>
          </div>

          {/* Quick Status indicators */}
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: "10px",
            padding: "12px 20px",
            backgroundColor: "rgba(0,0,0,0.3)",
            borderBottom: "1px solid rgba(255,255,255,0.1)"
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "12px", color: godMode ? "#22c55e" : "#94a3b8" }}>
              <Shield size={14} /> GOD MODE: {godMode ? "ACTIVE" : "OFF"}
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "12px", color: superSpeed ? "#22c55e" : "#94a3b8" }}>
              <Zap size={14} /> SUPER SPEED: {superSpeed ? "ACTIVE" : "OFF"}
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "12px", color: jetpack ? "#22c55e" : "#94a3b8" }}>
              <Cloud size={14} /> JETPACK: {jetpack ? "ACTIVE" : "OFF"}
            </div>
          </div>

          {/* Scrollable list */}
          <div style={{
            padding: "16px 20px",
            overflowY: "auto",
            flexGrow: 1,
            display: "flex",
            flexDirection: "column",
            gap: "12px"
          }}>
            <p style={{ margin: "0 0 10px 0", color: "#94a3b8", fontSize: "12px" }}>
              💡 Keyboard shortcut: Type the codes below directly on screen during gameplay, or click any button below to activate instantly. Press `~` to toggle console.
            </p>

            {CHEAT_CODES.map((c) => (
              <div
                key={c.code}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "10px 14px",
                  backgroundColor: "rgba(255, 255, 255, 0.03)",
                  border: "1px solid rgba(255, 255, 255, 0.05)",
                  borderRadius: "4px",
                  transition: "background 0.2s",
                }}
              >
                <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                  <div style={{ fontWeight: "bold", fontSize: "14px", color: "#f1f5f9" }}>
                    {c.name}
                  </div>
                  <div style={{ fontSize: "11px", color: "#94a3b8" }}>
                    {c.desc}
                  </div>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <span style={{
                    fontSize: "11px",
                    color: "#fbbf24",
                    backgroundColor: "rgba(251, 191, 36, 0.1)",
                    padding: "3px 8px",
                    borderRadius: "4px",
                    border: "1px solid rgba(251, 191, 36, 0.2)"
                  }}>
                    {c.code}
                  </span>

                  <button
                    onClick={() => activateCheat(c.code)}
                    style={{
                      backgroundColor: "#fbbf24",
                      color: "#0f172a",
                      border: "none",
                      padding: "6px 14px",
                      borderRadius: "3px",
                      fontWeight: "bold",
                      cursor: "pointer",
                      fontSize: "12px",
                      transition: "opacity 0.2s"
                    }}
                    onMouseOver={(e) => (e.currentTarget.style.opacity = "0.85")}
                    onMouseOut={(e) => (e.currentTarget.style.opacity = "1")}
                  >
                    ACTIVATE
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
