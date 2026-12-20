#!/usr/bin/env python3
"""IPI SEO build: head tags, structured data, static article pages, sitemaps, robots.txt.

Run from the repo root after any content change:
    IPI_SITE_URL=https://<production-domain> python3 scripts/build_seo.py

Rules this script follows (IPI editorial protocol):
  * Never invents publication dates, authors or credentials. NewsArticle gets
    datePublished / author ONLY when the <article> carries data-published /
    data-author / data-author-id set by an editor.
  * The Google News sitemap lists only articles with a real data-published
    within the last 48 hours (Google's rule); otherwise it is an empty, valid file.
  * Everything is idempotent: the injected block sits between <!--ipi-seo--> markers.
"""
import datetime as dt
import html
import json
import os
import re
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = os.environ.get("IPI_SITE_URL", "https://israel-performance-index.vercel.app").rstrip("/")
BRAND = "IPI חדשות"
PARENT = "Israel Performance Index"
PARENT_HE = "מדד הביצועים של ישראל"
LOCALE = "he_IL"

PAGES = {
    "index.html": {
        "title": "מדד הביצועים של ישראל | IPI חדשות – חדשות מבוססות נתונים",
        "description": "מדד הביצועים של ישראל: נתוני פשיעה וביטחון פנים לאורך זמן, לצד הממשלות והשרים האחראים. חדשות מבוססות נתונים ממקורות רשמיים.",
        "path": "/",
        "crumbs": [],
    },
    "articles.html": {
        "title": "חדשות היום בישראל מבוססות נתונים | כתבות IPI חדשות",
        "description": "כתבות IPI חדשות: חדשות בישראל וחדשות ביטחון פנים מבוססות נתונים, עם מקורות רשמיים ושיטת מדידה גלויה.",
        "path": "/articles.html",
        "crumbs": [("כתבות", "/articles.html")],
    },
    "methodology.html": {
        "title": "אודות המדד ושיטת המדידה | מדד הביצועים של ישראל",
        "description": "איך נבנה מדד הביצועים של ישראל: מקורות הנתונים, שיטת החישוב, המגבלות ואופן הייחוס לממשלות ולשרים.",
        "path": "/methodology.html",
        "crumbs": [("אודות המדד ושיטת המדידה", "/methodology.html")],
    },
}

MARK = re.compile(r"\n?<!--ipi-seo-->.*?<!--/ipi-seo-->\n?", re.S)
VIEWPORT = '<meta name="viewport" content="width=device-width,initial-scale=1">'


def esc(s):
    return html.escape(s, quote=True)


def lastmod(path):
    try:
        out = subprocess.check_output(["git", "log", "-1", "--format=%cI", "--", path], cwd=ROOT, text=True).strip()
        return out or None
    except Exception:
        return None


def publisher():
    return {
        "@type": "NewsMediaOrganization",
        "@id": SITE + "/#publisher",
        "name": BRAND,
        "alternateName": PARENT_HE,
        "url": SITE + "/",
        "inLanguage": "he",
        "parentOrganization": {"@type": "Organization", "name": PARENT},
        "publishingPrinciples": SITE + "/methodology.html",
    }


def breadcrumbs(crumbs):
    items = [{"@type": "ListItem", "position": 1, "name": "ראשי", "item": SITE + "/"}]
    for i, (name, path) in enumerate(crumbs, start=2):
        items.append({"@type": "ListItem", "position": i, "name": name, "item": SITE + path})
    return {"@type": "BreadcrumbList", "itemListElement": items}


def head_block(title, description, path, og_type, graph, extra=""):
    url = SITE + path
    ld = json.dumps({"@context": "https://schema.org", "@graph": graph}, ensure_ascii=False, separators=(",", ":"))
    return (
        "<!--ipi-seo-->\n"
        '<script src="./ipi-analytics.js"></script>\n'
        f"<title>{esc(title)}</title>\n"
        f'<meta name="description" content="{esc(description)}">\n'
        f'<link rel="canonical" href="{esc(url)}">\n'
        '<meta name="robots" content="index,follow,max-image-preview:large">\n'
        f'<meta property="og:site_name" content="{esc(BRAND)}">\n'
        f'<meta property="og:locale" content="{LOCALE}">\n'
        f'<meta property="og:type" content="{og_type}">\n'
        f'<meta property="og:title" content="{esc(title)}">\n'
        f'<meta property="og:description" content="{esc(description)}">\n'
        f'<meta property="og:url" content="{esc(url)}">\n'
        '<meta name="twitter:card" content="summary">\n'
        f'<meta name="twitter:title" content="{esc(title)}">\n'
        f'<meta name="twitter:description" content="{esc(description)}">\n'
        f"{extra}"
        f'<script type="application/ld+json">{ld}</script>\n'
        "<!--/ipi-seo-->\n"
    )


def inject(src, block):
    src = MARK.sub("", src)
    src = re.sub(r"<title>.*?</title>\n?", "", src, count=1, flags=re.S)
    assert VIEWPORT in src, "viewport meta missing"
    return src.replace(VIEWPORT, VIEWPORT + "\n" + block, 1)


def text_of(fragment):
    return html.unescape(re.sub(r"<[^>]+>", "", fragment)).strip()


