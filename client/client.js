window.__ModuleLoader__.load({
  id: "dsh-find-skill-market",
  factory(require) {
    const React = require("react");
    const h = React.createElement;
    const { useState, useEffect, useMemo, useRef, useCallback } = React;

    const NS = "dsh-find-skill-market";
    const API = "/dsh-find-skill-market/api";
    const QUICK = ["pdf", "react", "frontend design", "testing", "security", "docs"];

    const zh = {
      nav: "技能市场",
      title: "技能市场",
      subtitle: "发现并一键安装 skills.sh 生态里的 Agent 技能",
      heroBadge: "skills.sh 生态",
      tabDiscover: "发现技能",
      tabInstalled: "已安装",
      searchPlaceholder: "搜索技能，例如 pdf、react、代码审查…",
      search: "搜索",
      searching: "搜索中…",
      tryThese: "试试",
      searchResults: "搜索结果",
      resultCount: "个匹配技能",
      installs: "次安装",
      install: "安装到全局",
      installing: "安装中…",
      installed: "已安装",
      remove: "移除",
      removing: "移除中…",
      installedDate: "安装于",
      localSource: "本机全局技能",
      noResults: "没有找到匹配的技能",
      noResultsHint: "换个关键词，或试试上面的快捷搜索。",
      searchFailed: "搜索失败",
      retry: "重试",
      installedEmpty: "还没有安装任何全局技能",
      installedEmptyHint: "切换到「发现技能」搜索并一键安装，安装后所有会话都能使用。",
      installOk: "已安装到全局",
      removeOk: "已移除",
      installFailed: "安装失败",
      removeFailed: "移除失败",
      footer: "技能数据来自 skills.sh 开源生态 · 安装到本机全局技能目录，所有会话可用",
      loadingInstalled: "正在读取已安装技能…",
      trendWeek: "本周",
      trendMonth: "本月",
      trendingTitleWeek: "近一周下载最多",
      trendingTitleMonth: "近一月下载最多",
      leaderboardTitle: "技能排行榜",
      leaderboardHint: "按 skills.sh 全站累计安装量排名",
      weekInstalls: "次安装 / 近7天",
      monthInstalls: "次安装 / 近30天",
      backToDiscover: "返回发现",
      discoverLoading: "正在加载技能排行榜…",
      discoverFailed: "排行榜加载失败",
      more: "查看更多",
      prevPage: "上一页",
      nextPage: "下一页",
      backCompact: "返回",
      pagination: "分页",
    };

    const en = {
      nav: "Skills Market",
      title: "Skills Marketplace",
      subtitle: "Discover and one-click install Agent Skills from the skills.sh ecosystem",
      heroBadge: "skills.sh ecosystem",
      tabDiscover: "Discover",
      tabInstalled: "Installed",
      searchPlaceholder: "Search skills, e.g. pdf, react, code review…",
      search: "Search",
      searching: "Searching…",
      tryThese: "Try",
      searchResults: "Search results",
      resultCount: "matching skills",
      installs: "installs",
      install: "Install globally",
      installing: "Installing…",
      installed: "Installed",
      remove: "Remove",
      removing: "Removing…",
      installedDate: "Installed",
      localSource: "Local global skill",
      noResults: "No matching skills found",
      noResultsHint: "Try another keyword or one of the quick searches above.",
      searchFailed: "Search failed",
      retry: "Retry",
      installedEmpty: "No global skills installed yet",
      installedEmptyHint: "Switch to Discover to search and install skills; installed skills are available in every session.",
      installOk: "Installed globally",
      removeOk: "Removed",
      installFailed: "Install failed",
      removeFailed: "Remove failed",
      footer: "Skill data from the open skills.sh ecosystem · Installed into the local global skill directory for every session",
      loadingInstalled: "Loading installed skills…",
      trendWeek: "This week",
      trendMonth: "This month",
      trendingTitleWeek: "Most installed this week",
      trendingTitleMonth: "Most installed this month",
      leaderboardTitle: "Skills leaderboard",
      leaderboardHint: "Ranked by all-time installs on skills.sh",
      weekInstalls: "installs (last 7d)",
      monthInstalls: "installs (last 30d)",
      backToDiscover: "Back to discover",
      discoverLoading: "Loading the skills leaderboard…",
      discoverFailed: "Failed to load the leaderboard",
      more: "Show more",
      prevPage: "Previous",
      nextPage: "Next",
      backCompact: "Back",
      pagination: "Pagination",
    };

    const PALETTES = [
      "linear-gradient(135deg,#4F6EF7,#7A5AF8)",
      "linear-gradient(135deg,#0EA5E9,#2563EB)",
      "linear-gradient(135deg,#F97316,#EC4899)",
      "linear-gradient(135deg,#10B981,#0D9488)",
      "linear-gradient(135deg,#8B5CF6,#D946EF)",
      "linear-gradient(135deg,#F59E0B,#EF4444)",
      "linear-gradient(135deg,#06B6D4,#6366F1)",
      "linear-gradient(135deg,#EC4899,#8B5CF6)",
    ];

    function hashText(text) {
      let value = 0;
      for (let i = 0; i < text.length; i++) value = (value * 31 + text.charCodeAt(i)) >>> 0;
      return value;
    }

    function initials(name) {
      const parts = String(name || "?").split(/[-_\s.]+/).filter(Boolean);
      if (parts.length === 0) return "?";
      if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }

    function formatCount(value) {
      const n = Number(value) || 0;
      if (n >= 1000000) return (n / 1000000).toFixed(n >= 10000000 ? 0 : 1).replace(/\.0$/, "") + "M";
      if (n >= 1000) return (n / 1000).toFixed(n >= 100000 ? 0 : 1).replace(/\.0$/, "") + "k";
      return String(n);
    }

    function formatDate(ts) {
      if (!ts) return "";
      try {
        return new Date(ts).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
      } catch {
        return new Date(ts).toLocaleDateString();
      }
    }

    function SkillsMark({ size = 16, style }) {
      return h("svg", { width: size, height: size, viewBox: "0 0 16 16", fill: "none", "aria-hidden": true, style },
        h("path", { d: "M8 1.1L9.62 6.38L14.9 8L9.62 9.62L8 14.9L6.38 9.62L1.1 8L6.38 6.38L8 1.1Z", fill: "currentColor" }),
        h("circle", { cx: 12.9, cy: 3.1, r: 1.25, fill: "currentColor", fillOpacity: 0.82 }),
        h("circle", { cx: 3.4, cy: 12.5, r: 0.9, fill: "currentColor", fillOpacity: 0.62 })
      );
    }

    function SearchIcon() {
      return h("svg", { width: 17, height: 17, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true },
        h("circle", { cx: 11, cy: 11, r: 7 }),
        h("path", { d: "M20 20l-3.6-3.6" })
      );
    }

    function DownloadIcon() {
      return h("svg", { width: 13, height: 13, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2.1, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true },
        h("path", { d: "M12 4v11" }),
        h("path", { d: "M7.5 10.5L12 15l4.5-4.5" }),
        h("path", { d: "M5 19h14" })
      );
    }

    function CheckIcon() {
      return h("svg", { width: 13, height: 13, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2.4, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true },
        h("path", { d: "M5 12.5l4.5 4.5L19 7.5" })
      );
    }

    function TrashIcon() {
      return h("svg", { width: 13, height: 13, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true },
        h("path", { d: "M4 7h16" }),
        h("path", { d: "M9 7V4.5h6V7" }),
        h("path", { d: "M6.5 7l1 12.5h9l1-12.5" }),
        h("path", { d: "M10 11v5M14 11v5" })
      );
    }

    function ClockIcon() {
      return h("svg", { width: 13, height: 13, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true },
        h("circle", { cx: 12, cy: 12, r: 8.5 }),
        h("path", { d: "M12 7.5V12l3 2" })
      );
    }

    function Spinner() {
      return h("span", { className: "dsfs-spin", "aria-hidden": true });
    }

    const CSS = `
.dsfs-root{box-sizing:border-box;height:100%;min-height:0;overflow-y:auto;color:var(--dsw-alias-label-primary,#1f2328);background:var(--dsw-alias-bg-base,#fff);font-family:inherit;-webkit-font-smoothing:antialiased;scrollbar-width:thin}
.dsfs-root.main{padding:calc(28px + var(--dsh-frame-top-clearance,0px)) 0 48px}
.dsfs-root.tab{padding:20px 0 48px}
.dsfs-wrap{max-width:1120px;margin:0 auto;padding:0 32px;box-sizing:border-box}
.dsfs-hero{display:flex;align-items:center;gap:16px;margin-bottom:22px}
.dsfs-logo{width:56px;height:56px;border-radius:16px;background:linear-gradient(135deg,#4F6EF7 0%,#7A5AF8 55%,#C04BF0 100%);display:flex;align-items:center;justify-content:center;color:#fff;box-shadow:0 8px 22px rgba(79,110,247,.32);flex-shrink:0}
.dsfs-title{margin:0;font-size:26px;line-height:1.2;font-weight:700;letter-spacing:-.02em;color:var(--dsw-alias-label-primary,#1f2328)}
.dsfs-sub{margin:5px 0 0;font-size:13.5px;line-height:1.45;color:var(--dsw-alias-label-secondary,#6b7280)}
.dsfs-heroMeta{margin-left:auto;display:flex;gap:8px;align-items:center;flex-wrap:wrap;justify-content:flex-end}
.dsfs-pill{display:inline-flex;align-items:center;gap:6px;padding:5px 10px;border-radius:999px;font-size:12px;font-weight:550;color:var(--dsw-alias-label-secondary,#6b7280);background:var(--dsw-alias-bg-layer-2,var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.1)));border:.5px solid var(--dsw-alias-border-l2,rgba(0,0,0,.08));white-space:nowrap}
.dsfs-pill.accent{color:var(--dsw-alias-brand-primary,#4f6ef7);background:transparent;border-color:rgba(79,110,247,.28)}
.dsfs-tabs{display:inline-flex;padding:3px;gap:2px;border-radius:12px;background:var(--dsw-alias-bg-layer-2,var(--dsw-alias-interactive-bg-hover,#f3f4f6));border:.5px solid var(--dsw-alias-border-l2,rgba(0,0,0,.08));margin-bottom:18px}
.dsfs-tab{appearance:none;border:0;background:transparent;color:var(--dsw-alias-label-secondary,#6b7280);font:inherit;font-size:13.5px;font-weight:500;padding:7px 14px;border-radius:9px;cursor:pointer;display:inline-flex;align-items:center;gap:7px;transition:background .15s,color .15s,box-shadow .15s}
.dsfs-tab:hover{color:var(--dsw-alias-label-primary,#1f2328)}
.dsfs-tab.active{background:var(--dsw-alias-settings-card-fill,var(--dsw-alias-bg-layer-1,#fff));color:var(--dsw-alias-label-primary,#1f2328);box-shadow:0 1px 3px rgba(0,0,0,.12)}
.dsfs-count{font-size:11.5px;min-width:18px;padding:1px 6px;border-radius:999px;background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.14));color:var(--dsw-alias-label-secondary,#6b7280);text-align:center;box-sizing:border-box}
.dsfs-searchRow{display:flex;gap:10px;align-items:stretch}
.dsfs-searchBox{flex:1;display:flex;align-items:center;gap:10px;min-width:0;background:var(--dsw-alias-settings-card-fill,var(--dsw-alias-bg-layer-1,#fff));border:.5px solid var(--dsw-alias-settings-card-stroke,var(--dsw-alias-border-l3,rgba(0,0,0,.14)));border-radius:14px;padding:0 14px;transition:border-color .15s,box-shadow .15s}
.dsfs-searchBox:focus-within{border-color:var(--dsw-alias-brand-primary,#4f6ef7);box-shadow:0 0 0 3px rgba(79,110,247,.15)}
.dsfs-searchIcon{color:var(--dsw-alias-label-tertiary,#9ca3af);display:flex;flex-shrink:0}
.dsfs-input{flex:1;min-width:0;border:0;outline:0;background:transparent;color:var(--dsw-alias-label-primary,#1f2328);font:inherit;font-size:14.5px;padding:12px 0}
.dsfs-input::placeholder{color:var(--dsw-alias-label-tertiary,#9ca3af);opacity:.9}
.dsfs-btn{appearance:none;border:0;cursor:pointer;font:inherit;font-weight:600;font-size:13.5px;border-radius:12px;padding:0 18px;display:inline-flex;align-items:center;justify-content:center;gap:7px;white-space:nowrap;transition:transform .12s,opacity .15s,background .15s,color .15s}
.dsfs-btn:active:not(:disabled){transform:scale(.98)}
.dsfs-btn:disabled{opacity:.58;cursor:default}
.dsfs-btn.primary{background:var(--dsw-alias-button-primary-fill,#111827);color:var(--dsw-alias-label-primary-foreground,#fff)}
.dsfs-btn.primary:hover:not(:disabled){opacity:.86}
.dsfs-btn.small{padding:7px 13px;font-size:12.5px;border-radius:10px;font-weight:600}
.dsfs-btn.ghost{background:transparent;color:var(--dsw-alias-label-secondary,#6b7280);border:.5px solid var(--dsw-alias-border-l3,rgba(0,0,0,.14))}
.dsfs-btn.ghost:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.1));color:var(--dsw-alias-label-primary,#1f2328)}
.dsfs-btn.danger{background:transparent;color:var(--dsw-alias-state-error-primary,#dc2626);border:.5px solid currentColor}
.dsfs-btn.danger:hover:not(:disabled){background:rgba(220,38,38,.08)}
.dsfs-btn.soft{background:var(--dsw-alias-state-success-tertiary,rgba(16,185,129,.12));color:var(--dsw-alias-state-success-primary,#059669);cursor:default;opacity:1}
.dsfs-chips{display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin-top:12px}
.dsfs-chipsLabel{font-size:12.5px;color:var(--dsw-alias-label-tertiary,#9ca3af);margin-right:2px}
.dsfs-chip{appearance:none;border:.5px solid var(--dsw-alias-border-l2,rgba(0,0,0,.1));background:var(--dsw-alias-bg-layer-2,var(--dsw-alias-bg-layer-1,#f6f7f9));color:var(--dsw-alias-label-secondary,#4b5563);font:inherit;font-size:12.5px;padding:4px 11px;border-radius:999px;cursor:pointer;transition:border-color .15s,color .15s,background .15s}
.dsfs-chip:hover{border-color:var(--dsw-alias-brand-primary,#4f6ef7);color:var(--dsw-alias-label-primary,#1f2328);background:rgba(79,110,247,.08)}
.dsfs-sectionHead{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:22px 0 12px}
.dsfs-sectionTitle{font-size:13px;font-weight:600;letter-spacing:.02em;color:var(--dsw-alias-label-secondary,#6b7280);display:flex;align-items:center;gap:8px;min-width:0}
.dsfs-sectionTitle span.dsfs-query{color:var(--dsw-alias-label-primary,#1f2328);font-weight:650;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsfs-sectionMeta{font-size:12.5px;color:var(--dsw-alias-label-tertiary,#9ca3af);white-space:nowrap}
.dsfs-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:14px}
.dsfs-card{position:relative;display:flex;flex-direction:column;gap:12px;padding:16px;border-radius:var(--dsw-radius-lg,16px);background:var(--dsw-alias-settings-card-fill,var(--dsw-alias-bg-layer-1,#fff));border:.5px solid var(--dsw-alias-settings-card-stroke,var(--dsw-alias-border-l4,rgba(0,0,0,.14)));transition:box-shadow .18s,transform .18s,border-color .18s;min-width:0;box-sizing:border-box}
.dsfs-card:hover{box-shadow:var(--dsw-shadow-lv1,0 8px 24px rgba(15,23,42,.08));transform:translateY(-1px);border-color:var(--dsw-alias-border-l3,rgba(0,0,0,.2))}
.dsfs-cardTop{display:flex;gap:12px;align-items:flex-start;min-width:0}
.dsfs-tile{width:42px;height:42px;border-radius:12px;flex-shrink:0;display:flex;align-items:center;justify-content:center;color:#fff;font-weight:700;font-size:13px;letter-spacing:.02em;box-shadow:inset 0 1px 0 rgba(255,255,255,.25),0 4px 10px rgba(15,23,42,.12)}
.dsfs-cardNames{min-width:0;flex:1}
.dsfs-name{font-size:14.5px;font-weight:650;line-height:1.35;color:var(--dsw-alias-label-primary,#1f2328);word-break:break-word;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.dsfs-source{font-size:12.5px;color:var(--dsw-alias-label-tertiary,#9ca3af);margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dsfs-desc{font-size:13px;line-height:1.55;color:var(--dsw-alias-label-secondary,#6b7280);margin:0;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;word-break:break-word}
.dsfs-cardFoot{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:auto}
.dsfs-meta{display:flex;align-items:center;gap:6px;font-size:12.5px;color:var(--dsw-alias-label-secondary,#6b7280);min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dsfs-meta svg{flex-shrink:0;opacity:.78}
.dsfs-state{padding:30px 20px;border-radius:var(--dsw-radius-lg,16px);background:var(--dsw-alias-bg-layer-1,#fff);border:.5px dashed var(--dsw-alias-border-l3,rgba(0,0,0,.18));text-align:center;color:var(--dsw-alias-label-secondary,#6b7280);font-size:13.5px;line-height:1.6}
.dsfs-state strong{display:block;color:var(--dsw-alias-label-primary,#1f2328);font-size:15px;margin-bottom:4px}
.dsfs-state .dsfs-btn{margin-top:12px}
.dsfs-skeleton{height:132px;border-radius:var(--dsw-radius-lg,16px);background:linear-gradient(90deg,var(--dsw-alias-bg-layer-2,#f1f3f6) 25%,var(--dsw-alias-bg-layer-3,#e7eaee) 37%,var(--dsw-alias-bg-layer-2,#f1f3f6) 63%);background-size:400% 100%;animation:dsfs-shimmer 1.4s ease infinite}
@keyframes dsfs-shimmer{0%{background-position:100% 0}100%{background-position:0 0}}
.dsfs-spin{width:13px;height:13px;border:2px solid currentColor;border-right-color:transparent;border-radius:50%;display:inline-block;animation:dsfs-rotate .7s linear infinite;opacity:.85;box-sizing:border-box;flex-shrink:0}
@keyframes dsfs-rotate{to{transform:rotate(360deg)}}
.dsfs-toast{display:flex;align-items:center;gap:8px;margin:0 0 14px;padding:10px 13px;border-radius:12px;font-size:13px;line-height:1.45;word-break:break-word;border:.5px solid transparent}
.dsfs-toast.success{background:var(--dsw-alias-state-success-tertiary,rgba(16,185,129,.1));color:var(--dsw-alias-state-success-primary,#047857);border-color:rgba(16,185,129,.22)}
.dsfs-toast.error{background:rgba(220,38,38,.08);color:var(--dsw-alias-state-error-primary,#dc2626);border-color:rgba(220,38,38,.22)}
.dsfs-foot{margin-top:22px;font-size:12px;line-height:1.5;color:var(--dsw-alias-label-tertiary,#9ca3af);display:flex;align-items:center;gap:7px}
.dsfs-tab:focus-visible,.dsfs-chip:focus-visible,.dsfs-btn:focus-visible{outline:2px solid var(--dsw-alias-brand-primary,#4f6ef7);outline-offset:2px}
@media(max-width:680px){.dsfs-wrap{padding:0 18px}.dsfs-grid{grid-template-columns:1fr}.dsfs-hero{align-items:flex-start}.dsfs-heroMeta{display:none}.dsfs-searchRow{flex-direction:column}.dsfs-btn.primary{padding:11px 18px}}
.dsfs-rank{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:13px;font-weight:700;color:var(--dsw-alias-label-tertiary,#9ca3af);min-width:26px;padding-top:2px;flex-shrink:0}
.dsfs-seg{display:inline-flex;padding:2px;gap:2px;border-radius:10px;background:var(--dsw-alias-bg-layer-2,var(--dsw-alias-interactive-bg-hover,#f3f4f6));border:.5px solid var(--dsw-alias-border-l2,rgba(0,0,0,.08))}
.dsfs-seg-btn{appearance:none;border:0;background:transparent;color:var(--dsw-alias-label-secondary,#6b7280);font:inherit;font-size:12px;font-weight:550;padding:4px 10px;border-radius:8px;cursor:pointer;transition:background .15s,color .15s}
.dsfs-seg-btn.active{background:var(--dsw-alias-settings-card-fill,var(--dsw-alias-bg-layer-1,#fff));color:var(--dsw-alias-label-primary,#1f2328);box-shadow:0 1px 2px rgba(0,0,0,.1)}
.dsfs-pager{display:flex;align-items:center;gap:10px;margin:0 0 12px;flex-wrap:wrap}
.dsfs-pagerInfo{font-size:12.5px;color:var(--dsw-alias-label-secondary,#6b7280);font-variant-numeric:tabular-nums}
.dsfs-moreRow{display:flex;justify-content:center;margin-top:14px}
`;

    function MarketPanel({ t, surface }) {
      const [view, setView] = useState("discover");
      const [query, setQuery] = useState("");
      const [activeQuery, setActiveQuery] = useState("");
      const [searchActive, setSearchActive] = useState(false);
      const [discover, setDiscover] = useState(null);
      const [discoverLoading, setDiscoverLoading] = useState(true);
      const [discoverError, setDiscoverError] = useState(null);
      const [trendWindow, setTrendWindow] = useState("week");
      const [expanded, setExpanded] = useState(null);
      const [page, setPage] = useState(0);
      const [results, setResults] = useState([]);
      const [searching, setSearching] = useState(false);
      const [searchError, setSearchError] = useState(null);
      const [installed, setInstalled] = useState([]);
      const [installedLoaded, setInstalledLoaded] = useState(false);
      const [busy, setBusy] = useState({});
      const [removing, setRemoving] = useState({});
      const [toast, setToast] = useState(null);
      const searchSeq = useRef(0);
      const alive = useRef(true);

      const installedNames = useMemo(() => new Set(installed.map(skill => skill.name)), [installed]);

      const refreshInstalled = useCallback(() => {
        return fetch(API + "/installed", { cache: "no-store" })
          .then(res => res.json().catch(() => ({})).then(data => {
            if (!res.ok) throw new Error(data.error || ("HTTP " + res.status));
            if (alive.current) {
              setInstalled(Array.isArray(data.skills) ? data.skills : []);
              setInstalledLoaded(true);
            }
          }))
          .catch(() => {
            if (alive.current) setInstalledLoaded(true);
          });
      }, []);

      const runSearch = useCallback((raw) => {
        const text = String(raw || "").trim();
        if (!text) return;
        const seq = ++searchSeq.current;
        setActiveQuery(text);
        setSearchActive(true);
        setSearching(true);
        setSearchError(null);
        fetch(API + "/search?q=" + encodeURIComponent(text) + "&limit=24", { cache: "no-store" })
          .then(res => res.json().catch(() => ({})).then(data => {
            if (!res.ok) throw new Error(data.error || ("HTTP " + res.status));
            if (alive.current && seq === searchSeq.current) setResults(Array.isArray(data.candidates) ? data.candidates : []);
          }))
          .catch(error => {
            if (alive.current && seq === searchSeq.current) {
              setSearchError(error && error.message ? error.message : String(error));
              setResults([]);
            }
          })
          .finally(() => {
            if (alive.current && seq === searchSeq.current) setSearching(false);
          });
      }, []);

      const loadDiscover = useCallback(() => {
        setDiscoverLoading(true);
        setDiscoverError(null);
        fetch(API + "/discover?limit=60", { cache: "no-store" })
          .then(res => res.json().catch(() => ({})).then(data => {
            if (!res.ok) throw new Error(data.error || ("HTTP " + res.status));
            if (alive.current) setDiscover(data);
          }))
          .catch(error => {
            if (alive.current) setDiscoverError(error && error.message ? error.message : String(error));
          })
          .finally(() => {
            if (alive.current) setDiscoverLoading(false);
          });
      }, []);

      const backToDiscover = useCallback(() => {
        setSearchActive(false);
        setQuery("");
        setActiveQuery("");
      }, []);

      useEffect(() => {
        alive.current = true;
        refreshInstalled();
        loadDiscover();
        return () => { alive.current = false; };
      }, [refreshInstalled, loadDiscover]);

      useEffect(() => {
        if (!toast) return undefined;
        const timer = setTimeout(() => setToast(null), 5200);
        return () => clearTimeout(timer);
      }, [toast]);

      const submitSearch = (event) => {
        event.preventDefault();
        runSearch(query);
      };

      const pickQuick = (term) => {
        setQuery(term);
        runSearch(term);
      };

      const installItem = (item) => {
        const key = item.id || (item.source + "/" + item.name);
        if (busy[key]) return;
        setBusy(prev => ({ ...prev, [key]: true }));
        setToast(null);
        fetch(API + "/install", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ source: item.source, skill: item.name, scope: "global" }),
        })
          .then(res => res.json().catch(() => ({})).then(data => {
            if (!res.ok) throw new Error(data.error || ("HTTP " + res.status));
            if (!alive.current) return;
            setResults(prev => prev.map(row => (row.name === item.name && row.source === item.source) ? { ...row, installed: true } : row));
            setToast({ kind: "success", text: t("installOk") + " · " + item.name });
            return refreshInstalled();
          }))
          .catch(error => {
            if (alive.current) setToast({ kind: "error", text: t("installFailed") + " · " + (error && error.message ? error.message : String(error)) });
          })
          .finally(() => {
            if (alive.current) setBusy(prev => { const next = { ...prev }; delete next[key]; return next; });
          });
      };

      const removeItem = (skill) => {
        if (removing[skill.name]) return;
        setRemoving(prev => ({ ...prev, [skill.name]: true }));
        setToast(null);
        fetch(API + "/remove", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ name: skill.name, scope: "global" }),
        })
          .then(res => res.json().catch(() => ({})).then(data => {
            if (!res.ok) throw new Error(data.error || ("HTTP " + res.status));
            if (!alive.current) return;
            setInstalled(prev => prev.filter(row => row.name !== skill.name));
            setResults(prev => prev.map(row => row.name === skill.name ? { ...row, installed: false } : row));
            setToast({ kind: "success", text: t("removeOk") + " · " + skill.name });
          }))
          .catch(error => {
            if (alive.current) setToast({ kind: "error", text: t("removeFailed") + " · " + (error && error.message ? error.message : String(error)) });
          })
          .finally(() => {
            if (alive.current) setRemoving(prev => { const next = { ...prev }; delete next[skill.name]; return next; });
          });
      };

      const skeletons = [0, 1, 2, 3, 4, 5].map(index => h("div", { key: index, className: "dsfs-skeleton", "aria-hidden": true }));

      const hero = h("div", { className: "dsfs-hero" },
        h("div", { className: "dsfs-logo" }, h(SkillsMark, { size: 30 })),
        h("div", { style: { minWidth: 0 } },
          h("h1", { className: "dsfs-title" }, t("title")),
          h("p", { className: "dsfs-sub" }, t("subtitle"))
        ),
        h("div", { className: "dsfs-heroMeta" },
          h("span", { className: "dsfs-pill accent" }, h(SkillsMark, { size: 12 }), t("heroBadge")),
          h("span", { className: "dsfs-pill" }, t("tabInstalled") + " " + installed.length)
        )
      );

      const tabs = h("div", { className: "dsfs-tabs", role: "tablist", "aria-label": t("nav") },
        h("button", {
          type: "button", role: "tab", "aria-selected": view === "discover",
          className: "dsfs-tab" + (view === "discover" ? " active" : ""),
          onClick: () => setView("discover"),
        }, h(SearchIcon), t("tabDiscover")),
        h("button", {
          type: "button", role: "tab", "aria-selected": view === "installed",
          className: "dsfs-tab" + (view === "installed" ? " active" : ""),
          onClick: () => { setView("installed"); refreshInstalled(); },
        }, h(CheckIcon), t("tabInstalled"), h("span", { className: "dsfs-count" }, String(installed.length)))
      );

      const toastEl = toast ? h("div", { className: "dsfs-toast " + toast.kind, role: toast.kind === "error" ? "alert" : "status" },
        toast.kind === "success" ? h(CheckIcon) : null,
        h("span", null, toast.text)
      ) : null;

      let body;
      if (view === "discover") {
        const searchRow = h("form", { className: "dsfs-searchRow", onSubmit: submitSearch, role: "search" },
          h("div", { className: "dsfs-searchBox" },
            h("span", { className: "dsfs-searchIcon" }, h(SearchIcon)),
            h("input", {
              className: "dsfs-input", type: "search", value: query,
              placeholder: t("searchPlaceholder"), "aria-label": t("searchPlaceholder"),
              onChange: event => setQuery(event.target.value), autoComplete: "off", spellCheck: false,
            })
          ),
          h("button", { type: "submit", className: "dsfs-btn primary", disabled: searching || query.trim().length === 0 },
            searching ? h(Spinner) : h(SearchIcon),
            searching ? t("searching") : t("search")
          )
        );
        const chips = h("div", { className: "dsfs-chips" },
          h("span", { className: "dsfs-chipsLabel" }, t("tryThese")),
          QUICK.map(term => h("button", { key: term, type: "button", className: "dsfs-chip", onClick: () => pickQuick(term) }, term))
        );
        const renderCard = (item, opts) => {
          const options = opts || {};
          const key = item.id || (item.source + "/" + item.name);
          const tint = PALETTES[hashText(item.name || item.source || "skill") % PALETTES.length];
          const isBusy = busy[key] === true;
          const isInstalled = item.installed === true || installedNames.has(item.name);
          return h("article", { key, className: "dsfs-card" },
            h("div", { className: "dsfs-cardTop" },
              options.rank ? h("div", { className: "dsfs-rank" }, "#" + options.rank) : null,
              h("div", { className: "dsfs-tile", style: { background: tint }, "aria-hidden": true }, initials(item.name)),
              h("div", { className: "dsfs-cardNames" },
                h("div", { className: "dsfs-name", title: item.name }, item.name),
                h("div", { className: "dsfs-source", title: item.source }, item.source)
              )
            ),
            h("div", { className: "dsfs-cardFoot" },
              h("span", { className: "dsfs-meta", title: options.metaTitle || (String(item.installs) + " " + t("installs")) }, h(DownloadIcon), options.meta || (formatCount(item.installs) + " " + t("installs"))),
              isInstalled
                ? h("button", { type: "button", className: "dsfs-btn small soft", disabled: true }, h(CheckIcon), t("installed"))
                : h("button", { type: "button", className: "dsfs-btn primary small", disabled: isBusy, onClick: () => installItem(item) },
                    isBusy ? h(Spinner) : h(DownloadIcon), isBusy ? t("installing") : t("install"))
            )
          );
        };

        const backBtn = h("button", { type: "button", className: "dsfs-btn ghost small", onClick: backToDiscover }, t("backToDiscover"));

        let content;
        if (!searchActive) {
          if (discoverLoading) {
            content = h("div", null,
              h("div", { className: "dsfs-sectionHead" }, h("div", { className: "dsfs-sectionTitle" }, t("discoverLoading")), null),
              h("div", { className: "dsfs-grid", "aria-busy": true }, skeletons)
            );
          } else if (discoverError || !discover) {
            content = h("div", null,
              h("div", { className: "dsfs-sectionHead" }, h("div", { className: "dsfs-sectionTitle" }, t("leaderboardTitle")), null),
              h("div", { className: "dsfs-state", role: "alert" },
                h("strong", null, t("discoverFailed")),
                discoverError || "",
                h("div", null, h("button", { type: "button", className: "dsfs-btn ghost small", onClick: loadDiscover }, t("retry")))
              )
            );
          } else {
            const trendKey = trendWindow === "week" ? "weekly" : "monthly";
            const trend = discover[trendKey] || [];
            const board = discover.leaderboard || [];
            const trendOpts = item => ({
              meta: formatCount(item.weeklyTotal) + " " + (trendWindow === "week" ? t("weekInstalls") : t("monthInstalls")),
              metaTitle: String(item.weeklyTotal) + " " + t("installs"),
            });
            const pager = (key, items, opts, ranked) => {
              const pageSize = 12;
              if (expanded === key) {
                const pages = Math.max(1, Math.ceil(items.length / pageSize));
                const current = Math.min(page, pages - 1);
                const slice = items.slice(current * pageSize, current * pageSize + pageSize);
                return h("div", null,
                  h("div", { className: "dsfs-pager", role: "group", "aria-label": t("pagination") },
                    h("button", { type: "button", className: "dsfs-btn ghost small", disabled: current === 0, onClick: () => setPage(current - 1) }, t("prevPage")),
                    h("span", { className: "dsfs-pagerInfo" }, (current + 1) + " / " + pages),
                    h("button", { type: "button", className: "dsfs-btn ghost small", disabled: current >= pages - 1, onClick: () => setPage(current + 1) }, t("nextPage")),
                    h("button", { type: "button", className: "dsfs-btn ghost small", onClick: () => { setExpanded(null); setPage(0); } }, t("backCompact"))
                  ),
                  h("div", { className: "dsfs-grid" }, slice.map((item, index) => renderCard(item, ranked ? Object.assign({ rank: current * pageSize + index + 1 }, opts && opts(item)) : opts(item))))
                );
              }
              return h("div", null,
                h("div", { className: "dsfs-grid" }, items.slice(0, 6).map((item, index) => renderCard(item, ranked ? Object.assign({ rank: index + 1 }, opts && opts(item)) : opts(item)))),
                items.length > 6 ? h("div", { className: "dsfs-moreRow" },
                  h("button", { type: "button", className: "dsfs-btn ghost small", onClick: () => { setExpanded(key); setPage(0); } }, t("more"))) : null
              );
            };
            content = h("div", null,
              h("div", { className: "dsfs-sectionHead" },
                h("div", { className: "dsfs-sectionTitle" }, trendWindow === "week" ? t("trendingTitleWeek") : t("trendingTitleMonth")),
                h("div", { className: "dsfs-seg", role: "group", "aria-label": t("trendingTitleWeek") },
                  h("button", { type: "button", className: "dsfs-seg-btn" + (trendWindow === "week" ? " active" : ""), "aria-pressed": trendWindow === "week", onClick: () => { setTrendWindow("week"); setPage(0); } }, t("trendWeek")),
                  h("button", { type: "button", className: "dsfs-seg-btn" + (trendWindow === "month" ? " active" : ""), "aria-pressed": trendWindow === "month", onClick: () => { setTrendWindow("month"); setPage(0); } }, t("trendMonth"))
                )
              ),
              pager(trendKey, trend, trendOpts, false),
              h("div", { className: "dsfs-sectionHead" },
                h("div", { className: "dsfs-sectionTitle" }, t("leaderboardTitle")),
                h("div", { className: "dsfs-sectionMeta" }, t("leaderboardHint"))
              ),
              pager("leaderboard", board, () => ({}), true)
            );
          }
        } else if (searching) {
          content = h("div", null,
            h("div", { className: "dsfs-sectionHead" },
              h("div", { className: "dsfs-sectionTitle" }, t("searchResults"), h("span", { className: "dsfs-query" }, "· " + activeQuery)),
              h("div", { className: "dsfs-sectionMeta" }, backBtn)
            ),
            h("div", { className: "dsfs-grid", "aria-busy": true }, skeletons)
          );
        } else if (searchError) {
          content = h("div", null,
            h("div", { className: "dsfs-sectionHead" }, h("div", { className: "dsfs-sectionTitle" }, t("searchResults")), h("div", { className: "dsfs-sectionMeta" }, backBtn)),
            h("div", { className: "dsfs-state", role: "alert" },
              h("strong", null, t("searchFailed")),
              searchError,
              h("div", null, h("button", { type: "button", className: "dsfs-btn ghost small", onClick: () => runSearch(activeQuery) }, t("retry")))
            )
          );
        } else if (results.length === 0) {
          content = h("div", null,
            h("div", { className: "dsfs-sectionHead" }, h("div", { className: "dsfs-sectionTitle" }, t("searchResults")), h("div", { className: "dsfs-sectionMeta" }, backBtn)),
            h("div", { className: "dsfs-state" }, h("strong", null, t("noResults")), t("noResultsHint"))
          );
        } else {
          content = h("div", null,
            h("div", { className: "dsfs-sectionHead" },
              h("div", { className: "dsfs-sectionTitle" }, t("searchResults"), h("span", { className: "dsfs-query" }, "· " + activeQuery)),
              h("div", { className: "dsfs-sectionMeta" }, results.length + " " + t("resultCount"), " ", backBtn)
            ),
            h("div", { className: "dsfs-grid" }, results.map(item => renderCard(item)))
          );
        }
        body = h("div", null, searchRow, chips, content);
      } else {
        let content;
        if (!installedLoaded) {
          content = h("div", { className: "dsfs-grid", "aria-busy": true }, skeletons.slice(0, 3));
        } else if (installed.length === 0) {
          content = h("div", { className: "dsfs-state" },
            h("strong", null, t("installedEmpty")),
            t("installedEmptyHint"),
            h("div", null, h("button", { type: "button", className: "dsfs-btn primary small", onClick: () => setView("discover") }, h(SearchIcon), t("tabDiscover")))
          );
        } else {
          content = h("div", null,
            h("div", { className: "dsfs-sectionHead" },
              h("div", { className: "dsfs-sectionTitle" }, t("tabInstalled")),
              h("div", { className: "dsfs-sectionMeta" }, installed.length + " " + t("resultCount"))
            ),
            h("div", { className: "dsfs-grid" }, installed.map(skill => {
              const tint = PALETTES[hashText(skill.name || "skill") % PALETTES.length];
              const isRemoving = removing[skill.name] === true;
              return h("article", { key: skill.name, className: "dsfs-card" },
                h("div", { className: "dsfs-cardTop" },
                  h("div", { className: "dsfs-tile", style: { background: tint }, "aria-hidden": true }, initials(skill.name)),
                  h("div", { className: "dsfs-cardNames" },
                    h("div", { className: "dsfs-name", title: skill.name }, skill.name),
                    h("div", { className: "dsfs-source", title: skill.source || "" }, skill.source || t("localSource"))
                  )
                ),
                skill.description ? h("p", { className: "dsfs-desc" }, skill.description) : null,
                h("div", { className: "dsfs-cardFoot" },
                  h("span", { className: "dsfs-meta" }, h(ClockIcon), skill.installedAt ? (t("installedDate") + " " + formatDate(skill.installedAt)) : t("localSource")),
                  h("button", { type: "button", className: "dsfs-btn danger small", disabled: isRemoving, onClick: () => removeItem(skill) },
                    isRemoving ? h(Spinner) : h(TrashIcon), isRemoving ? t("removing") : t("remove"))
                )
              );
            }))
          );
        }
        body = content;
      }

      return h("div", { className: "dsfs-root " + (surface === "plugins" ? "tab" : "main") },
        h("style", null, CSS),
        h("div", { className: "dsfs-wrap" },
          hero, toastEl, tabs, body,
          h("div", { className: "dsfs-foot" }, h(SkillsMark, { size: 13 }), t("footer"))
        )
      );
    }

    const name = "dsh-find-skill-market-ui";
    const inject = ["slots", "locale"];

    function apply(ctx) {
      ctx.effect(() => ctx.locale.register(NS, { zh, en }), "dsh-find-skill-market: dictionaries");
      const t = ctx.locale.bind(NS);
      ctx.slots.inject("sidebar.panellist", () => ctx.slots.register({
        name: "sidebar.panellist",
        id: "dsh-find-skill-market",
        order: 2,
        label: () => t("nav"),
        locale: NS,
      }, (owner = {}) => h(SkillsMark, { size: owner.size ?? 16 })));
      ctx.slots.inject("main", () => ctx.slots.register({
        name: "main",
        key: "dsh-find-skill-market",
        locale: NS,
      }, () => h(MarketPanel, { t, surface: "main" })));
      ctx.slots.inject("plugins.tab", () => ctx.slots.register({
        name: "plugins.tab",
        id: "dsh-find-skill-market",
        order: -0.5,
        label: () => t("nav"),
        locale: NS,
      }, () => h(MarketPanel, { t, surface: "plugins" })));
    }

    return { name, inject, apply };
  },
});
