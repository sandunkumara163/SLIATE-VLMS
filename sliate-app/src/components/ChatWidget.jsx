import React, { useState, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import html2pdf from 'html2pdf.js';

const ChatWidget = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    { text: "Hello! I am SLIATE AI. How can I help you today?", isBot: true }
  ]);
  const [inputValue, setInputValue] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [copiedMessageId, setCopiedMessageId] = useState(null);

  useEffect(() => {
    const handleAuthChange = () => {
      const storedUser = localStorage.getItem('user');
      if (!storedUser) {
        setMessages([
          { text: "Hello! I am SLIATE AI. How can I help you today?", isBot: true }
        ]);
        setInputValue("");
      }
    };

    window.addEventListener('authChange', handleAuthChange);
    
    // Also check on mount
    handleAuthChange();

    return () => {
      window.removeEventListener('authChange', handleAuthChange);
    };
  }, []);

  const handleToggle = () => setIsOpen(!isOpen);

  const handleInputChange = (e) => setInputValue(e.target.value);

  const handleDownloadPDF = (index) => {
    const element = document.getElementById(`ai-message-${index}`);
    if (element) {
      const opt = {
        margin:       10,
        filename:     'SLIATE_Report.pdf',
        image:        { type: 'jpeg', quality: 0.98 },
        html2canvas:  { scale: 2 },
        jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' }
      };
      html2pdf().from(element).set(opt).save();
    }
  };

  const handleCopy = (text, idx) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedMessageId(idx);
      setTimeout(() => {
        setCopiedMessageId(null);
      }, 2000);
    }).catch(err => {
      console.error('Failed to copy text: ', err);
    });
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!inputValue.trim()) return;
    
    const userMessage = inputValue;
    
    // Add user message
    setMessages(prev => [...prev, { text: userMessage, isBot: false }]);
    setInputValue("");
    setIsTyping(true);

    // Extract user info from localStorage
    let currentRole = 'guest';
    let currentEmpId = null;
    let currentDepartment = null;
    
    try {
      const storedUser = localStorage.getItem('user');
      if (storedUser) {
        const parsedUser = JSON.parse(storedUser);
        currentRole = parsedUser.role || 'guest';
        currentEmpId = parsedUser.id || parsedUser.empId || parsedUser._id || null;
        currentDepartment = parsedUser.department || null;
      }
    } catch (err) {
      console.warn('Failed to parse user from localStorage', err);
    }

    try {
      const response = await fetch('http://localhost:5000/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: userMessage,
          role: currentRole,
          empId: currentEmpId,
          department: currentDepartment
        })
      });

      if (!response.ok) {
        throw new Error('Network response was not ok');
      }

      const data = await response.json();
      
      setMessages(prev => [...prev, { text: data.reply, isBot: true }]);
    } catch (error) {
      console.error('Chat API Error:', error);
      setMessages(prev => [...prev, { text: "Sorry, I am having trouble connecting to the server right now.", isBot: true }]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="tw-fixed tw-bottom-4 tw-right-4 sm:tw-bottom-6 sm:tw-right-6 tw-z-50 tw-font-sans">
      {/* Chat Window */}
      {isOpen && (
        <div className="tw-absolute tw-bottom-16 sm:tw-bottom-20 tw-right-0 tw-bg-white tw-w-[calc(100vw-2rem)] sm:tw-w-96 tw-max-h-[calc(100vh-6rem)] sm:tw-max-h-[80vh] tw-rounded-2xl tw-shadow-2xl tw-border tw-border-gray-200 tw-overflow-hidden tw-flex tw-flex-col tw-transition-all tw-duration-300 tw-origin-bottom-right">
          {/* Header */}
          <div className="tw-bg-teal-700 tw-p-4 tw-flex tw-justify-between tw-align-middle tw-items-center">
            <div className="tw-flex tw-items-center tw-gap-3">
              <div className="tw-w-8 tw-h-8 tw-bg-white tw-rounded-full tw-flex tw-items-center tw-justify-center tw-text-teal-700 tw-font-bold">
                AI
              </div>
              <h3 className="tw-text-white tw-font-semibold tw-m-0 tw-text-lg">Chat with SLIATE AI</h3>
            </div>
            <button 
              onClick={handleToggle}
              className="tw-text-white hover:tw-text-gray-200 tw-transition-colors tw-background-transparent tw-border-none tw-cursor-pointer"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="tw-h-6 tw-w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Messages Area */}
          <div className="tw-p-4 tw-flex-1 tw-min-h-0 sm:tw-flex-none sm:tw-h-80 tw-overflow-y-auto tw-bg-gray-50 tw-flex tw-flex-col tw-gap-3">
            {messages.map((msg, idx) => (
              <div key={idx} className={`tw-flex ${msg.isBot ? 'tw-justify-start' : 'tw-justify-end'}`}>
                <div className={`tw-max-w-[80%] tw-flex tw-flex-col ${msg.isBot ? 'tw-items-start' : 'tw-items-end'}`}>
                  <div 
                    id={`ai-message-${idx}`}
                    className={`tw-p-3 tw-rounded-2xl tw-text-sm ${
                      msg.isBot 
                        ? 'tw-bg-white tw-text-gray-800 tw-border tw-border-gray-200 tw-rounded-tl-none' 
                        : 'tw-bg-teal-600 tw-text-white tw-rounded-tr-none'
                    }`}
                  >
                    {msg.isBot ? (
                      <ReactMarkdown 
                        remarkPlugins={[remarkGfm]}
                        components={{
                          p: ({node, ...props}) => <p className="tw-m-0 tw-mb-2 last:tw-mb-0" {...props} />,
                          ul: ({node, ...props}) => <ul className="tw-list-disc tw-ml-4 tw-mb-2" {...props} />,
                          ol: ({node, ...props}) => <ol className="tw-list-decimal tw-ml-4 tw-mb-2" {...props} />,
                          li: ({node, ...props}) => <li className="tw-mb-1" {...props} />,
                          strong: ({node, ...props}) => <strong className="tw-font-bold tw-text-teal-800" {...props} />,
                          a: ({node, ...props}) => <a className="tw-text-blue-600 tw-underline hover:tw-text-blue-800" {...props} />,
                          table: ({node, ...props}) => <div className="tw-w-full tw-overflow-x-auto tw-mb-2"><table className="tw-w-full tw-border-collapse tw-border tw-border-gray-300 tw-text-sm" {...props} /></div>,
                          th: ({node, ...props}) => <th className="tw-border tw-border-gray-300 tw-bg-teal-50 tw-p-2 tw-text-left tw-font-bold tw-text-teal-800" {...props} />,
                          td: ({node, ...props}) => <td className="tw-border tw-border-gray-300 tw-p-2" {...props} />,
                          tr: ({node, ...props}) => <tr className="hover:tw-bg-gray-50" {...props} />
                        }}
                      >
                        {msg.text}
                      </ReactMarkdown>
                    ) : (
                      msg.text
                    )}
                  </div>
                  {msg.isBot && (
                    <div className="tw-flex tw-gap-3 tw-mt-2 tw-items-center">
                      <button 
                        onClick={() => handleCopy(msg.text, idx)}
                        className="tw-text-gray-500 hover:tw-text-teal-600 tw-text-xs tw-bg-transparent tw-border-none tw-cursor-pointer tw-flex tw-items-center tw-gap-1 tw-transition-colors tw-font-medium tw-px-1"
                        title="Copy to clipboard"
                      >
                        {copiedMessageId === idx ? (
                          <><i className="fas fa-check tw-text-teal-600"></i> <span className="tw-text-teal-600">Copied!</span></>
                        ) : (
                          <><i className="fas fa-copy"></i> <span>Copy</span></>
                        )}
                      </button>

                      {msg.text.includes('|') && msg.text.includes('---') && (
                        <button 
                          onClick={() => handleDownloadPDF(idx)}
                          className="tw-bg-green-600 hover:tw-bg-green-700 tw-text-white tw-px-3 tw-py-1 tw-rounded tw-text-xs tw-shadow tw-transition-colors tw-border-none tw-cursor-pointer tw-flex tw-items-center tw-gap-1"
                        >
                          <span>📄 Download PDF</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
            
            {isTyping && (
              <div className="tw-flex tw-justify-start">
                <div className="tw-max-w-[80%] tw-p-3 tw-rounded-2xl tw-text-sm tw-bg-white tw-text-gray-800 tw-border tw-border-gray-200 tw-rounded-tl-none tw-flex tw-gap-1 tw-items-center">
                  <span className="tw-w-2 tw-h-2 tw-bg-gray-400 tw-rounded-full tw-animate-bounce" style={{ animationDelay: '0ms' }}></span>
                  <span className="tw-w-2 tw-h-2 tw-bg-gray-400 tw-rounded-full tw-animate-bounce" style={{ animationDelay: '150ms' }}></span>
                  <span className="tw-w-2 tw-h-2 tw-bg-gray-400 tw-rounded-full tw-animate-bounce" style={{ animationDelay: '300ms' }}></span>
                </div>
              </div>
            )}
          </div>

          {/* Input Area */}
          <div className="tw-p-3 tw-bg-white tw-border-t tw-border-gray-200">
            <form onSubmit={handleSend} className="tw-flex tw-gap-2">
              <input 
                type="text" 
                value={inputValue}
                onChange={handleInputChange}
                placeholder="Type your message..." 
                className="tw-flex-1 tw-p-2 tw-px-4 tw-bg-gray-100 tw-border-none tw-rounded-full tw-outline-none focus:tw-ring-2 focus:tw-ring-teal-500 tw-transition-all tw-text-sm tw-text-gray-800"
              />
              <button 
                type="submit"
                className="tw-bg-teal-600 hover:tw-bg-teal-700 tw-text-white tw-w-10 tw-h-10 tw-rounded-full tw-flex tw-items-center tw-justify-center tw-transition-colors tw-border-none tw-cursor-pointer tw-shadow-md"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="tw-h-5 tw-w-5 tw-rotate-90 tw-translate-x-[2px] tw-translate-y-[1px]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                </svg>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Floating Toggle Button */}
      <button 
        onClick={handleToggle}
        className="tw-w-14 tw-h-14 tw-bg-teal-600 hover:tw-bg-teal-700 tw-rounded-full tw-shadow-xl tw-flex tw-items-center tw-justify-center tw-text-white tw-transition-transform hover:tw-scale-110 tw-border-none tw-cursor-pointer tw-absolute tw-bottom-0 tw-right-0"
      >
        {isOpen ? (
          <svg xmlns="http://www.w3.org/2000/svg" className="tw-h-6 tw-w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        ) : (
          <svg xmlns="http://www.w3.org/2000/svg" className="tw-h-7 tw-w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
          </svg>
        )}
      </button>
    </div>
  );
};

export default ChatWidget;
