#!/usr/bin/env python3
"""Build datasets/observations.json, the single canonical observation store.

Sources merged:
  1. Live series in data.js (what the site shows), via scripts/dump_live.js.
  2. Other JSON files in datasets/.
  3. Numeric extractions recorded only as text in WORK-LOG.md (encoded below by hand).

One record = one value, for one metric and year, from one source and vintage.
Conflicting vintages are kept as separate records. Nothing is averaged or filled in.
Status values:
  verified        original table checked visually (none yet)
  source_matched  matched to an official source transcription; used on the site
  pending         transcribed into WORK-LOG, not re-checked against the source
  conflict        differs from another official value for the same metric and year
  rounded         the source rounds the value (for example to thousands); do not use as an exact count
Run: python3 scripts/build_observations.py
"""
import json, subprocess, pathlib, collections, datetime

ROOT = pathlib.Path(__file__).resolve().parent.parent
DS = ROOT / "datasets"
OUT = DS / "observations.json"

P = "https://www.gov.il/BlobFolder/reports/"
POL16 = P + "police_statistical_abstract_2016/he/shnaton2016.pdf"
POL21 = P + "police_statistical_abstract_2021/he/שנתון%20סטטיסטי%202021%20משטרת%20ישראל.pdf"
POL23 = P + "police_statistical_2023/he/שנתון%20נגישות%20-%20מונגש%20(1).pdf"
POL24 = P + "police_statistical_2024/he/שנתון%20סטטיסטי%202024%20משטרת%20ישראל%20מונגש.pdf"
MOPS16 = P + "mops_annual_ns_2016/he/mops_annual_ns_2016.pdf"
MOPS11 = P + "mops_annual_ns_2011/he/mops_annual_ns_2011.pdf"
PW55 = "https://www.cbs.gov.il/he/publications/DocLib/pw/pw55/pw55.pdf"
CBS_CRIME08 = "https://www.cbs.gov.il/he/Statistical/crime08h.pdf"
CBS_SH24_DIAG = "https://www.cbs.gov.il/he/publications/DocLib/2024/8.ShnatonCrimeandJustice/diagrams8.pdf"
GOV_PRES = "https://www.gov.il/BlobFolder/dynamiccollectorresultitem/expand-service-work-2024/he/הרחבת%20עבודות%20שירות%202024.pdf"
K = "https://fs.knesset.gov.il/"
RIC_20437 = K + "globaldocs/MMM/721d72dd-37fe-ed11-815c-005056aa4246/2_721d72dd-37fe-ed11-815c-005056aa4246_11_20437.pdf"
RIC_20692 = K + "globaldocs/MMM/e46d63ae-348a-ef11-a852-005056aa1f91/2_e46d63ae-348a-ef11-a852-005056aa1f91_11_20692.pdf"
KN_6971798 = K + "25/Committees/25_cs_mmm_6971798.pdf"
RIC_21612 = K + "globaldocs/MMM/17752924-406d-f111-a13e-005056aa7c52/2_17752924-406d-f111-a13e-005056aa7c52_11_21612.pdf"
RIC_20745 = K + "globaldocs/MMM/d9abf7cc-7ead-ef11-a855-005056aa1f91/2_d9abf7cc-7ead-ef11-a855-005056aa1f91_11_20745.pdf"
FOI_754 = "https://www.gov.il/BlobFolder/dynamiccollectorresultitem/police_672/he/info%20754-23.pdf"

