const summarizeBtn = document.getElementById('summarizeBtn');
const statusEl = document.getElementById('status');
const output = document.getElementById('output');
const openOptions = document.getElementById('openOptions');
const subjectInput = document.getElementById('subject');

async function getSettings() {
  return new Promise((resolve) => {
    chrome.storage.sync.get({ maxSentences: 5, apiKey: '' }, (res) => resolve(res));
  });
}

function setStatus(msg, isError = false) { 
  statusEl.textContent = msg; 
  statusEl.style.color = isError ? '#d32f2f' : '#444';
}

function showLoading() {
  summarizeBtn.disabled = true;
  summarizeBtn.textContent = 'Summarizing...';
  setStatus('Processing page content...');
  output.innerHTML = '';
}

function hideLoading() {
  summarizeBtn.disabled = false;
  summarizeBtn.textContent = 'Summarize Page';
}

summarizeBtn.addEventListener('click', async () => {
  showLoading();

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const { maxSentences, apiKey } = await getSettings();
    const subject = subjectInput.value.trim();

    chrome.tabs.sendMessage(
      tab.id,
      { type: 'SUMMARIZE_PAGE', maxSentences, apiKey, subject },
      (response) => {
        hideLoading();
        
        if (chrome.runtime.lastError) {
          setStatus('Error: ' + chrome.runtime.lastError.message, true);
          return;
        }
        
        if (!response || !response.ok) {
          setStatus(response?.error || 'Could not get a summary.', true);
          return;
        }
        
        const statusMsg = apiKey ? 'Gemini AI summary ready!' : 'Local summary ready!';
        setStatus(statusMsg);
        
        // Render summary with proper formatting
        output.innerHTML = response.summary.replace(/\n/g, '<br>');
      }
    );
  } catch (e) {
    hideLoading();
    setStatus('Unexpected error: ' + e.message, true);
  }
});

openOptions.addEventListener('click', (e) => {
  e.preventDefault();
  chrome.runtime.openOptionsPage();
});