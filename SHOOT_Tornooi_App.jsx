import { useState, useEffect, useCallback } from "react";

// ── DATA ─────────────────────────────────────────────────────────────────────
const INITIAL_TEAMS = {
  A: ["Agent 7", "FC Splinter", "VP", "Terlo 2140", "KRAS Borger"],
  B: ["Visé", "SP Borgerhout", "Jugadoress", "Ballers", "Zaid FC"],
  C: ["FC Trixxx", "El Gordo", "FC Sector", "FC Cheaters", "Tampico"],
  D: ["FC Reset", "Sen Sei's", "Agora", "FC Girona", "FC Balkers"],
};

const MATCH_ORDER = [[0,1],[2,3],[0,4],[1,2],[3,4],[0,2],[1,3],[2,4],[0,3],[1,4]];

function buildSchedule(teams, startH, startM, group) {
  let h = startH, m = startM;
  return MATCH_ORDER.map((pair, i) => {
    const time = `${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}`;
    m += 18; if (m >= 60) { h += Math.floor(m/60); m = m%60; }
    const t1 = teams[pair[0]], t2 = teams[pair[1]];
    return { id: `${group}-${i}`, group, matchNum: i+1, time, t1, t2, g1: "", g2: "", bye: !t1 || !t2 };
  });
}

function buildDay(groupX, groupY, teamsX, teamsY, startH, startM) {
  const mx = buildSchedule(teamsX, startH, startM, groupX);
  const my = buildSchedule(teamsY, startH, startM, groupY);
  const merged = [];
  for (let i = 0; i < 10; i++) { merged.push(mx[i]); merged.push(my[i]); }
  // Fix times for interleaved
  let h = startH, m = startM;
  return merged.map(match => {
    const time = `${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}`;
    m += 18; if (m >= 60) { h += Math.floor(m/60); m = m%60; }
    return { ...match, time };
  });
}

const GROUP_COLORS = {
  A: { bg: "#1a4a7a", light: "#d6eaf8", accent: "#2E86C1", text: "#d6eaf8" },
  B: { bg: "#145a32", light: "#d5f5e3", accent: "#1E8449", text: "#d5f5e3" },
  C: { bg: "#7d6608", light: "#fcf3cf", accent: "#B7950B", text: "#fcf3cf" },
  D: { bg: "#7b241c", light: "#fadbd8", accent: "#A93226", text: "#fadbd8" },
};

// ── STANDINGS CALC ────────────────────────────────────────────────────────────
function calcStandings(teams, matches, group) {
  const stats = {};
  teams.forEach(t => { if (t) stats[t] = { w:0, d:0, l:0, gf:0, ga:0, pts:0, played:0 }; });

  matches.filter(m => m.group === group && m.g1 !== "" && m.g2 !== "" && !m.bye).forEach(m => {
    const g1 = parseInt(m.g1), g2 = parseInt(m.g2);
    if (isNaN(g1) || isNaN(g2)) return;
    if (!stats[m.t1] || !stats[m.t2]) return;
    stats[m.t1].gf += g1; stats[m.t1].ga += g2; stats[m.t1].played++;
    stats[m.t2].gf += g2; stats[m.t2].ga += g1; stats[m.t2].played++;
    if (g1 > g2) { stats[m.t1].w++; stats[m.t1].pts+=3; stats[m.t2].l++; }
    else if (g1 < g2) { stats[m.t2].w++; stats[m.t2].pts+=3; stats[m.t1].l++; }
    else { stats[m.t1].d++; stats[m.t1].pts++; stats[m.t2].d++; stats[m.t2].pts++; }
  });

  return Object.entries(stats)
    .map(([name, s]) => ({ name, ...s, ds: s.gf - s.ga }))
    .sort((a,b) => b.pts-a.pts || b.ds-a.ds || b.gf-a.gf);
}

// ── ICONS ─────────────────────────────────────────────────────────────────────
const icons = {
  soccer: "⚽", trophy: "🏆", shield: "🛡️", fire: "🔥",
  clock: "⏰", medal: "🥇", silver: "🥈", bronze: "🥉",
  check: "✅", cross: "❌", edit: "✏️", save: "💾",
  vs: "⚔️", group: "📊", schedule: "📅", star: "⭐",
};