# (metric, start_year, values, unit, source, source_name, table, page, status, note)
WORKLOG = [
    # Total investigation cases opened (opening year)
    ("כלל תיקי חקירה", 2007, [447241,419882,407592,382065,363834,358798,364485,353627,340762,329764], "תיקים", POL16, "שנתון משטרה 2016", "", 18, "pending", "שנת פתיחה"),
    ("כלל תיקי חקירה", 2006, [478955,447259,419908,407619,382090,363854,358846,364577,353952,341806], "תיקים", MOPS16, "דוח שנתי המשרד לביטחון פנים 2016", "", 16, "pending", "גרסה נפרדת מהשנתון המשטרתי"),
    ("כלל תיקי חקירה", 2003, [505119,519048,495269,478050,445869,421477,408537], "תיקים", PW55, "הלמ״ס pw55", "לוח 2", 25, "pending", "עמוד מודפס 26; כיסוי שונה לפני 2004"),
    ("כלל תיקי חקירה (אלפים, מעוגל)", 1999, [495,486,489,485,506,520,496,478,445,420], "אלפי תיקים", CBS_CRIME08, "הלמ״ס crime08", "לוח 1", 2, "rounded", "מעוגל לאלפים; לא להמיר למספר מדויק"),
    ("כלל תיקי חקירה", 2017, [329185,320423,300509,286418,305006], "תיקים", POL21, "שנתון משטרה 2021", "1.4", 26, "pending", ""),
    ("כלל תיקי חקירה", 2017, [329185,320423,300509,286418,305006], "תיקים", POL21, "שנתון משטרה 2021", "1.1", 24, "pending", ""),
    ("כלל תיקי חקירה", 2017, [329188,320474,300666,287127,305006], "תיקים", POL21, "שנתון משטרה 2021", "", 29, "pending", "ערכים חלופיים באותו שנתון"),
    ("כלל תיקי חקירה", 2019, [299965,285613,303601,302811,302946], "תיקים", POL23, "שנתון משטרה 2023", "", 22, "pending", ""),
    ("כלל תיקי חקירה", 2019, [299965,285613,303601,302811,302946], "תיקים", GOV_PRES, "מצגת ממשלתית (מצטטת שנתון 2023)", "", 7, "pending", "מקור משני"),
    ("כלל תיקי חקירה", 2020, [285565,303471,302651,302386,287380], "תיקים", POL24, "שנתון משטרה 2024", "1.5", 22, "pending", ""),
    ("תיקים גלויים (שנת פתיחה)", 2007, [72058,74475,78476,74362,67333,60443,59925,59339,60081,60116], "תיקים", POL16, "שנתון משטרה 2016", "", 18, "pending", "כותרת הרכיב טעונה בדיקה חזותית"),
    ("תיקים לא גלויים (שנת פתיחה)", 2007, [375183,345407,329116,307703,296501,298655,304560,294288,280681,269648], "תיקים", POL16, "שנתון משטרה 2016", "", 18, "pending", "סכום 2012 לא תואם (359098 מול 358798)"),
    ("תיקים גלויים (שנת פתיחה)", 2006, [70050,72213,74645,78654,74540,67483,60409,60397,60213,61394], "תיקים", MOPS16, "דוח שנתי המשרד לביטחון פנים 2016", "", 16, "pending", ""),
    ("תיקים לא גלויים (שנת פתיחה)", 2006, [408905,375046,345263,328965,307550,296371,298437,304180,293739,280412], "תיקים", MOPS16, "דוח שנתי המשרד לביטחון פנים 2016", "", 16, "pending", ""),
    ("כלל התיקים הגלויים", 2020, [167673,169505,156268,153159,149560], "תיקים", POL24, "שנתון משטרה 2024", "1.5", 22, "pending", ""),
    ("תיקים עם כתב אישום (שנת הגשה)", 2020, [44228,43457,39501,40789,41839], "תיקים", POL24, "שנתון משטרה 2024", "1.5", 22, "pending", ""),
    # Category totals, police 2021 p26 table 1.4 (2017–2021)
    *[(n, 2017, v, "תיקים", POL21, "שנתון משטרה 2021", "1.4", 26, "pending", "") for n, v in [
        ("עבירות סדר ציבורי", [119018,119070,114785,122358,128218]),
        ("עבירות רכוש", [138323,129359,122232,108433,118220]),
        ("עבירות נגד גוף", [58003,58767,57272,57352,59591]),
        ("עבירות מוסר", [36289,37813,29544,26705,26052]),
        ("עבירות מרמה", [14946,15642,16217,15636,15640]),
        ("עבירות ביטחון", [13800,12119,11191,10351,14373]),
        ("עבירות מין", [5943,6036,5862,5954,7051]),
        ("עבירות אחרות", [4884,5052,5263,5385,6218]),
        ("עבירות נגד חיי אדם", [763,752,734,928,1110])]],
    # Category totals, police 2023 p22 (2019–2023)
    *[(n, 2019, v, "תיקים", POL23, "שנתון משטרה 2023", "", 22, "pending", "") for n, v in [
        ("עבירות רכוש", [121943,107766,117463,126814,129379]),
        ("עבירות סדר ציבורי", [114307,121157,126481,119914,124003]),
        ("עבירות נגד גוף", [56892,56588,58594,59311,59511]),
        ("עבירות מרמה", [16141,15507,15423,16329,16579]),
        ("עבירות ביטחון", [11120,10221,14072,14051,15475]),
        ("עבירות מוסר", [29347,26377,25452,18768,13434]),
        ("עבירות אחרות", [5535,5800,7221,9920,10768]),
        ("עבירות מין", [5754,5730,6760,6620,6442]),
        ("עבירות נגד חיי אדם", [703,874,921,940,1546])]],
    # Known cases by category, police 2024 p38 table 1.33 (2020–2024)
    *[(n + " – תיקים גלויים", 2020, v, "תיקים", POL24, "שנתון משטרה 2024", "1.33", 38, "pending", "") for n, v in [
        ("כלל העבירות", [167673,169505,156268,153159,149560]),
        ("עבירות סדר ציבורי", [94527,97928,90653,92443,88648]),
        ("עבירות נגד גוף", [44911,44760,43867,44164,44873]),
        ("עבירות רכוש", [34304,33815,34766,35993,36534]),
        ("עבירות מוסר", [23825,22796,16292,10762,11178]),
        ("עבירות ביטחון", [7093,8669,8374,10143,9377]),
        ("עבירות אחרות", [5395,6450,7158,7600,7930]),
        ("עבירות מרמה", [6398,5565,5252,5495,6009]),
        ("עבירות מין", [4252,4975,4684,4758,5002]),
        ("עבירות נגד חיי אדם", [728,710,700,1168,1472])]],
    # Property and severe violence, police 2016 p23
    ("עבירות רכוש", 2007, [244704,216875,203670,183190,178110,174079,169917,155956,150332,145495], "תיקים", POL16, "שנתון משטרה 2016", "", 23, "pending", ""),
    ("אלימות חמורה (מורכב)", 2007, [22441,22315,22436,21758,21261,22208,22689,23470,23003,23083], "תיקים", POL16, "שנתון משטרה 2016", "", 23, "pending", "כולל תקיפה חמורה, עבירות מין חמורות ושוד"),
    ("עבירות רכוש עיקריות (סל מחקרי)", 2003, [83444,90194,95972,92562,82692,70288,62919], "תיקים", PW55, "הלמ״ס pw55", "לוח 2", 25, "pending", "הגדרת סל; לא לחבר לסדרות אחרות"),
    ("עבירות אלימות (סל מחקרי)", 2003, [65983,67978,65572,66621,64075,63476,61732], "תיקים", PW55, "הלמ״ס pw55", "לוח 2", 25, "pending", "חפיפה של 300–400 תיקים בשנה עם רכוש"),
    ("שאר התיקים (סל מחקרי)", 2003, [355984,361238,334076,319254,299471,288035,283886], "תיקים", PW55, "הלמ״ס pw55", "לוח 2", 25, "pending", ""),
    ("תקיפה חמורה", 2001, [14865,14639,15032,16096,16327,17023,15985,16448,16252,15630], "תיקים", MOPS11, "דוח שנתי המשרד לביטחון פנים 2011", "", 22, "pending", "מקור התרשים: שנתון משטרה 2010"),
    ("עבירות רכוש", 2020, [107630,117230,126448,129011,122126], "תיקים", POL24, "שנתון משטרה 2024", "1.10", 25, "pending", ""),
    ("עבירות פע״ר", 2020, [31578,34919,41454,44662,41797], "תיקים", POL24, "שנתון משטרה 2024", "1.10", 25, "pending", ""),
    # Property breakdown, police 2023 p38 tables 1.31a/b (2014–2023)
    ("עבירות פע״ר", 2014, [59057,56509,53684,49025,41581,38693,31604,34977,41594,44908], "תיקים", POL23, "שנתון משטרה 2023", "1.31א", 38, "pending", ""),
    ("גניבות רכב", 2014, [16093,16895,16602,13173,11356,11009,9655,13611,18211,22165], "תיקים", POL23, "שנתון משטרה 2023", "1.31ב", 38, "pending", "גניבה ושימוש ללא רשות"),
    ("גניבות מתוך רכב", 2014, [14385,13523,12735,13009,10913,10434,8696,8472,9925,10230], "תיקים", POL23, "שנתון משטרה 2023", "1.31ב", 38, "pending", ""),
    ("פריצות לבתים", 2014, [22485,20107,18500,17607,14060,12200,8794,8629,8642,7821], "תיקים", POL23, "שנתון משטרה 2023", "1.31ב", 38, "pending", ""),
    ("פריצות לבתי עסק ומוסדות", 2014, [6782,6598,6515,5737,5678,5413,4761,4634,5282,5271], "תיקים", POL23, "שנתון משטרה 2023", "1.31ב", 38, "pending", ""),
    ("עבירות רכוש – רכוש אחר", 2020, [16089,18509,18037,18335,17134], "תיקים", POL24, "שנתון משטרה 2024", "1.7", 23, "pending", ""),
    ("עבירות רכוש – סך עבירות נבחרות", 2020, [91541,98721,108411,110676,104992], "תיקים", POL24, "שנתון משטרה 2024", "1.7", 23, "pending", ""),
    # Juvenile suspects, police 2021 p31 table 1.12 (2017–2021). Suspects, not victims.
    *[("תיקים גלויים עם חשודים קטינים – " + n, 2017, v, "תיקים", POL21, "שנתון משטרה 2021", "1.12", 31, "pending", "חשודים, לא קורבנות") for n, v in [
        ("סך הכל", [24492,23588,21815,19562,20224]),
        ("סדר ציבורי", [10544,10201,9628,9136,10623]),
        ("מוסר", [5417,5225,4663,4213,4610]),
        ("נגד גוף", [5646,5900,5762,5068,3918]),
        ("רכוש", [5350,4839,4045,3643,3694]),
        ("ביטחון", [1626,1358,1266,1086,1526]),
        ("מין", [615,699,628,565,712]),
        ("אחר", [397,373,403,430,479]),
        ("מרמה", [397,342,312,291,345]),
        ("נגד חיי אדם", [65,50,50,67,113])]],
    # Suspect characteristics, police 2021 table 1.13. Groups overlap; do not sum.
    *[("תיקים גלויים לפי מאפייני חשוד – " + n, 2017, v, "תיקים", POL21, "שנתון משטרה 2021", "1.13", 31, "pending", "קבוצות חופפות; אין לסכום") for n, v in [
        ("סך הכל", [182903,183703,169023,168800,172138]),
        ("חשודים יהודים", [112924,112330,102238,101883,99209]),
        ("חשודים לא יהודים", [72316,74025,69318,69539,75187]),
        ("גברים", [162746,163231,150119,150931,154492]),
        ("נשים", [30151,30884,28884,28554,27520])]],
    # Homicide victims: every official vintage on record
    ("קורבנות רצח", 2022, [147], "קורבנות", RIC_20437, "מרכז המחקר והמידע של הכנסת, 6.12.2023", "תרשים 3", 8, "conflict", "יהודים 39 + ערבים 108; גרסה מוקדמת"),
    ("קורבנות רצח", 2022, [148, 300], "קורבנות", CBS_SH24_DIAG, "הלמ״ס, שנתון סטטיסטי 2024 (נתוני משטרה)", "נתונים נבחרים", None, "source_matched", "עמוד מודפס 210"),
    ("קורבנות רצח", 2022, [148, 300], "קורבנות", RIC_20692, "מרכז המחקר והמידע של הכנסת, 10.2024", "טבלה 1", None, "source_matched", "אירועים: 142, 274"),
    ("קורבנות רצח", 2021, [173, 148, 300, 282], "קורבנות", KN_6971798, "מרכז המחקר והמידע של הכנסת (נתוני משטרה)", "תרשים 1", 3, "pending", "אירועים: 161, 142, 274, 263; 2024 = 282 מול 286 בלמ״ס"),
    ("קורבנות רצח", 2021, [173, 148, 300, 282, 308], "קורבנות", RIC_21612, "מרכז המחקר והמידע של הכנסת (נתוני משטרה)", "תרשים 7", 7, "pending", "2024 = 282 ו־2025 = 308 שונים מהלמ״ס (286, 307)"),
    ("קורבנות רצח", 2021, [173], "קורבנות", FOI_754, "משטרת ישראל, תשובה לבקשת חופש מידע 754/23", "", 1, "source_matched", "רצח פלילי"),
    ("אירועי רצח", 2021, [161, 142, 274, 263], "אירועים", KN_6971798, "מרכז המחקר והמידע של הכנסת (נתוני משטרה)", "תרשים 1", 3, "pending", "אירועים, לא קורבנות"),
    ("רצח נשים", 2022, [23], "קורבנות", POL24, "שנתון משטרה 2024", "1.52", 50, "conflict", "הלמ״ס: 22; המשטרה מציינת עדכונים בדיעבד"),
    ("קורבנות רצח בחברה הערבית (נשים)", 2023, [17], "קורבנות", RIC_20745, "מרכז המחקר והמידע של הכנסת", "", 3, "pending", "ספירה ישירה; השחזור הקודם היה 18"),
]


