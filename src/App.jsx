import React, { useState, useEffect, useRef } from 'react';
// Using a popular icon library for a better look and feel.
import { Loader2, Link, Send, Sun, Moon } from 'lucide-react';
import './App.css';

// Theme Toggler Component
function ThemeToggler() {
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'light');

  useEffect(() => {
    const root = window.document.documentElement;
    root.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(theme === 'light' ? 'dark' : 'light');
  };

  return (
    <button
      onClick={toggleTheme}
      className="theme-toggler"
      aria-label="Toggle theme"
    >
      {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
    </button>
  );
}


// Main App component that manages the page state
export default function App() {
  const [page, setPage] = useState('welcome'); // 'welcome' or 'chat'
  const [customizedUrl, setCustomizedUrl] = useState('');

  // Show chat page after customization is complete
  const handleCustomizationComplete = (url) => {
    setCustomizedUrl(url);
    setPage('chat');
  };

  return (
    <>
      {/* Custom CSS for the entire application */}

      <div className="app-root">
        <ThemeToggler />
        {page === 'welcome' ? (
          <WelcomeScreen onComplete={handleCustomizationComplete} />
        ) : (
          <ChatbotComponent websiteUrl={customizedUrl} />
        )}
        <AppFooter />
      </div>
    </>
  );
}

// Welcome Screen Component
function WelcomeScreen({ onComplete }) {
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!websiteUrl) {
      setError('Please enter a website URL.');
      return;
    }
    let urlObject;
    try {
      urlObject = new URL(websiteUrl);
    } catch (_) {
      setError('Please enter a valid URL (e.g., https://example.com)');
      return;
    }
    setError('');
    setIsProcessing(true);

    // Extract and pass only the homepage URL (origin)
    const homePageUrl = urlObject.origin;
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3000000);
      const res = await fetch(' https://untestifying-inadvertent-dagmar.ngrok-free.dev/process_site', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ url: homePageUrl }),
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
      if (!res.ok) {
        const text = await res.text().catch(() => '');
        throw new Error(text || `Failed to process site (${res.status})`);
      }
      // Assume backend may take time; proceed to chat when done
      onComplete(homePageUrl);
    } catch (err) {
      if (err.name === 'AbortError') {
        setError('Request timed out. Please try again.');
      } else {
        setError(err.message || 'Something went wrong.');
      }
      setIsProcessing(false);
    }
  };

  return (
    <div className="welcome-card">
      <div className="flex justify-center mb-6">
        <div className="logo-icon">
          TE
        </div>
      </div>

      {!isProcessing ? (
        <>
          <h1 className="card-title">Welcome to AI Chat</h1>
          <p className="card-subtitle">Customize the AI bot with your website's content.</p>
          <form onSubmit={handleSubmit}>
            <div className="input-group">
              <Link className="input-icon" />
              <input
                type="text"
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
                placeholder="Enter your website URL..."
                className="text-input"
              />
            </div>
            {error && <p className="error-message">{error}</p>}
            <button type="submit" className="submit-button">
              Customize AI Bot
            </button>
          </form>
        </>
      ) : (
        <div>
          <h2 className="processing-title">Customizing...</h2>
          <div className="flex justify-center items-center mb-4">
            <Loader2 className="loader-icon animate-spin" />
          </div>
          <p className="processing-text">
            Collecting content from the website… This may take 10–30 minutes, depending on the amount of data available.
          </p>
        </div>
      )}
    </div>
  );
}

// App Footer
function AppFooter() {
  return (
    <div className="app-footer">
      <p className="footer-note">This product is still under development, so occasional inaccuracies may occur.</p>
      <p className="footer-credit">🚀 Crafted with care by the ThirdEssential IT Software Solutions team, Indore.</p>
    </div>
  );
}

