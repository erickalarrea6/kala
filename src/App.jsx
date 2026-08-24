import { useState, useMemo, useEffect } from "react";

// ─── CLAVES DE LOCALSTORAGE ──────────────────────────────────────────────────
const LS_PLAYERS  = "kala_players";
const LS_SESSIONS = "kala_sessions";
const LS_NEXT_ID  = "kala_next_id";

// ─── DATOS SEMILLA (solo la primera vez que no hay nada guardado) ────────────
const SEED_PLAYERS = [
  { id: 1, name: "Carlos Mendoza",  age: 22, category: "Sub-23", position: "Base",      height: 185, weight: 82,  notes: "Recuperado de esguince tobillo derecho" },
  { id: 2, name: "Andrés Herrera",  age: 19, category: "Sub-23", position: "Escolta",   height: 191, weight: 87,  notes: "" },
  { id: 3, name: "Miguel Torres",   age: 24, category: "Senior", position: "Alero",     height: 198, weight: 93,  notes: "Molestia crónica rodilla izquierda" },
  { id: 4, name: "Luis Paredes",    age: 21, category: "Sub-23", position: "Ala-Pívot", height: 203, weight: 102, notes: "" },
  { id: 5, name: "Rodrigo Salas",   age: 26, category: "Senior", position: "Pívot",     height: 210, weight: 115, notes: "Historial de lumbalgia" },
];
const SEED_SESSIONS = [
  { id: 1,  playerId: 1, date: "2025-01-10", ankle: 28, hip: 95,  trunk: 42, squat: 3, jump: 2, sprint: 3.12, fatigue: 3, pain: 4, notes: "Baseline",                  shooting: { frontal:5, diagR:4, diagL:3, cornerR:6, cornerL:4 } },
  { id: 2,  playerId: 1, date: "2025-02-14", ankle: 32, hip: 102, trunk: 48, squat: 4, jump: 2, sprint: 3.05, fatigue: 2, pain: 2, notes: "Buena evolución tobillo",    shooting: { frontal:6, diagR:5, diagL:5, cornerR:7, cornerL:5 } },
  { id: 3,  playerId: 1, date: "2025-03-10", ankle: 35, hip: 108, trunk: 52, squat: 4, jump: 3, sprint: 2.98, fatigue: 2, pain: 1, notes: "Progreso excelente",         shooting: { frontal:7, diagR:6, diagL:6, cornerR:8, cornerL:7 } },
  { id: 4,  playerId: 2, date: "2025-01-10", ankle: 34, hip: 105, trunk: 50, squat: 4, jump: 2, sprint: 2.95, fatigue: 2, pain: 0, notes: "Baseline",                  shooting: { frontal:7, diagR:6, diagL:7, cornerR:8, cornerL:6 } },
  { id: 5,  playerId: 2, date: "2025-02-14", ankle: 36, hip: 110, trunk: 55, squat: 5, jump: 3, sprint: 2.88, fatigue: 1, pain: 0, notes: "",                          shooting: { frontal:8, diagR:7, diagL:7, cornerR:9, cornerL:7 } },
  { id: 6,  playerId: 2, date: "2025-03-10", ankle: 38, hip: 115, trunk: 58, squat: 5, jump: 3, sprint: 2.82, fatigue: 1, pain: 0, notes: "Máximo rendimiento",         shooting: { frontal:9, diagR:8, diagL:8, cornerR:9, cornerL:8 } },
  { id: 7,  playerId: 3, date: "2025-01-10", ankle: 26, hip: 98,  trunk: 38, squat: 2, jump: 1, sprint: 3.35, fatigue: 4, pain: 6, notes: "Baseline - molestia rodilla",shooting: { frontal:4, diagR:3, diagL:2, cornerR:4, cornerL:3 } },
  { id: 8,  playerId: 3, date: "2025-02-14", ankle: 27, hip: 100, trunk: 40, squat: 3, jump: 1, sprint: 3.30, fatigue: 4, pain: 5, notes: "Lenta mejoría",              shooting: { frontal:4, diagR:3, diagL:3, cornerR:5, cornerL:3 } },
  { id: 9,  playerId: 3, date: "2025-03-10", ankle: 29, hip: 103, trunk: 43, squat: 3, jump: 2, sprint: 3.22, fatigue: 3, pain: 5, notes: "En seguimiento",             shooting: { frontal:5, diagR:4, diagL:4, cornerR:5, cornerL:4 } },
  { id: 10, playerId: 4, date: "2025-01-10", ankle: 32, hip: 108, trunk: 45, squat: 3, jump: 2, sprint: 3.08, fatigue: 2, pain: 1, notes: "Baseline",                  shooting: { frontal:6, diagR:5, diagL:4, cornerR:6, cornerL:5 } },
  { id: 11, playerId: 4, date: "2025-02-14", ankle: 34, hip: 112, trunk: 48, squat: 4, jump: 2, sprint: 3.01, fatigue: 2, pain: 1, notes: "",                          shooting: { frontal:7, diagR:5, diagL:5, cornerR:7, cornerL:5 } },
  { id: 12, playerId: 4, date: "2025-03-10", ankle: 36, hip: 116, trunk: 52, squat: 4, jump: 3, sprint: 2.95, fatigue: 2, pain: 0, notes: "Mejora constante",           shooting: { frontal:7, diagR:6, diagL:6, cornerR:8, cornerL:6 } },
  { id: 13, playerId: 5, date: "2025-01-10", ankle: 22, hip: 88,  trunk: 30, squat: 2, jump: 1, sprint: 3.58, fatigue: 5, pain: 7, notes: "Baseline - lumbalgia activa",shooting: { frontal:3, diagR:2, diagL:2, cornerR:3, cornerL:2 } },
  { id: 14, playerId: 5, date: "2025-02-14", ankle: 24, hip: 92,  trunk: 33, squat: 2, jump: 1, sprint: 3.50, fatigue: 4, pain: 6, notes: "Seguimiento médico",         shooting: { frontal:3, diagR:3, diagL:2, cornerR:4, cornerL:2 } },
  { id: 15, playerId: 5, date: "2025-03-10", ankle: 25, hip: 95,  trunk: 36, squat: 3, jump: 1, sprint: 3.45, fatigue: 4, pain: 6, notes: "Requiere atención continua", shooting: { frontal:4, diagR:3, diagL:3, cornerR:4, cornerL:3 } },
];

// ─── HELPERS LOCALSTORAGE ────────────────────────────────────────────────────
function lsGet(key, fallback) {
  try { const r = localStorage.getItem(key); return r ? JSON.parse(r) : fallback; }
  catch { return fallback; }
}
function lsSet(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
}

// ─── SCORE ───────────────────────────────────────────────────────────────────
function calcScore(s) {
  if (!s) return 0;
  const ankleScore  = Math.min(100, (s.ankle / 45) * 100);
  const hipScore    = Math.min(100, (s.hip / 130) * 100);
  const trunkScore  = Math.min(100, (s.trunk / 70) * 100);
  const squatScore  = (s.squat / 5) * 100;
  const jumpScore   = (s.jump / 3) * 100;
  const sprintScore = Math.min(100, Math.max(0, ((4.0 - s.sprint) / (4.0 - 2.5)) * 100));
  return Math.round(ankleScore*.15 + hipScore*.15 + trunkScore*.10 + squatScore*.20 + jumpScore*.20 + sprintScore*.20);
}
function getAlerts(s) {
  if (!s) return [];
  const a = [];
  if (s.ankle < 30)   a.push({ type:"mobility", msg:"Tobillo <30°" });
  if (s.hip < 100)    a.push({ type:"mobility", msg:"Cadera <100°" });
  if (s.pain > 5)     a.push({ type:"pain",     msg:`Dolor ${s.pain}/10` });
  if (s.fatigue >= 4) a.push({ type:"fatigue",  msg:`Fatiga ${s.fatigue}/5` });
  return a;
}
function getJumpLabel(v) { return v===1?"Tablero":v===2?"Aro":"Malla"; }
const scoreColor = (s) => s>=75?"#FF6B00":s>=50?"#F0A500":"#E03030";

