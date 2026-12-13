# Data acceptance protocol

1. Define population, event, unit, denominator, geography, calendar period, responsible agencies and outcome/process/reporting classification before collecting.
2. Prefer primary official sources; record URL, table/page, publication and extraction date, definition and revision. NGO series must be labelled and coverage checked.
3. Search the entire documented history, including before 2008; use earliest comparable year, never fill gaps or merge different definitions. Partial years separate. Check chart values against original table and totals; flag discrepancies.
4. Normalize by matching exposed population when available. Counts of complaints, cases and victims are distinct; overlapping age groups must not be summed.
5. Only validated outcome measures with defensible direction may use red/green. Reporting and enforcement proxies are neutral and excluded from aggregate performance scores. No causal attribution to governments from time trends; disclose confounders and policy lags.
6. Display source, coverage, missing years, limitations and unit beside each chart. Short series remain supplementary; no extrapolation. Compare consistent periods and denominators.
7. Verify repository data and rendered dashboard, deploy to existing production project, check deployment and browser. Keep revisions and disclose failures.

Early childhood: complaints and investigations are reporting proxies, not prevalence. Prefer confirmed victimization per enrolled child where available; separately monitor inspection coverage and remediation. No composite score until validated.

## Mandatory publication gate
All existing observations are quarantined pending independent inspection of the original primary-source table. A URL or prior AI assertion is not verification. Require observation-level provenance, exact table cell, unit, period, reviewer and review date before release. Official and nonofficial series must be separately labelled; no nonofficial series may be presented as official. Missing values remain missing. Deployment readiness is not browser or data validation.

## Historical coverage (mandatory)
Every metric starts at its earliest documented comparable observation, not an arbitrary project start year. Search archived publications and predecessor datasets. Record earliest known measurement date, earliest verified observation, latest observation, gaps, and methodology breaks separately. Never imply that the earliest verified observation is necessarily the first measurement. Preserve missing years and separate partial periods. The dashboard must automatically zoom to available observations and allow the full historical range, including years before 2008.


## Binding source policy (supersedes earlier source exceptions)
Publish statistical observations only from competent official public authorities or official international statistical institutions. Independent sources are excluded from statistical series and gap filling. Verify against original official publications. Missing or unverified observations remain unpublished.

## Display priority
Use official absolute counts as default where available. Retain population-normalized series as secondary comparisons. Never reconstruct counts from rounded rates. News is contextual only, not statistical evidence.

## Public launch blocker: image rights
- [ ] Verify every portrait's original file, author, commercial-use permission, license and required attribution. Replace or remove images without confirmed rights. Compact external-link overlays are provisional and not proof of license compliance.

## Global dependent-filter standard and mandatory QA
- Hide irrelevant options and reveal eligible options; synchronize selections with actual results.
- Explicit year-range mode disables manual government selection; reset restores all governments and manual selection.
- Metric selection must not silently overwrite the period.
- Before release test initial state, boundary years, partial/full ranges, empty results, hidden selections, disabled controls, reset, switching modes, chart/list consistency, keyboard access, mobile/tablet/desktop and regression. Record actual results; deployment readiness is not QA.

## System-wide filter contract and QA gate
Dependent option lists must hide out-of-range options, restore them on reset, and synchronize selection with the displayed data. Mutually exclusive filter modes must disable conflicting controls while active. Metric changes must preserve explicit user filters. QA: test narrow and wide ranges, boundary overlap, reset, disabled controls, metric changes, empty results, and mobile/desktop rendering before release.

## Mandatory source hierarchy (founder instruction, 2026-12-13)
Search Israeli official primary sources FIRST for every metric: CBS (cbs.gov.il), gov.il ministries and responsible agencies, data.gov.il, Bank of Israel. Prefer the original producing agency and exact primary table over a secondary quotation. Next use official Knesset research and State Comptroller publications. Official international institutions (OECD, IMF, World Bank, UN) are supplementary, especially for international comparisons. Media, NGOs and private research are contextual only and must never populate metric values. If official data is missing, leave the observation missing; do not substitute unofficial estimates. Document search coverage, exact table/cell, definition, unit, period, release and verification dates, revisions and discrepancies. Official domain alone is not verification. This hierarchy applies to all categories and automated research; no exceptions without founder approval.

