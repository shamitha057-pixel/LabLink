
import { useState, useRef, useEffect } from 'react'
import Icon from '../common/Icon.jsx'
import '../../styles/ai-chatbot.css'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

export default function AIChatbot() {
  const [isOpen, setIsOpen] = useState(false)
  const [message, setMessage] = useState('')
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: "Hello! I'm your LabLink AI Assistant. I can help you find equipment, understand bookings, explore workspaces and navigate LabLink. What can I help you with?"
    }
  ])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const messagesEndRef = useRef(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  async function handleSend(e) {
    e.preventDefault()

    const userMessage = message.trim()

    if (!userMessage || loading) return

    const updatedMessages = [
      ...messages,
      { role: 'user', content: userMessage }
    ]

    setMessages(updatedMessages)
    setMessage('')
    setError('')
    setLoading(true)

    try {
      const response = await fetch(
        'http://localhost:8080/api/ai/chat',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            message: userMessage,
            history: updatedMessages
              .slice(-10)
              .slice(0, -1)
              .map(({ role, content }) => ({ role, content }))
          })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.error || 'Unable to get a response from LabLink AI.'
        )
      }

      setMessages(previous => [
        ...previous,
        {
          role: 'assistant',
          content: data.reply || 'I could not generate a response. Please try again.'
        }
      ])
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <button
        type="button"
        className="ai-chatbot__toggle"
        onClick={() => setIsOpen(!isOpen)}
        aria-label={isOpen ? 'Close LabLink AI' : 'Open LabLink AI'}
      >
        <Icon name={isOpen ? 'x' : 'message-circle'} size={24} />
      </button>

      {isOpen && (
        <section className="ai-chatbot" aria-label="LabLink AI chat">
          <header className="ai-chatbot__header">
            <div className="ai-chatbot__identity">
              <span className="ai-chatbot__avatar">
                <Icon name="bot" size={22} />
              </span>

              <div>
                <h3>LabLink AI</h3>
                <p>
                  <span className="ai-chatbot__online-dot" />
                  Your laboratory assistant
                </p>
              </div>
            </div>

            <button
              type="button"
              className="ai-chatbot__close"
              onClick={() => setIsOpen(false)}
              aria-label="Close chat"
            >
              <Icon name="x" size={19} />
            </button>
          </header>

          <div className="ai-chatbot__messages" aria-live="polite">
            {messages.map((item, index) => (
              <div
                key={index}
                className={`ai-chatbot__message ai-chatbot__message--${item.role}`}
              >
                {item.role === 'assistant' && (
                  <span className="ai-chatbot__message-icon">
                    <Icon name="bot" size={16} />
                  </span>
                )}

                <div className="ai-chatbot__message-content">
  <ReactMarkdown remarkPlugins={[remarkGfm]}>
    {item.content}
  </ReactMarkdown>
</div>
              </div>
            ))}

            {loading && (
              <div className="ai-chatbot__typing">
                <span />
                <span />
                <span />
                <small>LabLink AI is thinking...</small>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {error && (
            <p className="ai-chatbot__error" role="alert">
              {error}
            </p>
          )}

          <form className="ai-chatbot__form" onSubmit={handleSend}>
            <input
              type="text"
              value={message}
              onChange={e => setMessage(e.target.value)}
              placeholder="Ask me anything about LabLink..."
              aria-label="Your message"
              maxLength={2000}
              disabled={loading}
            />

            <button
              type="submit"
              aria-label="Send message"
              disabled={loading || !message.trim()}
            >
              <Icon name="send" size={18} />
            </button>
          </form>

          <p className="ai-chatbot__footer">
            Powered by Gemini · LabLink AI
          </p>
        </section>
      )}
    </>
  )
}
