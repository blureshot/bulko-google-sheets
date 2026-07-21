function selectedEmails_() {
  var range = SpreadsheetApp.getActiveRange();
  if (!range) throw new Error("Select a range containing email addresses.");
  var values = range.getDisplayValues();
  var seen = {};
  var emails = [];
  values.forEach(function (row) {
    row.forEach(function (cell) {
      var value = String(cell || "").trim();
      var angle = value.match(/<([^<>\s]+@[^<>\s]+)>/);
      var email = (angle ? angle[1] : value).toLowerCase();
      if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && !seen[email]) {
        seen[email] = true;
        emails.push(email);
      }
    });
  });
  if (!emails.length) throw new Error("The selected range contains no valid email addresses.");
  if (emails.length > 10000) throw new Error("A single import is limited to 10,000 addresses.");
  return emails;
}

function previewSelection() {
  var emails = selectedEmails_();
  return { count: emails.length, sample: emails.slice(0, 5) };
}

function importSelectedSubscribers(input) {
  input = input || {};
  var listName = String(input.listName || "").trim();
  var listId = Number(input.listId || 0);
  if ((!listName && !listId) || (listName && listId)) {
    throw new Error("Enter either a list name or an existing list ID.");
  }
  var payload = { emails: selectedEmails_() };
  if (listName) payload.list_name = listName;
  else payload.subscriber_list_id = listId;
  return bulkoRequest_("post", "/subscribers/import", payload);
}

function launchCampaignFromSelection(input) {
  input = input || {};
  if (input.confirmPermission !== true || String(input.confirmText || "").trim() !== "SEND") {
    throw new Error("Confirm permission and type SEND before launching the campaign.");
  }
  var name = String(input.name || "").trim();
  var subject = String(input.subject || "").trim();
  var body = String(input.body || "").trim();
  if (!name || !subject || !body) throw new Error("Campaign name, subject, and HTML body are required.");
  var payload = {
    name: name,
    subject: subject,
    body: body,
    recipients: selectedEmails_(),
    reply_to: String(input.replyTo || "").trim() || undefined,
    language: input.language === "ru" ? "ru" : "en",
    enable_tracking: input.enableTracking !== false,
  };
  if (!payload.reply_to) delete payload.reply_to;
  return bulkoRequest_("post", "/campaigns/launch", payload);
}

function importRepliesToSheet(input) {
  input = input || {};
  var limit = Math.min(100, Math.max(1, Number(input.limit || 50)));
  var offset = Math.max(0, Number(input.offset || 0));
  var allowed = ["pending", "positive", "negative", "manual_review", "unmatched", "bounce"];
  var status = allowed.indexOf(input.status) >= 0 ? input.status : "";
  var query = "?limit=" + limit + "&offset=" + offset + (status ? "&status=" + encodeURIComponent(status) : "");
  var result = bulkoRequest_("get", "/replies" + query);
  var spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = spreadsheet.getSheetByName("Bulko Replies") || spreadsheet.insertSheet("Bulko Replies");
  var headers = [
    "ID",
    "Campaign ID",
    "Campaign",
    "From",
    "Subject",
    "Body",
    "Status",
    "Confidence",
    "Sentiment",
    "Bounce",
    "Received at",
  ];
  var rows = (result.items || []).map(function (reply) {
    return [
      reply.id,
      reply.campaign_id,
      reply.campaign_name,
      reply.from,
      reply.subject,
      reply.body,
      reply.status,
      reply.confidence,
      reply.sentiment,
      reply.is_bounce,
      reply.received_at,
    ];
  });
  sheet.clearContents();
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight("bold");
  if (rows.length) sheet.getRange(2, 1, rows.length, headers.length).setValues(rows);
  sheet.setFrozenRows(1);
  return { imported: rows.length, total: result.total, sheet: "Bulko Replies" };
}