// Lightweight rich-text renderer and source extractor for assistant answers
function MessageContent({ text }) {
  // Extract sources (URLs) and strip sources section from the main text
  const extractSources = (raw) => {
    if (!raw) return { cleaned: '', sources: [] };
    const sourcesRegex = /(\*\*?Sources?:?\*\*?|Sources?:)\s*/i;
    let cleanedText = raw;
    let tail = '';
    const idx = raw.search(sourcesRegex);
    if (idx !== -1) {
      cleanedText = raw.slice(0, idx).trim();
      tail = raw.slice(idx).trim();
    }
    // Find all URLs in the entire message (including tail) for robustness
    const urlRegex = /(https?:\/\/[^\s)]+)[)\]\s]?/g;
    const set = new Set();
    let m;
    const searchSpace = tail || raw;
    while ((m = urlRegex.exec(searchSpace)) !== null) {
      set.add(m[1]);
    }
    return { cleaned: cleanedText, sources: Array.from(set) };
  };

  const renderInline = (line) => {
    // Render markdown-like bold **text**
    const parts = line.split(/(\*\*[^*]+\*\*)/g);
    return parts.map((part, i) => {
      if (/^\*\*[^*]+\*\*$/.test(part)) {
        const content = part.slice(2, -2);
        return <strong key={i}>{content}</strong>;
      }
      return <span key={i}>{part}</span>;
    });
  };

  const renderBlocks = (raw) => {
    const lines = raw.split(/\r?\n/);
    const blocks = [];
    let i = 0;
    while (i < lines.length) {
      // Collect list block
      if (/^\s*-\s+/.test(lines[i])) {
        const items = [];
        while (i < lines.length && /^\s*-\s+/.test(lines[i])) {
          items.push(lines[i].replace(/^\s*-\s+/, ''));
          i++;
        }
        blocks.push(
          <ul key={`ul-${i}`} className="mc-list">
            {items.map((it, idx) => (
              <li key={idx}>{renderInline(it)}</li>
            ))}
          </ul>
        );
        continue;
      }
      // Paragraph (consume consecutive non-empty lines)
      if (lines[i].trim().length > 0) {
        const paraLines = [];
        while (i < lines.length && lines[i].trim().length > 0 && !/^\s*-\s+/.test(lines[i])) {
          paraLines.push(lines[i]);
          i++;
        }
        const paraText = paraLines.join(' ');
        blocks.push(
          <p key={`p-${i}`} className="mc-paragraph">{renderInline(paraText)}</p>
        );
        continue;
      }
      // Skip empty line
      i++;
    }
    return blocks;
  };

  const { cleaned, sources } = extractSources(text || '');

  // Insert a line break before any emoji to improve readability for contact blocks, etc.
  const insertBreaksBeforeEmoji = (raw) => {
    if (!raw) return raw;
    // Emoji ranges: Misc Symbols & Pictographs, Supplemental Symbols & Pictographs, Emoticons,
    // Transport & Map, Misc Symbols, Dingbats (common ranges for emoji-like glyphs)
    const emojiRange = '[\\u{1F300}-\\u{1FAFF}\\u{1F600}-\\u{1F64F}\\u{1F680}-\\u{1F6FF}\\u{2600}-\\u{26FF}\\u{2700}-\\u{27BF}]';
    const re = new RegExp('\\s(' + emojiRange + ')', 'gu');
    return raw.replace(re, '\n$1');
  };

  const prepared = insertBreaksBeforeEmoji(cleaned || text || '');
  return (
    <>
      <div className="mc-content">
        {renderBlocks(prepared)}
      </div>
      {sources.length > 0 && (
        <div className="sources-container">
          {sources.map((src, idx) => (
            <a key={idx} className="source-chip" href={src} target="_blank" rel="noreferrer noopener">
              {src}
            </a>
          ))}
        </div>
      )}
    </>
  );
}

// Typing Indicator Component
function TypingIndicator() {
  return (
    <li className="chat-message-row bot-row processing">
      <div className="assistant-avatar">TE</div>
      <div className="message-bubble bot-bubble typing-indicator-bubble">
        <div className="typing-indicator-wrapper">
          <span className="typing-dot dot-1"></span>
          <span className="typing-dot dot-2"></span>
          <span className="typing-dot dot-3"></span>
        </div>
      </div>
    </li>
  );
}

// Chatbot Component
function ChatbotComponent({ websiteUrl }) {
  const [messages, setMessages] = useState([
    { id: 1, role: 'assistant', text: `Hello! I'm customized chatbot for ${websiteUrl}. How can I help you?` },
  ]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isTyping, setIsTyping] = useState(false); // 👈 NEW STATE
  const [responseTime, setResponseTime] = useState(null);
  const [error, setError] = useState('');

  const bottomRef = useRef(null);
  const inputRef = useRef(null);
  const idCounterRef = useRef(1); // Start at the last used ID
  const getNextMessageId = () => {
    idCounterRef.current += 1;
    return idCounterRef.current;
  };

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (!isSending) inputRef.current?.focus();
  }, [isSending]);


  // Scroll whenever messages or isTyping changes
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

const addMessage = (role, text) => {
  setMessages(prev => [...prev, { id: getNextMessageId(), role, text, timeTaken: null }]);
};



  // const handleSendMessage = async (e) => {
  //   e.preventDefault();
  //   const trimmedInput = input.trim();
  //   if (!trimmedInput || isSending) return;

  //   addMessage('user', trimmedInput);
  //   setInput('');
  //   setIsSending(true);
  //   setIsTyping(true); // 👈 START TYPING

  //   // Simulate API call
  //   await new Promise(resolve => setTimeout(resolve, 1200));
  //   setIsTyping(false); // 👈 STOP TYPING

  //   addMessage('assistant', `This is a mock response regarding "${trimmedInput}" for the website: ${websiteUrl}`);

  //   setIsSending(false);
  // };

  // Add this utility function outside of your App or ChatbotComponent
// let nextId = 0;
// function getNextId() {
//   return nextId++;
// }

const simulateTyping = (text, messageId, duration, delay = 30) => {
  return new Promise(resolve => {
    let currentText = '';
    let i = 0;

    const interval = setInterval(() => {
      if (i < text.length) {
        currentText += text[i];

        setMessages(prev =>
          prev.map(msg =>
            msg.id === messageId ? { ...msg, text: currentText } : msg
          )
        );
        i++;
      } else {
        clearInterval(interval);

        setMessages(prev =>
          prev.map(msg =>
            msg.id === messageId ? { ...msg, timeTaken: duration } : msg
          )
        );
        resolve();
      }
    }, delay);
  });
};