// ── STYLES ────────────────────────────────────────────────────────────────────
const css = `
  @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Barlow:wght@400;500;600;700&family=Barlow+Condensed:wght@600;700&display=swap');

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  :root {
    --orange: #F4A623;
    --orange-dark: #c8841a;
    --dark: #0f0f0f;
    --dark2: #1a1a1a;
    --dark3: #252525;
    --dark4: #2f2f2f;
    --text: #f0f0f0;
    --text-muted: #888;
    --border: #333;
    --radius: 10px;
    --shadow: 0 4px 24px rgba(0,0,0,0.4);
  }

  body { background: var(--dark); color: var(--text); font-family: 'Barlow', sans-serif; }

  .app { min-height: 100vh; background: var(--dark); }

  /* HEADER */
  .header {
    background: linear-gradient(135deg, #0f0f0f 0%, #1a1a1a 50%, #0f0f0f 100%);
    border-bottom: 2px solid var(--orange);
    padding: 0 1rem;
    position: sticky; top: 0; z-index: 100;
    box-shadow: 0 2px 20px rgba(244,166,35,0.2);
  }
  .header-inner {
    max-width: 1100px; margin: 0 auto;
    display: flex; align-items: center; justify-content: space-between;
    height: 60px;
  }
  .logo { display: flex; align-items: center; gap: 10px; }
  .logo-text { font-family: 'Bebas Neue', sans-serif; font-size: 2rem; color: var(--orange); letter-spacing: 2px; line-height: 1; }
  .logo-sub { font-family: 'Barlow Condensed', sans-serif; font-size: 0.7rem; color: var(--text-muted); letter-spacing: 3px; text-transform: uppercase; }

  /* NAV */
  .nav { display: flex; gap: 2px; }
  .nav-btn {
    background: none; border: none; color: var(--text-muted);
    font-family: 'Barlow Condensed', sans-serif; font-size: 0.8rem;
    font-weight: 600; letter-spacing: 1px; text-transform: uppercase;
    padding: 6px 12px; border-radius: 6px; cursor: pointer;
    transition: all 0.2s; white-space: nowrap;
  }
  .nav-btn:hover { color: var(--text); background: var(--dark3); }
  .nav-btn.active { color: var(--orange); background: rgba(244,166,35,0.1); border-bottom: 2px solid var(--orange); border-radius: 6px 6px 0 0; }

  /* CONTENT */
  .content { max-width: 1100px; margin: 0 auto; padding: 1.5rem 1rem; }

  /* SECTION TITLE */
  .section-title {
    font-family: 'Bebas Neue', sans-serif; font-size: 1.8rem;
    color: var(--orange); letter-spacing: 3px;
    display: flex; align-items: center; gap: 10px;
    margin-bottom: 1.2rem; padding-bottom: 0.5rem;
    border-bottom: 1px solid var(--border);
  }

  /* CARDS */
  .card {
    background: var(--dark2); border: 1px solid var(--border);
    border-radius: var(--radius); overflow: hidden;
    box-shadow: var(--shadow); margin-bottom: 1.2rem;
  }
  .card-header {
    padding: 0.8rem 1rem;
    display: flex; align-items: center; justify-content: space-between;
    border-bottom: 1px solid var(--border);
  }
  .card-title {
    font-family: 'Barlow Condensed', sans-serif; font-size: 1rem;
    font-weight: 700; letter-spacing: 2px; text-transform: uppercase;
  }

  /* GRID */
  .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }
  .grid-4 { display: grid; grid-template-columns: repeat(4,1fr); gap: 1rem; }
  @media(max-width:700px) { .grid-2,.grid-4 { grid-template-columns: 1fr; } }
  @media(max-width:900px) { .grid-4 { grid-template-columns: 1fr 1fr; } }

  /* MATCH ROW */
  .match-row {
    display: grid; grid-template-columns: 50px 70px auto 1fr 40px 1fr auto;
    align-items: center; gap: 6px;
    padding: 8px 12px; border-bottom: 1px solid var(--border);
    transition: background 0.15s;
  }
  .match-row:last-child { border-bottom: none; }
  .match-row:hover { background: var(--dark3); }
  .match-num { font-family:'Barlow Condensed',sans-serif; font-weight:700; color:var(--text-muted); font-size:0.85rem; text-align:center; }
  .match-time { font-family:'Barlow Condensed',sans-serif; font-weight:600; color:var(--orange); font-size:0.9rem; }
  .group-badge {
    padding: 2px 7px; border-radius: 4px; font-size: 0.7rem;
    font-family:'Barlow Condensed',sans-serif; font-weight:700; letter-spacing:1px;
    text-align:center; white-space:nowrap;
  }
  .team-name { font-size: 0.9rem; font-weight: 600; }
  .team-name.bye { color: var(--text-muted); font-style:italic; }
  .vs-sep { color: var(--text-muted); font-size: 0.8rem; text-align:center; }
  .score-inputs { display:flex; align-items:center; gap:4px; }
  .score-input {
    width: 36px; height: 32px; background: var(--dark4); border: 1px solid var(--border);
    border-radius: 6px; color: var(--text); font-family:'Bebas Neue',sans-serif;
    font-size: 1.1rem; text-align:center; outline:none; transition: border 0.2s;
  }
  .score-input:focus { border-color: var(--orange); }
  .score-sep { color: var(--text-muted); font-size: 0.9rem; }
  .score-done { font-family:'Bebas Neue',sans-serif; font-size:1.1rem; color:var(--orange); text-align:center; min-width:80px; }

  /* STANDINGS TABLE */
  .standings-table { width:100%; border-collapse:collapse; }
  .standings-table th {
    font-family:'Barlow Condensed',sans-serif; font-size:0.75rem;
    font-weight:700; letter-spacing:1px; text-transform:uppercase;
    color:var(--text-muted); padding:8px 10px; text-align:center;
    border-bottom:1px solid var(--border);
  }
  .standings-table th:first-child { text-align:left; }
  .standings-table td { padding:9px 10px; text-align:center; border-bottom:1px solid rgba(255,255,255,0.04); font-size:0.9rem; }
  .standings-table td:first-child { text-align:left; }
  .standings-table tr:last-child td { border-bottom:none; }
  .standings-table tr:hover td { background:rgba(255,255,255,0.03); }
  .rank-num { font-family:'Bebas Neue',sans-serif; font-size:1.1rem; margin-right:4px; }
  .rank-1 { color: #FFD700; }
  .rank-2 { color: #C0C0C0; }
  .rank-3 { color: #CD7F32; }
  .pts-badge {
    display:inline-block; background:rgba(244,166,35,0.15); color:var(--orange);
    font-family:'Bebas Neue',sans-serif; font-size:1rem;
    padding:1px 8px; border-radius:4px; min-width:28px;
  }
  .ko-badge {
    font-size:0.65rem; font-family:'Barlow Condensed',sans-serif;
    font-weight:700; letter-spacing:1px; padding:2px 6px; border-radius:3px;
    text-transform:uppercase;
  }
  .ko-through { background:rgba(30,132,73,0.2); color:#2ecc71; }
  .ko-out { background:rgba(169,50,38,0.2); color:#e74c3c; }

  /* KNOCKOUT BRACKET */
  .bracket-section { margin-bottom:1.5rem; }
  .bracket-title {
    font-family:'Barlow Condensed',sans-serif; font-weight:700;
    font-size:1.1rem; letter-spacing:2px; text-transform:uppercase;
    color:var(--text-muted); margin-bottom:0.7rem;
    display:flex; align-items:center; gap:8px;
  }
  .bracket-title::after { content:''; flex:1; height:1px; background:var(--border); }
  .ko-match {
    background:var(--dark3); border:1px solid var(--border);
    border-radius:8px; overflow:hidden; margin-bottom:0.6rem;
    transition:border-color 0.2s;
  }
  .ko-match:hover { border-color:var(--orange); }
  .ko-match-header {
    background:var(--dark4); padding:5px 12px;
    display:flex; justify-content:space-between; align-items:center;
    border-bottom:1px solid var(--border);
  }
  .ko-match-label { font-family:'Barlow Condensed',sans-serif; font-weight:700; font-size:0.75rem; letter-spacing:1px; color:var(--orange); text-transform:uppercase; }
  .ko-match-time { font-size:0.75rem; color:var(--text-muted); }
  .ko-match-body { padding:10px 12px; display:flex; align-items:center; gap:8px; }
  .ko-team { flex:1; font-weight:600; font-size:0.9rem; padding:6px 10px; border-radius:5px; }
  .ko-team.winner { color:var(--orange); background:rgba(244,166,35,0.1); }
  .ko-team.placeholder { color:var(--text-muted); font-style:italic; font-size:0.8rem; }
  .ko-score-wrap { display:flex; align-items:center; gap:4px; }
  .ko-score-input {
    width:36px; height:32px; background:var(--dark4); border:1px solid var(--border);
    border-radius:6px; color:var(--text); font-family:'Bebas Neue',sans-serif;
    font-size:1.1rem; text-align:center; outline:none; transition:border 0.2s;
  }
  .ko-score-input:focus { border-color:var(--orange); }
  .ko-score-sep { color:var(--text-muted); }
  .ko-winner-label { font-size:0.7rem; color:#2ecc71; font-family:'Barlow Condensed',sans-serif; font-weight:700; margin-top:4px; }

  /* TEAM EDITOR */
  .team-editor { padding:1rem; }
  .team-input-row { display:flex; align-items:center; gap:8px; margin-bottom:8px; }
  .slot-num { font-family:'Bebas Neue',sans-serif; font-size:1.2rem; color:var(--text-muted); min-width:24px; text-align:center; }
  .team-input {
    flex:1; background:var(--dark3); border:1px solid var(--border);
    border-radius:6px; color:var(--text); padding:7px 12px;
    font-family:'Barlow',sans-serif; font-size:0.9rem; outline:none; transition:border 0.2s;
  }
  .team-input:focus { border-color:var(--orange); }
  .team-input.empty { border-color:#c0392b; background:rgba(192,57,43,0.08); }
  .bye-label { font-size:0.7rem; color:#e74c3c; font-family:'Barlow Condensed',sans-serif; font-weight:700; letter-spacing:1px; }

  /* SCOREBOARD */
  .scoreboard { display:grid; grid-template-columns:1fr 1fr; gap:1rem; }
  @media(max-width:700px) { .scoreboard { grid-template-columns:1fr; } }
  .sb-group { background:var(--dark2); border-radius:var(--radius); overflow:hidden; border:1px solid var(--border); }
  .sb-group-header { padding:10px 14px; font-family:'Bebas Neue',sans-serif; font-size:1.3rem; letter-spacing:2px; }
  .sb-row { display:flex; align-items:center; gap:8px; padding:7px 14px; border-top:1px solid rgba(255,255,255,0.05); }
  .sb-pos { font-family:'Bebas Neue',sans-serif; font-size:1rem; min-width:20px; }
  .sb-name { flex:1; font-size:0.88rem; font-weight:600; }
  .sb-pts { font-family:'Bebas Neue',sans-serif; font-size:1.1rem; color:var(--orange); min-width:28px; text-align:right; }
  .sb-ds { font-size:0.75rem; color:var(--text-muted); min-width:32px; text-align:right; }

  /* LIVE BADGE */
  .live-badge {
    display:inline-flex; align-items:center; gap:5px;
    background:rgba(231,76,60,0.15); color:#e74c3c;
    padding:3px 10px; border-radius:20px;
    font-family:'Barlow Condensed',sans-serif; font-size:0.7rem; font-weight:700;
    letter-spacing:2px; text-transform:uppercase;
  }
  .live-dot { width:6px; height:6px; background:#e74c3c; border-radius:50%; animation:pulse 1.2s infinite; }
  @keyframes pulse { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:0.4;transform:scale(0.8)} }

  /* TABS */
  .tabs { display:flex; gap:4px; margin-bottom:1rem; flex-wrap:wrap; }
  .tab {
    background:var(--dark3); border:1px solid var(--border); color:var(--text-muted);
    font-family:'Barlow Condensed',sans-serif; font-size:0.85rem; font-weight:700;
    letter-spacing:1px; text-transform:uppercase; padding:6px 14px;
    border-radius:6px; cursor:pointer; transition:all 0.2s;
  }
  .tab:hover { color:var(--text); border-color:#555; }
  .tab.active { background:rgba(244,166,35,0.12); border-color:var(--orange); color:var(--orange); }

  /* BUTTONS */
  .btn {
    background:var(--orange); color:#000; border:none; border-radius:6px;
    font-family:'Barlow Condensed',sans-serif; font-weight:700; font-size:0.85rem;
    letter-spacing:1px; text-transform:uppercase; padding:7px 16px; cursor:pointer;
    transition:all 0.2s;
  }
  .btn:hover { background:var(--orange-dark); }
  .btn-ghost { background:transparent; border:1px solid var(--border); color:var(--text-muted); }
  .btn-ghost:hover { border-color:#555; color:var(--text); background:var(--dark3); }

  /* NEXT MATCH BANNER */
  .next-match-banner {
    background:linear-gradient(90deg, rgba(244,166,35,0.08) 0%, rgba(244,166,35,0.02) 100%);
    border:1px solid rgba(244,166,35,0.2); border-radius:var(--radius);
    padding:10px 16px; margin-bottom:1.2rem;
    display:flex; align-items:center; gap:12px; flex-wrap:wrap;
  }
  .next-label { font-family:'Barlow Condensed',sans-serif; font-size:0.75rem; font-weight:700; letter-spacing:2px; color:var(--orange); text-transform:uppercase; }
  .next-match-info { font-weight:600; font-size:0.95rem; }
  .next-time { font-family:'Bebas Neue',sans-serif; font-size:1.1rem; color:var(--orange); margin-left:auto; }

  /* FINAL PODIUM */
  .podium { display:flex; flex-direction:column; align-items:center; gap:1rem; padding:1.5rem; }
  .podium-winner {
    background:linear-gradient(135deg, rgba(244,166,35,0.2), rgba(244,166,35,0.05));
    border:2px solid var(--orange); border-radius:12px;
    padding:1.5rem 2rem; text-align:center; width:100%; max-width:400px;
  }
  .podium-trophy { font-size:3rem; margin-bottom:0.5rem; }
  .podium-name { font-family:'Bebas Neue',sans-serif; font-size:2rem; color:var(--orange); letter-spacing:3px; }
  .podium-label { font-family:'Barlow Condensed',sans-serif; font-size:0.75rem; color:var(--text-muted); letter-spacing:2px; text-transform:uppercase; }

  /* MOBILE match row compact */
  @media(max-width:600px) {
    .match-row { grid-template-columns:40px 60px 1fr 30px 1fr auto; }
    .group-badge { display:none; }
  }

  .empty-state { text-align:center; padding:3rem; color:var(--text-muted); font-size:0.9rem; }
  .divider { height:1px; background:var(--border); margin:1rem 0; }
  .chip { display:inline-block; background:var(--dark3); border:1px solid var(--border); border-radius:4px; padding:2px 8px; font-size:0.75rem; color:var(--text-muted); }
`;

