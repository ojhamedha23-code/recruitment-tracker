// ============================================================
// PM RECRUITING OS — Complete Script (Sessions 2 + 3)
// ============================================================

const SHEET_ID = "19ZF7Hx8N5b2VtJmHmYFH-aQ1ikJbquXW-VrWxabfsc4";

const GREENHOUSE_COMPANIES = [
  { name: "Zenoti",        slug: "zenoti"       },
  { name: "Cohere Health", slug: "coherehealth" },
  { name: "InMobi",        slug: "inmobi"       },
  { name: "Postman",       slug: "postman"      },
  { name: "SimilarWeb",    slug: "similarweb"   },
];

const PM_KEYWORDS = [
  "product manager",
  "product management",
  "product owner",
  "product lead",
  "product head",
  "product director",
  "product analyst",
  "product operations",
  "product ops",
  "product strategist",
  "product specialist",
  "apm",
  "associate product",
  "group product",
  "head of product",
  "founder's office",
  "founders office",
  "chief of staff",
  "program manager",
  "programme manager",
  "strategy manager",
  "strategy consultant",
  "strategy associate",
  "strategic planning",
  "business strategy",
  "corporate strategy",
  "strategy and operations",
  "general manager",
  "corporate development",
  "innovation strategist",
  "tech strategist",
  "associate manager",
  "manager - strategy",
  "manager, strategy",
  "consumer strategy",
];

const EXCLUDE_KEYWORDS = [
  "software engineer",
  "data engineer",
  "marketing manager",
  "sales manager",
  "graphic designer",
  "ux designer",
  "ui designer",
  "recruiter",
  "finance manager",
  "legal",
  "accounting",
  "content manager",
  "brand manager",
  "supply chain",
  "hardware engineer",
  "mechanical engineer",
  "electrical engineer",
  "devops",
  "data scientist",
];

// ─────────────────────────────────────────────
// SHARED UTILITY FUNCTIONS
// ─────────────────────────────────────────────

function isPmRole(title) {
  var lower = title.toLowerCase();
  var excluded = EXCLUDE_KEYWORDS.some(function(kw) { return lower.includes(kw); });
  if (excluded) return false;
  return PM_KEYWORDS.some(function(kw) { return lower.includes(kw); });
}

function getSeniority(title) {
  var lower = title.toLowerCase();
  if (lower.includes("senior") || lower.includes("sr.")) return "Senior PM";
  if (lower.includes("associate") || lower.includes("apm")) return "APM";
  if (lower.includes("head") || lower.includes("director")) return "Head/Director";
  if (lower.includes("group") || lower.includes("lead")) return "Group PM";
  return "PM";
}

function getDomain(title, department) {
  var text = (title + " " + (department || "")).toLowerCase();
  if (text.includes("fintech") || text.includes("payment") || text.includes("finance")) return "Fintech";
  if (text.includes("health") || text.includes("medical") || text.includes("clinical")) return "Health";
  if (text.includes("consumer") || text.includes("growth")) return "Consumer";
  if (text.includes("platform") || text.includes("infra") || text.includes("data")) return "Platform";
  if (text.includes("b2b") || text.includes("enterprise") || text.includes("saas")) return "B2B SaaS";
  if (text.includes("strategy") || text.includes("chief of staff") || text.includes("founder")) return "Strategy";
  return "Other";
}

function generateJobId(company, jobId) {
  return company.substring(0, 3).toUpperCase() + "-" + jobId;
}

function getExistingUrls(sheet) {
  var data = sheet.getDataRange().getValues();
  var urls = new Set();
  for (var i = 1; i < data.length; i++) {
    if (data[i][9]) urls.add(data[i][9]);
  }
  return urls;
}

// ─────────────────────────────────────────────
// GREENHOUSE SCRAPER
// ─────────────────────────────────────────────

