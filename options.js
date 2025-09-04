document.addEventListener('DOMContentLoaded', load);

const input = document.getElementById('maxSentences');
const apiKeyInput = document.getElementById('apiKey');
const saveBtn = document.getElementById('saveBtn');

function load() {
  chrome.storage.sync.get({ maxSentences: 5, apiKey: '' }, (res) => {
    input.value = res.maxSentences;
    apiKeyInput.value = res.apiKey || '';
  });
}

function save() {
  const val = Math.max(1, Math.min(15, parseInt(input.value || '5', 10)));
  const apiKey = apiKeyInput.value.trim();
  
  chrome.storage.sync.set({ maxSentences: val, apiKey }, () => {
    if (chrome.runtime.lastError) {
      saveBtn.textContent = 'Error!';
      setTimeout(() => (saveBtn.textContent = 'Save'), 2000);
      return;
    }
    
    saveBtn.textContent = 'Saved ✓';
    saveBtn.style.background = '#34a853';
    setTimeout(() => {
      saveBtn.textContent = 'Save';
      saveBtn.style.background = '';
    }, 2000);
  });
}

saveBtn.addEventListener('click', save);

// Auto-save on input change
input.addEventListener('change', save);
apiKeyInput.addEventListener('blur', save);