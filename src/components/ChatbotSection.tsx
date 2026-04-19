import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Loader, MessageCircle, Sparkles } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

interface Message {
  id: string;
  role: 'user' | 'ai';
  content: string;
  timestamp: Date;
}

interface ChatbotSectionProps {
  selectedIssueId?: string | null;
  initialQuery?: string;
  onReset?: () => void;
}

const SUGGESTED_QUERIES_KEYS = [
  'Summarize critical issues',
  'Top problems in Delhi',
  'Recommended actions for water crisis',
  'Draft a citizen-facing status update',
];

export const ChatbotSection = ({
  selectedIssueId: _selectedIssueId,
  initialQuery = '',
  onReset: _onReset,
}: ChatbotSectionProps) => {
  const { t } = useLanguage();
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'ai',
      content:
        "Hello, I'm your AI Assistant. I can summarize public feedback, identify patterns, and suggest action-ready next steps.",
      timestamp: new Date(),
    },
  ]);
  const [inputValue, setInputValue] = useState<string>(initialQuery);
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (initialQuery) {
      setInputValue(initialQuery);
    }
  }, [initialQuery]);

  const generateAIResponse = (userMessage: string): Promise<string> => {
    return new Promise((resolve) => {
      // Simulate API call to Gemini
      setTimeout(() => {
        const responses: Record<string, string[]> = {
          water: [
            'Water supply crisis requires immediate intervention. Key actions: (1) Increase tanker deployment in peak hours, (2) Coordinate with water board for pipeline repairs, (3) Public communication about water conservation. Expected timeline: Start within 24 hours.',
            'The water supply issue is critical in multiple constituencies. I recommend: Deploying additional water tankers to Chandni Chowk and East Delhi by 6 AM tomorrow, scheduling emergency meetings with water department heads, and setting up mobile water distribution centers in market zones.',
          ],
          electricity: [
            'Power infrastructure needs urgent optimization. Immediate steps: (1) Inspect transformers in affected zones, (2) Deploy mobile power units, (3) Establish emergency response team. This should reduce blackouts by 70% within 48 hours.',
            'The evening power cut pattern indicates load-shedding issues. Solutions: Deploy additional transformers, implement demand-side management campaigns, and establish 24/7 monitoring dashboard. Priority: Market zones and hospitals.',
          ],
          transport: [
            'Public transit disruption is affecting productivity. Actions needed: (1) Increase DTC bus frequency on key corridors, (2) Coordinate temporary shuttle services, (3) Real-time tracking system for buses. Estimated improvement: 40% reduction in wait times.',
            'The transport situation requires multi-pronged approach: Add 50+ buses on top corridors, coordinate with auto unions for last-mile connectivity, and implement real-time tracking. Target: Reduce commute times by 25% this week.',
          ],
          healthcare: [
            'Healthcare access gap is serious. Immediate response: (1) Set up mobile health clinics, (2) Partner with private healthcare providers, (3) Emergency tele-medicine service. Target: Resume normal coverage within 5 days.',
            'Primary health centers closure is impacting vulnerable populations. Solutions: Deploy 5 mobile clinics, coordinate with Mohalla clinics for overflow, and establish tele-medicine service. This ensures continuity of care.',
          ],
          default: [
            `Regarding your question about the civic issue: The data shows this is a priority area requiring immediate attention. Key recommendations: Assess the current situation, coordinate with relevant departments, establish timelines for resolution, and set up monitoring mechanisms.`,
            `I've analyzed the feedback data on this issue. The pattern suggests: (1) Priority intervention needed, (2) Multi-stakeholder coordination required, (3) Public communication essential. I recommend starting implementation within 24 hours.`,
          ],
        };

        const lowerMessage = userMessage.toLowerCase();
        let selectedResponse: string[] = responses.default;

        if (lowerMessage.includes('water')) selectedResponse = responses.water;
        else if (lowerMessage.includes('electric') || lowerMessage.includes('power'))
          selectedResponse = responses.electricity;
        else if (lowerMessage.includes('transport') || lowerMessage.includes('bus'))
          selectedResponse = responses.transport;
        else if (lowerMessage.includes('health') || lowerMessage.includes('clinic'))
          selectedResponse = responses.healthcare;
        else if (lowerMessage.includes('summarize') || lowerMessage.includes('priority'))
          selectedResponse = [
            'Based on ground feedback analysis: (1) Top concerns: Water supply (6 reports), Electricity (1 report), Healthcare (1 report). (2) Priority actions: Deploy water tankers immediately, inspect power infrastructure, establish temporary health centers. (3) Timelines: Start within 24 hours, complete by end of week.',
          ];

        const randomIndex = Math.floor(Math.random() * selectedResponse.length);
        resolve(selectedResponse[randomIndex]);
      }, 1500);
    });
  };

  const handleSendMessage = async () => {
    if (!inputValue.trim()) return;

    const userMessage: Message = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: inputValue,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputValue('');
    setIsLoading(true);

    try {
      const aiResponseContent = await generateAIResponse(inputValue);

      const aiMessage: Message = {
        id: `ai-${Date.now()}`,
        role: 'ai',
        content: aiResponseContent,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, aiMessage]);
    } catch (error) {
      console.error('Error getting AI response:', error);
      const errorMessage: Message = {
        id: `error-${Date.now()}`,
        role: 'ai',
        content: 'I encountered an error while processing your request. Please try again.',
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSuggestedQuery = (query: string) => {
    setInputValue(query);
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      className="relative mx-auto w-full max-w-3xl"
    >
      <div className="pointer-events-none absolute inset-x-14 top-3 h-24 rounded-full bg-blue-200/35 blur-3xl" />

      <div className="relative space-y-3">
        <header className="text-center">
          <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-white/80 shadow-sm ring-1 ring-slate-200">
            <MessageCircle className="h-5 w-5 text-blue-600" />
          </div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
            {t('How can I help you today?')}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {t('Ask about issues, trends, and action plans')}
          </p>
        </header>

        <div className="flex flex-wrap justify-center gap-2">
          {SUGGESTED_QUERIES_KEYS.map((query, i) => (
            <button
              key={i}
              onClick={() => handleSuggestedQuery(query)}
              className="rounded-full bg-white px-4 py-2 text-sm text-slate-700 shadow-sm ring-1 ring-slate-200 transition hover:bg-slate-100"
            >
              {t(query)}
            </button>
          ))}
        </div>

        <div className="min-h-0 flex-1">
          <div className="max-h-[22rem] space-y-3 overflow-y-auto px-1 py-1">
            <AnimatePresence mode="popLayout">
              {messages.map((message) => (
                <motion.div
                  key={message.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 shadow-sm ${
                      message.role === 'user'
                        ? 'rounded-br-md bg-blue-600 text-white'
                        : 'rounded-bl-md bg-white text-slate-800 ring-1 ring-slate-200'
                    }`}
                  >
                    {message.role === 'ai' && (
                      <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                        {t('Assistant')}
                      </p>
                    )}
                    <p className="text-sm leading-relaxed">{message.content}</p>
                    <p
                      className={`mt-1 text-xs ${
                        message.role === 'user' ? 'text-white/60' : 'text-slate-400'
                      }`}
                    >
                      {message.timestamp.toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>

            {isLoading && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex justify-start"
              >
                <div className="rounded-2xl rounded-bl-md bg-white px-4 py-3 shadow-sm ring-1 ring-slate-200">
                  <div className="flex items-center gap-2">
                    <Loader className="h-4 w-4 animate-spin text-blue-500" />
                    <p className="text-sm text-slate-500">{t('AI is thinking...')}</p>
                  </div>
                </div>
              </motion.div>
            )}

            <div ref={messagesEndRef} />
          </div>
        </div>

        <div className="rounded-2xl bg-white p-2 shadow-lg ring-1 ring-slate-200 transition-all duration-200 focus-within:ring-2 focus-within:ring-blue-400/60">
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
              placeholder={t('Ask about issues, recommendations, or action plans...')}
              disabled={isLoading}
              className="h-16 flex-1 rounded-xl border border-transparent bg-transparent px-4 text-base text-slate-800 placeholder-slate-400 outline-none disabled:opacity-50"
            />
            <button
              onClick={handleSendMessage}
              disabled={!inputValue.trim() || isLoading}
              className="inline-flex h-12 min-w-[110px] items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isLoading ? (
                <Loader className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  <span>{t('Send')}</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="flex items-center justify-center gap-2 text-xs text-slate-500">
          <Sparkles className="h-3 w-3 text-blue-500" />
          <span>{t('AI-powered assistance based on public feedback trends')}</span>
        </div>
      </div>
    </motion.section>
  );
};