// ─── TIROS ───────────────────────────────────────────────────────────────────
const SHOT_ZONES = [
  { key:"frontal",  label:"Frontal",           short:"FRT", color:"#FF6B00" },
  { key:"diagR",    label:"Diagonal Derecha",   short:"DD",  color:"#F0A500" },
  { key:"diagL",    label:"Diagonal Izquierda", short:"DI",  color:"#4ECDC4" },
  { key:"cornerR",  label:"Corner Derecho",     short:"CD",  color:"#A78BFA" },
  { key:"cornerL",  label:"Corner Izquierdo",   short:"CI",  color:"#34D399" },
];
const SHOTS_PER_ZONE = 10;
const emptyShooting  = () => Object.fromEntries(SHOT_ZONES.map(z => [z.key, 0]));
function shootingPct(sh) {
  if (!sh) return null;
  const total = SHOT_ZONES.reduce((a,z)=>a+(sh[z.key]||0),0);
  const max   = SHOT_ZONES.length * SHOTS_PER_ZONE;
  return max>0 ? Math.round((total/max)*100) : null;
}

// ─── FORMULARIOS VACÍOS ──────────────────────────────────────────────────────
const emptySession = () => ({ date:"", ankle:"", hip:"", trunk:"", squat:3, jump:2, sprint:"", fatigue:2, pain:0, notes:"", shooting:emptyShooting() });
const emptyPlayer  = () => ({ name:"", age:"", category:"Sub-23", position:"Base", height:"", weight:"", notes:"" });