def category(name):
    for key, cat in [("חשודים קטינים", "קטינים (חשודים)"), ("מאפייני חשוד", "מאפייני חשודים"), ("רצח", "רצח"), ("פע״ר", "עבירות רכוש"), ("רכב", "עבירות רכוש"), ("פריצ", "עבירות רכוש"), ("רכוש", "עבירות רכוש"),
                     ("גניב", "עבירות רכוש"), ("מין", "עבירות מין"), ("אינוס", "עבירות מין"), ("מגונה", "עבירות מין"), ("במשפחה", "אלימות במשפחה"),
                     ("בני זוג", "אלימות במשפחה"), ("מסגרות חינוך", "אלימות במסגרות חינוך"), ("גנים", "אלימות במסגרות חינוך"), ("מעונות", "אלימות במסגרות חינוך"),
                     ("קטינים", "קטינים"), ("חשוד", "מאפייני חשודים"), ("תקיפ", "פשיעה אלימה"), ("אלימות", "פשיעה אלימה"), ("חבלה", "פשיעה אלימה"),
                     ("שוד", "פשיעה אלימה"), ("איומים", "פשיעה אלימה"), ("קטלנית", "רצח")]:
        if key in name:
            return cat
    return "פשיעה כללית"


def page_of(url):
    return int(url.split("#page=")[1]) if url and "#page=" in url else None


