#!/usr/bin/env python3
"""Generate the importable GTM container for IPI חדשות.

    GA4_ID=G-XXXX CLARITY_ID=xxxx python3 scripts/build_gtm.py
    -> analytics/gtm-container-ipi.json   (GTM > Admin > Import Container > Merge)

One GA4 event tag sends every IPI event ({{Event}} as the name) with all IPI parameters,
so adding an event never needs a new tag. Clarity loads only with analytics consent and
never on pages that hold journalist submissions (recording_allowed=false).
"""
import json
import os
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
GA4 = os.environ.get("GA4_ID", "G-XXXXXXXXXX")
CLARITY = os.environ.get("CLARITY_ID", "CLARITY_PROJECT_ID")

EVENTS = [
    "site_enter",
    "article_view", "article_start", "article_read_25", "article_read_50", "article_read_75",
    "article_read_100", "article_complete", "article_share", "article_print", "source_click",
    "related_article_click", "breaking_news_view", "breaking_news_click", "category_view",
    "internal_search", "author_view", "investor_form_open", "investor_form_start",
    "investor_form_submit", "investor_form_success", "investor_form_error", "contact_form_success",
    "journalist_submission_start", "journalist_submission_success", "journalist_submission_error",
    "dashboard_click",
]
PARAMS = [
    "article_id", "article_title", "article_category", "author_id", "publication_date", "content_type",
    "reading_time", "active_reading_time", "scroll_depth", "traffic_source", "device_type",
    "landing_page", "form_type", "error_type", "search_term", "results_count", "link_url",
    "link_domain", "link_text", "click_area", "share_method", "related_article_id",
    "page_type", "is_first_visit", "time_to_enter",
]

ids = iter(range(10, 1000))
def T(k, v): return {"type": "TEMPLATE", "key": k, "value": v}

variables, triggers, tags = [], [], []
def var(name, vtype, params):
    variables.append({"variableId": str(next(ids)), "name": name, "type": vtype, "parameter": params})

var("GA4 Measurement ID", "c", [T("value", GA4)])
var("Clarity Project ID", "c", [T("value", CLARITY)])
for p in PARAMS + ["recording_allowed", "consent_analytics", "site_environment"]:
    var(f"DLV - {p}", "v", [{"type": "INTEGER", "key": "dataLayerVersion", "value": "2"},
                            {"type": "BOOLEAN", "key": "setDefaultValue", "value": "false"}, T("name", p)])

def trig(name, event, extra=None, regex=False):
    tid = str(next(ids))
    t = {"triggerId": tid, "name": name, "type": "CUSTOM_EVENT",
         "customEventFilter": [{"type": "MATCH_REGEX" if regex else "EQUALS",
                                "parameter": [T("arg0", "{{_event}}"), T("arg1", event)]}]}
    if extra:
        t["filter"] = extra
    triggers.append(t)
    return tid

t_events = trig("CE - IPI events", "^(" + "|".join(EVENTS) + ")$", regex=True)
t_vpv = trig("CE - ipi_virtual_page_view", "ipi_virtual_page_view")
rec_ok = [{"type": "EQUALS", "parameter": [T("arg0", "{{DLV - recording_allowed}}"), T("arg1", "true")]}]
t_ctx = trig("CE - ipi_page_context (recording allowed)", "ipi_page_context", rec_ok)
t_cons = trig("CE - consent granted (recording allowed)", "ipi_consent_update",
              rec_ok + [{"type": "EQUALS", "parameter": [T("arg0", "{{DLV - consent_analytics}}"), T("arg1", "granted")]}])

ALL_PAGES_INIT = "2147479573"  # built-in "Initialization - All Pages"
needs_analytics = {"consentStatus": "NEEDED", "consentType": {"type": "LIST", "list": [{"type": "TEMPLATE", "value": "analytics_storage"}]}}

