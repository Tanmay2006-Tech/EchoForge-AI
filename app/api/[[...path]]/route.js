import { MongoClient } from 'mongodb';
import { v4 as uuidv4 } from 'uuid';
import { NextResponse } from 'next/server';
import { chatJSON, chatStream } from '@/lib/llm';
import { getServerUserId, CLERK_ENABLED } from '@/lib/auth-helper';
import {
  SKELETON_SYSTEM, SKELETON_USER,
  DETAIL_SYSTEM, DETAIL_USER,
  DEBATE_SYSTEM, buildDebateUserPrompt,
  COMPARE_DELTA_SYSTEM, COMPARE_DELTA_USER,
} from '@/lib/prompts';

export const dynamic = 'force-dynamic';
export const maxDuration = 120;

let client;
let db;
let connectPromise;
async function getDb() {
  if (db) return db;
  if (!connectPromise) {
    connectPromise = (async () => {
      const uri = process.env.MONGODB_URI;
      console.log('Mongo URI exists:', !!uri);
      if (!uri) {
        throw new Error('MONGODB_URI is missing');
      }
      client = new MongoClient(uri);
      await client.connect();
      db = client.db(process.env.DB_NAME);
      return db;
    })();
  }
  return connectPromise;
}

function cors(res) {
  res.headers.set('Access-Control-Allow-Origin', process.env.CORS_ORIGINS || '*');
  res.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  return res;
}

export async function OPTIONS() {
  return cors(new NextResponse(null, { status: 200 }));
}

// ---------- helpers ----------
const SIM_MODEL = process.env.SIM_MODEL || 'llama-3.3-70b-versatile';
const DEBATE_MODEL = process.env.DEBATE_MODEL || 'llama-3.3-70b-versatile';

function normalizeSkeleton(raw, scenario) {
  const horizon = raw?.horizon || '12-18 months';
  const executiveSummary = raw?.executiveSummary || '';
  const assumptions = Array.isArray(raw?.assumptions) ? raw.assumptions : [];
  const defaultLabels = ['Optimistic', 'Realistic', 'Pessimistic', 'Black Swan', 'Pivot'];
  let branches = Array.isArray(raw?.branches) ? raw.branches : [];
  if (branches.length < 5) {
    while (branches.length < 5) branches.push({});
  }
  branches = branches.slice(0, 5).map((b, i) => ({
    id: b.id || `b${i + 1}`,
    label: b.label || defaultLabels[i],
    title: b.title || `${defaultLabels[i]} path`,
    probability: Number(b.probability) || 20,
    verdict: b.verdict || 'caution',
    keyDecision: b.keyDecision || '',
  }));
  // Renormalize probabilities to ~100
  const sum = branches.reduce((a, b) => a + (Number(b.probability) || 0), 0);
  if (sum > 0 && Math.abs(sum - 100) > 2) {
    branches = branches.map((b) => ({ ...b, probability: Math.round((b.probability / sum) * 100) }));
  }
  return { horizon, executiveSummary, assumptions, branches };
}

function normalizeBranchDetail(skel, detail) {
  return {
    id: skel.id,
    label: skel.label,
    title: skel.title,
    probability: skel.probability,
    keyDecision: detail?.keyDecision || skel.keyDecision || '',
    narrative: detail?.narrative || '',
    timeline: Array.isArray(detail?.timeline) ? detail.timeline : [],
    outcomes: detail?.outcomes || {},
    risks: Array.isArray(detail?.risks) ? detail.risks : [],
    opportunities: Array.isArray(detail?.opportunities) ? detail.opportunities : [],
    secondOrderEffects: Array.isArray(detail?.secondOrderEffects) ? detail.secondOrderEffects : [],
    blackSwans: Array.isArray(detail?.blackSwans) ? detail.blackSwans : undefined,
    metrics: detail?.metrics || {},
    criticalBottleneck: detail?.criticalBottleneck || '',
    verdict: detail?.verdict || skel.verdict || 'caution',
  };
}

// Stream simulation events as NDJSON for a single decision.
// emit: (obj) => void. Returns the final full doc.
async function runSimulationStreaming({ scenario, context, emit, side = null }) {
  // Phase 1: skeleton
  const skelRaw = await chatJSON({
    model: SIM_MODEL,
    system: SKELETON_SYSTEM,
    user: SKELETON_USER(scenario, context),
    maxTokens: 900,
    temperature: 0.85,
  });
  const skel = normalizeSkeleton(skelRaw, scenario);
  const docId = uuidv4();
  emit({ type: 'meta', side, data: { id: docId, scenario, userInput: scenario, horizon: skel.horizon, executiveSummary: skel.executiveSummary, assumptions: skel.assumptions } });
  emit({ type: 'skeleton', side, data: { branches: skel.branches } });

  // Phase 2: parallel details, emit each as it resolves
  const completed = await Promise.all(skel.branches.map(async (b) => {
    try {
      const det = await chatJSON({
        model: SIM_MODEL,
        system: DETAIL_SYSTEM,
        user: DETAIL_USER({ scenario, context, branch: b }),
        maxTokens: 1600,
        temperature: 0.9,
      });
      const full = normalizeBranchDetail(b, det);
      emit({ type: 'branch', side, data: full });
      return full;
    } catch (e) {
      const fallback = normalizeBranchDetail(b, { narrative: `Detail generation failed: ${e.message}` });
      emit({ type: 'branch', side, data: fallback });
      return fallback;
    }
  }));

  return {
    id: docId,
    scenario,
    userInput: scenario,
    context,
    horizon: skel.horizon,
    executiveSummary: skel.executiveSummary,
    assumptions: skel.assumptions,
    branches: completed,
    model: SIM_MODEL,
    createdAt: new Date().toISOString(),
  };
}