function scrapeGreenhouse() {
  var ss = SpreadsheetApp.openById(SHEET_ID);
  var jobsSheet = ss.getSheetByName("Jobs");

  if (!jobsSheet) {
    Logger.log("❌ Jobs tab not found.");
    return;
  }

  var existingUrls = getExistingUrls(jobsSheet);
  var totalFound = 0;
  var totalWritten = 0;
  var totalSkipped = 0;

  GREENHOUSE_COMPANIES.forEach(function(company) {
    Logger.log("🔍 Scraping: " + company.name);

    try {
      var url = "https://boards-api.greenhouse.io/v1/boards/" + company.slug + "/jobs?content=true";
      var response = UrlFetchApp.fetch(url, { muteHttpExceptions: true });

      if (response.getResponseCode() !== 200) {
        Logger.log("⚠️ Could not reach " + company.name + " — skipping");
        return;
      }

      var data = JSON.parse(response.getContentText());
      var jobs = data.jobs || [];

      Logger.log("   Found " + jobs.length + " total jobs at " + company.name);

      jobs.forEach(function(job) {
        var title = job.title || "";
        if (!isPmRole(title)) return;
        totalFound++;

        var location = (job.location && job.location.name) ? job.location.name : "";
        var locationLower = location.toLowerCase();
        var isRelevant =
          locationLower.includes("bengaluru") ||
          locationLower.includes("bangalore") ||
          locationLower.includes("india") ||
          locationLower.includes("remote") ||
          location === "";

        if (!isRelevant) {
          Logger.log("   ⏭️ Skipping (wrong location): " + title + " — " + location);
          return;
        }

        var jobUrl = "https://boards.greenhouse.io/" + company.slug + "/jobs/" + job.id;
        if (existingUrls.has(jobUrl)) {
          Logger.log("   ⏭️ Already exists: " + title);
          totalSkipped++;
          return;
        }

        var datePosted = job.updated_at ? job.updated_at.substring(0, 10) : "";
        var department = (job.departments && job.departments[0]) ? job.departments[0].name : "";

        var row = [
          generateJobId(company.name, job.id),
          title,
          company.name,
          location || "India",
          getSeniority(title),
          getDomain(title, department),
          "Greenhouse",
          datePosted,
          new Date(),
          jobUrl,
          job.content ? job.content.replace(/<[^>]*>/g, '').substring(0, 500) : "See job URL",
          "",
          "",
          "New",
          ""
        ];

        jobsSheet.appendRow(row);
        existingUrls.add(jobUrl);
        totalWritten++;
        Logger.log("   ✅ Added: " + title + " at " + company.name);
      });

    } catch(e) {
      Logger.log("❌ Error scraping " + company.name + ": " + e.message);
    }
  });

  Logger.log("=== GREENHOUSE SCRAPE COMPLETE ===");
  Logger.log("PM roles found: " + totalFound);
  Logger.log("New roles written: " + totalWritten);
  Logger.log("Duplicates skipped: " + totalSkipped);
}

// ─────────────────────────────────────────────
// GMAIL PARSER
// ─────────────────────────────────────────────

function parseJobAlertEmails() {
  var ss = SpreadsheetApp.openById(SHEET_ID);
  var jobsSheet = ss.getSheetByName("Jobs");

  if (!jobsSheet) {
    Logger.log("❌ Jobs tab not found.");
    return;
  }

  var existingUrls = getExistingUrls(jobsSheet);
  var totalWritten = 0;
  var totalSkipped = 0;

  var label = GmailApp.getUserLabelByName("Job Alerts");
  if (!label) {
    Logger.log("❌ Gmail label 'Job Alerts' not found.");
    return;
  }

  var threads = label.getThreads();
  Logger.log("📬 Found " + threads.length + " email threads in Job Alerts");

  threads.forEach(function(thread) {
    var messages = thread.getMessages();

    messages.forEach(function(message) {
      if (!message.isUnread()) return;

      var from = message.getFrom();
      var subject = message.getSubject();
      var htmlBody = message.getBody();

      Logger.log("📧 Processing: " + subject);

      var jobs = [];

      if (from.includes("linkedin.com") || 
    from.includes("jobs-noreply") || 
    from.includes("jobalerts-noreply")) {
  jobs = parseLinkedInEmail(htmlBody, subject);

      } else if (from.includes("trueup") || subject.toLowerCase().includes("trueup")) {
        jobs = parseTrueUpEmail(htmlBody);
      } else {
        Logger.log("   ⏭️ Unknown source: " + from);
      }

      jobs.forEach(function(job) {
        if (existingUrls.has(job.url)) {
          Logger.log("   ⏭️ Already exists: " + job.title);
          totalSkipped++;
          return;
        }

        var row = [
          "EMAIL-" + Utilities.getUuid().substring(0, 8).toUpperCase(),
          job.title,
          job.company,
          job.location,
          getSeniority(job.title),
          getDomain(job.title, ""),
          job.source,
          new Date(),
          new Date(),
          job.url,
          "",
          "",
          "",
          "New",
          "",
          job.alumni || ""  // Column P = Alumni
        ];

        jobsSheet.appendRow(row);
        existingUrls.add(job.url);
        totalWritten++;
        Logger.log("   ✅ Added: " + job.title + " at " + job.company);
      });

      message.markRead();
    });
  });

  Logger.log("=== EMAIL PARSE COMPLETE ===");
  Logger.log("New roles written: " + totalWritten);
  Logger.log("Duplicates skipped: " + totalSkipped);
}

