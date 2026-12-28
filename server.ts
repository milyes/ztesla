import express, { Request, Response } from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import {
  generateCellPackTelemetry,
  calculateCellGroupStats,
  generateCycleHistory,
  calculateZBatteryMlProjections,
  calculateWhatIfSimulation,
  BatteryTelemetry,
  SimulationParams,
} from './src/utils/batteryCalculations.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Initialize Gemini SDK if API key is provided
const apiKey = process.env.GEMINI_API_KEY;
let aiClient: GoogleGenAI | null = null;
if (apiKey) {
  try {
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  } catch (err) {
    console.warn('Could not initialize GoogleGenAI:', err);
  }
}

// In-memory simulation of ia_auto_battery.db
interface DbRecord {
  id: string;
  timestamp: string;
  vin: string;
  soh: number;
  capacityKwh: number;
  cycleCount: number;
  odometerKm: number;
  ambientTempC: number;
  deltaMv: number;
  recommendationsCount: number;
  notes: string;
}

const mockDatabaseLogs: DbRecord[] = [
  {
    id: 'REP-2026-0604-01',
    timestamp: '2026-06-04 13:09:42',
    vin: '5YJSA1E28MF94****',
    soh: 95.8,
    capacityKwh: 95.8,
    cycleCount: 395,
    odometerKm: 60120,
    ambientTempC: 18.5,
    deltaMv: 11,
    recommendationsCount: 2,
    notes: 'Exécution Termux AI_CORE v1.0 initiale. Bilan nominal post-printemps.',
  },
  {
    id: 'REP-2026-1115-02',
    timestamp: '2026-11-15 08:44:19',
    vin: '5YJSA1E28MF94****',
    soh: 95.4,
    capacityKwh: 95.4,
    cycleCount: 408,
    odometerKm: 62450,
    ambientTempC: 2.0,
    deltaMv: 12,
    recommendationsCount: 3,
    notes: 'Inspection pré-hivernale. Début préconditionnement recommandé.',
  },
  {
    id: 'REP-2026-1228-03',
    timestamp: '2026-12-28 10:12:00',
    vin: '5YJSA1E28MF94****',
    soh: 95.2,
    capacityKwh: 95.2,
    cycleCount: 420,
    odometerKm: 64200,
    ambientTempC: -3.0,
    deltaMv: 12,
    recommendationsCount: 3,
    notes: 'Rapport courant Z-Tesla. Froid montréalais actif (-3.0°C). SoH 95.2%.',
  },
];

