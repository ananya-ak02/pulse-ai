import { useState, useEffect, useCallback, useRef } from "react";

// ─────────────────────────────────────────────
// 🔑 PASTE YOUR GEMINI API KEY HERE
const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY?.trim();

console.log(JSON.stringify(GEMINI_API_KEY));
console.log("Length:", GEMINI_API_KEY?.length);

const COLORS = {
  bg: "#080810",
  card: "#10101e",
  cardHover: "#14142a",
  border: "#1e1e3a",
  purple: "#7c3aed",
  purpleLight: "#a855f7",
  purpleDim: "#3b1d6e",
  red: "#ef4444",
  redDim: "#3d1010",
  amber: "#f59e0b",
  amberDim: "#3d2a08",
  green: "#10b981",
  greenDim: "#0a2e1e",
  blue: "#3b82f6",
  text: "#f1f0ff",
  textMuted: "#8b8aad",
  textFaint: "#4a4a6a",
};

const SAMPLE_TASKS = [
  {
    id: "1",
    title: "Submit Machine Learning assignment",
    deadline: new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString(),
    priority: "high",
    estimated_minutes: 120,
    category: "study",
    first_action: "Open Jupyter notebook and review last saved progress",
    created: Date.now(),
  },
  {
    id: "2",
    title: "Prepare Q3 investor deck",
    deadline: new Date(Date.now() + 26 * 60 * 60 * 1000).toISOString(),
    priority: "high",
    estimated_minutes: 180,
    category: "work",
    first_action: "Pull last quarter's metrics from the dashboard",
    created: Date.now(),
  },
  {
    id: "3",
    title: "Pay credit card bill",
    deadline: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString(),
    priority: "medium",
    estimated_minutes: 10,
    category: "finance",
    first_action: "Log in to banking app and initiate transfer",
    created: Date.now(),
  },
  {
    id: "4",
    title: "Review pull request from team",
    deadline: new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString(),
    priority: "medium",
    estimated_minutes: 45,
    category: "work",
    first_action: "Open GitHub and check the PR diff",
    created: Date.now(),
  },
  {
    id: "5",
    title: "Book flight for conference",
    deadline: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
    priority: "low",
    estimated_minutes: 20,
    category: "personal",
    first_action: "Compare prices on Google Flights",
    created: Date.now(),
  },
];

async function callGemini(prompt) {
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [{ text: prompt }],
          },
        ],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 1024,
        },
      }),
    }
  );

  const data = await response.json();

  console.log("Status:", response.status);
  console.log("Response:", data);

  if (!response.ok) {
    throw new Error(JSON.stringify(data, null, 2));
  }

  return data.candidates[0].content.parts[0].text;
}

function parseJSON(raw) {
  const cleaned = raw.replace(/```json|```/g, "").trim();
  return JSON.parse(cleaned);
}

function getUrgency(task) {
  const hoursLeft = (new Date(task.deadline) - Date.now()) / 3600000;
  const hoursNeeded = task.estimated_minutes / 60;
  if (hoursLeft < 0) return "overdue";
  if (hoursLeft < hoursNeeded * 2) return "critical";
  if (hoursLeft < 24) return "urgent";
  if (hoursLeft < 72) return "soon";
  return "fine";
}

function urgencyColor(u) {
  if (u === "overdue" || u === "critical") return COLORS.red;
  if (u === "urgent") return COLORS.amber;
  if (u === "soon") return COLORS.blue;
  return COLORS.green;
}

function formatDeadline(iso) {
  const d = new Date(iso);
  const now = new Date();
  const diffH = (d - now) / 3600000;
  if (diffH < 0) return "Overdue";
  if (diffH < 1) return `${Math.round(diffH * 60)}m left`;
  if (diffH < 24) return `${Math.round(diffH)}h left`;
  return `${Math.round(diffH / 24)}d left`;
}

function categoryIcon(cat) {
  return { work: "💼", study: "📚", personal: "🌱", finance: "💳" }[cat] || "📌";
}

function priorityLabel(p) {
  return { high: "HIGH", medium: "MED", low: "LOW" }[p] || p.toUpperCase();
}