def parse_articles(src):
    arts = []
    for m in re.finditer(r"<article([^>]*)>(.*?)</article>", src, re.S):
        attrs = dict(re.findall(r'data-([\w-]+)="([^"]*)"', m.group(1)))
        body = m.group(2)
        h1 = re.search(r"<h1[^>]*>(.*?)</h1>", body, re.S)
        lead = re.search(r'<p class="lead">(.*?)</p>', body, re.S)
        words = len(text_of(body).split())
        arts.append({
            "slug": attrs["slug"],
            "topic": attrs.get("topic"),
            "published": attrs.get("published"),   # ISO 8601, editor-supplied only
            "modified": attrs.get("modified"),
            "author": attrs.get("author"),         # display name, editor-supplied only
            "author_id": attrs.get("author-id"),
            "headline": text_of(h1.group(1)) if h1 else attrs["slug"],
            "description": text_of(lead.group(1)) if lead else "",
            "words": words,
        })
    return arts


def build():
    written = []
    site_graph = [publisher(), {
        "@type": "WebSite", "@id": SITE + "/#website", "url": SITE + "/", "name": BRAND,
        "alternateName": [PARENT_HE, PARENT], "inLanguage": "he", "publisher": {"@id": SITE + "/#publisher"},
    }]

    for name, meta in PAGES.items():
        p = ROOT / name
        src = p.read_text(encoding="utf-8")
        graph = list(site_graph) if name == "index.html" else [publisher()]
        graph.append({"@type": "WebPage", "url": SITE + meta["path"], "name": meta["title"], "inLanguage": "he",
                      "isPartOf": {"@id": SITE + "/#website"}})
        if meta["crumbs"]:
            graph.append(breadcrumbs(meta["crumbs"]))
        p.write_text(inject(src, head_block(meta["title"], meta["description"], meta["path"], "website", graph)), encoding="utf-8")
        written.append(name)

    # ---- static, indexable page per article (articles.html#slug is not indexable)
    hub = (ROOT / "articles.html").read_text(encoding="utf-8")
    articles = parse_articles(hub)
    for old in ROOT.glob("article-*.html"):
        old.unlink()
    for a in articles:
        path = f"/article-{a['slug']}.html"
        title = f"{a['headline']} | {BRAND}"
        art = {
            "@type": "NewsArticle", "mainEntityOfPage": SITE + path, "url": SITE + path,
            "headline": a["headline"][:110], "description": a["description"], "inLanguage": "he",
            "articleSection": a["topic"], "wordCount": a["words"], "isAccessibleForFree": True,
            "publisher": {"@id": SITE + "/#publisher"},
        }
        extra = ""
        if a["published"]:
            art["datePublished"] = a["published"]
            extra += f'<meta property="article:published_time" content="{esc(a["published"])}">\n'
        if a["modified"]:
            art["dateModified"] = a["modified"]
            extra += f'<meta property="article:modified_time" content="{esc(a["modified"])}">\n'
        if a["author"]:
            art["author"] = {"@type": "Person", "name": a["author"]}
        if a["topic"]:
            extra += f'<meta property="article:section" content="{esc(a["topic"])}">\n'
        graph = [publisher(), art, breadcrumbs([("כתבות", "/articles.html"), (a["headline"], path)])]
        page = inject(hub, head_block(title, a["description"], path, "article", graph, extra))
        page = page.replace('<html lang="he" dir="rtl">', f'<html lang="he" dir="rtl" data-slug="{esc(a["slug"])}">', 1)
        (ROOT / f"article-{a['slug']}.html").write_text(page, encoding="utf-8")
        a["path"] = path
        written.append(f"article-{a['slug']}.html")

    # ---- sitemap.xml
    urls = [(SITE + m["path"], lastmod(n)) for n, m in PAGES.items()]
    urls += [(SITE + a["path"], a["modified"] or a["published"] or lastmod("articles.html")) for a in articles]
    sm = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for loc, lm in urls:
        sm.append(f"  <url><loc>{esc(loc)}</loc>" + (f"<lastmod>{lm}</lastmod>" if lm else "") + "</url>")
    sm.append("</urlset>")
    (ROOT / "sitemap.xml").write_text("\n".join(sm) + "\n", encoding="utf-8")

    # ---- Google News sitemap: only real publication dates from the last 48h
    now = dt.datetime.now(dt.timezone.utc)
    ns = ['<?xml version="1.0" encoding="UTF-8"?>',
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">']
    eligible = 0
    for a in articles:
        if not a["published"]:
            continue
        try:
            pub = dt.datetime.fromisoformat(a["published"].replace("Z", "+00:00"))
        except ValueError:
            continue
        if pub.tzinfo is None or now - pub > dt.timedelta(hours=48):
            continue
        eligible += 1
        ns.append(f"  <url><loc>{esc(SITE + a['path'])}</loc><news:news><news:publication><news:name>{esc(BRAND)}</news:name>"
                  f"<news:language>he</news:language></news:publication><news:publication_date>{esc(a['published'])}</news:publication_date>"
                  f"<news:title>{esc(a['headline'])}</news:title></news:news></url>")
    ns.append("</urlset>")
    (ROOT / "news-sitemap.xml").write_text("\n".join(ns) + "\n", encoding="utf-8")

    # ---- robots.txt (preview hosts are additionally noindexed by vercel.json)
    (ROOT / "robots.txt").write_text(
        "User-agent: *\nAllow: /\nDisallow: /datasets/\nDisallow: /scripts/\n\n"
        f"Sitemap: {SITE}/sitemap.xml\nSitemap: {SITE}/news-sitemap.xml\n", encoding="utf-8")

    print(f"site={SITE} pages={len(written)} articles={len(articles)} news_eligible={eligible}")
    for a in articles:
        missing = [k for k in ("published", "author") if not a[k]]
        if missing:
            print(f"  WARN article {a['slug']}: no data-{' / data-'.join(missing)} (NewsArticle rich result needs them; not invented)")


if __name__ == "__main__":
    build()
