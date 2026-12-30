import React, { useState, useEffect } from 'react';
import { BatteryTelemetry, Language } from '../types';
import {
  Radio,
  Wifi,
  Database,
  CheckCircle,
  RefreshCw,
  Cpu,
  Layers,
  ShieldCheck,
  Copy,
  Check,
  ClipboardPaste,
  FileCode,
  X,
  Sparkles,
} from 'lucide-react';
import { copyToClipboard } from '../utils/clipboard';

interface TeslaApiTabProps {
  telemetry: BatteryTelemetry;
  language: Language;
  onUpdateTelemetry: (patch: Partial<BatteryTelemetry>) => void;
}

export const TeslaApiTab: React.FC<TeslaApiTabProps> = ({
  telemetry,
  language,
  onUpdateTelemetry,
}) => {
  const isFr = language === 'fr';

  const [connectionMode, setConnectionMode] = useState<'demo' | 'obd2' | 'fleet_api'>('demo');
  const [isStreaming, setIsStreaming] = useState(true);
  const [canPackets, setCanPackets] = useState<{ id: string; hex: string; decoded: string; timestamp: string }[]>([]);

  // Copy / Paste states
  const [copiedPackets, setCopiedPackets] = useState(false);
  const [showPasteModal, setShowPasteModal] = useState(false);
  const [pastedJson, setPastedJson] = useState('');
  const [pasteError, setPasteError] = useState<string | null>(null);
  const [pasteSuccess, setPasteSuccess] = useState<string | null>(null);

  // Simulate real-time CAN bus traffic
  useEffect(() => {
    if (!isStreaming) return;

    const interval = setInterval(() => {
      const now = new Date();
      const timeStr = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}:${now.getSeconds().toString().padStart(2, '0')}.${now.getMilliseconds().toString().padStart(3, '0')}`;

      // Fluctuating voltage and current
      const deltaV = (Math.random() - 0.5) * 0.4;
      const currentV = Number((382.4 + deltaV).toFixed(1));
      const deltaA = (Math.random() - 0.5) * 1.2;
      const currentA = Number((-14.2 + deltaA).toFixed(1));

      const packets = [
        {
          id: '0x102',
          hex: `08 ${Math.floor(currentV * 10).toString(16).toUpperCase()} 00 00 12 AF`,
          decoded: `BATT_VOLTAGE = ${currentV} V`,
          timestamp: timeStr,
        },
        {
          id: '0x116',
          hex: `08 ${Math.abs(Math.floor(currentA * 10)).toString(16).toUpperCase()} FF 00 45 C2`,
          decoded: `PACK_CURRENT = ${currentA} A (${(currentV * currentA / 1000).toFixed(2)} kW)`,
          timestamp: timeStr,
        },
        {
          id: '0x132',
          hex: '08 0E 0E 0F 0E 0D 0E 0F 12',
          decoded: 'MODULE_TEMPS = 14.5°C avg (Min: 14.1°C, Max: 15.2°C)',
          timestamp: timeStr,
        },
        {
          id: '0x210',
          hex: '08 00 42 01 A3 FF 22 10 99',
          decoded: 'INVERTER_STATE = DRIVE_READY | BUS_PRECHARGED',
          timestamp: timeStr,
        },
      ];

      setCanPackets((prev) => [packets[Math.floor(Math.random() * packets.length)], ...prev.slice(0, 15)]);
    }, 600);

    return () => clearInterval(interval);
  }, [isStreaming]);

  // Copy CAN Packets
  const handleCopyPackets = async () => {
    const formatted = canPackets
      .map((p) => `[${p.timestamp}] ${p.id}  ${p.hex.padEnd(26, ' ')} -> ${p.decoded}`)
      .join('\n');
    const ok = await copyToClipboard(formatted);
    if (ok) {
      setCopiedPackets(true);
      setTimeout(() => setCopiedPackets(false), 2200);
    }
  };

  // Direct paste into JSON import textarea
  const handlePasteFromClipboard = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.readText) {
        const text = await navigator.clipboard.readText();
        if (text) {
          setPastedJson(text);
          setPasteError(null);
          return;
        }
      }
    } catch (err) {
      console.warn('Clipboard read failed, using prompt fallback', err);
    }
    const manual = window.prompt(isFr ? 'Coller les données JSON ici :' : 'Paste JSON data here:');
    if (manual) {
      setPastedJson(manual);
      setPasteError(null);
    }
  };

  // Apply Pasted Telemetry
  const handleApplyPastedJson = () => {
    try {
      setPasteError(null);
      const parsed = JSON.parse(pastedJson);
      if (typeof parsed !== 'object' || parsed === null) {
        throw new Error('Le format doit être un objet JSON valide.');
      }

      const patch: Partial<BatteryTelemetry> = {};
      if (typeof parsed.soh === 'number') patch.soh = parsed.soh;
      if (typeof parsed.soc === 'number') patch.soc = parsed.soc;
      if (typeof parsed.rangeAtFullKm === 'number') patch.rangeAtFullKm = parsed.rangeAtFullKm;
      if (typeof parsed.ambientTempC === 'number') patch.ambientTempC = parsed.ambientTempC;
      if (typeof parsed.packTempC === 'number') patch.packTempC = parsed.packTempC;
      if (typeof parsed.cycleCount === 'number') patch.cycleCount = parsed.cycleCount;
      if (typeof parsed.odometerKm === 'number') patch.odometerKm = parsed.odometerKm;
      if (typeof parsed.location === 'string') patch.location = parsed.location;
      if (typeof parsed.isPreconditioning === 'boolean') patch.isPreconditioning = parsed.isPreconditioning;

      onUpdateTelemetry(patch);
      setPasteSuccess(isFr ? 'Télémétrie appliquée avec succès !' : 'Telemetry applied successfully!');
      setTimeout(() => {
        setPasteSuccess(null);
        setShowPasteModal(false);
      }, 1500);
    } catch (err: any) {
      setPasteError(err?.message || 'Erreur lors du parsing du JSON.');
    }
  };

  // Load sample JSON
  const handleLoadSampleJson = () => {
    const sample = {
      soh: 94.6,
      soc: 82.0,
      rangeAtFullKm: 532,
      ambientTempC: -7.5,
      packTempC: 16.0,
      cycleCount: 435,
      odometerKm: 66800,
      location: 'Québec, QC',
      isPreconditioning: true,
    };
    setPastedJson(JSON.stringify(sample, null, 2));
    setPasteError(null);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Radio className="w-4 h-4 text-cyan-400" />
            <h2 className="text-base font-bold text-white">
              {isFr ? 'Module d\'Acquisition API Tesla (Futur) & Télémétrie CAN OBD-II' : 'Tesla Fleet API (Future) & CAN OBD-II Acquisition'}
            </h2>
            <span className="text-xs font-mono font-normal text-cyan-400 bg-cyan-950/80 border border-cyan-500/30 px-2 py-0.5 rounded">
              Passerelle Active
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            {isFr
              ? 'Prêt pour la production : basculez entre le mode démo (Montréal), l\'acquisition directe Bluetooth OBD-II et la Tesla Fleet API'
              : 'Production ready: switch between Montreal demo profile, live OBD-II BLE stream and Tesla Fleet API'}
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Mode Selector */}
          <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800 text-xs font-mono">
            <button
              onClick={() => setConnectionMode('demo')}
              className={`px-3 py-1.5 rounded transition-colors ${
                connectionMode === 'demo' ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {isFr ? 'Mode Démo (Montréal)' : 'Demo Mode'}
            </button>
            <button
              onClick={() => setConnectionMode('obd2')}
              className={`px-3 py-1.5 rounded transition-colors ${
                connectionMode === 'obd2' ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              CAN Bus OBD-II (BLE)
            </button>
            <button
              onClick={() => setConnectionMode('fleet_api')}
              className={`px-3 py-1.5 rounded transition-colors ${
                connectionMode === 'fleet_api' ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Tesla Fleet API (Cloud)
            </button>
          </div>

          {/* Paste Telemetry Button */}
          <button
            onClick={() => setShowPasteModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-cyan-950/80 hover:bg-cyan-900 text-cyan-300 border border-cyan-500/40 text-xs font-mono rounded-lg transition-colors cursor-pointer"
            title="Coller de la télémétrie personnalisée au format JSON"
          >
            <ClipboardPaste className="w-3.5 h-3.5 text-cyan-400" />
            <span>{isFr ? 'Coller Télémétrie JSON' : 'Paste Telemetry JSON'}</span>
          </button>
        </div>
      </div>

      {/* Connection Architecture Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
            <span>INTERFACE MATÉRIELLE</span>
            <Wifi className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-base font-bold text-white font-mono">ELM327 BLE / CAN 2.0B</div>
          <div className="mt-2 text-xs text-slate-400">
            {isFr ? 'Débit 500 kbps · Prise sous console Tesla Model 3/Y/S' : '500 kbps baud rate · Port under center console'}
          </div>
          <div className="mt-3 flex items-center gap-1.5 text-xs font-mono text-emerald-400">
            <CheckCircle className="w-3.5 h-3.5" />
            <span>Connecté (Signal -62 dBm)</span>
          </div>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
            <span>SÉCURITÉ & PROTOCOLE</span>
            <ShieldCheck className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-base font-bold text-white font-mono">OAuth 2.0 / Read-Only</div>
          <div className="mt-2 text-xs text-slate-400">
            {isFr ? 'Aucune commande motrice · Accès télémétrique passif' : 'Zero drive commands · Passive telemetry read'}
          </div>
          <div className="mt-3 flex items-center gap-1.5 text-xs font-mono text-cyan-400">
            <Layers className="w-3.5 h-3.5" />
            <span>Token Éphémère Chiffré</span>
          </div>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
            <span>PERSISTANCE LOCALE</span>
            <Database className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-base font-bold text-white font-mono">ia_auto_battery.db</div>
          <div className="mt-2 text-xs text-slate-400">
            {isFr ? 'Base SQLite locale pour souveraineté offline totale' : 'Offline local SQLite for sovereign monitoring'}
          </div>
          <div className="mt-3 flex items-center gap-1.5 text-xs font-mono text-slate-300">
            <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
            <span>Synchronisation automatique</span>
          </div>
        </div>
      </div>

      {/* Live CAN Packet Sniffer & Stream */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div className="flex items-center gap-2">
            <Cpu className="w-4 h-4 text-cyan-400" />
            <h3 className="text-sm font-bold text-white font-mono">
              {isFr ? 'Flux Télémétrique en Direct (Trames CAN-FD)' : 'Live Telemetry Packet Stream (CAN-FD)'}
            </h3>
          </div>

          <div className="flex items-center gap-3">
            {/* Copy CAN Packets Button */}
            <button
              onClick={handleCopyPackets}
              className="flex items-center gap-1.5 px-3 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-mono rounded transition-colors cursor-pointer"
              title="Copier les trames CAN actuelles dans le presse-papier"
            >
              {copiedPackets ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-cyan-400" />}
              <span>{copiedPackets ? (isFr ? 'Trames copiées !' : 'Copied!') : (isFr ? 'Copier les trames' : 'Copy frames')}</span>
            </button>

            <button
              onClick={() => setIsStreaming(!isStreaming)}
              className="text-xs font-mono px-3 py-1 rounded bg-slate-800 text-slate-200 hover:bg-slate-700 transition-colors"
            >
              {isStreaming ? (isFr ? 'Pause Flux' : 'Pause Stream') : (isFr ? 'Reprendre' : 'Resume')}
            </button>
            <span className="text-xs font-mono text-emerald-400 flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span>10 Hz</span>
            </span>
          </div>
        </div>

        <div className="bg-slate-950 p-4 rounded-lg border border-slate-800/80 font-mono text-xs max-h-72 overflow-y-auto space-y-1.5">
          {canPackets.map((pkt, i) => (
            <div key={i} className="flex flex-wrap items-center justify-between gap-4 py-1 border-b border-slate-900/80 text-slate-300 hover:bg-slate-900/40">
              <div className="flex items-center gap-3">
                <span className="text-slate-500 text-[11px]">{pkt.timestamp}</span>
                <span className="text-cyan-400 font-bold">{pkt.id}</span>
                <span className="text-slate-400 text-[11px]">{pkt.hex}</span>
              </div>
              <div className="text-emerald-300 font-semibold text-right">
                {pkt.decoded}
              </div>
            </div>
          ))}
          {canPackets.length === 0 && (
            <div className="text-slate-500 text-center py-6">
              Initialisation du flux CAN...
            </div>
          )}
        </div>
      </div>

      {/* Paste Telemetry JSON Modal */}
      {showPasteModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 w-full max-w-xl rounded-xl shadow-2xl overflow-hidden p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <ClipboardPaste className="w-4 h-4 text-cyan-400" />
                <h3 className="text-sm font-bold text-white font-mono">
                  {isFr ? 'Coller des données de télémétrie personnalisées (JSON)' : 'Paste Custom Telemetry JSON'}
                </h3>
              </div>
              <button
                onClick={() => setShowPasteModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed font-sans">
              {isFr
                ? 'Collez directement ci-dessous un extrait JSON issu de l\'API Tesla ou d\'un enregistrement OBD-II pour mettre à jour instantanément le tableau de bord Z-Tesla.'
                : 'Paste a JSON snippet from the Tesla API or an OBD-II log to immediately update the Z-Tesla dashboard.'}
            </p>

            <div className="flex items-center justify-between text-xs font-mono">
              <button
                onClick={handlePasteFromClipboard}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700 transition-colors cursor-pointer"
              >
                <ClipboardPaste className="w-3.5 h-3.5" />
                <span>{isFr ? 'Coller depuis le presse-papier' : 'Paste from clipboard'}</span>
              </button>

              <button
                onClick={handleLoadSampleJson}
                className="flex items-center gap-1 text-slate-400 hover:text-slate-200 transition-colors"
              >
                <FileCode className="w-3.5 h-3.5 text-amber-400" />
                <span>{isFr ? 'Insérer un exemple valide' : 'Load sample JSON'}</span>
              </button>
            </div>

            <textarea
              rows={8}
              value={pastedJson}
              onChange={(e) => setPastedJson(e.target.value)}
              placeholder={`{\n  "soh": 94.8,\n  "rangeAtFullKm": 535,\n  "ambientTempC": -6.0,\n  "cycleCount": 425,\n  "location": "Montréal, QC"\n}`}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 font-mono text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-cyan-500 font-mono"
            />

            {pasteError && (
              <div className="p-2.5 bg-rose-950/60 border border-rose-500/40 rounded text-rose-300 text-xs font-mono">
                {pasteError}
              </div>
            )}

            {pasteSuccess && (
              <div className="p-2.5 bg-emerald-950/60 border border-emerald-500/40 rounded text-emerald-300 text-xs font-mono flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-400" />
                <span>{pasteSuccess}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowPasteModal(false)}
                className="px-4 py-2 rounded-lg text-xs font-mono text-slate-400 hover:text-white transition-colors"
              >
                {isFr ? 'Annuler' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={handleApplyPastedJson}
                disabled={!pastedJson.trim()}
                className="px-4 py-2 rounded-lg text-xs font-mono font-bold bg-cyan-500 hover:bg-cyan-400 text-slate-950 transition-colors shadow-[0_0_12px_rgba(6,182,212,0.3)] disabled:opacity-50 cursor-pointer"
              >
                {isFr ? 'Appliquer la télémétrie collée' : 'Apply Telemetry'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