def tag(name, ttype, params, firing, consent=None):
    t = {"tagId": str(next(ids)), "name": name, "type": ttype, "parameter": params,
         "firingTriggerId": firing, "tagFiringOption": "ONCE_PER_EVENT"}
    if consent:
        t["consentSettings"] = consent
    tags.append(t)

def settings_table(keys):
    return {"type": "LIST", "key": "eventSettingsTable", "list": [
        {"type": "MAP", "map": [T("parameter", k), T("parameterValue", "{{DLV - %s}}" % k)]} for k in keys]}

tag("GA4 - Google tag", "googtag", [T("tagId", "{{GA4 Measurement ID}}"),
    {"type": "LIST", "key": "configSettingsTable", "list": [
        {"type": "MAP", "map": [T("parameter", "send_page_view"), T("parameterValue", "true")]},
        {"type": "MAP", "map": [T("parameter", "site_environment"), T("parameterValue", "{{DLV - site_environment}}")]}]}],
    [ALL_PAGES_INIT])
tag("GA4 - IPI events", "gaawe", [T("eventName", "{{Event}}"), T("measurementIdOverride", "{{GA4 Measurement ID}}"),
    settings_table(PARAMS)], [t_events])
tag("GA4 - virtual page_view (hash routes)", "gaawe", [T("eventName", "page_view"), T("measurementIdOverride", "{{GA4 Measurement ID}}"),
    {"type": "LIST", "key": "eventSettingsTable", "list": [
        {"type": "MAP", "map": [T("parameter", "page_location"), T("parameterValue", "{{Page URL}}")]},
        {"type": "MAP", "map": [T("parameter", "page_type"), T("parameterValue", "{{DLV - page_type}}")]}]}], [t_vpv])

CLARITY_HTML = """<script>
(function(){
  if (window.__ipiClarity) return; window.__ipiClarity = true;
  (function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
  t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
  y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script","{{Clarity Project ID}}");
  var c = (window.IPIAnalytics && IPIAnalytics.consent()) || {};
  window.clarity('consentv2', {ad_Storage: c.marketing ? 'granted' : 'denied', analytics_Storage: c.analytics ? 'granted' : 'denied'});
  window.clarity('set', 'page_type', {{DLV - page_type}} || 'unknown');
  window.clarity('set', 'site_environment', {{DLV - site_environment}} || 'unknown');
})();
</script>"""
tag("Clarity - load (analytics consent, no journalist pages)", "html",
    [T("html", CLARITY_HTML), {"type": "BOOLEAN", "key": "supportDocumentWrite", "value": "false"}],
    [t_ctx, t_cons], needs_analytics)

BRIDGE_HTML = """<script>
if (window.clarity && window.__ipiClarity) {
  window.clarity('event', {{Event}});
  if ({{DLV - article_category}}) window.clarity('set', 'article_category', {{DLV - article_category}});
  if ({{DLV - form_type}}) window.clarity('set', 'form_type', {{DLV - form_type}});
}
</script>"""
tag("Clarity - event bridge (funnels, segments)", "html",
    [T("html", BRIDGE_HTML), {"type": "BOOLEAN", "key": "supportDocumentWrite", "value": "false"}],
    [t_events], needs_analytics)

container = {
    "exportFormatVersion": 2,
    "exportTime": "2026-12-20 00:00:00",
    "containerVersion": {
        "container": {"name": "IPI חדשות", "usageContext": ["WEB"]},
        "tag": tags, "trigger": triggers, "variable": variables,
        "builtInVariable": [{"type": "PAGE_URL", "name": "Page URL"}, {"type": "EVENT", "name": "Event"}],
    },
}
out = ROOT / "analytics" / "gtm-container-ipi.json"
out.parent.mkdir(exist_ok=True)
out.write_text(json.dumps(container, ensure_ascii=False, indent=1), encoding="utf-8")
print(f"{out.relative_to(ROOT)}: {len(tags)} tags, {len(triggers)} triggers, {len(variables)} variables, GA4={GA4}, Clarity={CLARITY}")