## Data-first default
Open every chart and expanded view with all available observations within explicit user filters, without automatic minister selection. Only explicit selection of an empty period or a genuinely empty metric may show the missing-data state. Reset restores full available coverage. Test initial opening, explicit empty term and return to all data.

## Single-submetric display
Categories are navigation accordions only, never bulk selectors. Exactly one available submetric is selected at a time across all categories. This supersedes prior group selection and multi-series UI rules. Preserve explicit date filters when switching metrics.

## Public metric descriptions
Use concise factual source-aligned descriptions of the measured event and unit. Do not copy internal research notes into tooltips or add generic caveats about overlap or prevalence. Keep necessary source-specific distinctions and material limitations in methodology and provenance; do not mislabel cases as victims. Unverified data remains unpublished.

## Publisher logos: pre-public-launch gate
Verify publisher logo usage rights and required permissions before public launch. Track internally alongside portrait rights; do not treat this as a blocker to private development or repeat it in routine progress reports. Replace or remove logos without confirmed rights before public launch.

## Mandatory taxonomy gate
Separate event, unit and source definition from population, sex, age, geography, relationship and setting dimensions. Preserve original series identifiers. Group related series without implying equivalence or additivity; do not combine incompatible offense definitions. Audit every active series against METRIC-AUDIT.md before closing its definition task. Never infer unavailable intersections. Maintain one selected series and no duplicate controls. Record unresolved definitions in WORK-LOG.md.

## Data-first default (founder override)
On initial load, metric change and reset, clear minister and government restrictions and show all existing observations. Chart bounds follow actual observations. Explicit subsequent filters may show missing data. News rendering must refresh on every metric change, deduplicate URLs, and remain independent of chart availability. Verify article titles, dates, URLs and relevance before publication. Test switching metrics after restrictive filters and opening expanded chart.

## Default coverage and contextual news
On initial load, metric change and reset, use first and last finite observations of the selected series and clear stale minister/government selections. Explicit subsequent filters remain effective. News rendering must not depend on chart availability; use explicit series identifiers, deduplicate URLs and verify article metadata independently. This supersedes preserving date filters on metric switch.

## Knowledge management and handoff (mandatory)
Platform Status: https://docs.google.com/document/d/1x59xqdy_XvaLTu0vHQwJi8v4H55Pjiq6PMdFLgiTAUE/edit
Read this living index and canonical repository files at the start of each iteration. Update the existing Platform Status in place and WORK-LOG.md before closing each iteration, recording actual evidence, coverage, verification status, commit/deployment, QA, blockers and next action. Do not duplicate canonical files in Drive. Distinguish populated series from validated and closed metrics. Check revisions and concurrent work. Daily reporting is read-only. Complete crime before moving to another category, unless founder explicitly changes priority.

## Interactive execution handoff
End every interactive execution-chat response with a functional GO button submitting the specific next execution instruction as a new user turn. Do not substitute a website link or decorative text. If unsupported by the interface, disclose and provide a copyable instruction. Never stop executable work merely to offer GO. Include the production URL separately.


DESIGN LOCK — הוראת מייסד מחייבת: אין לשנות עיצוב מאושר, CSS, מבנה HTML, פריסת רכיבים, טיפוגרפיה, צבעים, תצוגת מובייל, נוסחי ממשק או מבנה סיכומים במסגרת עבודת נתונים. שינוי חזותי מחייב דוגמה ואישור מפורש מראש. תיקון רגרסיה לעיצוב המאושר מותר בלבד לאחר זיהוי גרסת ייחוס ובדיקת השוואה. לפני פריסה בדוק diff וצילומי מסך בדסקטופ, טאבלט ומובייל; אם אין יכולת בדיקה חזותית, אין לפרוס שינוי ממשק. אל תשחזר גרסה שלמה באופן שיאבד נתונים או תיקונים. רגרסיה מדווחת 13.12.2026: שתי עמודות צפופות במובייל, סיכום ראשי ממשלה מסורבל, תאריכי ISO והערות פנימיות בממשק. בדוק מול גרסה מאושרת לפני תיקון.

## Approved expanded view: PM and minister
Founder approved 2026-12-13: PM portrait/name on right of minister; selectable PM tenure and minister tenure, full chart retained, selected interval highlighted, shared concise summary. Separate nonconsecutive PM terms. PM annual summary uses full calendar years only, with verified tenure boundaries; no causal attribution. No redundant long PM summary. Visual QA required before production.