const handleSendMessage = async (e) => {
  e.preventDefault();
  const trimmedInput = input.trim();
  if (!trimmedInput || isSending) return;

  // No need to define userMsgId or assistantMsgId using Date.now() anymore!
  addMessage('user', trimmedInput);
  setInput('');
  setIsSending(true);
  setError('');

  const startTime = performance.now();

  // Assistant placeholder
  const assistantMsgId = getNextMessageId();
  setMessages(prev => [
    ...prev,
    { id: assistantMsgId, role: 'assistant', text: '', timeTaken: null }
  ]);

  // Show typing while waiting for API
  setIsTyping(true);

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 60000);
    const res = await fetch(' https://untestifying-inadvertent-dagmar.ngrok-free.dev/answer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: trimmedInput, url: websiteUrl }),
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    const duration = Math.round(performance.now() - startTime);

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(text || `Request failed (${res.status})`);
    }
    // Try JSON first, fallback to text
    let data;
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      data = await res.json();
    } else {
      const text = await res.text();
      data = { answer: text };
    }
    let answerText = (data && (data.answer || data.response || data.message))
      || (typeof data === 'string' ? data : '')
      || 'No answer returned.';
    
    // Remove any repeated leading "Answer:" (including bolded like **Answer:**)
    if (typeof answerText === 'string') {
      const leadingAnswerRegex = /^(\s*(\*\*)?\s*(answer|ans)\s*[:\-]?\s*(\*\*)?\s*)+/i;
      if (leadingAnswerRegex.test(answerText)) {
        answerText = answerText.replace(leadingAnswerRegex, '').trim();
      }
    }

    // Update the message with the full answer immediately
    setMessages(prev =>
      prev.map(msg =>
        msg.id === assistantMsgId ? { ...msg, text: answerText, timeTaken: duration } : msg
      )
    );
  } catch (err) {
    const duration = Math.round(performance.now() - startTime);
    const errorText = err.name === 'AbortError' ? 'Request timed out. Please try again.' : (err.message || 'Something went wrong.');
    setError(errorText);
    // Update the message with the error immediately
    setMessages(prev =>
      prev.map(msg =>
        msg.id === assistantMsgId ? { ...msg, text: errorText, timeTaken: duration } : msg
      )
    );
  } finally {
    setIsTyping(false);
    setIsSending(false);
  }
};


// console.info = (messages);

  const clearChat = () => {
    setMessages([{ id: 1, role: 'assistant', text: `Chat cleared. Ask me something new about ${websiteUrl}!` }]);
  };

  return (
    <div className="chat-container">
      <div className="chat-header">
        <div className="flex-center-gap-3">
          <div className="chat-logo-icon">TE</div>
          <div>
            <h3 className="chat-header-title">Third Essential AI Chat</h3>
            <p className="chat-header-subtitle">Customized for: {websiteUrl}</p>
          </div>
        </div>
        <div className="flex-center-gap-2">
          {isSending && <span className="thinking-text">Thinking...</span>}
          <button onClick={clearChat} className="clear-button">Clear</button>
        </div>
      </div>
      <div className="chat-body">
        <ul className="message-list">
          {messages.map((msg) => (
            <li key={msg.id} className={`message-row ${msg.role === 'user' ? 'user-message-row' : 'assistant-message-row'}`}>
              {msg.role === 'assistant' && <div className="assistant-avatar">TE</div>}
              <div className={`message-bubble ${msg.role === 'user' ? 'user-bubble' : 'assistant-bubble'}`}>
                {msg.role === 'assistant' ? (
                  <div className="message-text"><MessageContent text={msg.text} /></div>
                ) : (
                  <p className="message-text">{msg.text}</p>
                )}

                {/* Response Footer (Container for URL and Time) */}
                {msg.role === 'assistant' && msg.timeTaken !== null && (
                  <div className="message-footer-info">

                    {/* 👈 Site URL Display (Left Side) */}
                    <span className="website-url-badge">
                      {websiteUrl}
                    </span>

                    {/* Response Time Display (Right Side) */}
                    <span className="response-time-badge">
                      {msg.timeTaken} ms
                    </span>
                  </div>
                )}
              </div>
            </li>
          ))}

          {/* 👈 TypingIndicator is now conditionally rendered here */}
          {isTyping && <TypingIndicator />}

        </ul>
        <div ref={bottomRef} />
      </div>
      {error && (
        <div className="text-center" style={{ color: '#ef4444', fontSize: '0.8rem', padding: '0 1rem' }}>{error}</div>
      )}
      <form onSubmit={handleSendMessage} className="chat-footer">
        <div className="flex-center-gap-3">
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type your message here..."
            className="chat-input"
            // disabled={isSending}
            disabled={isSending || isTyping}

          />
          <button type="submit"
            // disabled={isSending || !input.trim()}
            disabled={isSending || isTyping || !input.trim()}
            className="send-button">
            <Send className="w-5 h-5" />
          </button>
        </div>
      </form>
    </div>
  );
}
