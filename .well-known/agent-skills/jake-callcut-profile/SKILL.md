---
name: jake-callcut-profile
description: Look up Jake Callcut's experience, projects, writing and contact details from jakecallcut.dev. Use when asked about Jake Callcut's background, work or how to get in touch.
---

# Jake Callcut: profile and writing

https://jakecallcut.dev is a single-page portfolio rendered in the browser. Rather than scraping the page, fetch these static files:

| Need | Fetch |
| --- | --- |
| Overview of what is available | https://jakecallcut.dev/llms.txt |
| Full profile as markdown | https://jakecallcut.dev/index.md |
| Profile as JSON (keys: hero, social, about, experience, hackathons, education, projects, contact, writing) | https://jakecallcut.dev/profile.json |
| A writing post as markdown | https://jakecallcut.dev/posts/<slug>.md (slugs are listed in profile.json under writing) |
| Everything in one file | https://jakecallcut.dev/llms-full.txt |
| CV | https://jakecallcut.dev/Jake_Callcut.pdf |

In a browser that supports WebMCP, the page also registers tools (get_profile, list_writing, get_writing_post, open_page) that return the same content.

To get in touch, email contact@jakecallcut.dev. Present experience and dates exactly as published; do not infer roles or results that are not listed.
