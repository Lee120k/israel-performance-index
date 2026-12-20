# IPI headline and insight protocol

Editorial frame (Lee, 20.12.2026): every development in the country has someone in leadership responsible for it, and data that helps make sense of it. IPI connects the two. The public decides.

## Headline rules
1. **Ask the question the reader is already asking**, in their words ("למה", "מה השתנה", "על מה הוא אחראי", "איפה"), not a label ("נתוני רצח 2025").
2. **Anchor it in one hard number or fact** from the data, so the question has context (NPR: questions work only with context).
3. **Never yes/no.** A yes/no question invites "no" (Betteridge) and reads as clickbait; readers rate plain question headlines lower (Engaging News Project, n=2,057). Use what / why / how / who.
4. **The article must answer it.** If the data cannot answer, ask what the data *can* answer.
5. **Connect development, leadership and data** where the article supports it, without claiming cause. Tenure is context, not proof.
6. **If two words turn the question into a statement, write the statement.**
7. **No yellow words**: "מזעזע", "דרמטי", "נחשף", "סערה", superlatives the data does not prove.
8. Length: up to ~12 words; the lead (one sentence) says what the reader will be able to decide after reading.

Test before publishing: Would an ordinary Israeli ask this at dinner? Is every number true and sourced on the site? Does the article answer it?

## Headline bank (verified against data.js, 20.12.2026)
- שלוש השנים הקטלניות ביותר מאז 2000 הן שלוש האחרונות. מה השתנה ב־2023?
- קורבן רצח כל 29 שעות: איך עברנו מ־147 בשנה בממוצע ל־307?
- פריצות לבתים בשפל של עשור. ירידה בפשיעה, או שפחות מתלוננים?
- רצח נשים: 2023 ו־2024 הן השנים הקשות ביותר מאז 2015. מה ידוע על המקרים?
- מי היה השר כשהמספרים זינקו, ומה בדיוק היה באחריותו?

## Insight block (replaces "השוו את 2025 לשנת 2022/2023/2024")
A year-vs-year line repeats what the chart already shows. Instead show only what a reader cannot see at a glance (card.js `insightLines()`), each line skipped when data does not support it:
1. **Record run / rank** — "שלוש השנים האחרונות (2023–2025) הן שלוש השנים הגבוהות ביותר מאז 2000." or rank among all years.
2. **Against the earlier norm** — "פי 2.1 מהממוצע השנתי בשנים 2000–2022 (147)." Baseline = years before the record run.
3. **Human scale** — "ב־2025: בממוצע קורבן אחד כל 29 שעות." (annual counts only).
Needs ≥ 6 years of data; uses the full series up to the selected end year; no estimates.