## שקיפות פערי מידע
מדד חלקי מציג את כל התצפיות הזמינות עם סימון (חלקי). נתוני מקור מפרידים בין תצפיות קיימות לשנים חסרות, מקור וגוף מחזיק ככל שידוע, וסיבת חוסר רק אם אומתה. שנת דיווח שטרם הסתיימה אינה פער. יעד 2008 הוא יעד מחקר זמני עד אימות תחילת מדידה רשמית. פערי מידע ישמשו גם לתכנון משאבים וגיוס מימון; אין להסיק אי פרסום מחוסר איתור.

## Founder approval gate (binding, 2026-12-13)
תכנון בצ׳אט תחילה, כולל היקף השינוי ודוגמת עיצוב כשנדרש. אין לבצע שינוי בקוד, נתונים, מבנה, ממשק, קטגוריות או פריסה לפני אישור מפורש של המייסד לתכנון המסוים. אישור כללי או אוטומציה אינם תחליף. לאחר אישור, שמור ענף גיבוי ייחודי של הגרסה הקודמת לפני כל שינוי, בצע רק את ההיקף המאושר, בדוק diff ורגרסיות, בצע QA, פרוס רק לאחר עמידה בשערי הבדיקה, ועדכן Platform Status ו-WORK-LOG. אם נדרש שינוי נוסף, עצור וחזור לאישור. אין freestyle, מחיקה או שינוי היררכיה ללא אישור. אוטומציות רשאיות לחקור ולהציע בלבד מעבר להיקף שאושר במפורש. הוראה זו גוברת על כל הוראת ביצוע אוטומטי סותרת.

## החלטות מייסד: כיסוי ושקיפות ציבורית (13.12.2026)
יעד מחקר 2009–שנת הדיווח המלאה האחרונה, עדיפות ל-2006 ולכל תקופות הכהונה. סף 70% הוא יעד מחקר ולא עילת הסרה: בהחלטה האחרונה כל המדדים נשארים, לרבות ביטחון אישי וחשש מפשיעה החל מ-2014. איחוד עבירות מין נגד קטינים ללא פילוח גיל או סוג, רק באמצעות סדרה רשמית כוללת ללא כפל ספירה; שמירת סדרות המקור. אלימות במשפחה: בין בני זוג ונגד קטינים בלבד. בסוף פרטי כל מדד: סטטוס מידע ושנת נתון אחרונה זמינה לציבור, תוך הבחנה בין נתון שאותר לבין עדכניות פרסום שלא אומתה.
## זכות הציבור לדעת — מנגנון מאושר
במדד חסר או חלקי: כפתור הצבע לדרוש את המידע; שם פרטי, משפחה ואימייל חובה, טלפון רשות, הסכמה ייעודית. הצבעה אחת לכל אימייל מאומת לכל מדד, מונה מאומת בלבד, פרטיות ואבטחה, ללא שיווק ללא הסכמה נפרדת. אין לאסוף פרטים לפני הקמת אחסון מאובטח, אימות אימייל, מדיניות פרטיות ושמירה, בדיקות והרשאות מתאימות. אין לשלוח פניות לרשויות ללא אישור נפרד. תצוגת הדגמה אינה הצבעה אמיתית.

## DATA FIRST — הוראת מייסד מחייבת 13.12.2026
כל עבודת הפרויקט מוקדשת כעת לאיתור, חילוץ, אימות ושימור נתונים רשמיים, תחילה פשיעה. יעד 2009 ואילך, עדיפות ל-2006 ולמוקדם יותר ככל שקיימת השוואתיות; כל תקופות הכהונה, עדכון אחרון, רזולוציה מרבית זמינה. שמור מקור, לוח, יחידה, הגדרה, שנים ופערים. אין להמציא או להשלים ערכים. הצג ממצאים לאישור מפורש לפני הטמעה. כל יתר הפיתוח מוקפא: ממשק, כתבות, מסקנות, פיצ׳רים והצבעות. אין רכישות או פריסה ללא אישור. הוראה זו גוברת על סדרי עדיפות קודמים.