// ---------- main handler ----------
async function handle(request, { params }) {
  const { path = [] } = params;
  const route = `/${path.join('/')}`;
  const method = request.method;

  try {
    // health
    if ((route === '/' || route === '/root') && method === 'GET') {
      return cors(NextResponse.json({ message: 'EchoForge AI online', version: '1.2.0', clerk: CLERK_ENABLED, authed: false }));
    }

    const userId = await getServerUserId();
    const isGuest = !userId;

    // ---- GET /api/me  (auth/workspace status + stats)
    if (route === '/me' && method === 'GET') {
      const stats = isGuest ? { futures: 0, active: 0, hours: 0 } : (async () => {
        const database = await getDb();
        const total = await database.collection('simulations').countDocuments({ userId });
        const recent = await database.collection('simulations').countDocuments({ userId, createdAt: { $gte: new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString() } });
        return { futures: total, active: recent, hours: Math.round(total * 1.5) };
      });
      const resolved = isGuest ? stats : await stats();
      return cors(NextResponse.json({ authed: !isGuest, clerk: CLERK_ENABLED, userId, stats: resolved }));
    }

    // ----- POST /api/simulate-stream  (NDJSON stream)
    if (route === '/simulate-stream' && method === 'POST') {
      const body = await request.json().catch(() => ({}));
      const scenario = (body?.scenario || '').toString().trim();
      const context = (body?.context || '').toString().trim();
      if (!scenario) {
        return cors(NextResponse.json({ error: 'scenario is required' }, { status: 400 }));
      }

      const encoder = new TextEncoder();
      const stream = new ReadableStream({
        async start(controller) {
          const emit = (o) => {
            try { controller.enqueue(encoder.encode(JSON.stringify(o) + '\n')); } catch (_) {}
          };
          // heartbeat to keep proxy alive
          const hb = setInterval(() => emit({ type: 'ping', t: Date.now() }), 8000);
          try {
            const doc = await runSimulationStreaming({ scenario, context, emit });
            if (!isGuest) {
              const database = await getDb();
              await database.collection('simulations').insertOne({ ...doc, userId });
            }
            emit({ type: 'done', data: { id: doc.id, persisted: !isGuest } });
          } catch (err) {
            emit({ type: 'error', message: String(err?.message || err) });
          } finally {
            clearInterval(hb);
            controller.close();
          }
        },
      });
      return cors(new NextResponse(stream, {
        status: 200,
        headers: {
          'Content-Type': 'application/x-ndjson; charset=utf-8',
          'Cache-Control': 'no-cache, no-transform',
          'X-Accel-Buffering': 'no',
        },
      }));
    }

    // ----- POST /api/compare-stream (NDJSON stream, two sides + delta)
    if (route === '/compare-stream' && method === 'POST') {
      const body = await request.json().catch(() => ({}));
      const decisionA = (body?.decisionA || '').toString().trim();
      const decisionB = (body?.decisionB || '').toString().trim();
      if (!decisionA || !decisionB) {
        return cors(NextResponse.json({ error: 'decisionA and decisionB required' }, { status: 400 }));
      }
      const encoder = new TextEncoder();
      const stream = new ReadableStream({
        async start(controller) {
          const emit = (o) => {
            try { controller.enqueue(encoder.encode(JSON.stringify(o) + '\n')); } catch (_) {}
          };
          const hb = setInterval(() => emit({ type: 'ping', t: Date.now() }), 8000);
          try {
            const runSide = async (side, scenario) => {
              const wrap = (o) => emit({ ...o, side, scenario });
              const doc = await runSimulationStreaming({ scenario, context: '', emit: wrap });
              if (!isGuest) {
                const database = await getDb();
                await database.collection('simulations').insertOne({ ...doc, userId, comparePair: true });
              }
              emit({ type: 'side-done', side, data: { id: doc.id, persisted: !isGuest } });
              return doc;
            };
            const [simA, simB] = await Promise.all([runSide('A', decisionA), runSide('B', decisionB)]);
            // delta
            try {
              const delta = await chatJSON({
                model: SIM_MODEL,
                system: COMPARE_DELTA_SYSTEM,
                user: COMPARE_DELTA_USER({ decisionA, decisionB, simA, simB }),
                maxTokens: 1200,
                temperature: 0.85,
              });
              emit({ type: 'delta', data: delta });
            } catch (e) {
              emit({ type: 'delta', data: { winner: 'depends', winnerRationale: 'Delta generation failed: ' + e.message, topDivergences: [], hiddenCost: '', asymmetricBet: '', callout: '' } });
            }
            emit({ type: 'done' });
          } catch (err) {
            emit({ type: 'error', message: String(err?.message || err) });
          } finally {
            clearInterval(hb);
            controller.close();
          }
        },
      });
      return cors(new NextResponse(stream, {
        status: 200,
        headers: {
          'Content-Type': 'application/x-ndjson; charset=utf-8',
          'Cache-Control': 'no-cache, no-transform',
          'X-Accel-Buffering': 'no',
        },
      }));
    }

    // ----- POST /api/simulate  (back-compat, non-streaming, blocks until ready)
    if (route === '/simulate' && method === 'POST') {
      const body = await request.json().catch(() => ({}));
      const scenario = (body?.scenario || '').toString().trim();
      const context = (body?.context || '').toString().trim();
      if (!scenario) {
        return cors(NextResponse.json({ error: 'scenario is required' }, { status: 400 }));
      }
      const events = [];
      const doc = await runSimulationStreaming({ scenario, context, emit: (e) => events.push(e) });
      if (!isGuest) {
        const database = await getDb();
        await database.collection('simulations').insertOne({ ...doc, userId });
      }
      return cors(NextResponse.json({ ...doc, persisted: !isGuest }));
    }

    // ----- GET /api/simulations
    if (route === '/simulations' && method === 'GET') {
      if (isGuest) return cors(NextResponse.json([]));
      const database = await getDb();
      const docs = await database.collection('simulations')
        .find({ userId }, { projection: { _id: 0 } })
        .sort({ createdAt: -1 })
        .limit(50)
        .toArray();
      return cors(NextResponse.json(docs));
    }

    // ----- /api/simulations/:id
    if (path[0] === 'simulations' && path[1]) {
      const id = path[1];
      if (method === 'GET') {
        if (isGuest) return cors(NextResponse.json({ error: 'guest mode - not persisted' }, { status: 404 }));
        const database = await getDb();
        const doc = await database.collection('simulations').findOne({ id, userId }, { projection: { _id: 0 } });
        if (!doc) return cors(NextResponse.json({ error: 'not found' }, { status: 404 }));
        return cors(NextResponse.json(doc));
      }
      if (method === 'DELETE') {
        if (isGuest) return cors(NextResponse.json({ ok: true, guest: true }));
        const database = await getDb();
        await database.collection('simulations').deleteOne({ id, userId });
        return cors(NextResponse.json({ ok: true }));
      }
    }

    // ----- POST /api/debate (streaming text)
    if (route === '/debate' && method === 'POST') {
      const body = await request.json().catch(() => ({}));
      const simulationId = body?.simulationId;
      const branchId = body?.branchId;
      if (!simulationId || !branchId) {
        return cors(NextResponse.json({ error: 'simulationId and branchId required' }, { status: 400 }));
      }
      // Debate is allowed for any sim the caller can identify; for persisted sims, also enforce ownership.
      let resolvedSim = body?.simulation || null; // allow guest to pass full sim doc
      if (!resolvedSim) {
        const database = await getDb();
        resolvedSim = await database.collection('simulations').findOne({ id: simulationId }, { projection: { _id: 0 } });
      }
      if (!resolvedSim) return cors(NextResponse.json({ error: 'simulation not found' }, { status: 404 }));
      if (resolvedSim.userId && !isGuest && resolvedSim.userId !== userId) {
        return cors(NextResponse.json({ error: 'forbidden' }, { status: 403 }));
      }
      const branch = (resolvedSim.branches || []).find((b) => b.id === branchId);
      if (!branch) return cors(NextResponse.json({ error: 'branch not found' }, { status: 404 }));

      const stream = await chatStream({
        model: DEBATE_MODEL,
        system: DEBATE_SYSTEM,
        user: buildDebateUserPrompt({ scenario: resolvedSim.userInput || resolvedSim.scenario, branch }),
        maxTokens: 2400,
        temperature: 0.95,
      });
      const res = new NextResponse(stream, {
        status: 200,
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
          'Cache-Control': 'no-cache, no-transform',
          'X-Accel-Buffering': 'no',
        },
      });
      return cors(res);
    }

    return cors(NextResponse.json({ error: `Route ${route} not found` }, { status: 404 }));
  } catch (err) {
    console.error('API Error:', err);
    return cors(NextResponse.json({ error: 'Internal server error', detail: String(err?.message || err) }, { status: 500 }));
  }
}

export const GET = handle;
export const POST = handle;
export const PUT = handle;
export const DELETE = handle;
export const PATCH = handle;
