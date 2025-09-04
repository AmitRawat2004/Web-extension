// Lightweight frequency-based summarizer with AI fallback
const STOPWORDS = new Set([
  'the','a','an','and','or','but','if','while','of','at','by','for','with','about','against','between','into','through','during','before','after','above','below','to','from','up','down','in','out','on','off','over','under','again','further','then','once','here','there','when','where','why','how','all','any','both','each','few','more','most','other','some','such','no','nor','not','only','own','same','so','than','too','very','can','will','just','don','should','now'
]);

function getMainText() {
  // Prefer <article> or <main> for faster processing
  const article = document.querySelector('article');
  const main = document.querySelector('main');

  const pick = (el) => el ? el.innerText : '';
  let text = pick(article) || pick(main);

  if (!text || text.trim().split(/\s+/).length < 80) {
    // Fallback: collect from big paragraph blocks (limit for speed)
    const paragraphs = Array.from(document.querySelectorAll('p'))
      .filter(p => p.innerText && p.innerText.trim().length > 20)
      .slice(0, 20) // Limit to first 20 paragraphs for speed
      .map(p => p.innerText.trim());
    if (paragraphs.length) text = paragraphs.join('\n');
  }
  if (!text || text.trim().length < 40) {
    text = document.body ? document.body.innerText : '';
  }
  
  // Limit text length for faster processing
  const maxLength = 5000;
  if (text.length > maxLength) {
    text = text.substring(0, maxLength) + '...';
  }
  
  return text.replace(/\s+/g, ' ').trim();
}

function sentencesFrom(text) {
  if (!text) return [];
  // Split on punctuation while keeping it simple
  return text.split(/(?<=[.!?])\s+/).filter(s => s.trim().length > 0);
}

function tokenize(s) {
  return (s.toLowerCase().match(/[a-zA-Z'][a-zA-Z']*/g) || [])
    .filter(w => !STOPWORDS.has(w) && w.length > 2);
}

// Simplified scoring for faster processing
function scoreSentences(sentences) {
  const n = sentences.length;
  const scores = Array(n).fill(1);
  
  // Quick scoring: boost first, last, and keyword sentences
  if (n > 0) scores[0] *= 1.5; // First sentence
  if (n > 1) scores[n-1] *= 1.3; // Last sentence
  
  // Boost sentences with summary keywords
  const keywords = /summary|conclusion|key point|in short|in conclusion|to sum up|overall|important|main|primary/i;
  for (let i = 0; i < n; ++i) {
    if (keywords.test(sentences[i])) scores[i] *= 1.4;
  }
  
  // Boost sentences with numbers or dates (often important)
  const hasNumbers = /\d+/;
  for (let i = 0; i < n; ++i) {
    if (hasNumbers.test(sentences[i])) scores[i] *= 1.2;
  }
  
  return sentences.map((s, idx) => ({ idx, s, score: scores[idx] }));
}

function isAdSentence(s) {
  // Quick ad detection for speed
  const adPatterns = [
    /subscribe|newsletter|sign up|buy now|order now|click here|sponsored|advertisement|promo|follow us|visit our|shop now|limited time|free trial|download/i,
    /cookie policy|privacy policy|terms of service|accept cookies|consent/i,
    /contact us|customer support|learn more|read more|see more/i
  ];
  return adPatterns.some(re => re.test(s));
}

function highlightMainInfo(sentence, subject) {
  if (!subject) return sentence;
  // Highlight subject keywords in the sentence
  const re = new RegExp(`(${subject.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&")})`, 'ig');
  return sentence.replace(re, '<mark>$1</mark>');
}

function summarize(text, maxSentences = 5, subject = '') {
  let sentences = sentencesFrom(text);
  if (sentences.length === 0) return '';
  
  // Remove ad-like sentences
  sentences = sentences.filter(s => !isAdSentence(s));
  
  // Limit processing for speed
  if (sentences.length > 50) {
    sentences = sentences.slice(0, 50);
  }
  
  const scored = scoreSentences(sentences);
  const top = scored
    .sort((a, b) => b.score - a.score)
    .slice(0, Math.max(1, maxSentences))
    .sort((a, b) => a.idx - b.idx) // keep original order
    .map(o => highlightMainInfo(sentences[o.idx].trim(), subject));
  
  // Convert to bullet points
  return top.map(sentence => `• ${sentence}`).join('\n');
}

// Fixed Gemini API call with correct endpoint and model
async function geminiSummarize(text, maxSentences, apiKey) {
  const prompt = `Summarize the following text in exactly ${maxSentences} key points. Format as bullet points starting with "•". Focus on the most important information only. Keep each point concise.\n\nText: ${text}`;
  
  // Using the correct Gemini API endpoint
  const res = await fetch(`https://generativelanguage.googleapis.com/v1/models/gemini-1.5-flash:generateContent?key=${apiKey}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      contents: [{
        parts: [{
          text: prompt
        }]
      }],
      generationConfig: {
        temperature: 0.1, // Lower temperature for more consistent bullet points
        topK: 20,
        topP: 0.8,
        maxOutputTokens: 300, // Reduced for faster response
      }
    })
  });
  
  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(`Gemini API error: ${res.status} - ${errorText}`);
  }
  
  const data = await res.json();
  const summary = data.candidates?.[0]?.content?.parts?.[0]?.text;
  
  if (!summary) {
    throw new Error('No response from Gemini API');
  }
  
  // Ensure bullet point format
  let formattedSummary = summary.trim();
  if (!formattedSummary.includes('•')) {
    // Convert to bullet points if not already formatted
    const points = formattedSummary.split('\n').filter(line => line.trim());
    formattedSummary = points.map(point => `• ${point.trim()}`).join('\n');
  }
  
  return formattedSummary;
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg?.type === 'SUMMARIZE_PAGE') {
    (async () => {
      try {
        let text = msg.selectedText || getMainText();
        let result = '';
        const subject = msg.subject || '';
        
        if (msg.apiKey && text.length > 100) {
          try {
            result = await geminiSummarize(text, msg.maxSentences || 5, msg.apiKey);
          } catch (e) {
            // fallback to local summarizer, show error details
            result = summarize(text, msg.maxSentences || 5, subject) + `\n\n[Gemini AI API failed: ${e.message}. Used local summarizer instead.]`;
          }
        } else {
          result = summarize(text, msg.maxSentences || 5, subject);
        }
        
        sendResponse({ ok: true, summary: result });
      } catch (e) {
        sendResponse({ ok: false, error: e.message });
      }
    })();
    return true; // async response allowed
  }
  
  if (msg?.type === 'SUMMARIZE_SELECTION') {
    (async () => {
      try {
        const text = msg.selectedText || '';
        if (!text.trim()) {
          sendResponse({ ok: false, error: 'No text selected' });
          return;
        }
        
        let result = '';
        if (msg.apiKey && text.length > 100) {
          try {
            result = await geminiSummarize(text, msg.maxSentences || 5, msg.apiKey);
          } catch (e) {
            result = summarize(text, msg.maxSentences || 5, '') + `\n\n[Gemini AI API failed: ${e.message}. Used local summarizer instead.]`;
          }
        } else {
          result = summarize(text, msg.maxSentences || 5, '');
        }
        
        sendResponse({ ok: true, summary: result });
      } catch (e) {
        sendResponse({ ok: false, error: e.message });
      }
    })();
    return true; // async response allowed
  }
});