import { useCallback, useEffect, useMemo, useState } from "react";
import { api, unwrap } from "../lib/api";

const POLL_TRACKING_MS = 2000;

function formatEta(sec) {
  const s = Number(sec || 0);
  if (s <= 5) return "Tiba di halte";
  if (s < 60) return `~${s} dtk`;
  return `~${Math.floor(s / 60)}m ${s % 60}d`;
}

export default function ItsCampusMap({ filterBuggyId = "", isSopir = false }) {
  const [mapData, setMapData] = useState(null);
  const [selectedBusId, setSelectedBusId] = useState(null);
  const [selectedHalte, setSelectedHalte] = useState(null);
  const [advancingId, setAdvancingId] = useState(null);
  const [mapError, setMapError] = useState("");

  const fetchTracking = useCallback(async () => {
    try {
      const q = filterBuggyId ? `?buggyId=${encodeURIComponent(filterBuggyId)}` : "";
      const body = await api(`/tracking${q}`);
      setMapData(unwrap(body));
      setMapError("");
    } catch (e) {
      setMapError(e.message);
    }
  }, [filterBuggyId]);

  useEffect(() => {
    fetchTracking();
    const timer = setInterval(fetchTracking, POLL_TRACKING_MS);
    return () => clearInterval(timer);
  }, [fetchTracking]);

  const buses = mapData?.buses || [];
  const haltePoints = mapData?.halte || [];

  const activeBus = useMemo(() => {
    if (!buses.length) return null;
    if (selectedBusId) {
      const found = buses.find((b) => b.id === selectedBusId);
      if (found) return found;
    }
    return buses[0];
  }, [buses, selectedBusId]);

  const handleAdvance = async (buggyId) => {
    if (advancingId) return;
    setAdvancingId(buggyId);
    try {
      await api(`/tracking/${buggyId}/advance`, { method: "PATCH" });
      await fetchTracking();
    } catch (e) {
      setMapError(e.message);
    } finally {
      setAdvancingId(null);
    }
  };

  return (
    <section className="rounded-2xl border border-[#E2E8F0] bg-white shadow-sm overflow-hidden">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] px-5 py-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500 animate-ping" />
            <p className="text-xs font-bold uppercase tracking-wider text-[#C8102E]">
              ITS Live Shuttle Radar
            </p>
          </div>
          <h2 className="mt-0.5 text-lg font-extrabold text-[#0F172A]">
            Peta Kampus ITS Sukolilo &amp; Pelacakan Armada Buggy
          </h2>
        </div>

        {/* Route Legend / Bus Selector Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          {buses.map((bus) => {
            const isSelected = activeBus?.id === bus.id;
            return (
              <button
                key={bus.id}
                type="button"
                onClick={() => {
                  setSelectedBusId(bus.id);
                  setSelectedHalte(null);
                }}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold transition cursor-pointer ${
                  isSelected
                    ? "border-[#0F172A] bg-[#0F172A] text-white shadow-sm"
                    : "border-[#E2E8F0] bg-[#F8FAFC] text-[#334155] hover:bg-slate-100"
                }`}
              >
                <span
                  className="h-2.5 w-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: bus.color }}
                />
                <span>{bus.kodeUnit}</span>
                <span className="font-normal opacity-80 hidden sm:inline">
                  ({bus.slotTersedia}/{bus.kapasitasMaks})
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {mapError && (
        <div className="border-b border-red-200 bg-[#FDF2F4] px-5 py-2.5 text-xs text-[#9E0B22]">
          Gagal menyinkronkan peta tracking: {mapError}
        </div>
      )}

      {/* Map Canvas */}
      <div className="relative bg-[#EEF4F8] w-full overflow-x-auto">
        <svg
          viewBox="0 0 1000 560"
          className="w-full min-w-[720px] h-auto block select-none"
          role="img"
          aria-label="Peta Kampus ITS Sukolilo Surabaya"
        >
          <defs>
            <pattern id="itsGrid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path
                d="M 40 0 L 0 0 0 40"
                fill="none"
                stroke="#CBD5E1"
                strokeWidth="0.6"
                strokeOpacity="0.55"
              />
            </pattern>
            <filter id="busShadow" x="-30%" y="-30%" width="160%" height="160%">
              <feDropShadow dx="0" dy="3" stdDeviation="3" floodColor="#0F172A" floodOpacity="0.24" />
            </filter>
          </defs>

          {/* Base Campus Ground + Subtle Coordinate Grid */}
          <rect width="1000" height="560" fill="#F1F5F9" />
          <rect width="1000" height="560" fill="url(#itsGrid)" />

          {/* Green Campus Zones (Parks & Academic Blocks) */}
          <rect x="115" y="95" width="250" height="165" rx="26" fill="#DCFCE7" fillOpacity="0.6" />
          <rect x="380" y="155" width="355" height="260" rx="34" fill="#E0F2FE" fillOpacity="0.45" />
          <rect x="740" y="135" width="195" height="310" rx="28" fill="#DCFCE7" fillOpacity="0.55" />
          <rect x="165" y="405" width="420" height="115" rx="24" fill="#FEF3C7" fillOpacity="0.45" />

          {/* Danau / Boezem Kampus ITS */}
          <ellipse cx="755" cy="240" rx="46" ry="26" fill="#BAE6FD" stroke="#7DD3FC" strokeWidth="1.5" />
          <text x="755" y="244" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0369A1">
            Danau ITS
          </text>

          {/* Campus Main Road Corridors */}
          <g stroke="#FFFFFF" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" fill="none">
            <path d="M 80 300 L 430 300 L 685 280 L 920 280" />
            <path d="M 430 100 L 430 495" />
            <path d="M 175 155 L 305 195 L 430 245 L 545 235 L 640 165 L 845 180" />
            <path d="M 225 465 L 335 345 L 485 350 L 625 390 L 790 380 L 870 300" />
          </g>
          <g stroke="#CBD5E1" strokeWidth="1.4" strokeDasharray="5 5" fill="none">
            <path d="M 80 300 L 430 300 L 685 280 L 920 280" />
            <path d="M 430 100 L 430 495" />
          </g>

          {/* Bundaran ITS Landmark */}
          <circle cx="430" cy="300" r="22" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="2" />
          <circle cx="430" cy="300" r="10" fill="#16A34A" fillOpacity="0.75" />
          <text x="430" y="335" textAnchor="middle" fontSize="10" fontWeight="700" fill="#475569">
            Bundaran ITS
          </text>

          {/* Zone Watermark Labels */}
          <text x="145" y="122" fontSize="11" fontWeight="700" fill="#64748B" letterSpacing="1">
            ZONA BARAT &amp; OLAHRAGA
          </text>
          <text x="455" y="132" fontSize="11" fontWeight="700" fill="#64748B" letterSpacing="1">
            ZONA PUSAT AKADEMIK
          </text>
          <text x="760" y="160" fontSize="11" fontWeight="700" fill="#64748B" letterSpacing="1">
            ZONA TIMUR &amp; ASRAMA
          </text>
          <text x="200" y="510" fontSize="11" fontWeight="700" fill="#64748B" letterSpacing="1">
            ZONA SELATAN &amp; KESEHATAN
          </text>

          {/* 1. Draw Route Polylines for All Active Buggies */}
          {buses.map((bus) => {
            if (!bus.routeStops || bus.routeStops.length < 2) return null;
            const isHighlighted = !activeBus || activeBus.id === bus.id;
            // Close the loop visually back to first stop with subtle dashed line
            const pts = bus.routeStops.map((s) => `${s.x},${s.y}`).join(" ");
            const last = bus.routeStops[bus.routeStops.length - 1];
            const first = bus.routeStops[0];
            return (
              <g key={`route-${bus.id}`} opacity={isHighlighted ? 0.95 : 0.25}>
                <polyline
                  points={pts}
                  fill="none"
                  stroke={bus.color}
                  strokeWidth={isHighlighted ? 5.5 : 3.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <line
                  x1={last.x}
                  y1={last.y}
                  x2={first.x}
                  y2={first.y}
                  stroke={bus.color}
                  strokeWidth={2.5}
                  strokeDasharray="6 6"
                  opacity="0.65"
                />
              </g>
            );
          })}

          {/* 2. Draw All 14 ITS Halte Station Nodes */}
          {haltePoints.map((h) => {
            const isSelected = selectedHalte?.id === h.id;
            const isCurrentOrNext =
              activeBus &&
              (activeBus.currentStop?.id === h.id || activeBus.nextStop?.id === h.id);
            return (
              <g
                key={`halte-${h.id}`}
                transform={`translate(${h.x}, ${h.y})`}
                onClick={() => setSelectedHalte(h)}
                className="cursor-pointer"
              >
                {isCurrentOrNext && (
                  <circle r="15" fill="#C8102E" fillOpacity="0.14" />
                )}
                <circle
                  r={isSelected ? 9 : 7}
                  fill={isSelected ? "#C8102E" : "#FFFFFF"}
                  stroke={isCurrentOrNext ? "#C8102E" : "#334155"}
                  strokeWidth={isSelected || isCurrentOrNext ? 3 : 2.2}
                />
                <rect
                  x="-26"
                  y="11"
                  width="52"
                  height="16"
                  rx="4"
                  fill="#FFFFFF"
                  fillOpacity="0.92"
                  stroke="#CBD5E1"
                  strokeWidth="0.8"
                />
                <text
                  x="0"
                  y="22"
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="700"
                  fill="#0F172A"
                >
                  {h.kodeHalte}
                </text>
              </g>
            );
          })}

          {/* 3. Draw Moving Buggy Bus Markers (Smooth Animated Position) */}
          {buses.map((bus) => {
            const pos = bus.position || { x: 500, y: 300 };
            const isSelected = activeBus?.id === bus.id;
            return (
              <g
                key={`bus-marker-${bus.id}`}
                style={{
                  transform: `translate(${pos.x}px, ${pos.y}px)`,
                  transition: "transform 1.9s linear",
                }}
                onClick={() => {
                  setSelectedBusId(bus.id);
                  setSelectedHalte(null);
                }}
                className="cursor-pointer"
                filter="url(#busShadow)"
              >
                {/* Pulse Halo */}
                <circle
                  r={isSelected ? 24 : 18}
                  fill={bus.color}
                  fillOpacity={isSelected ? 0.24 : 0.14}
                />
                {/* Main Bus Pill */}
                <rect
                  x="-24"
                  y="-14"
                  width="48"
                  height="28"
                  rx="9"
                  fill={bus.color}
                  stroke="#FFFFFF"
                  strokeWidth="2.5"
                />
                {/* Mini Bus Roof / Windshield Accent */}
                <text
                  x="0"
                  y="4"
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="800"
                  fill="#FFFFFF"
                >
                  {bus.kodeUnit}
                </text>
              </g>
            );
          })}

          {/* Compass & Coordinate Watermark */}
          <g transform="translate(945, 45)">
            <circle r="20" fill="#FFFFFF" fillOpacity="0.9" stroke="#CBD5E1" strokeWidth="1" />
            <polygon points="0,-13 4,3 0,0 -4,3" fill="#C8102E" />
            <polygon points="0,13 4,-1 0,1 -4,-1" fill="#94A3B8" />
            <text x="0" y="-15" textAnchor="middle" fontSize="8" fontWeight="800" fill="#0F172A">
              U
            </text>
          </g>
          <text x="20" y="544" fontSize="10" fontFamily="monospace" fill="#64748B">
            GPS ITS Sukolilo • 7.2819° S, 112.7954° E • Sinkronisasi Real-Time 2 Detik
          </text>
        </svg>
      </div>

      {/* Live Telemetry Footer Bar */}
      <div className="border-t border-[#E2E8F0] bg-[#F8FAFC] px-5 py-3.5">
        {selectedHalte ? (
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2.5">
              <span className="rounded-lg bg-[#0F172A] px-2.5 py-1 font-mono font-bold text-white">
                HALTE {selectedHalte.kodeHalte}
              </span>
              <div>
                <p className="font-bold text-[#0F172A] text-sm">{selectedHalte.namaHalte}</p>
                <p className="text-[#64748B]">
                  Zona {selectedHalte.zona} • Dilalui {selectedHalte.jumlahRute} rute armada • GPS{" "}
                  <span className="font-mono">
                    {selectedHalte.lat}, {selectedHalte.lng}
                  </span>
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSelectedHalte(null)}
              className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 font-semibold text-[#334155] hover:bg-slate-50 cursor-pointer"
            >
              Kembali ke info bus
            </button>
          </div>
        ) : activeBus ? (
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-3">
              <span
                className="rounded-lg px-2.5 py-1 font-mono font-extrabold text-white shadow-sm"
                style={{ backgroundColor: activeBus.color }}
              >
                {activeBus.kodeUnit}
              </span>
              <div>
                <p className="text-sm font-bold text-[#0F172A]">
                  {activeBus.namaBuggy}{" "}
                  <span className="ml-1.5 font-normal text-[#64748B]">
                    ({activeBus.slotTersedia} kursi kosong dari {activeBus.kapasitasMaks})
                  </span>
                </p>
                <p className="text-[#475569] mt-0.5">
                  Dari <strong>{activeBus.currentStop?.namaHalte || "-"}</strong> → menuju{" "}
                  <strong className="text-[#0F172A]">{activeBus.nextStop?.namaHalte || "-"}</strong>{" "}
                  <span className="ml-1 rounded bg-emerald-100 px-1.5 py-0.5 font-mono font-bold text-[#15803D]">
                    ETA {formatEta(activeBus.etaSeconds)}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <span className="hidden md:inline font-mono text-[11px] text-[#64748B]">
                ({activeBus.position?.lat}, {activeBus.position?.lng})
              </span>
              {isSopir && (
                <button
                  type="button"
                  disabled={advancingId === activeBus.id || !activeBus.statusAktif}
                  onClick={() => handleAdvance(activeBus.id)}
                  className="rounded-lg border border-[#C8102E] bg-white px-3 py-1.5 font-bold text-[#C8102E] hover:bg-[#FDF2F4] disabled:opacity-40 transition cursor-pointer"
                >
                  {advancingId === activeBus.id ? "Memindahkan..." : "Tiba di Halte Berikutnya →"}
                </button>
              )}
            </div>
          </div>
        ) : (
          <p className="text-xs text-[#64748B]">Memuat posisi armada buggy di peta kampus...</p>
        )}
      </div>
    </section>
  );
}