// ── MAIN APP ──────────────────────────────────────────────────────────────────
export default function App() {
  const [page, setPage] = useState("scorebord");
  const [teams, setTeams] = useState(INITIAL_TEAMS);
  const [activeDay, setActiveDay] = useState("dag1");
  const [activeGroup, setActiveGroup] = useState("A");
  const [editMode, setEditMode] = useState(false);

  // Build matches from teams
  const [matches, setMatches] = useState(() => ({
    dag1: buildDay("A","B", teams.A, teams.B, 11, 0),
    dag2: buildDay("C","D", teams.C, teams.D, 10, 0),
  }));

  // Rebuild matches when teams change
  useEffect(() => {
    setMatches({
      dag1: buildDay("A","B", teams.A, teams.B, 11, 0),
      dag2: buildDay("C","D", teams.C, teams.D, 10, 0),
    });
  }, [teams]);

  // Knockout state
  const [ko, setKo] = useState({
    kf: [
      { id:"kf1", label:"KF 1", time:"16:15", p1:"#1 Groep A", p2:"#2 Groep B", g1:"", g2:"" },
      { id:"kf2", label:"KF 2", time:"16:33", p1:"#1 Groep B", p2:"#2 Groep A", g1:"", g2:"" },
      { id:"kf3", label:"KF 3", time:"16:51", p1:"#1 Groep C", p2:"#2 Groep D", g1:"", g2:"" },
      { id:"kf4", label:"KF 4", time:"17:09", p1:"#1 Groep D", p2:"#2 Groep C", g1:"", g2:"" },
    ],
    hf: [
      { id:"hf1", label:"HF 1", time:"17:27", p1:"Winnaar KF 1", p2:"Winnaar KF 3", g1:"", g2:"" },
      { id:"hf2", label:"HF 2", time:"17:45", p1:"Winnaar KF 2", p2:"Winnaar KF 4", g1:"", g2:"" },
    ],
    troost: { id:"troost", label:"🥉 3e Plaats", time:"18:03", p1:"Verliezer HF 1", p2:"Verliezer HF 2", g1:"", g2:"" },
    finale: { id:"finale", label:"🏆 FINALE", time:"18:21", p1:"Winnaar HF 1", p2:"Winnaar HF 2", g1:"", g2:"" },
  });

  // Auto-fill KF teams from standings
  const standingsA = calcStandings(teams.A, matches.dag1, "A");
  const standingsB = calcStandings(teams.B, matches.dag1, "B");
  const standingsC = calcStandings(teams.C, matches.dag2, "C");
  const standingsD = calcStandings(teams.D, matches.dag2, "D");

  const top = (standings, n) => standings[n-1]?.name || `#${n}`;

  const koDisplay = {
    kf: ko.kf.map((m, i) => {
      const teams_map = [
        [top(standingsA,1), top(standingsB,2)],
        [top(standingsB,1), top(standingsA,2)],
        [top(standingsC,1), top(standingsD,2)],
        [top(standingsD,1), top(standingsC,2)],
      ];
      return { ...m, p1: teams_map[i][0], p2: teams_map[i][1] };
    }),
    hf: ko.hf.map((m, i) => {
      const getWinner = (match) => {
        if (match.g1 === "" || match.g2 === "") return null;
        const g1 = parseInt(match.g1), g2 = parseInt(match.g2);
        if (g1 > g2) return match.p1; if (g2 > g1) return match.p2; return "⚽ Strafschoppen";
      };
      const pairs = [[ko.kf[0], ko.kf[2]], [ko.kf[1], ko.kf[3]]];
      return { ...m,
        p1: getWinner({ ...ko.kf[pairs[i][0].id === "kf1" ? 0 : 1], p1: koDisplay?.kf?.[pairs[i][0] === ko.kf[0] ? 0 : 1]?.p1 }) || `Winnaar KF ${i===0?"1":"2"}`,
        p2: getWinner(ko.kf[i===0 ? 2 : 3]) || `Winnaar KF ${i===0?"3":"4"}`,
      };
    }),
    troost: ko.troost,
    finale: ko.finale,
  };

  function getKoWinner(match, displayMatch) {
    if (match.g1 === "" || match.g2 === "") return null;
    const g1 = parseInt(match.g1), g2 = parseInt(match.g2);
    if (isNaN(g1) || isNaN(g2)) return null;
    const p1 = displayMatch?.p1 || match.p1;
    const p2 = displayMatch?.p2 || match.p2;
    if (g1 > g2) return p1; if (g2 > g1) return p2; return "⚽ Strafschoppen";
  }

  function updateScore(day, matchId, field, val) {
    setMatches(prev => ({
      ...prev,
      [day]: prev[day].map(m => m.id === matchId ? { ...m, [field]: val } : m)
    }));
  }

  function updateKoScore(round, id, field, val) {
    setKo(prev => {
      if (round === "troost" || round === "finale") return { ...prev, [round]: { ...prev[round], [field]: val } };
      return { ...prev, [round]: prev[round].map(m => m.id === id ? { ...m, [field]: val } : m) };
    });
  }

  function updateTeam(group, idx, val) {
    setTeams(prev => {
      const arr = [...prev[group]]; arr[idx] = val;
      return { ...prev, [group]: arr };
    });
  }

  // Next match (first match with no score)
  const allMatches = [...(matches.dag1 || []), ...(matches.dag2 || [])];
  const nextMatch = allMatches.find(m => !m.bye && m.g1 === "" && m.g2 === "");

  return (
    <>
      <style>{css}</style>
      <div className="app">
        <header className="header">
          <div className="header-inner">
            <div className="logo">
              <div>
                <div className="logo-text">⚽ SHOOT</div>
                <div className="logo-sub">Tornooi 2025</div>
              </div>
            </div>
            <nav className="nav">
              {[
                ["scorebord","📺 Scorebord"],
                ["dag1","📅 Dag 1"],
                ["dag2","📅 Dag 2"],
                ["knockout","🏆 Knock-out"],
                ["ploegen","👥 Ploegen"],
              ].map(([id, label]) => (
                <button key={id} className={`nav-btn ${page===id?"active":""}`} onClick={() => setPage(id)}>{label}</button>
              ))}
            </nav>
          </div>
        </header>

        <div className="content">
          {page === "scorebord" && <Scorebord standingsA={standingsA} standingsB={standingsB} standingsC={standingsC} standingsD={standingsD} nextMatch={nextMatch} ko={ko} koDisplay={koDisplay} getKoWinner={getKoWinner} />}
          {page === "dag1" && <DagSchema day="dag1" matches={matches.dag1} teams={teams} updateScore={updateScore} activeGroup={activeGroup} setActiveGroup={setActiveGroup} standingsA={standingsA} standingsB={standingsB} />}
          {page === "dag2" && <DagSchema day="dag2" matches={matches.dag2} teams={teams} updateScore={updateScore} activeGroup={activeGroup} setActiveGroup={setActiveGroup} standingsC={standingsC} standingsD={standingsD} />}
          {page === "knockout" && <Knockout ko={ko} koDisplay={koDisplay} getKoWinner={getKoWinner} updateKoScore={updateKoScore} />}
          {page === "ploegen" && <PloegenEditor teams={teams} updateTeam={updateTeam} />}
        </div>
      </div>
    </>
  );
}

