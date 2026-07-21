const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

function harness(values = [["Alex@example.com", "Sam <sam@example.com>", "alex@example.com"]]) {
  const properties = new Map();
  const calls = [];
  const context = {
    console,
    JSON,
    Number,
    String,
    Error,
    PropertiesService: {
      getUserProperties: () => ({
        getProperty: (key) => properties.get(key) || null,
        setProperty: (key, value) => properties.set(key, value),
        deleteProperty: (key) => properties.delete(key),
      }),
    },
    UrlFetchApp: {
      fetch: (url, options) => {
        calls.push({ url, options });
        return {
          getResponseCode: () => 200,
          getContentText: () => JSON.stringify({ success: true, balance: { email_credits: 12 } }),
        };
      },
    },
    SpreadsheetApp: {
      getActiveRange: () => ({ getDisplayValues: () => values }),
    },
  };
  vm.createContext(context);
  for (const file of ["Api.gs", "Sheets.gs"]) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, "..", file), "utf8"), context, { filename: file });
  }
  return { context, calls, properties };
}

test("validates the key against Bulko before storing it", () => {
  const fixture = harness();
  const key = `bulko_live_${"a".repeat(24)}`;
  const result = fixture.context.saveApiKey(key);
  assert.equal(result.connected, true);
  assert.equal(fixture.properties.get("BULKO_API_KEY"), key);
  assert.equal(fixture.calls[0].url, "https://bulko.io/api/v1/account/balance");
  assert.equal(fixture.calls[0].options.headers.Authorization, `Bearer ${key}`);
});

test("extracts and deduplicates email addresses from selected cells", () => {
  const fixture = harness();
  assert.deepEqual(JSON.parse(JSON.stringify(fixture.context.previewSelection())), {
    count: 2,
    sample: ["alex@example.com", "sam@example.com"],
  });
});

test("imports selected emails into a named list", () => {
  const fixture = harness();
  fixture.properties.set("BULKO_API_KEY", "bulko_live_test");
  fixture.context.importSelectedSubscribers({ listName: "Webinar", listId: "" });
  assert.equal(fixture.calls[0].url, "https://bulko.io/api/v1/subscribers/import");
  assert.deepEqual(JSON.parse(fixture.calls[0].options.payload), {
    emails: ["alex@example.com", "sam@example.com"],
    list_name: "Webinar",
  });
});

test("refuses campaign launch without both confirmations", () => {
  const fixture = harness();
  fixture.properties.set("BULKO_API_KEY", "bulko_live_test");
  assert.throws(
    () => fixture.context.launchCampaignFromSelection({ confirmPermission: true, confirmText: "send" }),
    /type SEND/,
  );
  assert.equal(fixture.calls.length, 0);
});

test("builds a confirmed campaign from the selected recipients", () => {
  const fixture = harness();
  fixture.properties.set("BULKO_API_KEY", "bulko_live_test");
  fixture.context.launchCampaignFromSelection({
    name: "Update",
    subject: "News",
    body: "<p>Hello</p>",
    confirmPermission: true,
    confirmText: "SEND",
  });
  const payload = JSON.parse(fixture.calls[0].options.payload);
  assert.equal(fixture.calls[0].url, "https://bulko.io/api/v1/campaigns/launch");
  assert.deepEqual(payload.recipients, ["alex@example.com", "sam@example.com"]);
});