function priorityColor(p) {
  if (p === "high") return COLORS.red;
  if (p === "medium") return COLORS.amber;
  return COLORS.green;
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

// ─── Components ───────────────────────────────────────────────────────────────

function Spinner({ size = 16, color = COLORS.purple }) {
  return (
    <span style={{
      display: "inline-block", width: size, height: size,
      border: `2px solid ${color}33`, borderTop: `2px solid ${color}`,
      borderRadius: "50%", animation: "spin 0.7s linear infinite",
    }} />
  );
}

function Badge({ children, color }) {
  return (
    <span style={{
      fontSize: 10, fontWeight: 700, letterSpacing: "0.08em",
      padding: "2px 7px", borderRadius: 4, color,
      background: color + "22", border: `1px solid ${color}44`,
    }}>
      {children}
    </span>
  );
}

function TaskCard({ task, onRecovery }) {
  const [hovered, setHovered] = useState(false);
  const urgency = getUrgency(task);
  const isCritical = urgency === "critical" || urgency === "overdue";
  const color = urgencyColor(urgency);

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        background: hovered ? COLORS.cardHover : COLORS.card,
        border: `1px solid ${isCritical ? color + "55" : COLORS.border}`,
        borderLeft: `3px solid ${color}`,
        borderRadius: 12, padding: "16px 18px", marginBottom: 10,
        transition: "all 0.2s ease",
        transform: hovered ? "translateY(-1px)" : "none",
        boxShadow: isCritical ? `0 0 20px ${color}22` : hovered ? "0 4px 24px #00000044" : "none",
        animation: isCritical ? "pulse-border 2s ease-in-out infinite" : "none",
        cursor: "default",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
        <div style={{ flex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
            <span style={{ fontSize: 14 }}>{categoryIcon(task.category)}</span>
            <span style={{ color: COLORS.text, fontWeight: 600, fontSize: 14 }}>{task.title}</span>
          </div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
            <Badge color={priorityColor(task.priority)}>{priorityLabel(task.priority)}</Badge>
            <Badge color={color}>{formatDeadline(task.deadline)}</Badge>
            <span style={{ color: COLORS.textFaint, fontSize: 11 }}>~{task.estimated_minutes}min</span>
          </div>
          {task.first_action && (
            <div style={{ marginTop: 8, fontSize: 12, color: COLORS.textMuted, display: "flex", gap: 6 }}>
              <span style={{ color: COLORS.purple }}>→</span>
              <span>{task.first_action}</span>
            </div>
          )}
        </div>
        {isCritical && (
          <button
            onClick={() => onRecovery(task)}
            style={{
              background: COLORS.redDim, border: `1px solid ${COLORS.red}66`,
              color: COLORS.red, borderRadius: 8, padding: "6px 12px",
              fontSize: 11, fontWeight: 700, cursor: "pointer",
              whiteSpace: "nowrap", transition: "all 0.15s",
            }}
          >
            ⚡ Recovery Plan
          </button>
        )}
      </div>
    </div>
  );
}

function BriefingCard({ briefing, loading, onRegenerate }) {
  if (loading) {
    return (
      <div style={{ background: COLORS.card, border: `1px solid ${COLORS.border}`, borderLeft: `3px solid ${COLORS.purple}`, borderRadius: 12, padding: 20, marginBottom: 20 }}>
        <div style={{ display: "flex", gap: 10, alignItems: "center", color: COLORS.textMuted, fontSize: 13 }}>
          <Spinner /> Generating your battle plan...
        </div>
        {[80, 60, 90].map((w, i) => (
          <div key={i} style={{ height: 12, background: COLORS.border, borderRadius: 6, marginTop: 12, width: `${w}%`, animation: "shimmer 1.5s ease-in-out infinite" }} />
        ))}
      </div>
    );
  }
  if (!briefing) return null;

  return (
    <div style={{ background: COLORS.card, border: `1px solid ${COLORS.purpleDim}`, borderLeft: `3px solid ${COLORS.purple}`, borderRadius: 12, padding: 20, marginBottom: 20 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", color: COLORS.purple, textTransform: "uppercase" }}>Today's Battle Plan</span>
        <button onClick={onRegenerate} style={{ background: "none", border: `1px solid ${COLORS.border}`, color: COLORS.textMuted, borderRadius: 6, padding: "3px 10px", fontSize: 11, cursor: "pointer" }}>↻ Regenerate</button>
      </div>
      <p style={{ color: COLORS.textMuted, fontSize: 13, marginBottom: 14, fontStyle: "italic" }}>{briefing.day_assessment}</p>
      <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 14 }}>
        {briefing.top_priorities?.map((p, i) => (
          <div key={i} style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
            <span style={{ color: COLORS.purple, fontWeight: 700, fontSize: 13, minWidth: 20 }}>{i + 1}.</span>
            <div>
              <span style={{ color: COLORS.text, fontSize: 13, fontWeight: 600 }}>{p.task}</span>
              <span style={{ color: COLORS.textFaint, fontSize: 12 }}> · {p.suggested_time}</span>
              <div style={{ color: COLORS.textMuted, fontSize: 12, marginTop: 2 }}>{p.reason}</div>
            </div>
          </div>
        ))}
      </div>
      {briefing.warning && (
        <div style={{ background: COLORS.amberDim, border: `1px solid ${COLORS.amber}44`, borderRadius: 8, padding: "8px 12px", fontSize: 12, color: COLORS.amber, marginBottom: 12 }}>
          ⚠️ {briefing.warning}
        </div>
      )}
      <p style={{ color: COLORS.purpleLight, fontSize: 13, fontStyle: "italic" }}>{briefing.motivation}</p>
    </div>
  );
}

function CaptureModal({ onAdd, onClose }) {
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState("");
  const [listening, setListening] = useState(false);
  const recogRef = useRef(null);

  const startVoice = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { setError("Voice not supported in this browser"); return; }
    const r = new SR();
    r.continuous = false;
    r.interimResults = false;
    r.onresult = (e) => { setInput(e.results[0][0].transcript); setListening(false); };
    r.onerror = () => setListening(false);
    r.onend = () => setListening(false);
    recogRef.current = r;
    r.start();
    setListening(true);
  };

  const extract = async () => {
    if (!input.trim()) return;
    setLoading(true);
    setError("");
    try {
      const now = new Date().toISOString().split("T")[0];
      const prompt = `You are a task extraction engine. Extract a structured task from this input. Return ONLY valid JSON, no markdown, no explanation:\n{"title": "string", "deadline": "YYYY-MM-DD or null", "priority": "high|medium|low", "estimated_minutes": number, "category": "work|study|personal|finance", "first_action": "one concrete step to start right now"}\nToday is ${now}. Input: ${input}`;
      const raw = await callGemini(prompt);
      const parsed = parseJSON(raw);
      setPreview({
        ...parsed,
        id: Date.now().toString(),
        deadline: parsed.deadline
          ? new Date(parsed.deadline).toISOString()
          : new Date(Date.now() + 7 * 86400000).toISOString(),
        created: Date.now(),
      });
    } catch {
      setError("Couldn't parse the task. Try being more specific about the deadline.");
    }
    setLoading(false);
  };

  return (
    <div style={{ position: "fixed", inset: 0, background: "#00000099", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, padding: 16 }}>
      <div style={{ background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: 16, padding: 24, width: "100%", maxWidth: 480 }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 18 }}>
          <span style={{ color: COLORS.text, fontWeight: 700, fontSize: 16 }}>Capture a task</span>
          <button onClick={onClose} style={{ background: "none", border: "none", color: COLORS.textMuted, fontSize: 20, cursor: "pointer" }}>×</button>
        </div>
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Drop anything — 'submit ML assignment by Friday, it's 30% of my grade' or paste an email snippet..."
          style={{ width: "100%", minHeight: 100, background: COLORS.bg, border: `1px solid ${COLORS.border}`, borderRadius: 10, padding: 12, color: COLORS.text, fontSize: 13, resize: "vertical", fontFamily: "inherit", boxSizing: "border-box", outline: "none" }}
        />
        <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
          <button
            onClick={extract}
            disabled={loading || !input.trim()}
            style={{ flex: 1, background: COLORS.purple, border: "none", color: "#fff", borderRadius: 8, padding: "10px 0", fontWeight: 700, fontSize: 13, cursor: loading || !input.trim() ? "not-allowed" : "pointer", opacity: loading || !input.trim() ? 0.6 : 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}
          >
            {loading ? <><Spinner size={14} color="#fff" /> Extracting...</> : "✨ Extract with AI"}
          </button>
          <button
            onClick={startVoice}
            style={{ background: listening ? COLORS.redDim : COLORS.bg, border: `1px solid ${listening ? COLORS.red : COLORS.border}`, color: listening ? COLORS.red : COLORS.textMuted, borderRadius: 8, padding: "10px 14px", fontSize: 16, cursor: "pointer" }}
          >
            {listening ? "⏹" : "🎤"}
          </button>
        </div>
        {error && <p style={{ color: COLORS.red, fontSize: 12, marginTop: 8 }}>{error}</p>}
        {preview && (
          <div style={{ marginTop: 16, background: COLORS.bg, border: `1px solid ${COLORS.purpleDim}`, borderRadius: 10, padding: 14 }}>
            <div style={{ color: COLORS.purpleLight, fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", marginBottom: 10 }}>EXTRACTED TASK</div>
            <div style={{ color: COLORS.text, fontWeight: 600, fontSize: 14, marginBottom: 8 }}>{preview.title}</div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 10 }}>
              <Badge color={priorityColor(preview.priority)}>{priorityLabel(preview.priority)}</Badge>
              <Badge color={COLORS.blue}>{preview.category}</Badge>
              <Badge color={COLORS.textMuted}>{preview.estimated_minutes}min</Badge>
              {preview.deadline && <Badge color={COLORS.amber}>{new Date(preview.deadline).toLocaleDateString()}</Badge>}
            </div>
            <div style={{ fontSize: 12, color: COLORS.textMuted }}>
              <span style={{ color: COLORS.purple }}>→ </span>{preview.first_action}
            </div>
            <button
              onClick={() => { onAdd(preview); onClose(); }}
              style={{ marginTop: 12, width: "100%", background: COLORS.purpleDim, border: `1px solid ${COLORS.purple}`, color: COLORS.purpleLight, borderRadius: 8, padding: "9px 0", fontWeight: 700, fontSize: 13, cursor: "pointer" }}
            >
              ✓ Add to Pulse
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function RecoveryModal({ task, onClose }) {
  const [plan, setPlan] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const hoursLeft = ((new Date(task.deadline) - Date.now()) / 3600000).toFixed(1);
    const prompt = `A user may miss this task. Generate a recovery plan. Return ONLY JSON, no markdown:\nTask: ${task.title}, Deadline in: ${hoursLeft} hours, Estimated minutes needed: ${task.estimated_minutes}\n{"can_make_it": "yes|tight|no", "assessment": "one honest sentence", "steps": ["step1", "step2", "step3"], "minimum_viable": "what they can submit if pressed for time"}`;
    callGemini(prompt)
      .then((raw) => setPlan(parseJSON(raw)))
      .catch(() => setPlan({
        can_make_it: "tight",
        assessment: "You're in a tight spot but recovery is possible.",
        steps: ["Focus for the next 30 minutes without distractions", "Tackle the hardest part first while energy is high", "Set a hard stop and submit what you have"],
        minimum_viable: "Submit a partial version with a note explaining what remains.",
      }))
      .finally(() => setLoading(false));
  }, [task]);

  const statusColor = plan?.can_make_it === "yes" ? COLORS.green : plan?.can_make_it === "tight" ? COLORS.amber : COLORS.red;
  const statusLabel = plan?.can_make_it === "yes" ? "You can make it" : plan?.can_make_it === "tight" ? "It's tight — move now" : "High risk — triage needed";

  return (
    <div style={{ position: "fixed", inset: 0, background: "#00000099", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, padding: 16 }}>
      <div style={{ background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: 16, padding: 24, width: "100%", maxWidth: 460 }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
          <span style={{ color: COLORS.red, fontWeight: 700, fontSize: 14 }}>⚡ Recovery Plan</span>
          <button onClick={onClose} style={{ background: "none", border: "none", color: COLORS.textMuted, fontSize: 20, cursor: "pointer" }}>×</button>
        </div>
        <p style={{ color: COLORS.textMuted, fontSize: 12, marginBottom: 16 }}>{task.title}</p>
        {loading ? (
          <div style={{ display: "flex", gap: 10, alignItems: "center", color: COLORS.textMuted, fontSize: 13, padding: "20px 0" }}>
            <Spinner color={COLORS.red} /> Analyzing your situation...
          </div>
        ) : plan ? (
          <>
            <div style={{ background: statusColor + "22", border: `1px solid ${statusColor}44`, borderRadius: 8, padding: "10px 14px", marginBottom: 16 }}>
              <span style={{ color: statusColor, fontWeight: 700, fontSize: 13 }}>{statusLabel}</span>
              <p style={{ color: COLORS.textMuted, fontSize: 12, marginTop: 4 }}>{plan.assessment}</p>
            </div>
            <div style={{ marginBottom: 14 }}>
              <div style={{ color: COLORS.text, fontSize: 12, fontWeight: 700, marginBottom: 8, letterSpacing: "0.08em" }}>YOUR NEXT 3 MOVES</div>
              {plan.steps?.map((step, i) => (
                <div key={i} style={{ display: "flex", gap: 10, marginBottom: 8, alignItems: "flex-start" }}>
                  <span style={{ background: COLORS.purple, color: "#fff", width: 20, height: 20, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 700, flexShrink: 0 }}>{i + 1}</span>
                  <span style={{ color: COLORS.textMuted, fontSize: 13 }}>{step}</span>
                </div>
              ))}
            </div>
            <div style={{ background: COLORS.bg, border: `1px solid ${COLORS.border}`, borderRadius: 8, padding: "10px 14px" }}>
              <span style={{ color: COLORS.textFaint, fontSize: 11, fontWeight: 700 }}>MINIMUM VIABLE SUBMISSION</span>
              <p style={{ color: COLORS.textMuted, fontSize: 12, marginTop: 4 }}>{plan.minimum_viable}</p>
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────

export default function App() {
  const [tasks, setTasks] = useState(SAMPLE_TASKS);
  const [briefing, setBriefing] = useState(null);
  const [briefingLoading, setBriefingLoading] = useState(false);
  const [showCapture, setShowCapture] = useState(false);
  const [recoveryTask, setRecoveryTask] = useState(null);
  const [filter, setFilter] = useState("all");

  const generateBriefing = useCallback(async (taskList) => {
    setBriefingLoading(true);
    setBriefing(null);
    try {
      const now = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      const simplified = taskList.map((t) => ({
        title: t.title, deadline: t.deadline,
        priority: t.priority, estimated_minutes: t.estimated_minutes, category: t.category,
      }));
      const prompt = `You are a personal chief of staff. Generate a morning briefing. Return ONLY JSON, no markdown:\nTasks: ${JSON.stringify(simplified)}\nCurrent time: ${now}\n{"day_assessment": "one sentence on what kind of day this is", "top_priorities": [{"task": "task name", "suggested_time": "e.g. 9:00 AM", "reason": "why this first"}], "warning": "one specific risk or conflict to flag", "motivation": "one direct closing sentence"}`;
      const raw = await callGemini(prompt);
      setBriefing(parseJSON(raw));
    } catch {
      setBriefing({
        day_assessment: "You have a packed day ahead — let's make every hour count.",
        top_priorities: taskList.slice(0, 3).map((t, i) => ({
          task: t.title, suggested_time: `${9 + i * 2}:00 AM`,
          reason: t.priority === "high" ? "High priority, time-sensitive" : "Due soon",
        })),
        warning: "Check all deadlines before starting — one task may need immediate attention.",
        motivation: "Focus on one thing at a time. You've got this.",
      });
    }
    setBriefingLoading(false);
  }, []);

  useEffect(() => {
    generateBriefing(tasks);
  }, []);

  const addTask = (task) => setTasks((prev) => [task, ...prev]);

  const criticalTasks = tasks.filter((t) => {
    const u = getUrgency(t);
    return u === "critical" || u === "overdue";
  });

  const filteredTasks = tasks.filter((t) => {
    if (filter === "all") return true;
    if (filter === "urgent") return ["critical", "overdue", "urgent"].includes(getUrgency(t));
    return t.category === filter;
  });

  const categories = ["all", "urgent", "work", "study", "personal", "finance"];

  return (
    <div style={{ minHeight: "100vh", background: COLORS.bg, color: COLORS.text, fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}>
      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes shimmer { 0%,100%{opacity:0.4} 50%{opacity:0.8} }
        @keyframes pulse-border { 0%,100%{box-shadow:0 0 8px #ef444422} 50%{box-shadow:0 0 24px #ef444444} }
        @keyframes fadeIn { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:none} }
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #2a2a4a; border-radius: 4px; }
        button:hover { filter: brightness(1.1); }
      `}</style>

      {/* Header */}
      <div style={{ borderBottom: `1px solid ${COLORS.border}`, padding: "14px 24px", display: "flex", justifyContent: "space-between", alignItems: "center", background: COLORS.card }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ fontSize: 18 }}>⚡</span>
          <span style={{ fontWeight: 800, fontSize: 16, letterSpacing: "-0.02em" }}>Pulse</span>
        </div>
        <div style={{ color: COLORS.textMuted, fontSize: 13 }}>
          {getGreeting()}
          <span style={{ color: COLORS.textFaint, marginLeft: 8 }}>
            · {new Date().toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}
          </span>
        </div>
      </div>

      <div style={{ maxWidth: 680, margin: "0 auto", padding: "24px 20px" }}>

        {/* Critical alert banner */}
        {criticalTasks.length > 0 && (
          <div style={{ background: COLORS.redDim, border: `1px solid ${COLORS.red}55`, borderRadius: 10, padding: "10px 16px", marginBottom: 20, display: "flex", alignItems: "center", gap: 10, animation: "fadeIn 0.3s ease" }}>
            <span style={{ fontSize: 16 }}>🚨</span>
            <span style={{ color: COLORS.red, fontSize: 13, fontWeight: 600 }}>
              {criticalTasks.length} task{criticalTasks.length > 1 ? "s" : ""} at risk — click "Recovery Plan" on each to get your escape route
            </span>
          </div>
        )}

        {/* Briefing */}
        <BriefingCard
          briefing={briefing}
          loading={briefingLoading}
          onRegenerate={() => generateBriefing(tasks)}
        />

        {/* Task list header + filters */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <span style={{ color: COLORS.text, fontWeight: 700, fontSize: 15 }}>
            Tasks <span style={{ color: COLORS.textFaint, fontWeight: 400, fontSize: 13 }}>({filteredTasks.length})</span>
          </span>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", justifyContent: "flex-end" }}>
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setFilter(cat)}
                style={{
                  background: filter === cat ? COLORS.purpleDim : "none",
                  border: `1px solid ${filter === cat ? COLORS.purple : COLORS.border}`,
                  color: filter === cat ? COLORS.purpleLight : COLORS.textMuted,
                  borderRadius: 6, padding: "4px 10px", fontSize: 11,
                  fontWeight: 600, cursor: "pointer", textTransform: "uppercase", letterSpacing: "0.06em",
                }}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Tasks */}
        {filteredTasks.length === 0 ? (
          <div style={{ textAlign: "center", padding: "48px 0", color: COLORS.textFaint }}>
            <div style={{ fontSize: 32, marginBottom: 12 }}>✨</div>
            <div style={{ fontSize: 14 }}>No tasks here. Add one using the + button.</div>
          </div>
        ) : (
          filteredTasks
            .sort((a, b) => {
              const order = { overdue: 0, critical: 1, urgent: 2, soon: 3, fine: 4 };
              return (order[getUrgency(a)] ?? 5) - (order[getUrgency(b)] ?? 5);
            })
            .map((task) => (
              <div key={task.id} style={{ animation: "fadeIn 0.25s ease" }}>
                <TaskCard task={task} onRecovery={setRecoveryTask} />
              </div>
            ))
        )}

        {/* Footer */}
        <div style={{ textAlign: "center", marginTop: 40, color: COLORS.textFaint, fontSize: 11 }}>
          Powered by <span style={{ color: COLORS.purple }}>Gemini 2.0 Flash</span> · Built with Google AI Studio
        </div>
      </div>

      {/* FAB */}
      <button
        onClick={() => setShowCapture(true)}
        style={{
          position: "fixed", bottom: 28, right: 28, width: 56, height: 56,
          background: COLORS.purple, border: "none", borderRadius: "50%",
          color: "#fff", fontSize: 24, cursor: "pointer",
          boxShadow: `0 4px 24px ${COLORS.purple}66`,
          display: "flex", alignItems: "center", justifyContent: "center",
          transition: "transform 0.15s", zIndex: 50,
        }}
        onMouseEnter={(e) => (e.currentTarget.style.transform = "scale(1.1)")}
        onMouseLeave={(e) => (e.currentTarget.style.transform = "scale(1)")}
      >
        +
      </button>

      {showCapture && <CaptureModal onAdd={addTask} onClose={() => setShowCapture(false)} />}
      {recoveryTask && <RecoveryModal task={recoveryTask} onClose={() => setRecoveryTask(null)} />}
    </div>
  );
}