// ── SCOREBORD ─────────────────────────────────────────────────────────────────
function Scorebord({ standingsA, standingsB, standingsC, standingsD, nextMatch, ko, koDisplay, getKoWinner }) {
  const finaleWinner = getKoWinner(ko.finale, koDisplay.finale);

  return (
    <div>
      <div style={{display:"flex",alignItems:"center",gap:"12px",marginBottom:"1.2rem"}}>
        <div className="section-title" style={{marginBottom:0}}>⚽ LIVE SCOREBORD</div>
        <span className="live-badge"><span className="live-dot"/>LIVE</span>
      </div>

      {finaleWinner && finaleWinner !== "⚽ Strafschoppen" && (
        <div className="podium">
          <div className="podium-winner">
            <div className="podium-trophy">🏆</div>
            <div className="podium-label">SHOOT KAMPIOEN</div>
            <div className="podium-name">{finaleWinner}</div>
          </div>
        </div>
      )}

      {nextMatch && (
        <div className="next-match-banner">
          <span className="next-label">🔴 Volgende match</span>
          <span className="next-match-info">
            <span style={{color:"var(--orange)"}}>{nextMatch.t1}</span>
            <span style={{color:"var(--text-muted)",margin:"0 6px"}}>vs</span>
            <span style={{color:"var(--orange)"}}>{nextMatch.t2}</span>
          </span>
          <span style={{fontSize:"0.75rem",color:"var(--text-muted)"}}>Groep {nextMatch.group}</span>
          <span className="next-time">{nextMatch.time}</span>
        </div>
      )}

      <div className="scoreboard">
        {[
          ["A", standingsA], ["B", standingsB],
          ["C", standingsC], ["D", standingsD],
        ].map(([g, standings]) => (
          <GroupScoreboard key={g} group={g} standings={standings} />
        ))}
      </div>

      {/* KO summary */}
      <div style={{marginTop:"1.5rem"}}>
        <div className="section-title" style={{fontSize:"1.2rem"}}>🏆 KNOCK-OUT STATUS</div>
        <div className="grid-2">
          {[...ko.kf, ...ko.hf, ko.troost, ko.finale].map((m, i) => {
            const dm = i < 4 ? koDisplay.kf[i] : i < 6 ? koDisplay.hf[i-4] : i===6 ? ko.troost : ko.finale;
            const winner = getKoWinner(m, dm);
            return (
              <div key={m.id} className="ko-match">
                <div className="ko-match-header">
                  <span className="ko-match-label">{m.label}</span>
                  <span className="ko-match-time">{m.time}</span>
                </div>
                <div className="ko-match-body">
                  <div className={`ko-team ${winner === dm?.p1 ? "winner" : ""}`}>{dm?.p1 || m.p1}</div>
                  <div style={{fontFamily:"'Bebas Neue'",fontSize:"1rem",color:"var(--text-muted)"}}>
                    {m.g1 !== "" && m.g2 !== "" ? `${m.g1} – ${m.g2}` : "vs"}
                  </div>
                  <div className={`ko-team ${winner === dm?.p2 ? "winner" : ""}`} style={{textAlign:"right"}}>{dm?.p2 || m.p2}</div>
                </div>
                {winner && <div style={{padding:"4px 12px 8px",textAlign:"center"}}><span className="ko-winner-label">✅ {winner}</span></div>}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function GroupScoreboard({ group, standings }) {
  const { accent, light, bg } = GROUP_COLORS[group];
  return (
    <div className="sb-group">
      <div className="sb-group-header" style={{background:bg, color:light}}>
        Groep {group}
      </div>
      {standings.map((s, i) => (
        <div key={s.name} className="sb-row">
          <div className="sb-pos" style={{color: i===0?"#FFD700":i===1?"#C0C0C0":i===2?"#CD7F32":"var(--text-muted)"}}>
            {i===0?"🥇":i===1?"🥈":i===2?"🥉":i+1}
          </div>
          <div className="sb-name">{s.name}</div>
          {i < 2 && <span className="ko-badge ko-through">KO</span>}
          <div className="sb-ds" style={{color:s.ds>0?"#2ecc71":s.ds<0?"#e74c3c":"var(--text-muted)"}}>
            {s.ds > 0 ? `+${s.ds}` : s.ds}
          </div>
          <div className="sb-pts">{s.pts}</div>
        </div>
      ))}
    </div>
  );
}

// ── DAG SCHEMA ────────────────────────────────────────────────────────────────
function DagSchema({ day, matches, teams, updateScore, activeGroup, setActiveGroup, standingsA, standingsB, standingsC, standingsD }) {
  const groups = day === "dag1" ? ["A","B"] : ["C","D"];
  const standingsMap = { A:standingsA, B:standingsB, C:standingsC, D:standingsD };
  const [view, setView] = useState("schema");

  return (
    <div>
      <div className="section-title">
        {day === "dag1" ? "📅 DAG 1 — ZATERDAG" : "📅 DAG 2 — ZONDAG"}
        <span style={{fontSize:"0.8rem",fontFamily:"'Barlow Condensed'",color:"var(--text-muted)",marginLeft:"auto"}}>
          {day === "dag1" ? "Start 11:00" : "Start 10:00"}
        </span>
      </div>

      <div className="tabs">
        <button className={`tab ${view==="schema"?"active":""}`} onClick={()=>setView("schema")}>📋 Schema</button>
        <button className={`tab ${view==="klass"?"active":""}`} onClick={()=>setView("klass")}>📊 Klassement</button>
      </div>

      {view === "schema" && (
        <div className="card">
          <div className="card-header">
            <span className="card-title">Wedstrijden</span>
            <span className="chip">{matches.filter(m=>m.g1!==""&&m.g2!=="").length}/{matches.filter(m=>!m.bye).length} gespeeld</span>
          </div>
          {matches.map((m) => <MatchRow key={m.id} match={m} onScore={(f,v)=>updateScore(day,m.id,f,v)} />)}
        </div>
      )}

      {view === "klass" && (
        <div className="grid-2">
          {groups.map(g => (
            <div key={g} className="card">
              <div className="card-header" style={{background:GROUP_COLORS[g].bg}}>
                <span className="card-title" style={{color:GROUP_COLORS[g].light}}>Groep {g}</span>
                <span style={{fontSize:"0.75rem",color:GROUP_COLORS[g].text,opacity:0.7}}>Top 2 → Knock-out</span>
              </div>
              <StandingsTable standings={standingsMap[g]} group={g} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function MatchRow({ match, onScore }) {
  const { accent, light, bg } = GROUP_COLORS[match.group];
  const done = match.g1 !== "" && match.g2 !== "";
  const g1 = parseInt(match.g1), g2 = parseInt(match.g2);

  return (
    <div className="match-row">
      <div className="match-num">#{match.matchNum}</div>
      <div className="match-time">{match.time}</div>
      <div className="group-badge" style={{background:bg, color:light}}>Groep {match.group}</div>
      <div className={`team-name ${match.bye?"bye":""} ${done&&g1>g2?"":""}`} style={{textAlign:"right", fontWeight: done&&g1>g2?700:500, color: done&&g1>g2?"#fff":"inherit"}}>
        {match.t1 || "⚠️ BYE"}
      </div>
      <div className="vs-sep">–</div>
      <div className={`team-name ${match.bye?"bye":""}`} style={{fontWeight: done&&g2>g1?700:500, color: done&&g2>g1?"#fff":"inherit"}}>
        {match.t2 || "⚠️ BYE"}
      </div>
      {match.bye ? (
        <div style={{minWidth:"80px",textAlign:"center",fontSize:"0.75rem",color:"var(--text-muted)"}}>BYE</div>
      ) : (
        <div className="score-inputs">
          <input className="score-input" type="number" min="0" max="99"
            value={match.g1} onChange={e=>onScore("g1",e.target.value)}
            placeholder="–" />
          <span className="score-sep">:</span>
          <input className="score-input" type="number" min="0" max="99"
            value={match.g2} onChange={e=>onScore("g2",e.target.value)}
            placeholder="–" />
        </div>
      )}
    </div>
  );
}

function StandingsTable({ standings, group }) {
  return (
    <table className="standings-table">
      <thead>
        <tr>
          <th>Ploeg</th>
          <th>W</th><th>G</th><th>V</th>
          <th>GV</th><th>GT</th><th>DS</th>
          <th>Pts</th><th></th>
        </tr>
      </thead>
      <tbody>
        {standings.map((s, i) => (
          <tr key={s.name}>
            <td>
              <span className={`rank-num rank-${i+1}`}>{i+1}</span>
              {s.name}
            </td>
            <td>{s.w}</td><td>{s.d}</td><td>{s.l}</td>
            <td>{s.gf}</td><td>{s.ga}</td>
            <td style={{color:s.ds>0?"#2ecc71":s.ds<0?"#e74c3c":"var(--text-muted)"}}>
              {s.ds>0?`+${s.ds}`:s.ds}
            </td>
            <td><span className="pts-badge">{s.pts}</span></td>
            <td><span className={`ko-badge ${i<2?"ko-through":"ko-out"}`}>{i<2?"✅ KO":"❌"}</span></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

// ── KNOCKOUT ──────────────────────────────────────────────────────────────────
function Knockout({ ko, koDisplay, getKoWinner, updateKoScore }) {
  function KoMatchCard({ match, displayMatch, round, roundKey }) {
    const winner = getKoWinner(match, displayMatch || match);
    const isFinale = match.id === "finale";

    return (
      <div className="ko-match" style={isFinale ? {border:"2px solid var(--orange)"} : {}}>
        <div className="ko-match-header" style={isFinale ? {background:"rgba(244,166,35,0.15)"} : {}}>
          <span className="ko-match-label">{match.label}</span>
          <span className="ko-match-time">{match.time}</span>
        </div>
        <div className="ko-match-body">
          <div className={`ko-team ${winner&&winner===(displayMatch||match).p1?"winner":!(displayMatch||match).p1.startsWith("#")&&!(displayMatch||match).p1.startsWith("W")&&!(displayMatch||match).p1.startsWith("V")?"":"placeholder"}`}>
            {(displayMatch||match).p1}
          </div>
          <div className="ko-score-wrap">
            <input className="ko-score-input" type="number" min="0" max="99"
              value={match.g1} onChange={e=>updateKoScore(roundKey,match.id,"g1",e.target.value)} placeholder="–" />
            <span className="ko-score-sep">:</span>
            <input className="ko-score-input" type="number" min="0" max="99"
              value={match.g2} onChange={e=>updateKoScore(roundKey,match.id,"g2",e.target.value)} placeholder="–" />
          </div>
          <div className={`ko-team ${winner&&winner===(displayMatch||match).p2?"winner":""}`} style={{textAlign:"right"}}>
            {(displayMatch||match).p2}
          </div>
        </div>
        {winner && (
          <div style={{padding:"4px 12px 8px",textAlign:"center"}}>
            <span className="ko-winner-label">✅ Winnaar: {winner}</span>
          </div>
        )}
      </div>
    );
  }

  return (
    <div>
      <div className="section-title">🏆 KNOCK-OUTFASE — ZONDAG</div>

      <div style={{background:"rgba(244,166,35,0.06)",border:"1px solid rgba(244,166,35,0.15)",borderRadius:"8px",padding:"10px 14px",marginBottom:"1.2rem",fontSize:"0.85rem",color:"var(--text-muted)"}}>
        📌 Teams worden automatisch ingevuld vanuit het klassement. Vul de scores in → winnaar verschijnt automatisch.
      </div>

      <div className="bracket-section">
        <div className="bracket-title">⚔️ Kwartfinales</div>
        <div className="grid-2">
          {ko.kf.map((m,i) => <KoMatchCard key={m.id} match={m} displayMatch={koDisplay.kf[i]} round="kf" roundKey="kf" />)}
        </div>
      </div>

      <div className="bracket-section">
        <div className="bracket-title">🥊 Halve Finales</div>
        <div className="grid-2">
          {ko.hf.map((m,i) => {
            const w = (kfMatch, dm) => {
              if (kfMatch.g1===""||kfMatch.g2==="") return null;
              const g1=parseInt(kfMatch.g1),g2=parseInt(kfMatch.g2);
              if(g1>g2) return dm?.p1||kfMatch.p1; if(g2>g1) return dm?.p2||kfMatch.p2; return "⚽ Strafschoppen";
            };
            const dm = {
              ...m,
              p1: w(ko.kf[i===0?0:1], koDisplay.kf[i===0?0:1]) || `Winnaar KF ${i===0?1:2}`,
              p2: w(ko.kf[i===0?2:3], koDisplay.kf[i===0?2:3]) || `Winnaar KF ${i===0?3:4}`,
            };
            return <KoMatchCard key={m.id} match={m} displayMatch={dm} round="hf" roundKey="hf" />;
          })}
        </div>
      </div>

      <div className="bracket-section">
        <div className="bracket-title">🥉 Troostfinale & 🏆 Finale</div>
        <div className="grid-2">
          {(() => {
            const wHF = (hfMatch, i) => {
              if (hfMatch.g1===""||hfMatch.g2==="") return null;
              const g1=parseInt(hfMatch.g1),g2=parseInt(hfMatch.g2);
              const wKF = (kfMatch, dm) => {
                if(kfMatch.g1===""||kfMatch.g2==="") return null;
                const k1=parseInt(kfMatch.g1),k2=parseInt(kfMatch.g2);
                if(k1>k2) return dm?.p1||kfMatch.p1; if(k2>k1) return dm?.p2||kfMatch.p2; return "⚽";
              };
              const p1 = wKF(ko.kf[i===0?0:1], koDisplay.kf[i===0?0:1]) || `Winnaar KF ${i===0?1:2}`;
              const p2 = wKF(ko.kf[i===0?2:3], koDisplay.kf[i===0?2:3]) || `Winnaar KF ${i===0?3:4}`;
              if(g1>g2) return {w:p1,l:p2}; if(g2>g1) return {w:p2,l:p1}; return {w:"⚽",l:"⚽"};
            };
            const r1 = wHF(ko.hf[0],0), r2 = wHF(ko.hf[1],1);
            const troostDm = { ...ko.troost, p1: r1?.l||"Verliezer HF 1", p2: r2?.l||"Verliezer HF 2" };
            const finaleDm = { ...ko.finale, p1: r1?.w||"Winnaar HF 1", p2: r2?.w||"Winnaar HF 2" };
            return [
              <KoMatchCard key="troost" match={ko.troost} displayMatch={troostDm} round="troost" roundKey="troost" />,
              <KoMatchCard key="finale" match={ko.finale} displayMatch={finaleDm} round="finale" roundKey="finale" />,
            ];
          })()}
        </div>
      </div>
    </div>
  );
}

// ── PLOEGEN EDITOR ────────────────────────────────────────────────────────────
function PloegenEditor({ teams, updateTeam }) {
  return (
    <div>
      <div className="section-title">👥 PLOEGEN BEHEREN</div>
      <div style={{background:"rgba(244,166,35,0.06)",border:"1px solid rgba(244,166,35,0.15)",borderRadius:"8px",padding:"10px 14px",marginBottom:"1.2rem",fontSize:"0.85rem",color:"var(--text-muted)"}}>
        ✏️ Pas een ploegnaam aan of maak hem leeg als een ploeg niet komt. Het schema en klassement passen zich <strong style={{color:"var(--text)"}}>automatisch</strong> aan.
      </div>
      <div className="grid-2">
        {["A","B","C","D"].map(g => {
          const { accent, light, bg } = GROUP_COLORS[g];
          return (
            <div key={g} className="card">
              <div className="card-header" style={{background:bg}}>
                <span className="card-title" style={{color:light}}>Groep {g}</span>
                <span style={{fontSize:"0.75rem",color:light,opacity:0.7}}>
                  {g==="A"||g==="B"?"Zaterdag 11:00":"Zondag 10:00"}
                </span>
              </div>
              <div className="team-editor">
                {teams[g].map((t, i) => (
                  <div key={i} className="team-input-row">
                    <div className="slot-num" style={{color:accent}}>{i+1}</div>
                    <input
                      className={`team-input ${!t?"empty":""}`}
                      value={t}
                      onChange={e => updateTeam(g, i, e.target.value)}
                      placeholder={`Ploeg ${i+1} (leeg = BYE)`}
                    />
                    {!t && <span className="bye-label">BYE</span>}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
