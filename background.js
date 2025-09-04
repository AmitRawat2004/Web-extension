// Context menu integration for quick access
chrome.runtime.onInstalled.addListener(() => {
  try {
    // Remove existing menus first to avoid duplicates
    chrome.contextMenus.removeAll(() => {
      chrome.contextMenus.create({
        id: 'summarize-page',
        title: 'Quick Summarizer: Summarize Page',
        contexts: ['page']
      });
      
      chrome.contextMenus.create({
        id: 'summarize-selection',
        title: 'Quick Summarizer: Summarize Selection',
        contexts: ['selection']
      });
    });
  } catch (e) {
    console.warn('Context menu creation failed:', e);
  }
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (!tab?.id) return;
  
  try {
    const { maxSentences, apiKey } = await new Promise(resolve => {
      chrome.storage.sync.get({ maxSentences: 5, apiKey: '' }, resolve);
    });

    if (info.menuItemId === 'summarize-page') {
      chrome.tabs.sendMessage(tab.id, { 
        type: 'SUMMARIZE_PAGE', 
        maxSentences,
        apiKey
      });
    }
    
    if (info.menuItemId === 'summarize-selection' && info.selectionText) {
      chrome.tabs.sendMessage(tab.id, { 
        type: 'SUMMARIZE_SELECTION', 
        maxSentences,
        apiKey,
        selectedText: info.selectionText 
      });
    }
  } catch (e) {
    console.error('Context menu action failed:', e);
  }
});

// Handle extension icon click
chrome.action.onClicked.addListener(async (tab) => {
  if (!tab?.id) return;
  
  try {
    const { maxSentences, apiKey } = await new Promise(resolve => {
      chrome.storage.sync.get({ maxSentences: 5, apiKey: '' }, resolve);
    });
    
    chrome.tabs.sendMessage(tab.id, { 
      type: 'SUMMARIZE_PAGE', 
      maxSentences,
      apiKey
    });
  } catch (e) {
    console.error('Action click failed:', e);
  }
});