function parseLinkedInEmail(htmlBody, subject) {
  var jobs = [];
  try {

    // STEP 1: Strip HTML to plain text first
    var plainText = htmlBody
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/p>/gi, '\n')
      .replace(/<\/div>/gi, '\n')
      .replace(/<\/td>/gi, '\n')
      .replace(/<\/tr>/gi, '\n')
      .replace(/<[^>]*>/g, '')
      .replace(/&amp;/g, '&')
      .replace(/&nbsp;/g, ' ')
      .replace(/&#\d+;/g, '')
      .replace(/\r/g, '');

    // STEP 2: Extract job IDs from raw HTML before stripping
    var jobIds = [];
    var idPattern = /linkedin\.com\/(?:comm\/)?jobs\/view\/(\d{7,12})/g;
    var idMatch;
    while ((idMatch = idPattern.exec(htmlBody)) !== null) {
      var id = idMatch[1];
      if (jobIds.indexOf(id) === -1) {
        jobIds.push(id);
      }
    }

    Logger.log("   Job IDs extracted: " + jobIds.join(', '));

    if (jobIds.length === 0) {
      Logger.log("   ⚠️ No LinkedIn job IDs found");
      return jobs;
    }

    // STEP 3: Split plain text into clean lines
    var lines = plainText
      .split('\n')
      .map(function(l) { return l.trim(); })
      .filter(function(l) { return l.length > 2; });

    Logger.log("   Plain text lines count: " + lines.length);
    Logger.log("   First 20 lines: " + JSON.stringify(lines.slice(0, 20)));

    // STEP 4: Find PM role lines and extract title + company
    // Clean subject for comparison
var cleanSubject = subject ? subject.replace(/['"""'']/g, '').toLowerCase().trim() : "";

for (var i = 0; i < lines.length; i++) {
  var line = lines[i];
  // Skip if this line matches the subject — prevents subject being added as a role
  if (line.toLowerCase().trim() === cleanSubject) continue;
  // Skip LinkedIn boilerplate lines
  if (line.toLowerCase().includes("your job alert for") ||
      line.toLowerCase().includes("new jobs in") ||
      line.toLowerCase().includes("match your preferences") ||
      line.toLowerCase().includes("results from") ||
      line.toLowerCase().includes("your saved job") ||
      line.toLowerCase().includes("your other saved") ||
      line.toLowerCase().includes("see all jobs") ||
      line.toLowerCase().includes("install linkedin") ||
      line.toLowerCase().includes("this email was intended") ||
      line.toLowerCase().includes("easy apply") ||
      line.toLowerCase().includes("actively recruiting") ||
      line.toLowerCase().includes("your job alert has been created") ||
      line.toLowerCase().includes("has been created") ||
      line.toLowerCase().includes("you'll receive notifications") ||
      line.toLowerCase().includes("you\u2019ll receive notifications") ||
      line.toLowerCase().includes("©")) continue;

  if (isPmRole(line) && line.length < 120) {
        var title = line.trim();
        var company = "See LinkedIn";
        var location = "Bengaluru, India";

        // Look up to 5 lines after title for company · location + alumni
        var alumni = "";

        for (var k = i + 1; k <= i + 5 && k < lines.length; k++) {
          var nextLine = lines[k];

          // Decode &middot; before checking
          var decodedLine = nextLine.replace(/&middot;/gi, '·').replace(/&#183;/g, '·');

          // Capture alumni — appears after company line
          if (decodedLine.toLowerCase().includes('school alum')) {
            var alumniMatch = decodedLine.match(/(\d+)\s+school\s+alum/i);
            if (alumniMatch) alumni = alumniMatch[1] + " school alumni";
            continue; // keep scanning, don't break
          }

          // Skip noise but keep scanning
          if (decodedLine.toLowerCase().includes('connection') ||
              decodedLine.toLowerCase().includes('easy apply') ||
              decodedLine.toLowerCase().includes('recruiting') ||
              decodedLine.toLowerCase().includes('fast growing') ||
              decodedLine.length > 150) continue;

          // Stop if we hit the next job title
          if (isPmRole(decodedLine) && decodedLine.length < 120 && company !== "See LinkedIn") break;

          // Extract company and location from "Company · Location" line
          if (decodedLine.includes('·') && company === "See LinkedIn") {
            var parts = decodedLine.split('·');
            company = parts[0].trim();
            location = parts[1] ? parts[1].replace(/\(.*?\)/g, '').trim() : "";
            // Don't break — keep scanning for alumni after this line
            continue;
          }

          // Plain company name fallback
          if (company === "See LinkedIn" &&
              decodedLine.length > 2 &&
              decodedLine.length < 80 &&
              !isPmRole(decodedLine)) {
            company = decodedLine.trim();
            continue;
          }
        }

        // If &middot; wasn't decoded earlier and is still in company, split it out
        if (company.includes('&middot;') || company.includes('·')) {
          var compParts = company.replace(/&middot;/gi, '·').split('·');
          company = compParts[0].trim();
          if (!location && compParts[1]) {
            location = compParts[1].replace(/\(.*?\)/g, '').trim();
          }
        }

        // Clean noise from company name
        company = company
          .replace(/Easy Apply/gi, '')
          .replace(/Actively recruiting/gi, '')
          .replace(/Fast growing/gi, '')
          .replace(/1 connection/gi, '')
          .replace(/\d+ connections/gi, '')
          .replace(/school alum/gi, '')
          .trim();

        if (!company || company.length < 2) company = "See LinkedIn";

        // Assign a job URL — use next available job ID
        var jobUrl = "https://www.linkedin.com/jobs/view/" + (jobIds[jobs.length] || jobIds[0]);

        jobs.push({
          title: title,
          company: company,
          location: location || "See email",
          url: jobUrl,
          source: "LinkedIn",
          alumni: alumni
        });

        Logger.log("   ✅ Parsed: " + title + " at " + company);
      }
    }

    if (jobs.length === 0) {
      Logger.log("   ⚠️ No PM roles extracted. Check plain text lines above.");
    }

  } catch(e) {
    Logger.log("   ❌ LinkedIn parse error: " + e.message);
  }
  return jobs;
}

function parseTrueUpEmail(htmlBody) {
  var jobs = [];
  try {
    var urlPattern = /https:\/\/(?:www\.)?trueup\.io\/jobs\/[a-zA-Z0-9\-]+/g;
    var urls = [];
    var urlMatch;
    while ((urlMatch = urlPattern.exec(htmlBody)) !== null) {
      if (!urls.includes(urlMatch[0])) urls.push(urlMatch[0]);
    }

    if (urls.length === 0) {
      Logger.log("   ⚠️ No job URLs found in TrueUp email");
      return jobs;
    }

    urls.forEach(function(url) {
      var urlIndex = htmlBody.indexOf(url);
      var surrounding = htmlBody.substring(Math.max(0, urlIndex - 600), urlIndex + 200)
        .replace(/<[^>]*>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

      var parts = surrounding.split(/\s{2,}/).filter(function(p) { return p.trim().length > 2; });
      var lastParts = parts.slice(-5);

      var title = "";
      var company = "";
      var location = "Bengaluru, India";

      lastParts.forEach(function(part) {
        var lower = part.toLowerCase();
        if (isPmRole(part) && title === "") {
          title = part.trim();
        } else if (lower.includes("bengaluru") || lower.includes("bangalore") || lower.includes("india") || lower.includes("remote")) {
          location = part.trim();
        } else if (title !== "" && company === "" && part.length > 2 && part.length < 80) {
          company = part.trim();
        }
      });

      if (title && title.length > 3) {
        jobs.push({ title: title, company: company || "See TrueUp", location: location, url: url, source: "TrueUp" });
      }
    });

    Logger.log("   📋 TrueUp: extracted " + jobs.length + " PM roles");
  } catch(e) {
    Logger.log("   ❌ TrueUp parse error: " + e.message);
  }
  return jobs;
}

// ─────────────────────────────────────────────
// MASTER FUNCTION — daily trigger calls this
// ─────────────────────────────────────────────

function runAllScrapers() {
  Logger.log("🚀 Starting full scrape — " + new Date());
  // scrapeGreenhouse();
  parseJobAlertEmails();
  Logger.log("✅ Full scrape complete — " + new Date());
}

// ─────────────────────────────────────────────
// API KEY STORAGE — run once
// ─────────────────────────────────────────────

function saveApiKey() {
  var apiKey = "Securely-placed";
  PropertiesService.getScriptProperties().setProperty('CLAUDE_API_KEY', apiKey);
  Logger.log("✅ API key saved securely.");
}



// ============================================================
// PM RECRUITING OS — Session 4: Claude API (Complete)
// ============================================================

// ─────────────────────────────────────────────
// CORE: Call Claude API
// ─────────────────────────────────────────────

function callClaude(prompt) {
  var apiKey = PropertiesService.getScriptProperties().getProperty('CLAUDE_API_KEY');
  if (!apiKey) {
    Logger.log("❌ Claude API key not found. Run saveApiKey() first.");
    return null;
  }

  var payload = {
    model: "claude-sonnet-4-20250514",
    max_tokens: 1000,
    messages: [{ role: "user", content: prompt }]
  };

  var options = {
    method: "post",
    contentType: "application/json",
    headers: {
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01"
    },
    payload: JSON.stringify(payload),
    muteHttpExceptions: true
  };

  try {
    var response = UrlFetchApp.fetch("https://api.anthropic.com/v1/messages", options);
    var result = JSON.parse(response.getContentText());
    if (result.content && result.content[0] && result.content[0].text) {
      return result.content[0].text.trim();
    } else {
      Logger.log("⚠️ Unexpected Claude response: " + JSON.stringify(result));
      return null;
    }
  } catch(e) {
    Logger.log("❌ Claude API error: " + e.message);
    return null;
  }
}

// ─────────────────────────────────────────────
// HELPER: Extract field from Claude's response
// ─────────────────────────────────────────────

function extractField(text, fieldName) {
  var pattern = new RegExp(fieldName + ":\\s*(.+)");
  var match = text.match(pattern);
  return match ? match[1].trim() : "Not available";
}

// ─────────────────────────────────────────────
// ON-DEMAND INTEL
// Runs only for shortlisted roles, not all roles
// ─────────────────────────────────────────────

function enrichShortlistedCompanies() {
  var ss = SpreadsheetApp.openById(SHEET_ID);
  var jobsSheet = ss.getSheetByName("Jobs");
  var intelSheet = ss.getSheetByName("Company Intel");

  if (!jobsSheet || !intelSheet) {
    Logger.log("❌ Required tabs not found.");
    return;
  }

  // Get already enriched companies so we never repeat API calls
  var intelData = intelSheet.getDataRange().getValues();
  var enrichedCompanies = new Set();
  for (var i = 1; i < intelData.length; i++) {
    if (intelData[i][0]) enrichedCompanies.add(intelData[i][0].toString().toLowerCase());
  }

  // Scan Jobs tab for rows with Status = "Shortlisted"
  var jobsData = jobsSheet.getDataRange().getValues();
  var companyRowMap = {};

  for (var j = 1; j < jobsData.length; j++) {
    var status = jobsData[j][13];  // Column N = Status
    var company = jobsData[j][2];  // Column C = Company
    if (!company) continue;

    var isShortlisted = status && status.toString().toLowerCase() === "shortlisted";
    var alreadyEnriched = enrichedCompanies.has(company.toString().toLowerCase());

    if (isShortlisted && !alreadyEnriched) {
      if (!companyRowMap[company]) companyRowMap[company] = [];
      companyRowMap[company].push(j + 1); // +1 because sheet rows are 1-indexed
    }
  }

  var companiesToEnrich = Object.keys(companyRowMap);
  Logger.log("📊 Shortlisted companies to enrich: " + companiesToEnrich.length);

  if (companiesToEnrich.length === 0) {
    Logger.log("ℹ️ No new shortlisted companies found.");
    Logger.log("ℹ️ To test: set any row's Status column to 'Shortlisted' and run again.");
    return;
  }

  companiesToEnrich.forEach(function(company) {
    Logger.log("🤖 Enriching: " + company);

    var intelPrompt =
      "You are helping a PM job applicant research a company before applying.\n\n" +
      "Company: " + company + "\n\n" +
      "Return EXACTLY this format with no extra text:\n" +
      "WHAT_THEY_DO: [1 sentence — what the product does and who the customer is]\n" +
      "STAGE_AND_FUNDING: [funding stage, latest round amount if known, investors if notable]\n" +
      "RECENT_NEWS: [most notable recent product launch, hiring surge, or company news]\n" +
      "CULTURE_SIGNAL: [interview style, work culture, Glassdoor sentiment if known]\n" +
      "COMPANY_STAGE_TAG: [exactly one of: Seed, Series A, Series B, Series C, Series D+, Public, Unknown]\n" +
      "SALARY_ESTIMATE: [PM salary range in LPA for Bengaluru India. Format: ₹XX-XX LPA]\n\n" +
      "Be concise. If you don't know something say 'Not publicly available'. Do not fabricate.";

    var intelResponse = callClaude(intelPrompt);

    if (!intelResponse) {
      Logger.log("   ❌ No response for: " + company);
      return;
    }

    // Parse each field from Claude's structured response
    var whatTheyDo     = extractField(intelResponse, "WHAT_THEY_DO");
    var stageAndFunding = extractField(intelResponse, "STAGE_AND_FUNDING");
    var recentNews     = extractField(intelResponse, "RECENT_NEWS");
    var cultureSignal  = extractField(intelResponse, "CULTURE_SIGNAL");
    var companyStageTag = extractField(intelResponse, "COMPANY_STAGE_TAG");
    var salaryEstimate = extractField(intelResponse, "SALARY_ESTIMATE");

    // Write to Company Intel tab
    intelSheet.appendRow([
      company,
      whatTheyDo,
      stageAndFunding,
      recentNews,
      cultureSignal,
      new Date()
    ]);

    // Update Company Stage + Salary in Jobs tab for all rows of this company
    var rowsToUpdate = companyRowMap[company] || [];
    rowsToUpdate.forEach(function(rowNum) {
      jobsSheet.getRange(rowNum, 12).setValue(companyStageTag); // Column L = Company Stage
      jobsSheet.getRange(rowNum, 13).setValue(salaryEstimate);  // Column M = Salary
    });

    enrichedCompanies.add(company.toLowerCase());
    Logger.log("   ✅ Done: " + company);
    Logger.log("   Stage: " + companyStageTag + " | Salary: " + salaryEstimate);

    Utilities.sleep(1000); // 1 second pause between companies to avoid rate limits
  });

  Logger.log("=== INTEL ENRICHMENT COMPLETE ===");
}

// ─────────────────────────────────────────────
// UPDATED MASTER FUNCTION
// Morning scrape only — intel runs on demand
// ─────────────────────────────────────────────

function runAllScrapers() {
  Logger.log("🚀 Starting morning scrape — " + new Date());
  scrapeGreenhouse();
  parseJobAlertEmails();
  Logger.log("✅ Scrape complete — " + new Date());
  Logger.log("ℹ️ To enrich intel: shortlist a role then run enrichShortlistedCompanies()");
}


// ============================================================
// PM RECRUITING OS — Session 5+7: Web App + CV Tailoring
// ============================================================

// ─────────────────────────────────────────────
// WEB APP ENDPOINT
// Receives requests from Lovable dashboard
// ─────────────────────────────────────────────

function doPost(e) {
  try {
    var params = JSON.parse(e.postData.contents);
    var action = params.action;
    var jobId = params.jobId;
    var value = params.value || "";

    Logger.log("📥 Action: " + action + " | Job: " + jobId);

    if (action === "updateStatus") {
      updateJobStatus(jobId, value);
      return buildResponse({ success: true, message: "Status updated to " + value });
    }

    if (action === "saveNote") {
      saveJobNote(jobId, value);
      return buildResponse({ success: true, message: "Note saved" });
    }

    if (action === "enrichCompany") {
      var company = params.company;
      triggerEnrichForCompany(company, jobId);
      return buildResponse({ success: true, message: "Enrichment triggered for " + company });
    }

    if (action === "generateCV") {
  var docUrl = generateTailoredCV(jobId);
  if (docUrl) {
    return buildResponse({ 
      success: true, 
      message: "CV generated",
      docUrl: docUrl
    });
  } else {
    return buildResponse({ success: false, message: "CV generation failed" });
  }
}

    return buildResponse({ success: false, message: "Unknown action: " + action });

  } catch(e) {
    return buildResponse({ success: false, message: "Error: " + e.message });
  }
}

function doGet(e) {
  return buildResponse({ success: true, message: "Shortlist API is live" });
}

function buildResponse(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}

// ─────────────────────────────────────────────
// ACTION: Update job status
// ─────────────────────────────────────────────

function updateJobStatus(jobId, newStatus) {
  var ss = SpreadsheetApp.openById(SHEET_ID);
  var jobsSheet = ss.getSheetByName("Jobs");
  var data = jobsSheet.getDataRange().getValues();

  for (var i = 1; i < data.length; i++) {
    if (data[i][0] && data[i][0].toString() === jobId.toString()) {
      jobsSheet.getRange(i + 1, 14).setValue(newStatus); // Column N
      Logger.log("✅ Status updated: " + jobId + " → " + newStatus);

      // Auto-trigger intel when shortlisting
      if (newStatus === "Shortlisted") {
        var company = data[i][2];
        triggerEnrichForCompany(company, jobId);
      }
      return;
    }
  }
  Logger.log("⚠️ Job ID not found: " + jobId);
}

// ─────────────────────────────────────────────
// ACTION: Save note
// ─────────────────────────────────────────────

function saveJobNote(jobId, note) {
  var ss = SpreadsheetApp.openById(SHEET_ID);
  var jobsSheet = ss.getSheetByName("Jobs");
  var data = jobsSheet.getDataRange().getValues();

  for (var i = 1; i < data.length; i++) {
    if (data[i][0] && data[i][0].toString() === jobId.toString()) {
      jobsSheet.getRange(i + 1, 15).setValue(note); // Column O
      Logger.log("✅ Note saved for: " + jobId);
      return;
    }
  }
  Logger.log("⚠️ Job ID not found: " + jobId);
}

// ─────────────────────────────────────────────
// ACTION: Enrich one specific company
// ─────────────────────────────────────────────

function triggerEnrichForCompany(company, jobId) {
  var ss = SpreadsheetApp.openById(SHEET_ID);
  var jobsSheet = ss.getSheetByName("Jobs");
  var intelSheet = ss.getSheetByName("Company Intel");

  // Check if already enriched
  var intelData = intelSheet.getDataRange().getValues();
  for (var i = 1; i < intelData.length; i++) {
    if (intelData[i][0] &&
        intelData[i][0].toString().toLowerCase() === company.toLowerCase()) {
      Logger.log("ℹ️ Already enriched: " + company);
      return;
    }
  }

  Logger.log("🤖 Enriching: " + company);

  var intelPrompt =
    "You are helping a PM job applicant research a company before applying.\n\n" +
    "Company: " + company + "\n\n" +
    "Return EXACTLY this format with no extra text:\n" +
    "WHAT_THEY_DO: [1 sentence — what the product does and who the customer is]\n" +
    "STAGE_AND_FUNDING: [funding stage, latest round amount if known, investors if notable]\n" +
    "RECENT_NEWS: [most notable recent product launch, hiring surge, or company news]\n" +
    "CULTURE_SIGNAL: [interview style, work culture, Glassdoor sentiment if known]\n" +
    "COMPANY_STAGE_TAG: [exactly one of: Seed, Series A, Series B, Series C, Series D+, Public, Unknown]\n" +
    "SALARY_ESTIMATE: [PM salary range in LPA for Bengaluru India. Format: ₹XX-XX LPA]\n\n" +
    "Be concise. If unsure say 'Not publicly available'. Do not fabricate.";

  var intelResponse = callClaude(intelPrompt);
  if (!intelResponse) return;

  var whatTheyDo      = extractField(intelResponse, "WHAT_THEY_DO");
  var stageAndFunding = extractField(intelResponse, "STAGE_AND_FUNDING");
  var recentNews      = extractField(intelResponse, "RECENT_NEWS");
  var cultureSignal   = extractField(intelResponse, "CULTURE_SIGNAL");
  var companyStageTag = extractField(intelResponse, "COMPANY_STAGE_TAG");
  var salaryEstimate  = extractField(intelResponse, "SALARY_ESTIMATE");

  intelSheet.appendRow([
    company, whatTheyDo, stageAndFunding,
    recentNews, cultureSignal, new Date()
  ]);

  // Update all rows for this company in Jobs tab
  var jobsData = jobsSheet.getDataRange().getValues();
  for (var j = 1; j < jobsData.length; j++) {
    if (jobsData[j][2] &&
        jobsData[j][2].toString().toLowerCase() === company.toLowerCase()) {
      jobsSheet.getRange(j + 1, 12).setValue(companyStageTag);
      jobsSheet.getRange(j + 1, 13).setValue(salaryEstimate);
    }
  }

  Logger.log("✅ Enriched: " + company + " | " + companyStageTag + " | " + salaryEstimate);
}

// ─────────────────────────────────────────────
// ACTION: Generate tailored CV
// ─────────────────────────────────────────────

function generateTailoredCV(jobId) {
  var ss = SpreadsheetApp.openById(SHEET_ID);
  var jobsSheet = ss.getSheetByName("Jobs");
  var appsSheet = ss.getSheetByName("Applications");

  // Find the job row
  var jobsData = jobsSheet.getDataRange().getValues();
  var jobRow = null;

  for (var i = 1; i < jobsData.length; i++) {
    if (jobsData[i][0] && jobsData[i][0].toString() === jobId.toString()) {
      jobRow = jobsData[i];
      break;
    }
  }

  if (!jobRow) {
    Logger.log("❌ Job not found: " + jobId);
    return null;
  }

  var title       = jobRow[1];  // Column B
  var company     = jobRow[2];  // Column C
  var description = jobRow[10]; // Column K

  // Clean company name — remove &middot; and location
  company = company
    .replace(/&middot;.*/i, '')
    .replace(/·.*/i, '')
    .trim();

  Logger.log("📝 Generating CV: " + title + " at " + company);

  var baseCV =
    "MEDHA OJHA\n" +
    "linkedin.com/in/medhaojha | medha.ojha@insead.edu\n\n" +
    "SUMMARY\n" +
    "Product and strategy professional with 7+ years experience across AI startups, banking and social impact. " +
    "Technical execution and cross-functional leadership to drive efficiency and growth in ambiguous high-growth environments. " +
    "Currently pursuing MBA at INSEAD.\n\n" +
    "EDUCATION\n" +
    "INSEAD Singapore — MBA Class of July 2026 (2025-present)\n" +
    "- Grab Product Games 2025: Proposed fintech product for APAC with validated business case and prototype\n" +
    "- Built talent risk ML model identifying attrition patterns, estimated $8-12M USD annual HR cost savings\n" +
    "- President, Women in Business Club\n\n" +
    "Ashoka University — Post Graduate Diploma in Liberal Arts (2019-2020)\n" +
    "- Outstanding Project Award for Agri-financing product strategy across 344 rural locations\n\n" +
    "VIT Chennai — B.Tech Electrical & Electronics Engineering (2013-2017)\n\n" +
    "EXPERIENCE\n" +
    "ADYA AI — Associate Product Manager (2025)\n" +
    "- Owned product lifecycle for three AI Agents: customer support, marketing, data analytics\n" +
    "- Secured €215K contract with US-energy client through requirements analysis and C-suite demos\n" +
    "- Reduced new-client onboarding by 5 days via standardized workflows and training\n" +
    "- Led RFP creation and demos for 15+ clients across energy, healthcare, F&B, technology\n\n" +
    "THE NUDGE INSTITUTE — Manager (2024-2025)\n" +
    "- Consulted two Agri-tech clients on scale-up via evaluation with 1,000+ farmers, 9 partners\n" +
    "- Advised government on €32M startup investing program, impact framework for 80+ startups\n\n" +
    "THE NUDGE INSTITUTE — Associate Manager (2022-2024)\n" +
    "- Published two product evaluations with 45+ Agri-startups, 30 non-profits, 11 research institutes\n" +
    "- Secured €371K in project funding through proposals and program pitches\n\n" +
    "TECHNOSERVE — Senior Project Management Associate (2021-2022)\n" +
    "- Increased digital literacy by 40% for 2,000 rural women with 42-member team\n\n" +
    "TECHNOSERVE — Project Management Associate (2020-2021)\n" +
    "- Increased farming income by 25% for 8,000+ farmers via KPI monitoring framework\n" +
    "- Reduced reporting times by 15 days/quarter via automated data collection\n\n" +
    "BANK OF AMERICA — Senior Technical Associate (2017-2019)\n" +
    "- Reduced Singapore securities settlement T+3 to T+2 via optimized SQL data pipeline\n" +
    "- Silver Award for regulatory compliance delivery during high-stakes system migration\n\n" +
    "SKILLS\n" +
    "Product lifecycle management, ML analytics, LLM evaluation, AI tools (Claude, Lovable, Base44), " +
    "user research, product due diligence, data analytics, SQL";

  var cvPrompt =
    "You are an expert PM recruiter and CV writer.\n\n" +
    "JOB TITLE: " + title + "\n" +
    "COMPANY: " + company + "\n" +
    "JOB DESCRIPTION:\n" + (description || "Not available — use company and role to infer requirements") + "\n\n" +
    "CANDIDATE BASE CV:\n" + baseCV + "\n\n" +
    "INSTRUCTIONS:\n" +
    "1. Identify the top 3 themes this JD emphasizes — output these ONLY as a comment at the very top starting with // TOP THEMES: so they can be stripped later\n" +
    "2. Output the CV in EXACTLY this order and structure:\n" +
    "   - Name (centered)\n" +
    "   - Contact line (centered)\n" +
    "   - SUMMARY section\n" +
    "   - EXPERIENCE section (most recent first, include company location and one-line company descriptor in italics)\n" +
    "   - EDUCATION section\n" +
    "   - ADDITIONAL INFORMATION section\n" +
    "3. Reorder and reword experience bullets to foreground most relevant work for the JD themes\n" +
    "4. Rewrite summary (max 2 sentences) mirroring company language\n" +
    "5. Keep ALL facts, metrics, dates, locations exactly as in original — do NOT fabricate\n" +
    "6. Format each experience entry as:\n" +
    "   COMPANY NAME    Location\n" +
    "   Company descriptor in italics\n" +
    "   Job Title    Date range\n" +
    "   • Bullet 1\n" +
    "   • Bullet 2\n" +
    "7. Always include this ADDITIONAL INFORMATION section at the end:\n" +
    "   • Nationality: Indian\n" +
    "   • Languages: Hindi (Native), English (Fluent)\n" +
    "   • Achievements: Business Event Judge at Enduro Student India (2018-2019)\n" +
    "   • Technical Skills: Machine learning models, AI product management, LLM evaluation\n" +
    "   • Personal Interests: Conducting cultural food tours, yoga, Indian folk dancing\n\n" +
    "Output ONLY the CV text. No preamble, no explanation.";

  var tailoredCV = callClaude(cvPrompt);

  if (!tailoredCV) {
    Logger.log("❌ CV generation failed: " + jobId);
    return null;
  }

  // ─────────────────────────────────────────────
  // Create Google Doc in your CV folder
  // ─────────────────────────────────────────────

  var FOLDER_ID = "1ncvwVhKgz80CjlhPs1TR0ECAT3fv8i6z";
  var today = Utilities.formatDate(new Date(), "Asia/Kolkata", "yyyy-MM-dd");
  var docName = company + " — " + title + " — " + today;

  // Create the doc
  var doc = DocumentApp.create(docName);
  var body = doc.getBody();

  // ─────────────────────────────────────────────
  // Create Google Doc in CV folder
  // ─────────────────────────────────────────────

  var FOLDER_ID = "1ncvwVhKgz80CjlhPs1TR0ECAT3fv8i6z";
  var today = Utilities.formatDate(new Date(), "Asia/Kolkata", "yyyy-MM-dd");
  var docName = company + " — " + title + " — " + today;

  var doc = DocumentApp.create(docName);
  var body = doc.getBody();

  // Set document margins
  body.setMarginTop(36);
  body.setMarginBottom(36);
  body.setMarginLeft(54);
  body.setMarginRight(54);

  // Remove TOP THEMES comment line from output
  var cvText = tailoredCV.replace(/\/\/\s*TOP THEMES:.*\n?/i, '').trim();
  var lines = cvText.split('\n');

  var inExperience = false;
  var isFirstLine = true;
  var isSecondLine = false;

  lines.forEach(function(line) {
    line = line.trim();

    if (!line) {
      if (!isFirstLine) body.appendParagraph('').setSpacingAfter(2);
      return;
    }

    // Name line — large, bold, centered
    if (isFirstLine) {
      var namePara = body.appendParagraph(line);
      namePara.setBold(true);
      namePara.setFontSize(14);
      namePara.setAlignment(DocumentApp.HorizontalAlignment.CENTER);
      namePara.setSpacingAfter(2);
      isFirstLine = false;
      isSecondLine = true;
      return;
    }

    // Contact line — small, centered
    if (isSecondLine) {
      var contactPara = body.appendParagraph(line);
      contactPara.setFontSize(9);
      contactPara.setAlignment(DocumentApp.HorizontalAlignment.CENTER);
      contactPara.setSpacingAfter(8);
      isSecondLine = false;
      return;
    }

    // Section headers — all caps, bold, with bottom border simulation
    if (line === line.toUpperCase() && 
        line.length > 3 && 
        !line.startsWith('•') && 
        !line.startsWith('-') &&
        !line.match(/^\d/) &&
        line !== line.toLowerCase()) {
      var sectionPara = body.appendParagraph(line);
      sectionPara.setBold(true);
      sectionPara.setFontSize(10);
      sectionPara.setSpacingBefore(10);
      sectionPara.setSpacingAfter(3);
      // Underline section headers to match reference CV
      sectionPara.editAsText().setUnderline(true);
      return;
    }

    // Bullet points
    if (line.startsWith('•') || line.startsWith('-')) {
      var bulletText = line.replace(/^[•\-]\s*/, '');
      var bulletPara = body.appendParagraph('• ' + bulletText);
      bulletPara.setFontSize(9);
      bulletPara.setIndentFirstLine(0);
      bulletPara.setIndentStart(18);
      bulletPara.setSpacingAfter(2);
      return;
    }

    // Company descriptor lines (italic — lines that describe what a company does)
    if (line.startsWith('Indian ') || 
        line.startsWith('US-') || 
        line.startsWith('A US') ||
        line.includes('headquartered') ||
        line.includes('non-profit') ||
        line.includes('startup that')) {
      var descPara = body.appendParagraph(line);
      descPara.setItalic(true);
      descPara.setFontSize(9);
      descPara.setSpacingAfter(1);
      return;
    }

    // Regular lines (job titles, company names, education entries)
    var regularPara = body.appendParagraph(line);
    regularPara.setFontSize(9);
    regularPara.setSpacingAfter(2);

    // Bold job title lines (lines with date ranges)
    if (line.match(/\d{4}\s*[-–]\s*(\d{4}|present)/i)) {
      regularPara.setBold(true);
    }
  });

  // Move to CV folder
  var file = DriveApp.getFileById(doc.getId());
  var folder = DriveApp.getFolderById(FOLDER_ID);
  folder.addFile(file);
  DriveApp.getRootFolder().removeFile(file);

  var docUrl = doc.getUrl();
  Logger.log("✅ Google Doc created: " + docUrl);

  // Save to Applications tab — URL in Column D
  appsSheet.appendRow([
    jobId,
    company,
    title,
    docUrl,        // Column D = Google Doc URL (clickable link)
    "",            // Column E = Cover note (future)
    new Date()     // Column F = Date generated
  ]);

  Logger.log("✅ CV saved to Applications tab and Google Drive folder");
  return docUrl;  // Return URL so Lovable can open it
}

function testCVGeneration() {
  var result = generateTailoredCV("EMAIL-2A580C56");
  Logger.log("Result: " + result);
}

