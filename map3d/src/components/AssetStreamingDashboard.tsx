import React, { useEffect, useState, useMemo } from "react";
import { useCarStore } from "@/state/carStore";
import { Server, Activity, Database, Cpu, HardDrive, AlertTriangle } from "lucide-react";

type SimulatedAsset = {
  name: string;
  type: "mesh" | "texture" | "physics";
  sizeMb: number;
  distance: number;
  priority: number;
  lod: "Low" | "Medium" | "High";
  state: "Unloaded" | "Loading" | "Loaded";
};

type MemoryBlock = {
  id: number;
  sizeMb: number;
  state: "Free" | "Loading" | "LowLOD" | "HighLOD";
  assetName: string;
};

export function AssetStreamingDashboard() {
  const [isOpen, setIsOpen] = useState(false);
  const playerCoords = useCarStore((state) => state.playerCoords);
  const vehicleSpeed = useCarStore((state) => state.vehicleSpeed);
  const superSpeed = useCarStore((state) => state.superSpeed);

  // Simulation parameters updated periodically
  const [memoryBlocks, setMemoryBlocks] = useState<MemoryBlock[]>([]);
  const [priorityQueue, setPriorityQueue] = useState<SimulatedAsset[]>([]);
  const [ioReadRate, setIoReadRate] = useState(0); // MB/s
  const [cpuUsage, setCpuUsage] = useState(15); // %
  const [activeThreads, setActiveThreads] = useState([false, false, false, false]);

  // Initializing pre-allocated 4GB memory pool (64 blocks of 64MB each)
  useEffect(() => {
    const blocks: MemoryBlock[] = [];
    for (let i = 0; i < 64; i++) {
      blocks.push({
        id: i,
        sizeMb: 64,
        state: "Free",
        assetName: ""
      });
    }
    setMemoryBlocks(blocks);
  }, []);

  // Hotkey listener for dashboard (Ctrl + S)
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.code === "KeyS") {
        setIsOpen(prev => !prev);
        e.preventDefault();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  // Compute speed in km/h
  const speedKmh = Math.round(vehicleSpeed * 3.6);

  // Simulated Streaming Engine Loop (updates 10x per second)
  useEffect(() => {
    if (!isOpen) return;

    const interval = setInterval(() => {
      // 1. Calculate base parameters from player speed
      const baseIoRate = Math.min(550, speedKmh * 3.5 + Math.random() * 20); // max 550 MB/s SSD
      setIoReadRate(baseIoRate);

      const baseCpu = Math.min(95, 12 + (speedKmh * 0.4) + Math.random() * 8);
      setCpuUsage(Math.round(baseCpu));

      // Toggle simulated I/O worker threads based on speed
      const threads = [
        baseIoRate > 50,
        baseIoRate > 150,
        baseIoRate > 300,
        baseIoRate > 450
      ];
      setActiveThreads(threads);

      // 2. Generate simulated assets in priority queue
      // Group assets into nearby virtual cells
      const assets: SimulatedAsset[] = [];
      const types: ("mesh" | "texture" | "physics")[] = ["mesh", "texture", "physics"];
      const names = ["PrimaryRoad", "DevegowdaBunk", "PnagarPark", "RamanTemple", "ResidentialApartments", "UtilityNetwork", "VegetationInstanced"];

      names.forEach((name, idx) => {
        types.forEach(type => {
          // Calculate distance based on player coordinates
          // Seed values with player coords to create semi-stable locations
          const distanceOffset = (idx * 60 + (type === "mesh" ? 20 : 50)) % 400;
          const playerMotionFactor = Math.sin(Date.now() / 2000 + idx) * 30;
          const distance = Math.max(10, Math.round(distanceOffset + playerMotionFactor - (speedKmh * 0.2)));

          // Priority score formula: lower is closer/higher priority
          // Overlap score: high speed increases priority of assets ahead
          const directionFactor = Math.cos(idx + Date.now() / 5000) * 1.5;
          const priorityScore = Math.max(0.1, distance - (speedKmh * 0.4 * directionFactor));

          let lod: "Low" | "Medium" | "High" = "Low";
          if (distance < 80) lod = "High";
          else if (distance < 180) lod = "Medium";

          let state: "Unloaded" | "Loading" | "Loaded" = "Unloaded";
          if (distance < 250) {
            state = distance < 120 ? "Loaded" : "Loading";
          }

          assets.push({
            name: `${name}_${type}`,
            type,
            sizeMb: type === "texture" ? 45 : type === "mesh" ? 22 : 4,
            distance,
            priority: parseFloat(priorityScore.toFixed(1)),
            lod,
            state
          });
        });
      });

      // Sort priority queue (highest priority score / closest distance first)
      assets.sort((a, b) => a.priority - b.priority);
      setPriorityQueue(assets.slice(0, 10));

      // 3. Update memory pool block allocations
      setMemoryBlocks(prev => {
        return prev.map((block, idx) => {
          // Distribute block states proportionally to loading queue
          const seed = (idx + Math.floor(Date.now() / 3000)) % 10;
          let state: "Free" | "Loading" | "LowLOD" | "HighLOD" = "Free";
          let assetName = "";

          if (seed === 1 || seed === 2) {
            state = "LowLOD";
            assetName = `LoD2_Texture_${idx}`;
          } else if (seed === 3 || seed === 4) {
            state = "HighLOD";
            assetName = `LoD3_Mesh_${idx}`;
          } else if (seed === 5 && speedKmh > 30) {
            state = "Loading";
            assetName = `Stream_Block_${idx}`;
          }

          return {
            ...block,
            state,
            assetName
          };
        });
      });

    }, 200);

    return () => clearInterval(interval);
  }, [isOpen, speedKmh]);

  // Compute stats
  const usedBlocks = memoryBlocks.filter(b => b.state !== "Free").length;
  const memoryUsagePct = Math.round((usedBlocks / 64) * 100);
  const budgetExceeded = speedKmh > 100; // Trigger budget warning at high speeds

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        style={{
          position: "absolute",
          top: "80px",
          left: "24px",
          zIndex: 9999,
          backgroundColor: "rgba(15, 23, 42, 0.85)",
          color: "#fbbf24",
          border: "2px solid #fbbf24",
          borderRadius: "4px",
          padding: "8px 12px",
          fontWeight: "bold",
          fontSize: "12px",
          fontFamily: "monospace",
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          gap: 6,
          boxShadow: "0 4px 15px rgba(0,0,0,0.5)",
          pointerEvents: "auto"
        }}
        title="Toggle Asset Streaming Dashboard (Hotkey: Ctrl + S)"
      >
        <Server size={14} /> STREAMING ENGINE
      </button>
    );
  }

  return (
    <div style={{
      position: "absolute",
      top: "80px",
      left: "24px",
      width: "480px",
      maxHeight: "80vh",
      backgroundColor: "rgba(15, 23, 42, 0.96)",
      border: "3px solid #38bdf8",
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
        padding: "12px 16px",
        backgroundColor: "#38bdf8",
        color: "#0f172a",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
      }}>
        <h2 style={{ margin: 0, fontSize: "14px", fontWeight: "900", letterSpacing: "1px", display: "flex", alignItems: "center", gap: 8 }}>
          <Activity size={16} /> ASSET STREAMING ANALYTICS
        </h2>
        <button
          onClick={() => setIsOpen(false)}
          style={{
            background: "transparent",
            border: "none",
            fontSize: "16px",
            fontWeight: "bold",
            color: "#0f172a",
            cursor: "pointer",
          }}
        >
          ✕
        </button>
      </div>

      {/* Main Content Area */}
      <div style={{ padding: "16px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "16px" }}>
        
        {/* Speed & Budget Warning */}
        {budgetExceeded && (
          <div style={{
            backgroundColor: "rgba(239, 68, 68, 0.15)",
            border: "1px solid #ef4444",
            padding: "8px 12px",
            borderRadius: "4px",
            color: "#f87171",
            fontSize: "11px",
            display: "flex",
            alignItems: "center",
            gap: 8,
            animation: "pulse 1.5s infinite"
          }}>
            <AlertTriangle size={16} />
            <div>
              <strong>STREAMING BUDGET EXCEEDED!</strong> Speed ({speedKmh} km/h) outruns SSD read queues. Active map culling & texture pop-in active.
            </div>
            <style>{`
              @keyframes pulse {
                0% { opacity: 0.7; }
                50% { opacity: 1; }
                100% { opacity: 0.7; }
              }
            `}</style>
          </div>
        )}

        {/* System Stats grid */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
          {/* I/O Bandwidth */}
          <div style={{ backgroundColor: "rgba(255,255,255,0.03)", padding: "10px", borderRadius: "4px", border: "1px solid rgba(255,255,255,0.05)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "11px", color: "#94a3b8", marginBottom: 4 }}>
              <HardDrive size={14} /> I/O SSD THROUGHPUT
            </div>
            <div style={{ fontSize: "18px", fontWeight: "bold", color: budgetExceeded ? "#ef4444" : "#22c55e" }}>
              {ioReadRate.toFixed(1)} <span style={{ fontSize: "12px" }}>MB/s</span>
            </div>
          </div>
          {/* CPU Allocation */}
          <div style={{ backgroundColor: "rgba(255,255,255,0.03)", padding: "10px", borderRadius: "4px", border: "1px solid rgba(255,255,255,0.05)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "11px", color: "#94a3b8", marginBottom: 4 }}>
              <Cpu size={14} /> STREAMING CPU THREADS
            </div>
            <div style={{ fontSize: "18px", fontWeight: "bold", color: "#fbbf24" }}>
              {cpuUsage}% <span style={{ fontSize: "12px" }}>load</span>
            </div>
          </div>
        </div>

        {/* Worker Threads Indicator */}
        <div>
          <div style={{ fontSize: "11px", color: "#94a3b8", marginBottom: "6px" }}>ASSET DECOMPRESSION WORKER THREADS</div>
          <div style={{ display: "flex", gap: "8px" }}>
            {activeThreads.map((active, idx) => (
              <div
                key={idx}
                style={{
                  flexGrow: 1,
                  padding: "6px",
                  borderRadius: "4px",
                  fontSize: "10px",
                  textAlign: "center",
                  fontWeight: "bold",
                  backgroundColor: active ? "rgba(34, 197, 94, 0.2)" : "rgba(255,255,255,0.03)",
                  border: active ? "1px solid #22c55e" : "1px solid rgba(255,255,255,0.05)",
                  color: active ? "#22c55e" : "#6b7280"
                }}
              >
                THREAD {idx + 1} {active ? "[ACTIVE]" : "[IDLE]"}
              </div>
            ))}
          </div>
        </div>

        {/* Memory Pool Allocation (64 pre-allocated slots) */}
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
            <div style={{ fontSize: "11px", color: "#94a3b8", display: "flex", alignItems: "center", gap: 6 }}>
              <Database size={14} /> 4GB PRE-ALLOCATED MEMORY POOL
            </div>
            <div style={{ fontSize: "11px", fontWeight: "bold", color: "#38bdf8" }}>{memoryUsagePct}% used</div>
          </div>
          
          {/* Custom pool layout blocks */}
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(16, 1fr)",
            gap: "3px",
            backgroundColor: "rgba(0,0,0,0.3)",
            padding: "8px",
            borderRadius: "4px",
            border: "1px solid rgba(255,255,255,0.05)"
          }}>
            {memoryBlocks.map((block) => {
              const color = block.state === "Free" ? "#1e293b" :
                            block.state === "Loading" ? "#f59e0b" :
                            block.state === "LowLOD" ? "#3b82f6" : "#22c55e";
              return (
                <div
                  key={block.id}
                  style={{
                    aspectRatio: "1/1",
                    backgroundColor: color,
                    borderRadius: "1px",
                    cursor: "pointer",
                    transition: "all 0.1s ease"
                  }}
                  title={`Block ${block.id}: ${block.state} (${block.assetName || "Unallocated"})`}
                />
              );
            })}
          </div>
          {/* Legend */}
          <div style={{ display: "flex", gap: "10px", marginTop: "6px", fontSize: "9px", color: "#94a3b8", justifyContent: "center" }}>
            <span style={{ display: "flex", alignItems: "center", gap: 3 }}><span style={{ display: "inline-block", width: 8, height: 8, backgroundColor: "#1e293b" }} /> Free</span>
            <span style={{ display: "flex", alignItems: "center", gap: 3 }}><span style={{ display: "inline-block", width: 8, height: 8, backgroundColor: "#f59e0b" }} /> Streaming</span>
            <span style={{ display: "flex", alignItems: "center", gap: 3 }}><span style={{ display: "inline-block", width: 8, height: 8, backgroundColor: "#3b82f6" }} /> Low LOD</span>
            <span style={{ display: "flex", alignItems: "center", gap: 3 }}><span style={{ display: "inline-block", width: 8, height: 8, backgroundColor: "#22c55e" }} /> High LOD</span>
          </div>
        </div>

        {/* Priority Loading Queue */}
        <div>
          <div style={{ fontSize: "11px", color: "#94a3b8", marginBottom: "6px" }}>SCHEDULER PRIORITY STREAMING QUEUE</div>
          <div style={{
            display: "flex",
            flexDirection: "column",
            gap: "6px",
            backgroundColor: "rgba(0,0,0,0.3)",
            padding: "8px",
            borderRadius: "4px",
            maxHeight: "160px",
            overflowY: "auto",
            fontSize: "10px"
          }}>
            {priorityQueue.map((item, idx) => (
              <div
                key={idx}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  padding: "4px 6px",
                  backgroundColor: item.state === "Loading" ? "rgba(245, 158, 11, 0.05)" : "rgba(255,255,255,0.02)",
                  borderBottom: "1px solid rgba(255,255,255,0.05)",
                  color: item.state === "Loading" ? "#f59e0b" : "#f1f5f9"
                }}
              >
                <div style={{ width: "160px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  📦 {item.name}
                </div>
                <div style={{ color: "#94a3b8" }}>{item.lod} LOD</div>
                <div style={{ color: "#60a5fa" }}>{item.distance}m</div>
                <div style={{ color: "#fbbf24", fontWeight: "bold" }}>Score: {item.priority}</div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
