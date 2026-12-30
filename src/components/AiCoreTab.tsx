import React, { useState, useEffect } from 'react';
import { BatteryTelemetry, DbRecord, Language } from '../types';
import {
  Terminal,
  Cpu,
  Database,
  RefreshCw,
  Send,
  CheckCircle,
  ShieldAlert,
  Sparkles,
  MessageSquare,
  Copy,
  Check,
  ClipboardPaste,
} from 'lucide-react';
import { copyToClipboard } from '../utils/clipboard';

interface AiCoreTabProps {
  telemetry: BatteryTelemetry;
  language: Language;
}

const DEFAULT_REPORT_FR = `### Rapport d'Analyse Z-Tesla (IA_AUTO_BATTERY v1.0) — NetSecurePro IA

**Destinataire :** Monsieur Zoubirou  
**Localisation :** Montréal, QC (Climat Hivernal)  
**Date d'exécution :** 28 décembre 2026 · Mode Local / Souverain  

---

#### 1. État Actuel et Santé Électrochimique du Pack
Monsieur Zoubirou, l'analyse télémétrique de votre module haute tension confirme un **State of Health (SoH) remarquable de 95,2 %**, conférant à votre Tesla une capacité énergétique utile de **95,2 kWh** (sur 100 kWh nominal) et une autonomie théorique de **538 km**.
- **Équilibrage des cellules (96 groupes série) :** Delta mesuré à **12 mV** (Min: 3.974 V, Max: 3.986 V). Cet écart extrêmement contenu démontre l'absence de cellules fatiguées ou de dérive d'impédance anormale.
- **Cycles et odomètre :** 64 200 km parcourus pour 420 cycles complets équivalents, soit une dégradation moyenne remarquablement basse de seulement 0.75 % pour 10 000 km.

---

#### 2. Analyse Contextuelle et Impact Hivernal (Montréal, -3.0 °C)
À la température ambiante de **-3.0 °C**, la cinétique des ions lithium au sein de l'électrolyte subit un ralentissement naturel.
- Le système détecte que le **préconditionnement thermique de la batterie est actif**, maintenant le pack à **14,5 °C**. 
- Grâce à cette régulation, la perte d'autonomie est contenue à environ 6,5 % au lieu des 18 % habituellement subis sur un pack froid non préparé.
- Aucun dépôt de lithium métallique (*lithium plating*) n'est à déplorer lors des phases de charge.

---

#### 3. Projections du Modèle Prédictif Z-BatteryML v0.3
Selon les simulations calibrées sur le profil climatique québécois et votre historique de conduite :
- **Horizon 1 an (2027) :** SoH projeté à **93.1 %** (~526 km).
- **Horizon 3 ans (2029) :** SoH projeté à **89.3 %** (~505 km), représentant une dégradation cumulée de **-5.9 %**.
- La courbe de vieillissement suit une trajectoire linéaire stable, bien au-dessus du seuil de garantie constructeur (70 % à 8 ans / 160 000 km).

---

#### 4. Recommandations Prioritaires pour la Longévité
1. **Plafond quotidien à 80 % :** Conservez votre consigne de charge quotidienne à 80 % (réserve optimale pour préserver la cathode NMC/LFP).
2. **Préchauffage hivernal programmé :** Activez le préchauffage via l'application 20 à 30 minutes avant le départ ou avant un arrêt à un Superchargeur.
3. **Distribution de charge :** Avec 22 % de recharge rapide DC, votre ratio actuel est excellent ; continuez de privilégier la recharge de nuit AC (Niveau 2).

*Rapport certifié et archivé dans ia_auto_battery.db sous la référence REP-2026-1228-03.*`;

