import React, { useState } from 'react';
import {
  FileSpreadsheet,
  Download,
  Printer,
  ShieldAlert,
  AlertTriangle,
  CheckCircle,
  Filter,
  Check,
  Clock,
  MapPin,
  Search,
  X,
  FileCheck2,
} from 'lucide-react';
import { useIoT } from '@/context/IoTContext';
import { exportIncidentsToCSV } from '@/utils/mockData';
import type { GasHazardLevel } from '@/types/iot';
import { cn } from '@/lib/utils';

export const IncidentAuditLog: React.FC = () => {
  const { incidents, acknowledgeIncident, device, gasReading, valve } = useIoT();
  const [filterLevel, setFilterLevel] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const filteredIncidents = incidents.filter((item) => {
    // 1. Severity level filter
    const matchesLevel = filterLevel === 'ALL' || item.hazardLevel === filterLevel;

    // 2. Search query filter (matches ID, location, or acknowledged remarks)
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !q ||
      item.id.toLowerCase().includes(q) ||
      item.location.toLowerCase().includes(q) ||
      (item.acknowledgedBy && item.acknowledgedBy.toLowerCase().includes(q));

    return matchesLevel && matchesSearch;
  });

  const handleExportCSV = () => {
    exportIncidentsToCSV(filteredIncidents);
  };

  const handlePrintReport = () => {
    window.print();
  };

  const getHazardBadge = (level: GasHazardLevel) => {
    switch (level) {
      case 'CRITICAL':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-500/20 text-rose-300 border border-rose-500/40 font-mono">
            <ShieldAlert className="w-3 h-3 text-rose-400" />
            CRITICAL
          </span>
        );
      case 'WARNING':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/40 font-mono">
            <AlertTriangle className="w-3 h-3 text-amber-400" />
            WARNING
          </span>
        );
      case 'SAFE':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-mono">
            <CheckCircle className="w-3 h-3 text-emerald-400" />
            SAFE
          </span>
        );
    }
  };

  const getValveBadge = (response: string) => {
    switch (response) {
      case 'TRIPPED_CUTOFF':
        return (
          <span className="px-2 py-0.5 rounded text-[11px] font-mono font-semibold bg-rose-950/60 text-rose-300 border border-rose-800">
            TRIPPED (Cutoff)
          </span>
        );
      case 'MAINTAINED_OPEN':
        return (
          <span className="px-2 py-0.5 rounded text-[11px] font-mono font-medium bg-slate-900 text-slate-300 border border-slate-800">
            MAINTAINED OPEN
          </span>
        );
      case 'MANUAL_OVERRIDE':
        return (
          <span className="px-2 py-0.5 rounded text-[11px] font-mono font-medium bg-cyan-950/60 text-cyan-300 border border-cyan-800">
            MANUAL OVERRIDE
          </span>
        );
      default:
        return (
          <span className="px-2 py-0.5 rounded text-[11px] font-mono text-slate-400 bg-slate-900 border border-slate-800">
            STANDBY
          </span>
        );
    }
  };

  return (
    <div className="scada-panel rounded-xl p-5 border border-slate-800 bg-slate-900">
      
      {/* Official Industrial Report Print Header (Visible only on print or export PDF) */}
      <div className="hidden print:block pb-6 mb-6 border-b-2 border-slate-900 text-slate-900">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold tracking-tight uppercase">
              INDUSTRIAL GAS SENTINEL • SAFETY & INCIDENT AUDIT REPORT
            </h1>
            <p className="text-xs text-slate-600 mt-1">
              Standard: SIL-2 (IEC 61508) • NFPA 54 Fuel Gas Code • OSHA 1910.119 Process Safety Management
            </p>
          </div>
          <div className="text-right font-mono text-xs">
            <span className="font-bold block">FACILITY INSPECTION RECORD</span>
            <span>Inspection Log</span>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-4 mt-4 pt-3 border-t border-slate-300 text-xs font-mono">
          <div>
            <span className="text-slate-500 block">Hardware Node:</span>
            <strong>{device.deviceId}</strong>
          </div>
          <div>
            <span className="text-slate-500 block">Monitored Location:</span>
            <strong>{device.location}</strong>
          </div>
          <div>
            <span className="text-slate-500 block">Current Reading:</span>
            <strong>{gasReading.ppm} PPM ({gasReading.hazardLevel})</strong>
          </div>
          <div>
            <span className="text-slate-500 block">Solenoid State:</span>
            <strong>{valve.status} ({valve.pressureLinePsi} PSI)</strong>
          </div>
        </div>
      </div>

      {/* Interactive Table Header & Filters (Screen Only) */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-4 border-b border-slate-800/60 no-print">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-cyan-400">
            <FileSpreadsheet className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-display font-semibold text-slate-100 text-base sm:text-lg flex items-center gap-2">
              Incident Audit & Compliance Log
              <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                {filteredIncidents.length} of {incidents.length} RECORDS
              </span>
            </h3>
            <p className="text-xs text-slate-400">
              Cryptographically timestamped safety events and autonomous mitigation actions
            </p>
          </div>
        </div>

        {/* Action Controls: Search, Severity Filters, CSV, and Print PDF */}
        <div className="flex flex-wrap items-center gap-2.5">
          
          {/* Search Input Box */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search event ID, location..."
              className="bg-slate-900 border border-slate-800 text-slate-200 placeholder-slate-500 text-xs rounded-xl pl-8 pr-7 py-1.5 focus:outline-none focus:border-cyan-500 transition-colors w-44 sm:w-52 font-mono"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* Severity Filter Pills */}
          <div className="flex items-center gap-1 p-1 bg-slate-900 border border-slate-800 rounded-xl text-xs font-mono">
            <Filter className="w-3.5 h-3.5 text-slate-400 ml-1.5" />
            {(['ALL', 'CRITICAL', 'WARNING', 'SAFE'] as const).map((lvl) => (
              <button
                key={lvl}
                onClick={() => setFilterLevel(lvl)}
                className={cn(
                  "px-2.5 py-1 rounded-lg transition-all",
                  filterLevel === lvl
                    ? "bg-slate-800 text-slate-100 font-bold shadow-inner"
                    : "text-slate-400 hover:text-slate-200"
                )}
              >
                {lvl}
              </button>
            ))}
          </div>

          {/* Export CSV Button */}
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600/90 hover:bg-emerald-600 text-white font-medium text-xs shadow-md shadow-emerald-950 border border-emerald-500/40 transition-all active:scale-95"
            title="Download CSV compliance log"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download CSV</span>
          </button>

          {/* Print / Export PDF Compliance Report Button */}
          <button
            onClick={handlePrintReport}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-600/90 hover:bg-cyan-600 text-white font-medium text-xs shadow-md shadow-cyan-950 border border-cyan-400/40 transition-all active:scale-95 print-include"
            title="Generate official printable inspection report or PDF"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Official Report</span>
          </button>

        </div>
      </div>

      {/* Table Container */}
      <div className="mt-4 overflow-x-auto rounded-xl border border-slate-800/80">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-900/90 border-b border-slate-800 text-slate-400 font-mono uppercase tracking-wider text-[11px]">
              <th className="py-3 px-4">Event & Timestamp</th>
              <th className="py-3 px-4">Location</th>
              <th className="py-3 px-4 text-center">Peak PPM</th>
              <th className="py-3 px-4">Hazard Level</th>
              <th className="py-3 px-4">Valve Action</th>
              <th className="py-3 px-4 text-center">User Ack</th>
              <th className="py-3 px-4 text-right no-print">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60 font-sans">
            {filteredIncidents.length === 0 ? (
              <tr>
                <td colSpan={7} className="text-center py-8 text-slate-400 font-mono">
                  No incident logs found matching &ldquo;{searchQuery || filterLevel}&rdquo; filter criteria.
                </td>
              </tr>
            ) : (
              filteredIncidents.map((incident) => {
                const date = new Date(incident.timestamp);
                const formattedTime = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
                const formattedDate = date.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });

                return (
                  <tr
                    key={incident.id}
                    className="hover:bg-slate-900/50 transition-colors group"
                  >
                    {/* Timestamp & ID */}
                    <td className="py-3 px-4 font-mono">
                      <div className="font-bold text-slate-200 flex items-center gap-1.5">
                        <Clock className="w-3 h-3 text-cyan-400" />
                        {formattedTime}
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        {formattedDate} • <span className="text-slate-300">{incident.id}</span>
                      </div>
                    </td>

                    {/* Location */}
                    <td className="py-3 px-4 text-slate-300">
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate max-w-[200px]">{incident.location}</span>
                      </div>
                    </td>

                    {/* Peak PPM */}
                    <td className="py-3 px-4 text-center font-mono">
                      <span className={cn(
                        "font-bold text-sm",
                        incident.ppmPeak >= 650
                          ? "text-rose-400"
                          : incident.ppmPeak >= 250
                          ? "text-amber-400"
                          : "text-emerald-400"
                      )}>
                        {incident.ppmPeak}
                      </span>
                      <span className="text-[10px] text-slate-400 ml-1">PPM</span>
                    </td>

                    {/* Hazard Classification */}
                    <td className="py-3 px-4">
                      {getHazardBadge(incident.hazardLevel)}
                    </td>

                    {/* Valve Response */}
                    <td className="py-3 px-4">
                      {getValveBadge(incident.valveResponse)}
                    </td>

                    {/* User Acknowledged */}
                    <td className="py-3 px-4 text-center">
                      {incident.acknowledged ? (
                        <span
                          className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[11px] font-mono font-medium bg-emerald-950/40 text-emerald-400 border border-emerald-800/60"
                          title={`Acknowledged by: ${incident.acknowledgedBy || 'Operator'}`}
                        >
                          <Check className="w-3 h-3" />
                          Ack
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[11px] font-mono font-bold bg-rose-950/60 text-rose-400 border border-rose-800 animate-pulse">
                          Pending
                        </span>
                      )}
                    </td>

                    {/* Action Button (Hidden on Print) */}
                    <td className="py-3 px-4 text-right no-print">
                      {!incident.acknowledged ? (
                        <button
                          onClick={() => acknowledgeIncident(incident.id)}
                          className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 font-mono text-[11px] border border-cyan-800/60 transition-colors"
                        >
                          Acknowledge
                        </button>
                      ) : (
                        <span className="text-[10px] text-slate-400 font-mono flex items-center justify-end gap-1">
                          <FileCheck2 className="w-3 h-3 text-emerald-400" /> Verified
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Official Sign-off Signature Block (Visible on Print) */}
      <div className="hidden print:grid grid-cols-2 gap-8 pt-8 mt-8 border-t-2 border-slate-300 text-slate-900 text-xs">
        <div>
          <span className="block font-bold uppercase mb-6">Certified Safety Officer Verification:</span>
          <div className="border-b border-slate-400 h-6 mb-1"></div>
          <div className="flex justify-between font-mono text-[10px] text-slate-600">
            <span>Signature & Employee ID</span>
            <span>Date: ____________________</span>
          </div>
        </div>

        <div>
          <span className="block font-bold uppercase mb-6">Operations Shift Supervisor Sign-off:</span>
          <div className="border-b border-slate-400 h-6 mb-1"></div>
          <div className="flex justify-between font-mono text-[10px] text-slate-600">
            <span>Signature & Authorization Stamp</span>
            <span>Date: ____________________</span>
          </div>
        </div>
      </div>

    </div>
  );
};