## החלטת מייסד: תצוגה עצמאית ועומק היסטורי (13.12.2026)
גרף כללי אחד לכל קטגוריה שיש לה מדד כולל רשמי תקף, וגרף עצמאי לכל מדד ותת־מדד, ללא איחוד סדרות שונות באותו גרף. פירוט ותתי־מדדים בדרופדאונים סגורים כברירת מחדל; ניתן לפתוח גרפים נפרדים במקביל. ציר זמן ופילטרים משותפים, סולם אנכי עצמאי מסומן בבירור. יעד היסטורי מועדף 2006 לפחות ואף קודם ככל שקיימים נתונים בני השוואה; רזולוציה חודשית, רבעונית ושנתית לפי זמינות המקור, ללא המצאת נתונים או חיבור הגדרות שונות. שימור כל המדדים. החלטת תכנון בלבד; אין שינוי באתר או פריסה, Data First בלבד עד אישור הטמעה נפרד.

## Founder override 2026-12-13 — historical crime integration
מקור רשמי מזוהה עם ערך, שנה והגדרת מדד תואמת מספיק לאימות; אין חובה להצלבה נוספת או בדיקה חזותית עצמאית כשאין סתירה. במקרה של סתירה בין מקורות יש לפנות למייסד להכרעה ולא לבחור עצמאית. מאושרת הטמעת נתוני פשיעה היסטוריים העומדים בתנאים, גיבוי, QA ופריסה ללא שינוי עיצוב. אין היתר להמציא ערכים או לאחד הגדרות שונות.

## Founder execution priority 2026-12-13
Bulk extraction and immediate integration of eligible official observations. Isolate conflicting observations only; never block unrelated series. Measure net new live observations and coverage, not searches or log entries. Preserve design; QA and deploy approved data changes. Ask founder on unresolved conflicting values.

## Founder QA timing override 2026-12-13
Full functional and visual QA is deferred to the end of the work phase, not after each incremental change. Keep basic deployment integrity checks and record outstanding QA. Do not block incremental deployment on full QA.

## Founder override 2026-12-13: global 20% discrepancy rule
Across all metrics, categories and years, prefer continuity over gaps when official observations have matching definitions, units, population, geography and period. For numeric discrepancies up to and including 20%, select the most suitable official source, preferring the producing agency, latest comparable revision and consistent historical series. Calculate the spread relative to the smaller absolute value (zero versus nonzero requires review). Record both values, source locators, percentage and rationale. Above 20% or incompatible definitions require review; never average, estimate or invent values. Apply retrospectively to quarantined observations blocked solely by numeric conflicts. This supersedes earlier mandatory founder referral for comparable discrepancies within 20%; other provenance and publication requirements remain. Founder approved integration of eligible observations, crime first, without design changes.

## 13.12.2026 — continuous tenure shading
Founder-approved chart-only fix commit 4f18d6f2837290e6cc0ef082657056115fcb184a; backup backup/2026-12-13-before-continuous-overlay. Calendar-year cells share axis with continuous clipped/merged tenure bands; missing observations do not suppress bands; expanded capture clones SVG. Existing gold retained. Exact stored dates used when available; dates not independently verified. JS syntax and three interval tests passed; browser/mobile QA and production deployment not verified. No statistical values changed.


## 2026-12-13: approved tenure cards and data availability display
One portrait per person, government portrait dimensions, name, each recorded tenure on its own unbroken month.year range, cumulative completed months from exact dates (otherwise pending verification), selection below. Preserve continuous date-based tenure shading independently of observations; incomplete and empty metrics use נתונים מתמלאים and remain selectable. No fabricated observations. Implementation commit 1602abf7524888fc67c8bb8f4b5dd24bfdef5438; backup backup/2026-12-13-before-tenure-cards. Browser QA and production verification pending.

## Founder precedence rule — 2026-12-13
The latest explicit founder instruction supersedes any conflicting earlier instruction. Nonconflicting requirements remain binding. Do not stop for clarification solely because a superseded instruction conflicts. Founder authorizes consolidated UI implementation and production release preserving all data; comprehensive QA deferred to end of Data First.

## Canonical observation store (13.12.2026)
`datasets/observations.json` is the single structured store of every numeric extraction: metric, category, year, value, unit, source URL, source name, table, page, status, live flag, origin, notes, alternatives and discrepancy %. It is rebuilt with `python3 scripts/build_observations.py` from data.js (live), the other files in datasets/, and the WORK-LOG extractions encoded in the script. Statuses: verified (original table checked visually), source_matched, pending (transcribed, not re-checked), conflict (differs from the live or another official value), rounded. Being logged in WORK-LOG is not verification. New research goes into the script's WORKLOG list (or a datasets/ file) and is rebuilt; WORK-LOG records only what changed.
