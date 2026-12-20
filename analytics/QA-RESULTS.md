# QA results — 2026-12-20 01:47 UTC

Local headless Chromium against a local server of this branch. Network to GTM/Clarity blocked, so this proves the dataLayer layer only, not delivery to GA4/Clarity.

| Result | Check | Detail |
|---|---|---|
| PASS | consent default denied first | {"ad_storage":"denied","ad_user_data":"denied","ad_personalization":"denied","analytics_storage":"denied","functionality_storage":"granted","security_storage":"granted","personalization_storage":"denied","wait_for_update":500} |
| PASS | welcome gate shown on first visit |  |
| PASS | welcome explains mission + consent choices |  |
| PASS | no tracking events before entering |  |
| PASS | site_enter on click (real visitor) | {"traffic_source":"(direct) / (none)","landing_page":"/articles.html","device_type":"desktop","site_environment":"local","is_first_visit":"yes","time_to_enter":0,"page_type":"article_list","event":"site_enter"} |
| PASS | welcome closed, page scrollable |  |
| PASS | reject -> update denied |  |
| PASS | banner closes after choice |  |
| PASS | same visit: no welcome, no banner on reload |  |
| PASS | new visit (new tab/session): welcome again, enter-only |  |
| PASS | returning site_enter |  |
| PASS | privacy link reopens settings (withdraw/change) |  |
| PASS | customise: analytics granted, marketing denied | {"analytics_storage":"granted","ad_storage":"denied","ad_user_data":"denied","ad_personalization":"denied"} |
| PASS | withdraw -> analytics denied again |  |
| PASS | internal_search | {"traffic_source":"(direct) / (none)","landing_page":"/articles.html","device_type":"desktop","site_environment":"local","search_term":"שרים","results_count":1,"event":"internal_search"} |
| PASS | search PII scrubbed | write me [email] [phone] |
| PASS | category_view | {"traffic_source":"(direct) / (none)","landing_page":"/articles.html","device_type":"desktop","site_environment":"local","article_category":"שיטת המדידה","view_type":"filter","event":"category_view"} |
| PASS | common params present | {"ts":"(direct) / (none)","lp":"/articles.html","dt":"desktop"} |
| PASS | card goes to static article page | http://127.0.0.1:8765/article-reading-the-index.html |
| PASS | article_view with params | {"traffic_source":"(direct) / (none)","landing_page":"/articles.html","device_type":"desktop","site_environment":"local","article_id":"reading-the-index","article_title":"השר התחלף באמצע השנה. למי שייכים הנתונים?","article_category":"שיטת המדידה","content_type":"article","reading_time":1,"event":"article_view"} |
| PASS | no invented publication_date/author_id |  |
| PASS | article_start |  |
| PASS | article_read_25 |  |
| PASS | article_read_50 |  |
| PASS | article_read_75 |  |
| PASS | article_read_100 |  |
| PASS | active_reading_time + scroll_depth | {"a":8,"s":100} |
| PASS | read thresholds fire once |  |
| PASS | article_complete | needed 24s active |
| PASS | article_print |  |
| PASS | article_share |  |
| PASS | source_click (query PII stripped) | "https://www.cbs.gov.il/x?utm_source=t" |
| PASS | related_article_click |  |
| PASS | JS errors on articles flow |  |
| PASS | index: analytics loaded, no duplicate |  |
| PASS | dashboard_click | ["control:כל התקופה","filter:from"] |
| PASS | JS errors on index |  |
| PASS | investor_form_open |  |
| PASS | investor_form_start |  |
| PASS | investor_form_submit |  |
| PASS | investor_form_success |  |
| PASS | investor_form_error |  |
| PASS | contact_form_success |  |
| PASS | journalist_submission_start |  |
| PASS | journalist_submission_success |  |
| PASS | journalist_submission_error |  |
| PASS | breaking_news_click |  |
| PASS | investor_form_error x2 (http + network) |  |
| PASS | no form values in dataLayer |  |
| PASS | forms masked for Clarity |  |
| PASS | source_click on methodology external link exists |  |
| PASS | breaking_news_view |  |
| PASS | author_view |  |
| PASS | journalist page: recording_allowed=false |  |
| PASS | production: GTM requested exactly once | https://www.googletagmanager.com/gtm.js?id=GTM-TEST123 |
| PASS | non-production w/o dev env: no GTM |  |
| PASS | non-production with dev env: GTM dev environment |  |
| PASS | mobile device_type |  |
| PASS | mobile: no horizontal overflow with banner |  |
| PASS | JS errors mobile |  |

TOTAL 60 FAIL 0
