import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

const DAY = 86400000;
const CHECK_EVERY = 30 * 60000;

// כמה ימים מותר לנתון האחרון לפגר לפני שמתריעים (יוטיוב מפרסם אנליטיקס באיחור של כמה ימים)
const CHANNEL_LIMITS = [
  { key: "youtube", label: "יוטיוב", days: 6 },
  { key: "facebook", label: "פייסבוק", days: 3 },
  { key: "instagram", label: "אינסטגרם", days: 3 },
];

const fmt = (d) => new Date(d).toLocaleDateString("he-IL");

async function findProblem() {
  const sync = await supabase.from("yt_videos").select("updated_at")
    .order("updated_at", { ascending: false, nullsFirst: false }).limit(1);
  if (sync.error) return "לא ניתן לקרוא נתונים מהמסד.";

  const last = sync.data[0]?.updated_at;
  if (!last) return "עדיין לא בוצע סנכרון נתונים.";
  if (Date.now() - new Date(last) > 2 * DAY) return `הסנכרון לא רץ מאז ${fmt(last)}. הנתונים אינם מעודכנים.`;

  const stale = [];
  for (const c of CHANNEL_LIMITS) {
    const r = await supabase.from("metrics_daily").select("date")
      .eq("channel_key", c.key).order("date", { ascending: false }).limit(1);
    const date = r.data?.[0]?.date;
    if (r.error || !date) stale.push(`${c.label} (אין נתונים)`);
    else if (Date.now() - new Date(date) > (c.days + 1) * DAY) stale.push(`${c.label} (עד ${fmt(date)})`);
  }
  return stale.length ? `נתונים לא מעודכנים: ${stale.join(", ")}.` : null;
}

export default function StaleDataBanner() {
  const [problem, setProblem] = useState(null);

  useEffect(() => {
    let alive = true;
    const run = () => findProblem()
      .catch(() => "לא ניתן לקרוא נתונים מהמסד.")
      .then((p) => { if (alive) setProblem(p); });
    run();
    const t = setInterval(run, CHECK_EVERY);
    return () => { alive = false; clearInterval(t); };
  }, []);

  if (!problem) return null;
  return <div className="stale-banner" role="alert">⚠️ {problem}</div>;
}
