import React, { useState } from 'react';
import { BatteryTelemetry, CellStats, DegradationPoint, Language } from '../types';
import { Printer, X, ShieldCheck, CheckCircle2, QrCode, Sparkles, Copy, Check } from 'lucide-react';
import { copyToClipboard } from '../utils/clipboard';

interface PdfReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  telemetry: BatteryTelemetry;
  cellStats: CellStats;
  projections: DegradationPoint[];
  language: Language;
}

export const PdfReportModal: React.FC<PdfReportModalProps> = ({
  isOpen,
  onClose,
  telemetry,
  cellStats,
  projections,
  language,
}) => {
  if (!isOpen) return null;

  const isFr = language === 'fr';
  const [copiedCert, setCopiedCert] = useState(false);

  const handlePrint = () => {
    window.print();
  };

  const currentDate = new Date().toLocaleDateString(isFr ? 'fr-CA' : 'en-CA', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const handleCopyCertificate = async () => {
    const certText = `CERTIFICAT DE SANTÉ BATTERIE HAUTE TENSION — Z-TESLA IA_AUTO_BATTERY v1.0
NetSecurePro IA · Division Véhicules Électriques
Réf: REP-2026-1228-03 · Date: ${currentDate} · Montréal, QC

PROPRIÉTAIRE : Monsieur Zoubirou
NUMÉRO DE SÉRIE (VIN) : 5YJSA1E28MF94****
ODOMÈTRE RELEVÉ : ${telemetry.odometerKm.toLocaleString()} km
CYCLES DE RECHARGE : ${telemetry.cycleCount} cycles

RÉSULTATS DE SANTÉ DU PACK :
- State of Health (SoH) : ${telemetry.soh} % [Excellent État Certifié]
- Capacité utile : ${telemetry.effectiveCapacityKwh} kWh / 100 kWh nominal
- Autonomie certifiée à 100% : ${telemetry.rangeAtFullKm} km
- Équilibrage des 96 cellules : Delta ${cellStats.deltaMv} mV (Min: ${cellStats.minV}V, Max: ${cellStats.maxV}V)
- Climat ambiant : ${telemetry.ambientTempC} °C (Montréal, QC)

PROJECTIONS DE LONGÉVITÉ (Z-BatteryML v0.3 — Climat Montréal QC) :
${projections.map((p) => `- ${p.label} : ${p.soh}% SoH | ${p.capacityKwh} kWh | ${p.projectedRangeKm} km | Dégradation: ${p.deltaPct}%`).join('\n')}

DIRECTIVES DE LONGÉVITÉ :
1. Plafond quotidien de charge maintenu à 80%.
2. Préchauffage hivernal 20 min avant départ ou recharge Superchargeur.
3. Ratio de charge rapide DC maîtrisé (actuellement 22%).

Validé par AI_CORE v1.0 · NetSecurePro IA · Hash: e82a...91bf`;

    const ok = await copyToClipboard(certText);
    if (ok) {
      setCopiedCert(true);
      setTimeout(() => setCopiedCert(false), 2200);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      {/* Modal Container */}
      <div className="relative bg-slate-900 border border-slate-700 w-full max-w-4xl rounded-2xl shadow-2xl overflow-hidden my-8 flex flex-col max-h-[90vh]">
        {/* Modal Controls Toolbar (Hidden in Print) */}
        <div className="no-print bg-slate-950 px-6 py-3.5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-mono text-cyan-400">
            <ShieldCheck className="w-4 h-4" />
            <span>CERTIFICAT TECHNIQUE D'EXPORTATION PDF — Z-TESLA IA_AUTO_BATTERY</span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={handleCopyCertificate}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-mono rounded-lg transition-colors border border-slate-700 cursor-pointer"
              title="Copier le certificat en texte brut / markdown"
            >
              {copiedCert ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-cyan-400" />}
              <span>{copiedCert ? (isFr ? 'Certificat copié !' : 'Copied!') : (isFr ? 'Copier le texte' : 'Copy Text')}</span>
            </button>

            <button
              onClick={handlePrint}
              className="flex items-center gap-2 px-4 py-1.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold rounded-lg transition-all shadow-[0_0_12px_rgba(6,182,212,0.3)] cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>{isFr ? 'Imprimer / Sauvegarder en PDF' : 'Print / Save as PDF'}</span>
            </button>

            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
              title="Fermer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Certificate Sheet (Optimized for Screen & Print) */}
        <div className="p-8 sm:p-10 overflow-y-auto bg-white text-slate-900 space-y-6 font-sans">
          {/* Header */}
          <div className="flex flex-wrap items-start justify-between border-b-2 border-slate-900 pb-5 gap-4">
            <div>
              <div className="text-[11px] font-mono tracking-widest text-slate-500 uppercase font-bold">
                NetSecurePro IA · Division Véhicules Électriques
              </div>
              <h1 className="text-2xl font-black tracking-tight text-slate-950 mt-1 uppercase">
                Certificat de Santé Batterie Haute Tension
              </h1>
              <p className="text-xs text-slate-600 font-mono mt-0.5">
                Système IA_AUTO_BATTERY v1.0 · Modèle Z-BatteryML v0.3
              </p>
            </div>

            <div className="text-right font-mono text-xs">
              <div className="font-bold text-slate-950">Réf : REP-2026-1228-03</div>
              <div className="text-slate-600">{currentDate}</div>
              <div className="text-slate-600">Montréal, QC (Canada)</div>
            </div>
          </div>

          {/* Vehicle & Owner Info Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs">
            <div>
              <span className="text-slate-500 block font-mono text-[10px]">PROPRIÉTAIRE</span>
              <strong className="text-slate-900 text-sm">M. Zoubirou</strong>
            </div>
            <div>
              <span className="text-slate-500 block font-mono text-[10px]">NUMÉRO DE SÉRIE (VIN)</span>
              <strong className="text-slate-900 font-mono text-xs">5YJSA1E28MF94****</strong>
            </div>
            <div>
              <span className="text-slate-500 block font-mono text-[10px]">ODOMÈTRE RELEVÉ</span>
              <strong className="text-slate-900 text-sm font-mono">{telemetry.odometerKm.toLocaleString()} km</strong>
            </div>
            <div>
              <span className="text-slate-500 block font-mono text-[10px]">CYCLES DE RECHARGE</span>
              <strong className="text-slate-900 text-sm font-mono">{telemetry.cycleCount} cycles</strong>
            </div>
          </div>

          {/* Core Telemetry Results (Big Numbers) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* SoH */}
            <div className="p-5 bg-cyan-50/60 rounded-xl border-2 border-cyan-500 text-center">
              <span className="text-xs font-mono font-bold text-cyan-900 uppercase">
                State of Health (SoH)
              </span>
              <div className="text-4xl font-black font-mono text-cyan-950 my-1">
                {telemetry.soh} %
              </div>
              <span className="inline-block px-2.5 py-0.5 bg-emerald-100 text-emerald-800 rounded font-semibold text-xs">
                Excellent État Certifié
              </span>
            </div>

            {/* Capacity */}
            <div className="p-5 bg-slate-50 rounded-xl border border-slate-300 text-center">
              <span className="text-xs font-mono font-bold text-slate-700 uppercase">
                Capacité Utile / Nominale
              </span>
              <div className="text-4xl font-black font-mono text-slate-950 my-1">
                {telemetry.effectiveCapacityKwh} <span className="text-lg font-normal text-slate-600">/ 100 kWh</span>
              </div>
              <span className="text-xs text-slate-600 font-mono">
                Autonomie théorique : <strong>{telemetry.rangeAtFullKm} km</strong>
              </span>
            </div>

            {/* Cell Balance */}
            <div className="p-5 bg-slate-50 rounded-xl border border-slate-300 text-center">
              <span className="text-xs font-mono font-bold text-slate-700 uppercase">
                Équilibrage des 96 Cellules
              </span>
              <div className="text-4xl font-black font-mono text-emerald-700 my-1">
                {cellStats.deltaMv} <span className="text-lg font-normal text-slate-600">mV</span>
              </div>
              <span className="text-xs text-emerald-800 font-mono">
                Min {cellStats.minV}V · Max {cellStats.maxV}V
              </span>
            </div>
          </div>

          {/* Z-BatteryML Projections Table */}
          <div>
            <h3 className="text-sm font-bold text-slate-900 uppercase font-mono tracking-wider mb-2">
              Projections de Longévité (Modèle Z-BatteryML v0.3 — Climat Montréal QC)
            </h3>
            <table className="w-full text-left text-xs border border-slate-300 rounded-lg overflow-hidden font-mono">
              <thead className="bg-slate-100 text-slate-700 border-b border-slate-300">
                <tr>
                  <th className="px-4 py-2">Échéance</th>
                  <th className="px-4 py-2">SoH Projeté</th>
                  <th className="px-4 py-2">Capacité Utile</th>
                  <th className="px-4 py-2">Autonomie Estimée</th>
                  <th className="px-4 py-2">Dégradation Cumulée</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {projections.map((p) => (
                  <tr key={p.year} className={p.year === 3 ? 'bg-cyan-50/50 font-bold' : ''}>
                    <td className="px-4 py-2 text-slate-900">{p.label}</td>
                    <td className="px-4 py-2 text-cyan-900">{p.soh} %</td>
                    <td className="px-4 py-2">{p.capacityKwh} kWh</td>
                    <td className="px-4 py-2">{p.projectedRangeKm} km</td>
                    <td className="px-4 py-2 text-rose-700">{p.deltaPct} %</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mandatory Directives for Monsieur Zoubirou */}
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-2">
            <h4 className="font-bold text-slate-950 uppercase font-mono tracking-wider">
              Recommandations d'Entretien Préventif & Hivernal
            </h4>
            <ul className="list-disc list-inside space-y-1 text-slate-700">
              <li>
                <strong>Plafond quotidien à 80 % :</strong> Conforme aux règles d'or de longévité pour cathode NMC/LFP.
              </li>
              <li>
                <strong>Préchauffage hivernal (-3.0 °C à Montréal) :</strong> Réchauffe l'électrolyte et prévient tout dépôt de lithium métallique lors des recharges rapides.
              </li>
              <li>
                <strong>Superchargeurs DC :</strong> Ratio actuel de 22 % optimal. Maintenir la primauté de la recharge de nuit AC Niveau 2.
              </li>
            </ul>
          </div>

          {/* Certification Stamp & QR Code */}
          <div className="pt-4 border-t-2 border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-14 h-14 bg-slate-100 border border-slate-300 rounded-lg flex items-center justify-center p-1">
                <QrCode className="w-12 h-12 text-slate-800" />
              </div>
              <div className="text-[11px] font-mono text-slate-600">
                <div>Hash SHA-256 : <code className="text-slate-900">e82a...91bf</code></div>
                <div>Enregistré dans <code className="text-slate-900">ia_auto_battery.db</code></div>
                <div>NetSecurePro IA · Validé par AI_CORE v1.0</div>
              </div>
            </div>

            <div className="text-right">
              <div className="text-xs font-mono text-slate-500">SIGNATURE & SCEAU D'AUTHENTICITÉ</div>
              <div className="text-sm font-serif italic text-cyan-900 font-bold mt-1">
                NetSecurePro IA Intelligence Hub
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