def main():
    live = json.loads(subprocess.check_output(["node", str(ROOT / "scripts" / "dump_live.js")]))
    records = []

    def add(metric, year, value, unit, source, source_name, table, page, status, origin, note="", live_flag=False):
        records.append({"metric": metric, "category": category(metric), "year": year, "value": value, "unit": unit,
                        "source": source or "", "sourceName": source_name or "", "table": table or "", "page": page,
                        "status": status, "live": live_flag, "origin": origin, "notes": note})

    # 1. live data.js
    for s in live["series"]:
        meta = s["meta"] or {}
        obs = {o["year"]: o for o in meta.get("observations") or []}
        for i, v in enumerate(s["values"]):
            if v is None:
                continue
            y = s["start"] + i
            o = obs.get(y, {})
            src = o.get("source") or meta.get("source")
            add(s["name"], y, v, s["unit"], src, o.get("sourceName") or (meta.get("sourceName") if src == meta.get("source") else ""), o.get("table") or meta.get("table"),
                o.get("page") or page_of(src), o.get("status") or meta.get("status") or "pending", "data.js",
                meta.get("notes", "") if not o else "", live_flag=True)

    # 2. other dataset files
    for f in sorted(DS.glob("*.json")):
        if f.name == OUT.name:
            continue
        d = json.loads(f.read_text())
        for s in d.get("series") or [d]:
            for o in s.get("observations") or []:
                if not isinstance(o.get("value"), (int, float)):
                    continue
                src = o.get("source") or s.get("source") or (s.get("sources") or [{}])[0].get("url")
                add(s.get("name") or d.get("name"), o["year"], o["value"], s.get("unit") or d.get("unit", ""), src,
                    s.get("publisher") or d.get("publisher"), o.get("table") or s.get("table"), o.get("page") or page_of(src),
                    o.get("status") or s.get("status") or d.get("status") or "pending", "datasets/" + f.name, s.get("notes", ""))

    # 3. WORK-LOG text extractions
    for metric, start, values, unit, src, sname, table, page, status, note in WORKLOG:
        for i, v in enumerate(values):
            add(metric, start + i, v, unit, src + (f"#page={page}" if page and "#page=" not in src else ""), sname, table, page, status, "WORK-LOG.md", note)

    for r in records:
        if r["status"] not in ("verified", "source_matched", "pending", "conflict", "rounded"):
            r["notes"] = (r["notes"] + "; " if r["notes"] else "") + "original status: " + r["status"]
            r["status"] = "pending"

    # exact duplicates (same metric, year, value, source and table) collapse to one record
    seen, unique = {}, []
    for r in records:
        k = (r["metric"], r["year"], r["value"], r["source"].split("#")[0], r["table"])
        if k in seen:
            seen[k]["live"] |= r["live"]
            seen[k]["origin"] = ", ".join(sorted(set(seen[k]["origin"].split(", ")) | {r["origin"]}))
            continue
        seen[k] = r
        unique.append(r)

    # flag disagreements for the same metric and year (rounded series are excluded)
    groups = collections.defaultdict(list)
    for r in unique:
        if r["status"] != "rounded":
            groups[(r["metric"], r["year"])].append(r)
    for (m, y), rs in groups.items():
        vals = {r["value"] for r in rs}
        if len(vals) > 1:
            lo = min(vals)
            live_vals = {r["value"] for r in rs if r["live"]}
            for r in rs:
                r["alternatives"] = sorted(vals - {r["value"]})
                r["discrepancyPct"] = round((max(vals) - lo) / lo * 100, 2) if lo else None
                if not r["live"] and (not live_vals or r["value"] not in live_vals):
                    r["status"] = "conflict"

    unique.sort(key=lambda r: (r["category"], r["metric"], r["year"], not r["live"]))
    for i, r in enumerate(unique, 1):
        r["id"] = f"obs-{i:04d}"
    out = {"schemaVersion": 1, "generated": datetime.date.today().isoformat(),
           "description": "Canonical IPI observation store. One record per value, source and vintage. live=true is what the site shows.",
           "statuses": ["verified", "source_matched", "pending", "conflict", "rounded"],
           "count": len(unique), "observations": unique}
    head = json.dumps({k: v for k, v in out.items() if k != "observations"}, ensure_ascii=False, indent=1)[:-2]
    body = ",\n".join("  " + json.dumps(r, ensure_ascii=False) for r in unique)
    OUT.write_text(head + ',\n "observations": [\n' + body + "\n ]\n}\n")
    json.loads(OUT.read_text())
    c = collections.Counter(r["status"] for r in unique)
    print(len(unique), dict(c), "live:", sum(r["live"] for r in unique),
          "conflict groups:", sum(1 for rs in groups.values() if len({r['value'] for r in rs}) > 1))


if __name__ == "__main__":
    main()