// ═══════════════════════════════════════════════════════════════════════════════
// APP PRINCIPAL
// ═══════════════════════════════════════════════════════════════════════════════
export default function App() {

  // Estado persistido en localStorage
  const [players,  setPlayersRaw]  = useState(() => lsGet(LS_PLAYERS,  SEED_PLAYERS));
  const [sessions, setSessionsRaw] = useState(() => lsGet(LS_SESSIONS, SEED_SESSIONS));
  const [nextId,   setNextIdRaw]   = useState(() => lsGet(LS_NEXT_ID,  { player:6, session:16 }));

  // Wrappers que sincronizan automáticamente con localStorage
  function setPlayers(val)  { const n=typeof val==="function"?val(players):val;  setPlayersRaw(n);  lsSet(LS_PLAYERS,  n); }
  function setSessions(val) { const n=typeof val==="function"?val(sessions):val; setSessionsRaw(n); lsSet(LS_SESSIONS, n); }
  function setNextId(val)   { const n=typeof val==="function"?val(nextId):val;   setNextIdRaw(n);   lsSet(LS_NEXT_ID,  n); }

  // Estado UI (no se persiste)
  const [view,           setView]           = useState("dashboard");
  const [selectedPlayer, setSelectedPlayer] = useState(null);
  const [filterCat,      setFilterCat]      = useState("Todos");
  const [filterPos,      setFilterPos]      = useState("Todos");
  const [sessionForm,    setSessionForm]    = useState(emptySession);
  const [playerForm,     setPlayerForm]     = useState(emptyPlayer);

  // Datos derivados
  const categories = ["Todos", ...new Set(players.map(p=>p.category))];
  const positions  = ["Todos", ...new Set(players.map(p=>p.position))];

  const filteredPlayers = useMemo(() =>
    players.filter(p =>
      (filterCat==="Todos"||p.category===filterCat) &&
      (filterPos==="Todos"||p.position===filterPos)
    ), [players, filterCat, filterPos]);

  const playerStats = useMemo(() => players.map(p => {
    const ps       = sessions.filter(s=>s.playerId===p.id).sort((a,b)=>new Date(a.date)-new Date(b.date));
    const baseline = ps[0];
    const latest   = ps[ps.length-1];
    const score    = calcScore(latest);
    const alerts   = getAlerts(latest);
    const delta    = baseline&&latest&&baseline!==latest ? {
      ankle:  latest.ankle  - baseline.ankle,
      hip:    latest.hip    - baseline.hip,
      trunk:  latest.trunk  - baseline.trunk,
      squat:  latest.squat  - baseline.squat,
      jump:   latest.jump   - baseline.jump,
      sprint: Math.round((baseline.sprint - latest.sprint) * 100) / 100,
    } : null;
    return { player:p, baseline, latest, score, alerts, delta, sessions:ps };
  }), [players, sessions]);

  const teamAvgScore = useMemo(() => {
    const scores = playerStats.map(p=>p.score).filter(Boolean);
    return scores.length ? Math.round(scores.reduce((a,b)=>a+b,0)/scores.length) : 0;
  }, [playerStats]);

  const atRisk = playerStats.filter(p=>p.alerts.length>0||p.score<50);
  const ranked = [...playerStats].sort((a,b)=>b.score-a.score);

  // Helpers de formulario
  function updateSessionForm(field, value) { setSessionForm(prev=>({...prev,[field]:value})); }
  function updateShotZone(key, value) {
    const clamped = Math.max(0, Math.min(SHOTS_PER_ZONE, value));
    setSessionForm(prev=>({...prev, shooting:{...prev.shooting,[key]:clamped}}));
  }

  // ── GUARDAR SESIÓN ──────────────────────────────────────────────────────────
  function handleSaveSession() {
    if (!sessionForm.date)   { alert("⚠️ Ingresa la fecha de la sesión.");     return; }
    if (!sessionForm.ankle)  { alert("⚠️ Ingresa la movilidad de tobillo.");   return; }
    if (!sessionForm.hip)    { alert("⚠️ Ingresa la movilidad de cadera.");    return; }
    if (!sessionForm.trunk)  { alert("⚠️ Ingresa la rotación de tronco.");     return; }
    if (!sessionForm.sprint) { alert("⚠️ Ingresa el tiempo de sprint.");       return; }

    const nuevaSesion = {
      id:       nextId.session,
      playerId: selectedPlayer.id,
      date:     sessionForm.date,
      ankle:    parseFloat(sessionForm.ankle),
      hip:      parseFloat(sessionForm.hip),
      trunk:    parseFloat(sessionForm.trunk),
      squat:    parseInt(sessionForm.squat,  10),
      jump:     parseInt(sessionForm.jump,   10),
      sprint:   parseFloat(sessionForm.sprint),
      fatigue:  parseInt(sessionForm.fatigue, 10),
      pain:     parseInt(sessionForm.pain,    10),
      notes:    sessionForm.notes,
      shooting: { ...sessionForm.shooting },
    };

    setSessions(prev=>[...prev, nuevaSesion]);
    setNextId(prev=>({...prev, session:prev.session+1}));
    setSessionForm(emptySession());
    alert(`✅ Sesión del ${nuevaSesion.date} guardada para ${selectedPlayer.name}.`);
    setView("player");
  }

  // ── GUARDAR JUGADOR ─────────────────────────────────────────────────────────
  function handleSavePlayer() {
    if (!playerForm.name.trim()) { alert("⚠️ Ingresa el nombre del jugador."); return; }
    const nuevoJugador = {
      id:       nextId.player,
      name:     playerForm.name.trim(),
      age:      parseInt(playerForm.age, 10)||0,
      category: playerForm.category,
      position: playerForm.position,
      height:   parseFloat(playerForm.height)||0,
      weight:   parseFloat(playerForm.weight)||0,
      notes:    playerForm.notes,
    };
    setPlayers(prev=>[...prev, nuevoJugador]);
    setNextId(prev=>({...prev, player:prev.player+1}));
    setPlayerForm(emptyPlayer());
    alert(`✅ Jugador ${nuevoJugador.name} registrado.`);
    setView("dashboard");
  }

  const selStats = selectedPlayer ? playerStats.find(p=>p.player.id===selectedPlayer.id) : null;

  return (
    <div style={styles.root}>
      {/* HEADER */}
      <header style={styles.header}>
        <div style={styles.logo}>
          <span style={styles.logoIcon}>⬡</span>
          <div><div style={styles.logoText}>KALA</div><div style={styles.logoSub}>PERFORMANCE SYSTEM</div></div>
        </div>
        <nav style={styles.nav}>
          {[["dashboard","Dashboard"],["compare","Comparar"]].map(([v,l])=>(
            <button key={v} style={{...styles.navBtn,...(view===v?styles.navBtnActive:{})}} onClick={()=>setView(v)}>{l}</button>
          ))}
          <button style={styles.addBtn} onClick={()=>setView("add-player")}>+ Jugador</button>
        </nav>
      </header>

      <main style={styles.main}>

        {/* DASHBOARD */}
        {view==="dashboard" && (
          <>
            <div style={styles.kpiRow}>
              <KPI label="Jugadores"    value={players.length}  icon="👥" />
              <KPI label="Score Equipo" value={teamAvgScore}    icon="📊" color={scoreColor(teamAvgScore)} />
              <KPI label="En Riesgo"    value={atRisk.length}   icon="⚠️" color={atRisk.length>0?"#E03030":"#FF6B00"} />
              <KPI label="Sesiones"     value={sessions.length} icon="📅" />
            </div>
            <div style={styles.filterRow}>
              <span style={styles.filterLabel}>Filtrar:</span>
              {categories.map(c=>(
                <button key={c} style={{...styles.chip,...(filterCat===c?styles.chipActive:{})}} onClick={()=>setFilterCat(c)}>{c}</button>
              ))}
              <span style={{...styles.filterLabel,marginLeft:16}}>Posición:</span>
              {positions.map(p=>(
                <button key={p} style={{...styles.chip,...(filterPos===p?styles.chipActive:{})}} onClick={()=>setFilterPos(p)}>{p}</button>
              ))}
            </div>
            <div style={styles.twoCol}>
              <div style={styles.card}>
                <div style={styles.cardTitle}>🏆 Ranking del Equipo</div>
                {ranked.map((ps,i)=>(
                  <div key={ps.player.id} style={styles.rankRow} onClick={()=>{setSelectedPlayer(ps.player);setView("player");}}>
                    <span style={styles.rankNum}>{i+1}</span>
                    <div style={styles.rankBar}><div style={{...styles.rankFill,width:`${ps.score}%`,background:scoreColor(ps.score)}}/></div>
                    <span style={styles.rankName}>{ps.player.name.split(" ")[0]}</span>
                    <span style={{...styles.rankScore,color:scoreColor(ps.score)}}>{ps.score}</span>
                    {ps.alerts.length>0&&<span style={styles.alertDot}>!</span>}
                  </div>
                ))}
              </div>
              <div style={styles.card}>
                <div style={styles.cardTitle}>📋 Tabla de Jugadores</div>
                <div style={{overflowX:"auto"}}>
                  <table style={styles.table}>
                    <thead>
                      <tr>{["#","Nombre","Pos","Score","Tobillo","Cadera","Sprint","Tiro %","Alertas",""].map(h=>(
                        <th key={h} style={styles.th}>{h}</th>
                      ))}</tr>
                    </thead>
                    <tbody>
                      {filteredPlayers.map(p=>{
                        const ps=playerStats.find(x=>x.player.id===p.id);
                        const sp=shootingPct(ps?.latest?.shooting);
                        return (
                          <tr key={p.id} style={styles.tr} onClick={()=>{setSelectedPlayer(p);setView("player");}}>
                            <td style={styles.td}>{p.id}</td>
                            <td style={{...styles.td,fontWeight:700}}>{p.name}</td>
                            <td style={styles.td}><span style={styles.posBadge}>{p.position}</span></td>
                            <td style={{...styles.td,color:scoreColor(ps?.score||0),fontWeight:700}}>{ps?.score||"–"}</td>
                            <td style={{...styles.td,color:(ps?.latest?.ankle||99)<30?"#E03030":"inherit"}}>{ps?.latest?.ankle||"–"}°</td>
                            <td style={{...styles.td,color:(ps?.latest?.hip||999)<100?"#E03030":"inherit"}}>{ps?.latest?.hip||"–"}°</td>
                            <td style={styles.td}>{ps?.latest?.sprint||"–"}s</td>
                            <td style={{...styles.td,fontWeight:700,color:sp!==null?scoreColor(sp):"#555"}}>{sp!==null?`${sp}%`:"–"}</td>
                            <td style={styles.td}>{(ps?.alerts||[]).map((a,i)=><span key={i} style={styles.alertTag}>{a.msg}</span>)}</td>
                            <td style={styles.td}><button style={styles.viewBtn}>Ver →</button></td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
            <div style={styles.threeCol}>
              <TeamRadar playerStats={playerStats}/>
              <SprintChart sessions={sessions} players={players}/>
              <JumpDistChart playerStats={playerStats}/>
            </div>
          </>
        )}

        {/* PERFIL */}
        {view==="player"&&selStats&&(
          <PlayerProfile ps={selStats} onBack={()=>setView("dashboard")} onAddSession={()=>setView("add-session")}/>
        )}

        {/* NUEVA SESIÓN */}
        {view==="add-session"&&selectedPlayer&&(
          <FormCard title={`Nueva Sesión — ${selectedPlayer.name}`} onBack={()=>setView("player")}>
            <div style={styles.formGrid}>
              <FormField label="Fecha *"          type="date"   value={sessionForm.date}    onChange={v=>updateSessionForm("date",v)}/>
              <FormField label="Tobillo (°) *"    type="number" value={sessionForm.ankle}   onChange={v=>updateSessionForm("ankle",v)} min={0} max={90}/>
              <FormField label="Cadera (°) *"     type="number" value={sessionForm.hip}     onChange={v=>updateSessionForm("hip",v)} min={0} max={180}/>
              <FormField label="Tronco (°) *"     type="number" value={sessionForm.trunk}   onChange={v=>updateSessionForm("trunk",v)} min={0} max={90}/>
              <FormField label="Sentadilla (1–5)" type="number" value={sessionForm.squat}   onChange={v=>updateSessionForm("squat",v)} min={1} max={5}/>
              <FormField label="Sprint 20m (s) *" type="number" value={sessionForm.sprint}  onChange={v=>updateSessionForm("sprint",v)} step={0.01} min={1} max={10}/>
              <div>
                <div style={styles.label}>Salto Vertical</div>
                <select style={styles.select} value={sessionForm.jump} onChange={e=>updateSessionForm("jump",+e.target.value)}>
                  <option value={1}>1 – Toca tablero</option>
                  <option value={2}>2 – Toca aro</option>
                  <option value={3}>3 – Toca malla</option>
                </select>
              </div>
              <FormField label="Fatiga (1–5)"  type="number" value={sessionForm.fatigue} onChange={v=>updateSessionForm("fatigue",v)} min={1} max={5}/>
              <FormField label="Dolor (0–10)"  type="number" value={sessionForm.pain}    onChange={v=>updateSessionForm("pain",v)} min={0} max={10}/>
            </div>
            <div style={styles.formFull}>
              <div style={styles.label}>Observaciones</div>
              <textarea style={styles.textarea} value={sessionForm.notes} onChange={e=>updateSessionForm("notes",e.target.value)} rows={3} placeholder="Notas de la sesión..."/>
            </div>
            <div style={{margin:"20px 0 8px",borderTop:"1px solid #2a2a2a",paddingTop:20}}>
              <div style={{...styles.cardTitle,marginBottom:16}}>🏀 Efectividad de Tiro — {SHOTS_PER_ZONE} tiros por zona</div>
              <CourtShootingForm shooting={sessionForm.shooting} onChange={(key,val)=>updateShotZone(key,val)}/>
            </div>
            <button style={styles.primaryBtn} onClick={handleSaveSession}>💾 Guardar Sesión</button>
          </FormCard>
        )}

        {/* NUEVO JUGADOR */}
        {view==="add-player"&&(
          <FormCard title="Registrar Nuevo Jugador" onBack={()=>setView("dashboard")}>
            <div style={styles.formGrid}>
              <FormField label="Nombre completo *" value={playerForm.name}   onChange={v=>setPlayerForm(p=>({...p,name:v}))}/>
              <FormField label="Edad"  type="number" value={playerForm.age}  onChange={v=>setPlayerForm(p=>({...p,age:v}))}/>
              <div>
                <div style={styles.label}>Categoría</div>
                <select style={styles.select} value={playerForm.category} onChange={e=>setPlayerForm(p=>({...p,category:e.target.value}))}>
                  {["Sub-16","Sub-18","Sub-23","Senior"].map(c=><option key={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <div style={styles.label}>Posición</div>
                <select style={styles.select} value={playerForm.position} onChange={e=>setPlayerForm(p=>({...p,position:e.target.value}))}>
                  {["Base","Escolta","Alero","Ala-Pívot","Pívot"].map(p=><option key={p}>{p}</option>)}
                </select>
              </div>
              <FormField label="Altura (cm)" type="number" value={playerForm.height} onChange={v=>setPlayerForm(p=>({...p,height:v}))}/>
              <FormField label="Peso (kg)"   type="number" value={playerForm.weight} onChange={v=>setPlayerForm(p=>({...p,weight:v}))}/>
            </div>
            <div style={styles.formFull}>
              <div style={styles.label}>Observaciones</div>
              <textarea style={styles.textarea} value={playerForm.notes} onChange={e=>setPlayerForm(p=>({...p,notes:e.target.value}))} rows={3}/>
            </div>
            <button style={styles.primaryBtn} onClick={handleSavePlayer}>💾 Agregar Jugador</button>
          </FormCard>
        )}

        {/* COMPARAR */}
        {view==="compare"&&<CompareView players={players} playerStats={playerStats}/>}

      </main>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// PLAYER PROFILE
// ═══════════════════════════════════════════════════════════════════════════════
function PlayerProfile({ ps, onBack, onAddSession }) {
  const { player, baseline, latest, score, alerts, delta, sessions } = ps;
  const [tab, setTab] = useState("overview");
  return (
    <div>
      <div style={styles.profileHeader}>
        <button style={styles.backBtn} onClick={onBack}>← Volver</button>
        <div style={styles.profileMeta}>
          <div style={styles.profileName}>{player.name}</div>
          <div style={styles.profileSub}>{player.position} · {player.category} · {player.height}cm · {player.weight}kg · {player.age} años</div>
          {player.notes&&<div style={styles.profileNote}>📝 {player.notes}</div>}
        </div>
        <div style={styles.scoreCircle}>
          <svg width={90} height={90} viewBox="0 0 90 90">
            <circle cx={45} cy={45} r={38} fill="none" stroke="#1a1a1a" strokeWidth={6}/>
            <circle cx={45} cy={45} r={38} fill="none" stroke={scoreColor(score)} strokeWidth={6}
              strokeDasharray={`${score*2.39} 239`} strokeLinecap="round" transform="rotate(-90 45 45)"/>
          </svg>
          <div style={styles.scoreVal}>{score}</div>
          <div style={styles.scoreLabel}>SCORE</div>
        </div>
        <button style={styles.addSessionBtn} onClick={onAddSession}>+ Nueva Sesión</button>
      </div>
      {alerts.length>0&&(
        <div style={styles.alertBanner}>
          <span style={{fontSize:18}}>🚨</span>
          {alerts.map((a,i)=><span key={i} style={styles.alertTagBig}>{a.msg}</span>)}
        </div>
      )}
      <div style={styles.tabRow}>
        {[["overview","Resumen"],["shooting","🏀 Tiro"],["history","Historial"],["charts","Gráficas"]].map(([t,l])=>(
          <button key={t} style={{...styles.tab,...(tab===t?styles.tabActive:{})}} onClick={()=>setTab(t)}>{l}</button>
        ))}
      </div>
      {tab==="overview"&&latest&&(
        <div>
          <div style={styles.threeCol}>
            <MetricCard label="Tobillo"    value={`${latest.ankle}°`}   delta={delta?.ankle}  warn={latest.ankle<30}/>
            <MetricCard label="Cadera"     value={`${latest.hip}°`}     delta={delta?.hip}    warn={latest.hip<100}/>
            <MetricCard label="Tronco"     value={`${latest.trunk}°`}   delta={delta?.trunk}/>
            <MetricCard label="Sentadilla" value={`${latest.squat}/5`}  delta={delta?.squat}/>
            <MetricCard label="Salto"      value={getJumpLabel(latest.jump)} delta={delta?.jump}/>
            <MetricCard label="Sprint 20m" value={`${latest.sprint}s`}  delta={delta?.sprint} invert/>
          </div>
          <div style={styles.twoCol}>
            <div style={styles.card}>
              <div style={styles.cardTitle}>🩺 Estado Actual</div>
              <div style={styles.stateRow}><span style={styles.stateLabel}>Dolor</span><PainBar value={latest.pain}/></div>
              <div style={styles.stateRow}><span style={styles.stateLabel}>Fatiga</span><FatigueBar value={latest.fatigue}/></div>
              <div style={{marginTop:12,fontSize:13,color:"#888"}}>Última sesión: {latest.date}</div>
              {latest.notes&&<div style={{marginTop:8,fontSize:13,color:"#aaa",fontStyle:"italic"}}>"{latest.notes}"</div>}
            </div>
            <div style={styles.card}>
              <div style={styles.cardTitle}>📈 Δ Progreso vs Baseline</div>
              {delta?Object.entries({"Tobillo":delta.ankle,"Cadera":delta.hip,"Tronco":delta.trunk,"Sentadilla":delta.squat,"Salto":delta.jump,"Sprint":delta.sprint}).map(([k,v])=>(
                <div key={k} style={styles.deltaRow}>
                  <span style={styles.deltaLabel}>{k}</span>
                  <span style={{...styles.deltaVal,color:v>0?"#FF6B00":v<0?"#E03030":"#888"}}>
                    {v>0?`+${v}`:v<0?v:"—"} {v!==0?(v>0?"▲":"▼"):""}
                  </span>
                </div>
              )):<div style={{color:"#666",fontSize:13}}>Mínimo 2 sesiones para calcular delta.</div>}
            </div>
          </div>
        </div>
      )}
      {tab==="shooting"&&<ShootingTab sessions={sessions}/>}
      {tab==="history"&&(
        <div style={styles.card}>
          <div style={styles.cardTitle}>📅 Historial de Sesiones</div>
          <div style={{overflowX:"auto"}}>
            <table style={styles.table}>
              <thead>
                <tr>{["Fecha","Tobillo","Cadera","Tronco","Sentadilla","Salto","Sprint","Dolor","Fatiga","Score","Tiro %","Notas"].map(h=>(
                  <th key={h} style={styles.th}>{h}</th>
                ))}</tr>
              </thead>
              <tbody>
                {[...sessions].reverse().map(s=>(
                  <tr key={s.id} style={styles.tr}>
                    <td style={{...styles.td,whiteSpace:"nowrap"}}>{s.date}</td>
                    <td style={{...styles.td,color:s.ankle<30?"#E03030":"inherit"}}>{s.ankle}°</td>
                    <td style={{...styles.td,color:s.hip<100?"#E03030":"inherit"}}>{s.hip}°</td>
                    <td style={styles.td}>{s.trunk}°</td>
                    <td style={styles.td}>{s.squat}/5</td>
                    <td style={styles.td}>{getJumpLabel(s.jump)}</td>
                    <td style={styles.td}>{s.sprint}s</td>
                    <td style={{...styles.td,color:s.pain>5?"#E03030":"inherit"}}>{s.pain}/10</td>
                    <td style={{...styles.td,color:s.fatigue>=4?"#E03030":"inherit"}}>{s.fatigue}/5</td>
                    <td style={{...styles.td,fontWeight:700,color:scoreColor(calcScore(s))}}>{calcScore(s)}</td>
                    <td style={{...styles.td,fontWeight:700,color:shootingPct(s.shooting)!==null?scoreColor(shootingPct(s.shooting)):"#555"}}>
                      {shootingPct(s.shooting)!==null?`${shootingPct(s.shooting)}%`:"–"}
                    </td>
                    <td style={{...styles.td,maxWidth:160,fontSize:12,color:"#888"}}>{s.notes||"—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {tab==="charts"&&<PlayerCharts sessions={sessions}/>}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// CHARTS
// ═══════════════════════════════════════════════════════════════════════════════
function PlayerCharts({ sessions }) {
  const sorted = [...sessions].sort((a,b)=>new Date(a.date)-new Date(b.date));
  const dates  = sorted.map(s=>s.date.slice(5));
  const W=320, H=140, PAD=30;
  function LineChart({ data, label, color, min, max }) {
    if (!data.length) return null;
    const lo=min!=null?min:Math.min(...data), hi=max!=null?max:Math.max(...data), range=hi-lo||1;
    const norm=v=>PAD+(H-PAD*2)-((v-lo)/range)*(H-PAD*2);
    const step=(W-PAD*2)/Math.max(data.length-1,1);
    const pts=data.map((v,i)=>`${PAD+i*step},${norm(v)}`).join(" ");
    const fill=`${PAD},${H-PAD} `+pts+` ${PAD+(data.length-1)*step},${H-PAD}`;
    const gid=`g${label.replace(/\W/g,"")}`;
    return (
      <svg width="100%" viewBox={`0 0 ${W} ${H}`} style={{display:"block"}}>
        <defs><linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%"   stopColor={color} stopOpacity="0.25"/>
          <stop offset="100%" stopColor={color} stopOpacity="0"/>
        </linearGradient></defs>
        <polygon points={fill} fill={`url(#${gid})`}/>
        <polyline points={pts} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round"/>
        {data.map((v,i)=>(
          <g key={i}>
            <circle cx={PAD+i*step} cy={norm(v)} r={4} fill={color}/>
            <text x={PAD+i*step} y={H-4}       textAnchor="middle" fontSize={9} fill="#555">{dates[i]}</text>
            <text x={PAD+i*step} y={norm(v)-8} textAnchor="middle" fontSize={9} fill={color}>{v}</text>
          </g>
        ))}
      </svg>
    );
  }
  return (
    <div style={styles.threeCol}>
      {[
        {label:"Tobillo (°)",     data:sorted.map(s=>s.ankle),      color:"#FF6B00"},
        {label:"Cadera (°)",      data:sorted.map(s=>s.hip),        color:"#F0A500"},
        {label:"Tronco (°)",      data:sorted.map(s=>s.trunk),      color:"#4ECDC4"},
        {label:"Sprint 20m (s)",  data:sorted.map(s=>s.sprint),     color:"#A78BFA"},
        {label:"Sentadilla (1-5)",data:sorted.map(s=>s.squat),      color:"#34D399", min:0, max:5},
        {label:"Score Total",     data:sorted.map(s=>calcScore(s)), color:"#FF6B00", min:0, max:100},
      ].map(({label,data,color,min,max})=>(
        <div key={label} style={styles.card}>
          <div style={styles.cardTitle}>{label}</div>
          <LineChart data={data} label={label} color={color} min={min} max={max}/>
        </div>
      ))}
    </div>
  );
}

function TeamRadar({ playerStats }) {
  const avg=key=>{const v=playerStats.map(p=>p.latest?.[key]).filter(Boolean);return v.length?(v.reduce((a,b)=>a+b,0)/v.length).toFixed(1):0};
  const metrics=[
    {label:"Tobillo",    value:Math.min(100,(avg("ankle")/45)*100)},
    {label:"Cadera",     value:Math.min(100,(avg("hip")/130)*100)},
    {label:"Tronco",     value:Math.min(100,(avg("trunk")/70)*100)},
    {label:"Sentadilla", value:(avg("squat")/5)*100},
    {label:"Salto",      value:(avg("jump")/3)*100},
    {label:"Sprint",     value:Math.min(100,Math.max(0,((4-avg("sprint"))/(4-2.5))*100))},
  ];
  const n=metrics.length, cx=100, cy=100, r=70;
  const pts=metrics.map((m,i)=>{
    const a=(i/n)*Math.PI*2-Math.PI/2, rv=(m.value/100)*r;
    return{x:cx+Math.cos(a)*rv,y:cy+Math.sin(a)*rv,lx:cx+Math.cos(a)*(r+18),ly:cy+Math.sin(a)*(r+18),label:m.label};
  });
  const shape=pts.map(p=>`${p.x},${p.y}`).join(" ");
  const grid=[.25,.5,.75,1].map(f=>metrics.map((_,i)=>{const a=(i/n)*Math.PI*2-Math.PI/2;return`${cx+Math.cos(a)*r*f},${cy+Math.sin(a)*r*f}`;}).join(" "));
  return (
    <div style={styles.card}>
      <div style={styles.cardTitle}>🕸 Radar Equipo</div>
      <svg width="100%" viewBox="0 0 200 200">
        {grid.map((g,i)=><polygon key={i} points={g} fill="none" stroke="#222" strokeWidth={0.8}/>)}
        {metrics.map((_,i)=>{const a=(i/n)*Math.PI*2-Math.PI/2;return<line key={i} x1={cx} y1={cy} x2={cx+Math.cos(a)*r} y2={cy+Math.sin(a)*r} stroke="#222" strokeWidth={0.8}/>;  })}
        <polygon points={shape} fill="rgba(255,107,0,0.2)" stroke="#FF6B00" strokeWidth={2}/>
        {pts.map((p,i)=><text key={i} x={p.lx} y={p.ly} textAnchor="middle" dominantBaseline="middle" fontSize={8} fill="#aaa">{p.label}</text>)}
      </svg>
    </div>
  );
}

function SprintChart({ sessions, players }) {
  const byPlayer=players.map(p=>{const ps=sessions.filter(s=>s.playerId===p.id).sort((a,b)=>new Date(a.date)-new Date(b.date));return{name:p.name.split(" ")[0],sprint:ps[ps.length-1]?.sprint};}).filter(x=>x.sprint).sort((a,b)=>a.sprint-b.sprint);
  const maxV=Math.max(...byPlayer.map(x=>x.sprint));
  return (
    <div style={styles.card}>
      <div style={styles.cardTitle}>⚡ Sprint 20m (últimas)</div>
      {byPlayer.map((x,i)=>(
        <div key={i} style={{marginBottom:8}}>
          <div style={{display:"flex",justifyContent:"space-between",fontSize:12,marginBottom:3}}>
            <span style={{color:"#ccc"}}>{x.name}</span>
            <span style={{color:"#FF6B00",fontWeight:700}}>{x.sprint}s</span>
          </div>
          <div style={{background:"#1a1a1a",borderRadius:3,height:8}}>
            <div style={{height:8,borderRadius:3,background:"linear-gradient(90deg,#FF6B00,#F0A500)",width:`${(x.sprint/maxV)*100}%`}}/>
          </div>
        </div>
      ))}
    </div>
  );
}

function JumpDistChart({ playerStats }) {
  const dist=[0,0,0];
  playerStats.forEach(ps=>{if(ps.latest?.jump)dist[ps.latest.jump-1]++;});
  const labels=["Tablero","Aro","Malla"], colors=["#E03030","#F0A500","#FF6B00"], max=Math.max(...dist,1);
  return (
    <div style={styles.card}>
      <div style={styles.cardTitle}>🏀 Distribución Salto</div>
      <div style={{display:"flex",alignItems:"flex-end",gap:16,height:100,padding:"8px 0"}}>
        {dist.map((v,i)=>(
          <div key={i} style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",gap:4}}>
            <span style={{fontSize:16,fontWeight:700,color:colors[i]}}>{v}</span>
            <div style={{width:"100%",borderRadius:"4px 4px 0 0",height:`${(v/max)*70}px`,background:colors[i]}}/>
            <span style={{fontSize:11,color:"#888",textAlign:"center"}}>{labels[i]}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// COMPARE VIEW
// ═══════════════════════════════════════════════════════════════════════════════
function CompareView({ players, playerStats }) {
  const [a,setA]=useState(players[0]?.id||null);
  const [b,setB]=useState(players[1]?.id||null);
  const psA=playerStats.find(p=>p.player.id===+a);
  const psB=playerStats.find(p=>p.player.id===+b);
  const metrics=[{key:"ankle",label:"Tobillo (°)",max:45},{key:"hip",label:"Cadera (°)",max:130},{key:"trunk",label:"Tronco (°)",max:70},{key:"squat",label:"Sentadilla",max:5},{key:"jump",label:"Salto",max:3}];
  return (
    <div>
      <div style={styles.compareHeader}>
        <div style={styles.cardTitle}>⚖️ Comparar Jugadores</div>
        <div style={{display:"flex",gap:16,flexWrap:"wrap"}}>
          <div><div style={styles.label}>Jugador A</div><select style={styles.select} value={a} onChange={e=>setA(e.target.value)}>{players.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
          <div><div style={styles.label}>Jugador B</div><select style={styles.select} value={b} onChange={e=>setB(e.target.value)}>{players.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
        </div>
      </div>
      {psA&&psB&&(
        <div style={styles.card}>
          <div style={{display:"grid",gridTemplateColumns:"1fr 80px 1fr",gap:8,alignItems:"center"}}>
            <div style={{textAlign:"right",fontWeight:700,color:"#FF6B00",fontSize:16}}>{psA.player.name.split(" ")[0]}</div>
            <div/>
            <div style={{textAlign:"left",fontWeight:700,color:"#F0A500",fontSize:16}}>{psB.player.name.split(" ")[0]}</div>
            <div style={{textAlign:"right",fontSize:28,fontWeight:900,color:scoreColor(psA.score)}}>{psA.score}</div>
            <div style={{textAlign:"center",fontSize:11,color:"#555"}}>SCORE</div>
            <div style={{textAlign:"left",fontSize:28,fontWeight:900,color:scoreColor(psB.score)}}>{psB.score}</div>
            {metrics.map(m=>{
              const va=psA.latest?.[m.key]||0, vb=psB.latest?.[m.key]||0;
              return [
                <div key={m.key+"a"} style={{textAlign:"right"}}><span style={{fontSize:18,fontWeight:700,color:va>vb?"#FF6B00":"#666"}}>{va}</span><div style={{height:8,background:"#111",borderRadius:4,marginTop:4}}><div style={{height:8,borderRadius:4,background:"#FF6B00",width:`${(va/m.max)*100}%`,marginLeft:"auto"}}/></div></div>,
                <div key={m.key+"l"} style={{textAlign:"center",fontSize:10,color:"#666"}}>{m.label}</div>,
                <div key={m.key+"b"} style={{textAlign:"left"}}><span style={{fontSize:18,fontWeight:700,color:vb>va?"#F0A500":"#666"}}>{vb}</span><div style={{height:8,background:"#111",borderRadius:4,marginTop:4}}><div style={{height:8,borderRadius:4,background:"#F0A500",width:`${(vb/m.max)*100}%`}}/></div></div>,
              ];
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// SHOOTING TAB
// ═══════════════════════════════════════════════════════════════════════════════
function ShootingTab({ sessions }) {
  const sorted   = [...sessions].sort((a,b)=>new Date(a.date)-new Date(b.date));
  const withShots= sorted.filter(s=>s.shooting);
  const latest   = withShots[withShots.length-1];
  const baseline = withShots[0];
  const zonePos  = {frontal:{cx:150,cy:80},diagR:{cx:240,cy:120},diagL:{cx:60,cy:120},cornerR:{cx:270,cy:220},cornerL:{cx:30,cy:220}};
  const pct  = val => Math.round((val/SHOTS_PER_ZONE)*100);
  const zc   = val => { const p=pct(val); return p>=70?"#FF6B00":p>=50?"#F0A500":"#E03030"; };
  return (
    <div>
      {latest?.shooting&&(
        <div style={styles.twoCol}>
          <div style={styles.card}>
            <div style={styles.cardTitle}>🗺 Mapa de Cancha — Última Sesión ({latest.date})</div>
            <svg width="100%" viewBox="0 0 300 290" style={{display:"block",maxWidth:340,margin:"0 auto"}}>
              <rect x={10} y={10} width={280} height={270} rx={8} fill="#0d1a0d" stroke="#1f3a1f" strokeWidth={2}/>
              <rect x={90} y={150} width={120} height={130} fill="none" stroke="#1f3a1f" strokeWidth={1.5}/>
              <circle cx={150} cy={150} r={40} fill="none" stroke="#1f3a1f" strokeWidth={1.5}/>
              <circle cx={150} cy={260} r={8} fill="none" stroke="#FF6B00" strokeWidth={2}/>
              <line x1={140} y1={260} x2={160} y2={260} stroke="#FF6B00" strokeWidth={1.5}/>
              <path d="M 30 260 L 30 200 Q 30 60 150 60 Q 270 60 270 200 L 270 260" fill="none" stroke="#2a4a2a" strokeWidth={1.5}/>
              {SHOT_ZONES.map(z=>{
                const pos=zonePos[z.key], val=latest.shooting[z.key]||0, p=pct(val), c=zc(val);
                return (
                  <g key={z.key}>
                    <circle cx={pos.cx} cy={pos.cy} r={26} fill={`${c}22`} stroke={c} strokeWidth={2}/>
                    <text x={pos.cx} y={pos.cy-6}  textAnchor="middle" fontSize={14} fontWeight="900" fill={c}>{val}/{SHOTS_PER_ZONE}</text>
                    <text x={pos.cx} y={pos.cy+9}  textAnchor="middle" fontSize={9}  fill={c}>{p}%</text>
                    <text x={pos.cx} y={pos.cy+20} textAnchor="middle" fontSize={7.5} fill="#888">{z.short}</text>
                  </g>
                );
              })}
            </svg>
          </div>
          <div style={styles.card}>
            <div style={styles.cardTitle}>📊 Desglose por Zona</div>
            {SHOT_ZONES.map(z=>{
              const val=latest.shooting[z.key]||0, p=pct(val), bval=baseline?.shooting?.[z.key]||0, delta=val-bval;
              return (
                <div key={z.key} style={{marginBottom:16}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:5}}>
                    <span style={{fontSize:13,color:"#ccc",fontWeight:600}}>{z.label}</span>
                    <div style={{display:"flex",alignItems:"center",gap:10}}>
                      {baseline&&baseline.id!==latest.id&&<span style={{fontSize:11,color:delta>0?"#FF6B00":delta<0?"#E03030":"#555"}}>{delta>0?`+${delta}`:delta} enc.</span>}
                      <span style={{fontSize:16,fontWeight:900,color:zc(val)}}>{val}/{SHOTS_PER_ZONE}</span>
                      <span style={{fontSize:13,color:"#888"}}>{p}%</span>
                    </div>
                  </div>
                  <div style={{background:"#1a1a1a",borderRadius:4,height:10,position:"relative"}}>
                    <div style={{height:10,borderRadius:4,background:`linear-gradient(90deg,${z.color}99,${z.color})`,width:`${p}%`,transition:"width 0.4s"}}/>
                    {baseline&&baseline.id!==latest.id&&<div style={{position:"absolute",top:0,left:`${pct(bval)}%`,width:2,height:10,background:"#555",borderRadius:1}}/>}
                  </div>
                </div>
              );
            })}
            <div style={{borderTop:"1px solid #2a2a2a",paddingTop:12,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
              <span style={{fontSize:12,color:"#666",textTransform:"uppercase",letterSpacing:"0.1em"}}>Total efectividad</span>
              <span style={{fontSize:24,fontWeight:900,color:scoreColor(shootingPct(latest.shooting)||0)}}>{shootingPct(latest.shooting)}%</span>
            </div>
          </div>
        </div>
      )}
      {withShots.length>1&&(
        <div style={styles.card}>
          <div style={styles.cardTitle}>📈 Evolución de Tiro por Zona</div>
          <ShootingProgressChart sessions={withShots}/>
        </div>
      )}
      <div style={styles.card}>
        <div style={styles.cardTitle}>📋 Historial de Tiro</div>
        <div style={{overflowX:"auto"}}>
          <table style={styles.table}>
            <thead><tr><th style={styles.th}>Fecha</th>{SHOT_ZONES.map(z=><th key={z.key} style={styles.th}>{z.short}</th>)}<th style={styles.th}>Total</th><th style={styles.th}>%</th></tr></thead>
            <tbody>
              {[...withShots].reverse().map(s=>{
                const total=SHOT_ZONES.reduce((a,z)=>a+(s.shooting[z.key]||0),0);
                const max=SHOT_ZONES.length*SHOTS_PER_ZONE, p=Math.round((total/max)*100);
                return (
                  <tr key={s.id} style={styles.tr}>
                    <td style={{...styles.td,whiteSpace:"nowrap"}}>{s.date}</td>
                    {SHOT_ZONES.map(z=><td key={z.key} style={{...styles.td,color:zc(s.shooting[z.key]||0),fontWeight:600}}>{s.shooting[z.key]||0}/{SHOTS_PER_ZONE}</td>)}
                    <td style={{...styles.td,fontWeight:700}}>{total}/{max}</td>
                    <td style={{...styles.td,fontWeight:900,color:scoreColor(p)}}>{p}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function ShootingProgressChart({ sessions }) {
  const W=500, H=160, PAD=35;
  const dates=sessions.map(s=>s.date.slice(5));
  const xStep=(W-PAD*2)/Math.max(sessions.length-1,1);
  function norm(v,mn,mx){const range=mx-mn||1;return PAD+(H-PAD*2)-((v-mn)/range)*(H-PAD*2);}
  function pct2(v){return Math.round((v/SHOTS_PER_ZONE)*100);}
  const allPcts=sessions.map(s=>shootingPct(s.shooting)||0);
  const mn=Math.max(0,Math.min(...allPcts)-10), mx=Math.min(100,Math.max(...allPcts)+10);
  const totalPts=allPcts.map((v,i)=>`${PAD+i*xStep},${norm(v,mn,mx)}`).join(" ");
  const zoneLines=SHOT_ZONES.map(z=>{const vals=sessions.map(s=>pct2(s.shooting[z.key]||0));return{z,pts:vals.map((v,i)=>`${PAD+i*xStep},${norm(v,mn,mx)}`).join(" ")};});
  return (
    <svg width="100%" viewBox={`0 0 ${W} ${H}`} style={{display:"block"}}>
      {[0,25,50,75,100].filter(v=>v>=mn&&v<=mx).map(v=>(
        <g key={v}><line x1={PAD} y1={norm(v,mn,mx)} x2={W-PAD} y2={norm(v,mn,mx)} stroke="#1a1a1a" strokeWidth={1}/><text x={PAD-4} y={norm(v,mn,mx)+4} textAnchor="end" fontSize={8} fill="#444">{v}%</text></g>
      ))}
      {zoneLines.map(({z,pts})=><polyline key={z.key} points={pts} fill="none" stroke={z.color} strokeWidth={1.5} strokeDasharray="4 3" opacity={0.6}/>)}
      <polyline points={totalPts} fill="none" stroke="#FF6B00" strokeWidth={2.5} strokeLinejoin="round"/>
      {allPcts.map((v,i)=>(
        <g key={i}>
          <circle cx={PAD+i*xStep} cy={norm(v,mn,mx)} r={4} fill="#FF6B00"/>
          <text x={PAD+i*xStep} y={norm(v,mn,mx)-8} textAnchor="middle" fontSize={9} fill="#FF6B00">{v}%</text>
          <text x={PAD+i*xStep} y={H-4}             textAnchor="middle" fontSize={8} fill="#555">{dates[i]}</text>
        </g>
      ))}
      <circle cx={PAD} cy={12} r={4} fill="#FF6B00"/>
      <text x={PAD+8} y={16} fontSize={9} fill="#FF6B00">Total</text>
      {SHOT_ZONES.map((z,i)=>(
        <g key={z.key}><line x1={PAD+60+i*60} y1={12} x2={PAD+70+i*60} y2={12} stroke={z.color} strokeWidth={2} strokeDasharray="4 3"/><text x={PAD+74+i*60} y={16} fontSize={9} fill={z.color}>{z.short}</text></g>
      ))}
    </svg>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// COURT SHOOTING FORM — contadores +/-, puntos clicables, % en tiempo real
// ═══════════════════════════════════════════════════════════════════════════════
function CourtShootingForm({ shooting, onChange }) {
  const totalMade = SHOT_ZONES.reduce((a,z)=>a+(shooting[z.key]||0),0);
  const totalMax  = SHOT_ZONES.length * SHOTS_PER_ZONE;
  const totalPct  = Math.round((totalMade/totalMax)*100);
  return (
    <div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill, minmax(180px,1fr))",gap:16,marginBottom:20}}>
        {SHOT_ZONES.map(z=>{
          const val=shooting[z.key]||0, p=Math.round((val/SHOTS_PER_ZONE)*100);
          return (
            <div key={z.key} style={{background:"#0f0f0f",border:`1px solid ${z.color}44`,borderRadius:10,padding:"14px 16px"}}>
              <div style={{fontSize:11,color:"#888",textTransform:"uppercase",letterSpacing:"0.1em",marginBottom:8}}>{z.label}</div>
              <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:8}}>
                <button type="button" onClick={()=>onChange(z.key,val-1)} style={styles.counterBtn}>−</button>
                <div style={{flex:1,textAlign:"center"}}>
                  <span style={{fontSize:28,fontWeight:900,color:z.color}}>{val}</span>
                  <span style={{fontSize:14,color:"#555"}}>/{SHOTS_PER_ZONE}</span>
                </div>
                <button type="button" onClick={()=>onChange(z.key,val+1)} style={{...styles.counterBtn,background:`${z.color}22`,color:z.color,borderColor:`${z.color}66`}}>+</button>
              </div>
              <div style={{display:"flex",gap:3,flexWrap:"wrap",marginBottom:6}}>
                {Array.from({length:SHOTS_PER_ZONE}).map((_,i)=>(
                  <div key={i} onClick={()=>onChange(z.key, i<val?i:i+1)}
                    style={{width:14,height:14,borderRadius:"50%",cursor:"pointer",
                      background:i<val?z.color:"#1a1a1a",
                      border:`1px solid ${i<val?z.color:"#333"}`,
                      transition:"all 0.15s"}}
                  />
                ))}
              </div>
              <div style={{fontSize:13,fontWeight:700,color:p>=70?"#FF6B00":p>=50?"#F0A500":"#E03030"}}>{p}%</div>
            </div>
          );
        })}
      </div>
      <div style={{background:"#0f0f0f",border:"1px solid #2a2a2a",borderRadius:10,padding:"16px 20px",display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:12}}>
        <div>
          <div style={{fontSize:11,color:"#666",textTransform:"uppercase",letterSpacing:"0.1em"}}>Efectividad Total</div>
          <div style={{fontSize:13,color:"#888",marginTop:2}}>{totalMade} encestes de {totalMax} tiros</div>
        </div>
        <div style={{display:"flex",alignItems:"center",gap:16}}>
          <div style={{width:140,height:10,background:"#1a1a1a",borderRadius:5,overflow:"hidden"}}>
            <div style={{height:10,borderRadius:5,background:"linear-gradient(90deg,#FF6B00,#F0A500)",width:`${totalPct}%`,transition:"width 0.3s"}}/>
          </div>
          <span style={{fontSize:32,fontWeight:900,color:totalPct>=70?"#FF6B00":totalPct>=50?"#F0A500":"#E03030"}}>{totalPct}%</span>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// PEQUEÑOS COMPONENTES
// ═══════════════════════════════════════════════════════════════════════════════
function KPI({ label, value, icon, color }) {
  return (
    <div style={styles.kpi}>
      <span style={styles.kpiIcon}>{icon}</span>
      <div style={{...styles.kpiValue,color:color||"#fff"}}>{value}</div>
      <div style={styles.kpiLabel}>{label}</div>
    </div>
  );
}
function MetricCard({ label, value, delta, warn, invert }) {
  const d=delta!==undefined&&delta!==null?delta:null, positive=invert?d<0:d>0;
  return (
    <div style={{...styles.metricCard,borderColor:warn?"#E03030":"#2a2a2a"}}>
      <div style={styles.metricLabel}>{label}</div>
      <div style={{...styles.metricValue,color:warn?"#E03030":"#fff"}}>{value}</div>
      {d!==null&&<div style={{fontSize:12,color:positive?"#FF6B00":d===0?"#555":"#E03030"}}>{d>0?`+${d}`:d} {positive?"▲":d<0?"▼":""}</div>}
    </div>
  );
}
function PainBar({ value }) {
  return (
    <div style={{display:"flex",gap:4,alignItems:"center"}}>
      {Array.from({length:10}).map((_,i)=><div key={i} style={{width:16,height:10,borderRadius:2,background:i<value?(value>5?"#E03030":"#F0A500"):"#1a1a1a"}}/>)}
      <span style={{marginLeft:8,fontSize:13,color:"#aaa"}}>{value}/10</span>
    </div>
  );
}
function FatigueBar({ value }) {
  return (
    <div style={{display:"flex",gap:4,alignItems:"center"}}>
      {Array.from({length:5}).map((_,i)=><div key={i} style={{width:24,height:10,borderRadius:2,background:i<value?(value>=4?"#E03030":"#F0A500"):"#1a1a1a"}}/>)}
      <span style={{marginLeft:8,fontSize:13,color:"#aaa"}}>{value}/5</span>
    </div>
  );
}
function FormCard({ title, children, onBack }) {
  return (
    <div style={styles.card}>
      <div style={{display:"flex",alignItems:"center",gap:16,marginBottom:24}}>
        <button style={styles.backBtn} onClick={onBack}>← Volver</button>
        <div style={styles.cardTitle}>{title}</div>
      </div>
      {children}
    </div>
  );
}
function FormField({ label, onChange, value, ...rest }) {
  return (
    <div>
      <div style={styles.label}>{label}</div>
      <input style={styles.input} value={value} onChange={e=>onChange(e.target.value)} {...rest}/>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// ESTILOS
// ═══════════════════════════════════════════════════════════════════════════════
const styles = {
  root:         { background:"#0a0a0a", minHeight:"100vh", color:"#e0e0e0", fontFamily:"'DM Sans', system-ui, sans-serif", padding:0 },
  header:       { background:"#0f0f0f", borderBottom:"1px solid #1f1f1f", padding:"0 24px", display:"flex", alignItems:"center", justifyContent:"space-between", height:64, position:"sticky", top:0, zIndex:100 },
  logo:         { display:"flex", alignItems:"center", gap:12 },
  logoIcon:     { fontSize:28, color:"#FF6B00" },
  logoText:     { fontWeight:900, fontSize:22, letterSpacing:"0.2em", color:"#fff" },
  logoSub:      { fontSize:8, letterSpacing:"0.3em", color:"#FF6B00", marginTop:-2 },
  nav:          { display:"flex", alignItems:"center", gap:8 },
  navBtn:       { background:"transparent", borderBottom:"2px solid transparent", color:"#888", cursor:"pointer", padding:"6px 16px", borderRadius:6, fontSize:14, fontWeight:500 },
  navBtnActive: { background:"#1a1a1a", color:"#FF6B00", borderBottom:"2px solid #FF6B00" },
  addBtn:       { background:"#FF6B00", border:"none", color:"#000", cursor:"pointer", padding:"8px 18px", borderRadius:6, fontSize:13, fontWeight:700 },
  main:         { padding:"24px", maxWidth:1400, margin:"0 auto" },
  kpiRow:       { display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:16, marginBottom:24 },
  kpi:          { background:"#111", border:"1px solid #1f1f1f", borderRadius:12, padding:"20px 24px", display:"flex", flexDirection:"column", gap:4 },
  kpiIcon:      { fontSize:22 },
  kpiValue:     { fontSize:36, fontWeight:900, lineHeight:1 },
  kpiLabel:     { fontSize:12, color:"#666", letterSpacing:"0.1em", textTransform:"uppercase" },
  filterRow:    { display:"flex", alignItems:"center", gap:8, flexWrap:"wrap", marginBottom:20 },
  filterLabel:  { fontSize:12, color:"#666", textTransform:"uppercase", letterSpacing:"0.1em" },
  chip:         { padding:"4px 12px", borderRadius:20, border:"1px solid #2a2a2a", background:"transparent", color:"#888", cursor:"pointer", fontSize:12 },
  chipActive:   { background:"#FF6B00", color:"#000", border:"1px solid #FF6B00", fontWeight:700 },
  twoCol:       { display:"grid", gridTemplateColumns:"1fr 2fr", gap:16, marginBottom:24 },
  threeCol:     { display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:16, marginBottom:24 },
  card:         { background:"#111", border:"1px solid #1f1f1f", borderRadius:12, padding:"20px 24px" },
  cardTitle:    { fontSize:13, fontWeight:700, color:"#FF6B00", textTransform:"uppercase", letterSpacing:"0.12em", marginBottom:16 },
  rankRow:      { display:"flex", alignItems:"center", gap:10, padding:"6px 0", cursor:"pointer", borderBottom:"1px solid #161616" },
  rankNum:      { fontSize:12, color:"#555", width:16, textAlign:"right" },
  rankBar:      { flex:1, height:6, background:"#1a1a1a", borderRadius:3, overflow:"hidden" },
  rankFill:     { height:"100%", borderRadius:3, transition:"width 0.3s" },
  rankName:     { fontSize:13, color:"#ccc", width:80, overflow:"hidden", whiteSpace:"nowrap", textOverflow:"ellipsis" },
  rankScore:    { fontWeight:900, fontSize:18, width:36, textAlign:"right" },
  alertDot:     { color:"#E03030", fontWeight:900 },
  table:        { width:"100%", borderCollapse:"collapse", fontSize:13 },
  th:           { textAlign:"left", padding:"8px 10px", color:"#555", fontSize:11, textTransform:"uppercase", letterSpacing:"0.08em", borderBottom:"1px solid #1a1a1a", whiteSpace:"nowrap" },
  tr:           { cursor:"pointer" },
  td:           { padding:"10px 10px", borderBottom:"1px solid #161616", color:"#ccc" },
  posBadge:     { background:"#1a1a1a", border:"1px solid #2a2a2a", borderRadius:4, padding:"2px 8px", fontSize:11, color:"#aaa" },
  viewBtn:      { background:"transparent", border:"1px solid #FF6B00", color:"#FF6B00", cursor:"pointer", padding:"4px 10px", borderRadius:4, fontSize:11 },
  alertTag:     { background:"#E0303022", border:"1px solid #E03030", color:"#E03030", borderRadius:4, padding:"2px 6px", fontSize:11, marginRight:4, whiteSpace:"nowrap" },
  alertTagBig:  { background:"#E0303022", border:"1px solid #E03030", color:"#E03030", borderRadius:6, padding:"4px 12px", fontSize:13, fontWeight:700 },
  alertBanner:  { background:"#1a0808", border:"1px solid #E03030", borderRadius:10, padding:"12px 20px", marginBottom:16, display:"flex", alignItems:"center", gap:12, flexWrap:"wrap" },
  profileHeader:{ display:"flex", alignItems:"center", gap:20, background:"#111", border:"1px solid #1f1f1f", borderRadius:12, padding:"20px 24px", marginBottom:16 },
  profileMeta:  { flex:1 },
  backBtn:      { background:"transparent", border:"1px solid #2a2a2a", color:"#888", cursor:"pointer", padding:"8px 16px", borderRadius:6, fontSize:13 },
  profileName:  { fontSize:24, fontWeight:900, color:"#fff" },
  profileSub:   { fontSize:13, color:"#888", marginTop:4 },
  profileNote:  { fontSize:12, color:"#F0A500", marginTop:4, fontStyle:"italic" },
  scoreCircle:  { marginLeft:"auto", position:"relative", width:90, height:90, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center" },
  scoreVal:     { position:"absolute", top:"50%", left:"50%", transform:"translate(-50%,-52%)", fontSize:22, fontWeight:900, color:"#fff" },
  scoreLabel:   { position:"absolute", bottom:8, left:0, right:0, textAlign:"center", fontSize:8, color:"#666", letterSpacing:"0.15em" },
  addSessionBtn:{ background:"#FF6B00", border:"none", color:"#000", cursor:"pointer", padding:"10px 20px", borderRadius:8, fontSize:13, fontWeight:700, whiteSpace:"nowrap" },
  tabRow:       { display:"flex", gap:4, marginBottom:16, borderBottom:"1px solid #1a1a1a" },
  tab:          { background:"transparent", border:"none", color:"#666", cursor:"pointer", padding:"10px 20px", fontSize:13, fontWeight:500, borderBottom:"2px solid transparent" },
  tabActive:    { color:"#FF6B00", borderBottom:"2px solid #FF6B00" },
  metricCard:   { background:"#0f0f0f", border:"1px solid #2a2a2a", borderRadius:10, padding:"16px", display:"flex", flexDirection:"column", gap:4 },
  metricLabel:  { fontSize:11, color:"#666", textTransform:"uppercase", letterSpacing:"0.1em" },
  metricValue:  { fontSize:28, fontWeight:900, lineHeight:1 },
  stateRow:     { display:"flex", alignItems:"center", gap:16, marginBottom:12 },
  stateLabel:   { fontSize:12, color:"#888", width:60, textTransform:"uppercase", letterSpacing:"0.08em" },
  deltaRow:     { display:"flex", justifyContent:"space-between", padding:"6px 0", borderBottom:"1px solid #161616" },
  deltaLabel:   { fontSize:13, color:"#888" },
  deltaVal:     { fontSize:14, fontWeight:700 },
  formGrid:     { display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(200px,1fr))", gap:16, marginBottom:16 },
  formFull:     { marginBottom:16 },
  label:        { fontSize:11, color:"#666", textTransform:"uppercase", letterSpacing:"0.1em", marginBottom:6 },
  input:        { width:"100%", background:"#0f0f0f", border:"1px solid #2a2a2a", borderRadius:6, padding:"10px 12px", color:"#fff", fontSize:14, outline:"none", boxSizing:"border-box" },
  select:       { width:"100%", background:"#0f0f0f", border:"1px solid #2a2a2a", borderRadius:6, padding:"10px 12px", color:"#fff", fontSize:14, outline:"none", cursor:"pointer" },
  textarea:     { width:"100%", background:"#0f0f0f", border:"1px solid #2a2a2a", borderRadius:6, padding:"10px 12px", color:"#fff", fontSize:14, outline:"none", resize:"vertical", fontFamily:"inherit", boxSizing:"border-box" },
  primaryBtn:   { background:"#FF6B00", border:"none", color:"#000", cursor:"pointer", padding:"12px 32px", borderRadius:8, fontSize:15, fontWeight:700, marginTop:8 },
  compareHeader:{ background:"#111", border:"1px solid #1f1f1f", borderRadius:12, padding:"20px 24px", marginBottom:16, display:"flex", alignItems:"center", justifyContent:"space-between", flexWrap:"wrap", gap:16 },
  counterBtn:   { background:"#1a1a1a", border:"1px solid #333", color:"#888", cursor:"pointer", width:32, height:32, borderRadius:6, fontSize:18, fontWeight:700, display:"flex", alignItems:"center", justifyContent:"center", lineHeight:1 },
};