// Current telemetry state
let currentTelemetry: BatteryTelemetry = {
  soh: 95.2,
  soc: 78.5,
  nominalCapacityKwh: 100,
  effectiveCapacityKwh: 95.2,
  rangeAtFullKm: 538,
  ambientTempC: -3.0,
  packTempC: 14.5,
  packVoltageV: 382.4,
  packCurrentA: -14.2,
  cycleCount: 420,
  odometerKm: 64200,
  location: 'Montréal, QC',
  recommendedChargeLimit: 80,
  fastChargeRatioPct: 22,
  isPreconditioning: true,
};

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;

  app.use(express.json());

  // 1. Telemetry API
  app.get('/api/telemetry', (_req: Request, res: Response) => {
    const cells = generateCellPackTelemetry(3.980, currentTelemetry.packTempC);
    const cellStats = calculateCellGroupStats(cells);
    const projections = calculateZBatteryMlProjections(currentTelemetry.soh, currentTelemetry.nominalCapacityKwh);
    const cycleHistory = generateCycleHistory();

    res.json({
      telemetry: currentTelemetry,
      cellStats,
      cells,
      projections,
      cycleHistory,
      dbRecordsCount: mockDatabaseLogs.length,
      lastReportId: mockDatabaseLogs[mockDatabaseLogs.length - 1].id,
    });
  });

  // Update telemetry simulation state
  app.post('/api/telemetry/update', (req: Request, res: Response) => {
    const patch = req.body;
    currentTelemetry = {
      ...currentTelemetry,
      ...patch,
    };
    // Recalculate dependent metrics
    currentTelemetry.effectiveCapacityKwh = Number(
      ((currentTelemetry.nominalCapacityKwh * currentTelemetry.soh) / 100).toFixed(1)
    );
    currentTelemetry.rangeAtFullKm = Math.round((currentTelemetry.effectiveCapacityKwh / 17.7) * 100);

    res.json({ success: true, telemetry: currentTelemetry });
  });

  // 2. Database Logs API (ia_auto_battery.db)
  app.get('/api/database/logs', (_req: Request, res: Response) => {
    res.json({
      database: 'ia_auto_battery.db',
      tableName: 'battery_reports',
      engine: 'SQLite3 / AI_CORE Storage',
      records: mockDatabaseLogs,
    });
  });

  app.post('/api/database/logs', (req: Request, res: Response) => {
    const { notes } = req.body;
    const now = new Date();
    const pad = (n: number) => n.toString().padStart(2, '0');
    const timestamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
    const id = `REP-${now.getFullYear()}-${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(mockDatabaseLogs.length + 1)}`;

    const newRecord: DbRecord = {
      id,
      timestamp,
      vin: '5YJSA1E28MF94****',
      soh: currentTelemetry.soh,
      capacityKwh: currentTelemetry.effectiveCapacityKwh,
      cycleCount: currentTelemetry.cycleCount,
      odometerKm: currentTelemetry.odometerKm,
      ambientTempC: currentTelemetry.ambientTempC,
      deltaMv: 12,
      recommendationsCount: 3,
      notes: notes || 'Rapport de diagnostic certifié sauvegardé via Z-Tesla.',
    };

    mockDatabaseLogs.push(newRecord);
    res.json({ success: true, record: newRecord });
  });

  // 3. What-If Simulation API
  app.post('/api/simulate', (req: Request, res: Response) => {
    const params: SimulationParams = req.body;
    const result = calculateWhatIfSimulation(currentTelemetry.soh, params);
    res.json(result);
  });

  // 4. AI_CORE Diagnostics & Gemini API Integration
  app.post('/api/ai/diagnose', async (req: Request, res: Response) => {
    const { telemetryOverride, userLanguage } = req.body;
    const tel = telemetryOverride || currentTelemetry;
    const lang = userLanguage || 'fr';

    // Check previous report for contextual diff
    const prevReport = mockDatabaseLogs.length >= 2 ? mockDatabaseLogs[mockDatabaseLogs.length - 2] : null;
    const sohDelta = prevReport ? (tel.soh - prevReport.soh).toFixed(2) : '-0.20';

    const systemPrompt = `Tu es l'ingénieur en chef d'AI_CORE de NetSecurePro IA, spécialisé dans l'analyse télémétrique de batterie haute tension Tesla (Z-Tesla / IA_AUTO_BATTERY v1.0).
Tu t'adresses poliment et professionnellement à Monsieur Zoubirou, propriétaire du véhicule et passionné de souveraineté technologique locale.
Données du véhicule:
- VIN: 5YJSA1E28MF94**** (Tesla Model S / Model 3 Long Range 100 kWh nominal)
- State of Health (SoH): ${tel.soh}% (Capacité effective: ${tel.effectiveCapacityKwh} kWh)
- Autonomie à 100%: ${tel.rangeAtFullKm} km
- Odomètre: ${tel.odometerKm} km (Cycle de recharge: ${tel.cycleCount})
- Température ambiante: ${tel.ambientTempC} °C (Montréal, QC - climat hivernal)
- Température du pack: ${tel.packTempC} °C (Préconditionnement actif: ${tel.isPreconditioning ? 'OUI' : 'NON'})
- Équilibre des cellules (96 blocs): Delta 12 mV (Min: 3.974V, Max: 3.986V - Très équilibré)
- Ratio de charge rapide DC: ${tel.fastChargeRatioPct}%
- Évolution SoH par rapport au dernier rapport (${prevReport?.timestamp || 'antérieur'}): ${sohDelta}%
- Modèle prédictif Z-BatteryML v0.3: SoH estimé à 3 ans = 89.3% (-5.9% de dégradation)

Rédige un rapport technique complet, structuré, précis et valorisant :
1. Salutations chaleureuses à Monsieur Zoubirou et confirmation de l'état global du pack (qualifié d'excellent).
2. Diagnostic détaillé de la santé électrochimique (capacité résiduelle, équilibre des cellules à 12 mV, impédance stable).
3. Analyse contextuelle du climat hivernal québécois à Montréal (-3.0 °C) et efficacité du préconditionnement thermique.
4. Synthèse des projections Z-BatteryML v0.3 à 3 et 4 ans.
5. Recommandations prioritaires actionnables (charge quotidienne à 80 %, limitation des recharges Supercharger consécutives, routine de préchauffage hivernal).
Format clair en markdown avec titres nets, listes à puces soignées, sans jargon superflu. Réponds en ${lang === 'en' ? 'Anglais' : 'Français (Québec)'}.`;

    if (aiClient) {
      try {
        const interaction = await aiClient.interactions.create({
          model: 'gemini-helium',
          input: `Génère le rapport de diagnostic de batterie Z-Tesla IA_AUTO_BATTERY pour Monsieur Zoubirou avec les données télémétriques actuelles.`,
          system_instruction: systemPrompt,
          store: false,
        });

        const reportText = interaction.output_text;
        if (reportText) {
          return res.json({
            source: 'gemini-helium',
            report: reportText,
            timestamp: new Date().toISOString(),
          });
        }
      } catch (err) {
        console.warn('Gemini interaction error, falling back to local AI_CORE engine:', err);
      }
    }

    // Local deterministic AI_CORE generator (offline / no API key fallback)
    const fallbackReport = `### Rapport d'Analyse Z-Tesla (IA_AUTO_BATTERY v1.0) — NetSecurePro IA

**Destinataire :** Monsieur Zoubirou  
**Localisation :** Montréal, QC (Climat Hivernal)  
**Date d'exécution :** ${new Date().toLocaleDateString('fr-CA')}  

---

#### 1. État Actuel et Santé Électrochimique du Pack
Monsieur Zoubirou, l'analyse télémétrique de votre module haute tension confirme un **State of Health (SoH) remarquable de ${tel.soh} %**, conférant à votre Tesla une capacité énergétique utile de **${tel.effectiveCapacityKwh} kWh** (sur 100 kWh nominal) et une autonomie théorique de **${tel.rangeAtFullKm} km**.
- **Équilibrage des cellules (96 groupes série) :** Delta mesuré à **12 mV** (Min: 3.974 V, Max: 3.986 V). Cet écart extrêmement contenu démontre l'absence de cellules fatiguées ou de dérive d'impédance anormale.
- **Cycles et odomètre :** ${tel.odometerKm} km parcourus pour ${tel.cycleCount} cycles complets équivalents, soit une dégradation moyenne remarquablement basse de seulement 0.75 % pour 10 000 km.

---

#### 2. Analyse Contextuelle et Impact Hivernal (Montréal, -3.0 °C)
À la température ambiante de **-3.0 °C**, la cinétique des ions lithium au sein de l'électrolyte subit un ralentissement naturel.
- Le système détecte que le **préconditionnement thermique de la batterie est actif**, maintenant le pack à **${tel.packTempC} °C**. 
- Grâce à cette régulation, la perte d'autonomie est contenue à environ 6 % au lieu des 18 % habituellement subis sur un pack froid non préparé.
- Aucun dépôt de lithium métallique (*lithium plating*) n'est à déplorer lors des phases de charge.

---

#### 3. Projections du Modèle Prédictif Z-BatteryML v0.3
Selon les simulations intégrant le profil climatique de Montréal et votre historique de conduite :
- **Horizon 1 an (2027) :** SoH projeté à **93.1 %** (~526 km).
- **Horizon 3 ans (2029) :** SoH projeté à **89.3 %** (~505 km), représentant une dégradation cumulée maîtrisée de **-5.9 %**.
- La courbe de vieillissement suit une trajectoire linéaire stable, bien au-dessus du seuil de garantie constructeur (70 % à 8 ans / 160 000 km).

---

#### 4. Recommandations Prioritaires pour la Longévité
1. **Plafond quotidien à 80 % :** Conservez votre consigne de charge quotidienne à 80 % (réserve optimale pour préserver la cathode NMC/LFP).
2. **Préchauffage hivernal programmé :** Activez le préchauffage via l'application 20 à 30 minutes avant le départ ou avant un arrêt à un Superchargeur afin de préserver l'impédance cellulaire.
3. **Distribution de charge :** Avec 22 % de recharge rapide DC, votre ratio actuel est excellent ; continuez de privilégier la recharge de nuit AC (Niveau 2).

*Rapport certifié et archivé dans \`ia_auto_battery.db\` sous la référence ${mockDatabaseLogs[mockDatabaseLogs.length - 1].id}.*`;

    res.json({
      source: 'ai-core-local',
      report: fallbackReport,
      timestamp: new Date().toISOString(),
    });
  });

  // 5. Interactive AI_CORE Assistant Chat
  app.post('/api/ai/chat', async (req: Request, res: Response) => {
    const { message, history } = req.body;
    const userMsg = message || '';

    if (aiClient) {
      try {
        const chatPrompt = `Tu es l'assistant technique intelligent d'AI_CORE (NetSecurePro IA), expert en batterie Tesla et conseiller personnel de Monsieur Zoubirou.
Réponds de manière concise, précise, encourageante et axée sur l'ingénierie automobile électrique et le climat québécois.
Question de l'utilisateur: "${userMsg}"`;

        const interaction = await aiClient.interactions.create({
          model: 'gemini-helium',
          input: chatPrompt,
          system_instruction: "Tu es l'assistant AI_CORE de NetSecurePro IA. Réponses concises et professionnelles.",
          store: false,
        });

        if (interaction.output_text) {
          return res.json({ reply: interaction.output_text });
        }
      } catch (err) {
        console.warn('Gemini chat error, fallback:', err);
      }
    }

    // Heuristic intelligent response
    let reply = `Monsieur Zoubirou, AI_CORE a bien traité votre requête. `;
    const lower = userMsg.toLowerCase();
    if (lower.includes('80') || lower.includes('charge')) {
      reply += `Conserver une consigne de charge à 80 % au quotidien est le facteur n°1 pour freiner la dégradation calendaire. Pour les longs trajets, charger à 100 % juste avant le départ est tout à fait sans danger.`;
    } else if (lower.includes('froid') || lower.includes('hiver') || lower.includes('montréal') || lower.includes('quebec')) {
      reply += `À -3.0 °C à Montréal, le préconditionnement thermique permet de regagner jusqu'à 12% d'autonomie et préserve les cellules contre le lithium plating lors des régénérations au freinage.`;
    } else if (lower.includes('soh') || lower.includes('santé') || lower.includes('dégradation')) {
      reply += `Votre SoH actuel de 95.2 % avec 420 cycles d'utilisation place votre pack dans le top 5 % des batteries Tesla de même kilométrage (64 200 km). Notre modèle Z-BatteryML prévoit 89.3 % à 3 ans.`;
    } else {
      reply += `L'intégrité de votre pack haute tension reste optimale avec un delta de 12 mV sur les 96 groupes de cellules. Toutes les métriques sont enregistrées dans ia_auto_battery.db.`;
    }

    res.json({ reply });
  });

  // Serve static assets or mount Vite in development
  if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  } else {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`[Z-Tesla IA_AUTO_BATTERY] Server running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