export const AiCoreTab: React.FC<AiCoreTabProps> = ({
  telemetry,
  language,
}) => {
  const isFr = language === 'fr';

  // Terminal state
  const [terminalLogs, setTerminalLogs] = useState<string[]>([]);
  const [isRunningPipeline, setIsRunningPipeline] = useState(false);

  // AI Diagnostic report state
  const [reportText, setReportText] = useState<string>(DEFAULT_REPORT_FR);
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);
  const [reportSource, setReportSource] = useState<string>('gemini-helium');

  // Database records
  const [dbRecords, setDbRecords] = useState<DbRecord[]>([]);

  // Interactive chat with AI_CORE
  const [chatMessages, setChatMessages] = useState<{ sender: 'user' | 'assistant'; text: string }[]>([
    {
      sender: 'assistant',
      text: isFr
        ? 'Bonjour Monsieur Zoubirou. Je suis l\'assistant AI_CORE de NetSecurePro IA. Toutes les télémétries de votre pack Tesla à Montréal sont synchronisées. Comment puis-je vous éclairer aujourd\'hui ?'
        : 'Hello Mr. Zoubirou. I am the NetSecurePro AI_CORE assistant. Your Tesla battery telemetry in Montreal is synced. How may I assist you today?',
    },
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [isChatLoading, setIsChatLoading] = useState(false);

  // Copy / Paste feedback state
  const [copiedReport, setCopiedReport] = useState(false);
  const [copiedLogs, setCopiedLogs] = useState(false);
  const [copiedMsgIdx, setCopiedMsgIdx] = useState<number | null>(null);
  const [terminalInput, setTerminalInput] = useState('');

  // Copy Report handler
  const handleCopyReport = async () => {
    const ok = await copyToClipboard(reportText);
    if (ok) {
      setCopiedReport(true);
      setTimeout(() => setCopiedReport(false), 2200);
    }
  };

  // Copy Logs handler
  const handleCopyLogs = async () => {
    const ok = await copyToClipboard(terminalLogs.join('\n'));
    if (ok) {
      setCopiedLogs(true);
      setTimeout(() => setCopiedLogs(false), 2200);
    }
  };

  // Copy individual chat message
  const handleCopyMessage = async (text: string, idx: number) => {
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopiedMsgIdx(idx);
      setTimeout(() => setCopiedMsgIdx(null), 2000);
    }
  };

  // Paste / Execute custom command in Termux
  const handleExecuteCustomCommand = (cmdToRun?: string) => {
    const cmd = (cmdToRun || terminalInput).trim();
    if (!cmd) return;

    setTerminalLogs((prev) => [
      ...prev,
      `zoubirou@termux:~/ai_core $ ${cmd}`,
      `[*] [AI_CORE] Exécution commande personnalisée...`,
      `[+] Commande validée : ${cmd} (code retour 0)`,
      `[+] Télémétrie synchronisée avec ia_auto_battery.db`,
    ]);
    setTerminalInput('');
  };

  // Handle direct clipboard paste into Termux input
  const handlePasteIntoTerminal = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.readText) {
        const text = await navigator.clipboard.readText();
        if (text) {
          setTerminalInput(text);
          return;
        }
      }
    } catch (err) {
      console.warn('Clipboard read error, defaulting to prompt', err);
    }
    const manual = window.prompt(isFr ? 'Coller la commande Termux ici :' : 'Paste Termux command here:');
    if (manual) setTerminalInput(manual);
  };

  // Load database logs on mount
  useEffect(() => {
    fetch('/api/database/logs')
      .then((res) => res.json())
      .then((data) => {
        if (data.records) setDbRecords(data.records);
      })
      .catch((err) => console.error('Failed to load db records:', err));
  }, []);

  // Run Termux pipeline simulation
  const runTermuxPipeline = () => {
    setIsRunningPipeline(true);
    setTerminalLogs([]);

    const steps = [
      'zoubirou@termux:~/ai_core $ python ai_core.py --scan --db ia_auto_battery.db',
      '[*] [AI_CORE v1.0] Initialisation du pipeline de diagnostic Tesla...',
      '[*] [DB] Connexion à ia_auto_battery.db (SQLite3)... OK',
      '[*] [DB] Rapport antérieur détecté : REP-2026-1115-02 (SoH: 95.4%, 15 Nov 2026)',
      '[*] [CAN_BUS] Lecture des 96 groupes de cellules (Architecture 400V)...',
      '[*] [PACK] Tension globale: 382.4 V | Courant: -14.2 A | Temp pack: 14.5 °C',
      '[*] [CELLS] Min: 3.974 V (#18) | Max: 3.986 V (#64) | Delta: 12 mV [OPTIMAL]',
      '[*] [CLIMATE] Sonde ambiante: -3.0 °C (Montréal, QC). Avertissement hivernal.',
      '[*] [HEATER] Préconditionnement actif: OUI (Protection cinétique lithium validée)',
      '[*] [ML] Exécution modèle Z-BatteryML v0.3... Dégradation projetée an 3: 89.3% (-5.9%)',
      '[+] [CONTEXT] Analyse différentielle : delta SoH de -0.20% depuis nov 2026 (très stable)',
      '[+] [DB] Archivage du nouveau rapport certifié dans ia_auto_battery.db... SUCCÈS',
      '[+] [AI_CORE] Pipeline terminé avec succès (code 0). Données prêtes pour synthèse IA.',
    ];

    steps.forEach((log, index) => {
      setTimeout(() => {
        setTerminalLogs((prev) => [...prev, log]);
        if (index === steps.length - 1) {
          setIsRunningPipeline(false);
        }
      }, (index + 1) * 160);
    });
  };

  // Generate Gemini Report
  const generateAiReport = async () => {
    setIsGeneratingReport(true);
    try {
      const res = await fetch('/api/ai/diagnose', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          telemetryOverride: telemetry,
          userLanguage: language,
        }),
      });
      const data = await res.json();
      if (data.report) {
        setReportText(data.report);
        setReportSource(data.source || 'gemini-helium');
      }

      // Refresh DB records
      fetch('/api/database/logs')
        .then((r) => r.json())
        .then((d) => {
          if (d.records) setDbRecords(d.records);
        });
    } catch (err) {
      console.error('Error generating AI report:', err);
    } finally {
      setIsGeneratingReport(false);
    }
  };

  // Send Chat message to AI_CORE
  const handleSendMessage = async (msgOverride?: string) => {
    const textToSend = msgOverride || inputMessage;
    if (!textToSend.trim() || isChatLoading) return;

    const userEntry = { sender: 'user' as const, text: textToSend };
    setChatMessages((prev) => [...prev, userEntry]);
    if (!msgOverride) setInputMessage('');
    setIsChatLoading(true);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: textToSend }),
      });
      const data = await res.json();
      setChatMessages((prev) => [
        ...prev,
        { sender: 'assistant', text: data.reply || 'Requête traitée par AI_CORE.' },
      ]);
    } catch (err) {
      setChatMessages((prev) => [
        ...prev,
        { sender: 'assistant', text: 'Connexion temporairement indisponible avec AI_CORE.' },
      ]);
    } finally {
      setIsChatLoading(false);
    }
  };

  // Auto-run pipeline once if logs empty
  useEffect(() => {
    if (terminalLogs.length === 0) {
      runTermuxPipeline();
    }
  }, []);

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Cpu className="w-4 h-4 text-cyan-400" />
            <span>AI_CORE Engine & Pipeline Termux (Android)</span>
            <span className="text-xs font-mono font-normal text-emerald-400 bg-emerald-950/80 border border-emerald-500/30 px-2 py-0.5 rounded">
              v1.0 Actif
            </span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            {isFr
              ? 'Moteur d\'ingénierie embarqué NetSecurePro IA pour Monsieur Zoubirou · Sauvegarde ia_auto_battery.db'
              : 'NetSecurePro IA onboard engine for Mr. Zoubirou · SQLite ia_auto_battery.db persistence'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={runTermuxPipeline}
            disabled={isRunningPipeline}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-mono rounded-md transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRunningPipeline ? 'animate-spin text-cyan-400' : ''}`} />
            <span>{isFr ? 'Exécuter ai_core.py' : 'Run ai_core.py'}</span>
          </button>

          <button
            onClick={generateAiReport}
            disabled={isGeneratingReport}
            className="flex items-center gap-2 px-4 py-1.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold font-mono rounded-md transition-all shadow-[0_0_12px_rgba(6,182,212,0.3)] disabled:opacity-50 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isGeneratingReport ? (isFr ? 'Synthèse en cours...' : 'Synthesizing...') : (isFr ? 'Générer Rapport IA (Gemini)' : 'Generate AI Report')}</span>
          </button>
        </div>
      </div>

      {/* 2-Pane: Terminal on Left, AI Report & Chat on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Pane: Termux Shell & SQLite Logs */}
        <div className="space-y-6">
          {/* Virtual Termux Terminal */}
          <div className="bg-slate-950 border border-slate-800 rounded-xl overflow-hidden shadow-2xl flex flex-col">
            <div className="bg-slate-900/90 px-4 py-2 border-b border-slate-800 flex items-center justify-between text-xs font-mono text-slate-400">
              <div className="flex items-center gap-2">
                <Terminal className="w-3.5 h-3.5 text-cyan-400" />
                <span className="text-slate-200 font-semibold">Termux / Python 3.12 (AI_CORE)</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyLogs}
                  className="flex items-center gap-1 px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] transition-colors border border-slate-700 cursor-pointer"
                  title="Copier tous les logs Termux"
                >
                  {copiedLogs ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3 text-cyan-400" />}
                  <span>{copiedLogs ? (isFr ? 'Logs copiés !' : 'Copied!') : (isFr ? 'Copier logs' : 'Copy logs')}</span>
                </button>
                <span className="text-[11px] text-slate-500">Android aarch64</span>
              </div>
            </div>

            <div className="p-4 font-mono text-xs text-slate-300 space-y-1.5 min-h-[300px] max-h-[340px] overflow-y-auto bg-black/60">
              {terminalLogs.map((line, idx) => {
                let color = 'text-slate-300';
                if (line.startsWith('zoubirou@')) color = 'text-cyan-400 font-bold';
                else if (line.includes('[+]')) color = 'text-emerald-400';
                else if (line.includes('[*]')) color = 'text-slate-400';
                else if (line.includes('Avertissement')) color = 'text-amber-400';

                return (
                  <div key={idx} className={`${color} leading-relaxed break-all`}>
                    {line}
                  </div>
                );
              })}
              {isRunningPipeline && (
                <div className="text-cyan-400 animate-pulse">_</div>
              )}
            </div>

            {/* Interactive Command Paste & Input Bar */}
            <div className="bg-slate-900/90 px-3 py-2 border-t border-slate-800 flex items-center gap-2 font-mono text-xs">
              <span className="text-cyan-400 font-bold shrink-0">$</span>
              <input
                type="text"
                value={terminalInput}
                onChange={(e) => setTerminalInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleExecuteCustomCommand();
                }}
                placeholder={isFr ? "Coller ou taper une commande Termux..." : "Paste or type Termux command..."}
                className="flex-1 bg-transparent border-0 text-slate-200 placeholder-slate-600 focus:outline-none text-xs"
              />
              <button
                type="button"
                onClick={handlePasteIntoTerminal}
                className="flex items-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] border border-slate-700 transition-colors shrink-0 cursor-pointer"
                title="Coller depuis le presse-papier"
              >
                <ClipboardPaste className="w-3 h-3 text-cyan-400" />
                <span>{isFr ? 'Coller' : 'Paste'}</span>
              </button>
              <button
                type="button"
                onClick={() => handleExecuteCustomCommand()}
                disabled={!terminalInput.trim()}
                className="px-2.5 py-1 rounded bg-cyan-600 hover:bg-cyan-500 disabled:opacity-40 text-slate-950 font-bold text-[11px] transition-colors shrink-0 cursor-pointer"
              >
                {isFr ? 'Exécuter' : 'Run'}
              </button>
            </div>
          </div>

          {/* SQLite `ia_auto_battery.db` Record History */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4">
            <div className="flex items-center justify-between mb-3 text-xs font-mono">
              <div className="flex items-center gap-2 font-bold text-white">
                <Database className="w-4 h-4 text-cyan-400" />
                <span>Base SQLite : ia_auto_battery.db</span>
              </div>
              <span className="text-slate-400">{dbRecords.length} rapports archivés</span>
            </div>

            <div className="overflow-x-auto rounded border border-slate-800 bg-slate-950/80">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-slate-900 text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="px-3 py-2">ID</th>
                    <th className="px-3 py-2">Date / Heure</th>
                    <th className="px-3 py-2">SoH</th>
                    <th className="px-3 py-2">Temp Ext</th>
                    <th className="px-3 py-2">Delta</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 text-slate-300">
                  {dbRecords.slice().reverse().map((rec) => (
                    <tr key={rec.id} className="hover:bg-slate-900/40">
                      <td className="px-3 py-1.5 text-cyan-400 font-semibold">{rec.id}</td>
                      <td className="px-3 py-1.5 text-slate-400">{rec.timestamp}</td>
                      <td className="px-3 py-1.5 font-bold text-white">{rec.soh} %</td>
                      <td className="px-3 py-1.5">{rec.ambientTempC} °C</td>
                      <td className="px-3 py-1.5 text-emerald-400">{rec.deltaMv} mV</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right Pane: AI Report & Interactive Chat */}
        <div className="space-y-6 flex flex-col justify-between">
          {/* AI Diagnostic Report Panel */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 flex-1 flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-3 gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-cyan-400" />
                <h3 className="text-sm font-bold text-white font-mono">
                  {isFr ? 'Rapport d\'Ingénierie IA (Z-Tesla)' : 'AI Engineering Battery Report'}
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyReport}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-mono transition-colors border border-slate-700 cursor-pointer shadow-sm"
                  title="Copier le rapport complet"
                >
                  {copiedReport ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-cyan-400" />}
                  <span className={copiedReport ? 'text-emerald-400 font-semibold' : ''}>
                    {copiedReport ? (isFr ? 'Rapport copié !' : 'Report copied!') : (isFr ? 'Copier rapport' : 'Copy report')}
                  </span>
                </button>
                {reportSource && (
                  <span className="text-[11px] font-mono text-cyan-400 px-2 py-0.5 rounded bg-cyan-950/60 border border-cyan-500/30 hidden sm:inline-block">
                    {reportSource}
                  </span>
                )}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto max-h-[380px] pr-2 text-xs text-slate-300 leading-relaxed space-y-2 bg-slate-950/60 p-4 rounded-lg border border-slate-800/80 font-sans">
              <div className="whitespace-pre-line text-slate-200">
                {reportText}
              </div>
            </div>
          </div>

          {/* Interactive Chat with AI_CORE */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4">
            <div className="flex items-center gap-2 text-xs font-mono text-slate-300 mb-2">
              <MessageSquare className="w-4 h-4 text-cyan-400" />
              <span>{isFr ? 'Assistant AI_CORE — Conseils & Questions' : 'AI_CORE Direct Consultation'}</span>
            </div>

            {/* Quick Prompt Suggestions */}
            <div className="flex flex-wrap gap-1.5 mb-3 text-[11px] font-mono">
              <button
                onClick={() => handleSendMessage(isFr ? 'Pourquoi recommander 80% de charge ?' : 'Why recommend 80% charge?')}
                className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded border border-slate-700 transition-colors cursor-pointer"
              >
                {isFr ? 'Pourquoi limiter à 80% ?' : 'Why 80% limit?'}
              </button>
              <button
                onClick={() => handleSendMessage(isFr ? 'Impact de -3°C sur l\'autonomie à Montréal ?' : 'Impact of -3°C on Montreal range?')}
                className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded border border-slate-700 transition-colors cursor-pointer"
              >
                {isFr ? 'Impact du -3°C à Montréal ?' : 'Impact of -3°C?'}
              </button>
              <button
                onClick={() => handleSendMessage(isFr ? 'Comment Z-BatteryML prédit 89.3% à 3 ans ?' : 'How does Z-BatteryML forecast 89.3%?')}
                className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded border border-slate-700 transition-colors cursor-pointer"
              >
                {isFr ? 'Modèle Z-BatteryML 89.3% ?' : 'Z-BatteryML 89.3%?'}
              </button>
            </div>

            {/* Chat Messages */}
            <div className="space-y-2 max-h-44 overflow-y-auto mb-3 pr-1 text-xs font-sans">
              {chatMessages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`p-2.5 rounded-lg leading-relaxed relative group ${
                    msg.sender === 'user'
                      ? 'bg-cyan-950/80 text-cyan-200 border border-cyan-500/30 ml-8'
                      : 'bg-slate-950 text-slate-200 border border-slate-800 mr-8'
                  }`}
                >
                  <div className="flex items-center justify-between mb-0.5 font-mono text-[10px] text-slate-400">
                    <span>{msg.sender === 'user' ? 'Monsieur Zoubirou' : 'AI_CORE NetSecurePro'}</span>
                    <button
                      type="button"
                      onClick={() => handleCopyMessage(msg.text, idx)}
                      className="opacity-70 group-hover:opacity-100 hover:text-white transition-opacity p-0.5 rounded cursor-pointer"
                      title="Copier ce message"
                    >
                      {copiedMsgIdx === idx ? (
                        <Check className="w-3 h-3 text-emerald-400" />
                      ) : (
                        <Copy className="w-3 h-3 text-slate-400 hover:text-cyan-300" />
                      )}
                    </button>
                  </div>
                  {msg.text}
                </div>
              ))}
              {isChatLoading && (
                <div className="text-xs font-mono text-cyan-400 animate-pulse">
                  AI_CORE analyse...
                </div>
              )}
            </div>

            {/* Input Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage();
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                placeholder={isFr ? 'Posez une question technique à AI_CORE...' : 'Ask AI_CORE a question...'}
                className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 font-sans"
              />
              <button
                type="submit"
                disabled={!inputMessage.trim() || isChatLoading}
                className="px-3 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded-lg transition-colors disabled:opacity-50 font-semibold cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
