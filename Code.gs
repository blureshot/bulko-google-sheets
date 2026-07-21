function onOpen() {
  SpreadsheetApp.getUi().createMenu("Bulko").addItem("Open Bulko", "showBulkoSidebar").addToUi();
}

function onInstall() {
  onOpen();
}

function showBulkoSidebar() {
  var output = HtmlService.createHtmlOutputFromFile("Sidebar").setTitle("Bulko");
  SpreadsheetApp.getUi().showSidebar(output);
}
