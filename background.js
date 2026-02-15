chrome.runtime.onInstalled.addListener(() => {
    chrome.sidePanel.setOptions({
      path: "index.html",
      enabled: true
    });
  });
  
  // Open side panel directly when extension icon clicked
  chrome.action.onClicked.addListener((tab) => {
    chrome.sidePanel.open({ tabId: tab.id });
  });