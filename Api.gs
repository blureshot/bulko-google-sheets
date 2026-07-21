var BULKO_API_BASE_ = "https://bulko.io/api/v1";
var BULKO_API_KEY_PROPERTY_ = "BULKO_API_KEY";

function bulkoApiKey_() {
  var key = PropertiesService.getUserProperties().getProperty(BULKO_API_KEY_PROPERTY_);
  if (!key) {
    throw new Error("Connect a Bulko API key first.");
  }
  return key;
}

function bulkoRequest_(method, path, payload, keyOverride) {
  var options = {
    method: method,
    headers: {
      Authorization: "Bearer " + (keyOverride || bulkoApiKey_()),
      Accept: "application/json",
    },
    muteHttpExceptions: true,
  };
  if (payload !== undefined && payload !== null) {
    options.contentType = "application/json";
    options.payload = JSON.stringify(payload);
  }
  var response = UrlFetchApp.fetch(BULKO_API_BASE_ + path, options);
  var status = response.getResponseCode();
  var text = response.getContentText();
  var data;
  try {
    data = text ? JSON.parse(text) : {};
  } catch (error) {
    throw new Error("Bulko returned an invalid response (HTTP " + status + ").");
  }
  if (status < 200 || status >= 300) {
    var apiError = data && data.error;
    var message =
      (apiError && typeof apiError === "object" && (apiError.message || apiError.code)) ||
      (typeof apiError === "string" && apiError) ||
      data.message ||
      "Bulko API error (HTTP " + status + ")";
    throw new Error(message);
  }
  return data;
}

function saveApiKey(apiKey) {
  var key = String(apiKey || "").trim();
  if (!/^bulko_live_[A-Za-z0-9_-]{20,}$/.test(key)) {
    throw new Error("Enter a valid Bulko API key beginning with bulko_live_.");
  }
  var balance = bulkoRequest_("get", "/account/balance", null, key);
  PropertiesService.getUserProperties().setProperty(BULKO_API_KEY_PROPERTY_, key);
  return { connected: true, balance: balance.balance };
}

function disconnectBulko() {
  PropertiesService.getUserProperties().deleteProperty(BULKO_API_KEY_PROPERTY_);
  return { connected: false };
}

function getBulkoConnection() {
  var key = PropertiesService.getUserProperties().getProperty(BULKO_API_KEY_PROPERTY_);
  if (!key) return { connected: false };
  try {
    var result = bulkoRequest_("get", "/account/balance");
    return { connected: true, balance: result.balance };
  } catch (error) {
    return { connected: false, error: error.message };
  }
}

function getCampaignStats(campaignId) {
  var id = Number(campaignId);
  if (!Number.isInteger(id) || id < 1) throw new Error("Enter a valid campaign ID.");
  return bulkoRequest_("get", "/campaigns/" + id + "/stats");
}
