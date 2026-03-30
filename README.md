# Recruitment Tracker — PM Recruiting OS

A personal job tracker built with Google Apps Script, designed to automate the end-to-end PM job search pipeline — from discovery to tailored CV generation.

## What It Does

This script runs entirely within Google Sheets and connects to Gmail, the Greenhouse API, LinkedIn job alert emails, and the Claude API to power a smart recruiting workflow.

### Key Features

| Feature | Description |
|---|---|
| **Greenhouse Scraper** | Pulls PM/strategy roles from target companies via the Greenhouse Jobs API, filters by title keywords and India/remote location |
| **Gmail Job Alert Parser** | Reads unread emails from a `Job Alerts` Gmail label, extracts job titles, companies, and URLs from LinkedIn and TrueUp digests |
| **Company Intel Enrichment** | For shortlisted roles, calls the Claude API to generate a one-paragraph company brief including funding stage, culture signals, and salary estimate |
| **Tailored CV Generator** | Uses Claude to rewrite your base CV for each specific job description, then saves a formatted Google Doc to your Drive |
| **Web App API** | Exposes `doPost` / `doGet` endpoints so an external dashboard (e.g. Lovable) can trigger status updates, notes, enrichment, and CV generation |

## How It Works

```
Gmail Job Alerts  ──┐
                    ├──▶  Google Sheet (Jobs tab)  ──▶  Shortlist  ──▶  Company Intel (Claude)
Greenhouse API    ──┘                                                          │
                                                                               ▼
                                                                    CV Generator (Claude)
                                                                               │
                                                                               ▼
                                                                    Google Doc in Drive
```

## Setup

1. **Create a Google Sheet** with two tabs: `Jobs` and `Company Intel`
2. **Paste `code.gs`** into the Apps Script editor (Extensions → Apps Script)
3. **Set your Sheet ID** in the `SHEET_ID` constant at the top of the file
4. **Save your Claude API key** by running `saveApiKey()` once (replace the placeholder value first)
5. **Create a Gmail label** called `Job Alerts` and filter your LinkedIn/TrueUp job alert emails into it
6. **Set a daily trigger** on `runAllScrapers()` via the Apps Script Triggers menu

## Column Reference (Jobs Tab)

| Column | Field |
|---|---|
| A | Job ID |
| B | Title |
| C | Company |
| D | Location |
| E | Seniority |
| F | Domain |
| G | Source |
| H | Date Posted |
| I | Date Added |
| J | Job URL |
| K | Job Description snippet |
| L | Company Stage |
| M | Salary Estimate |
| N | Status (`New` / `Shortlisted` / `Applied` / `Rejected`) |
| O | Notes |
| P | Alumni connections |

## Target Companies (Greenhouse)

Currently configured for: Zenoti, Cohere Health, InMobi, Postman, SimilarWeb.
Add more by extending the `GREENHOUSE_COMPANIES` array with the company's Greenhouse slug.

## PM Role Filters

Roles are matched using a curated list of PM/strategy keywords (e.g. `product manager`, `chief of staff`, `strategy associate`) and filtered against a noise exclusion list (e.g. `software engineer`, `data scientist`).

## Tech Stack

- **Google Apps Script** (JavaScript runtime)
- **Google Sheets** — data store
- **Gmail API** — job alert email parsing
- **Greenhouse Jobs API** — direct job board scraping
- **Claude API (Anthropic)** — company intel + CV tailoring
- **Google Docs + Drive** — CV output

## Author

Medha Ojha — MBA candidate at INSEAD, product and strategy professional.
