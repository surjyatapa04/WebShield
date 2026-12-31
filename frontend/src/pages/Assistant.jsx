import { useEffect, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'

import {
  Bot,
  Plus,
  Send,
  ShieldCheck,
  MessageSquare,
  LoaderCircle,
  Sparkles,
  User,
  AlertCircle,
} from 'lucide-react'

import {
  createConversation,
  getConversations,
  getChatMessages,
  sendChatMessage,
} from '../services/chatService'

import { getWebsites } from '../services/websiteService'
import { getWebsiteScanHistory } from '../services/scanService'

import './Assistant.css'
function Assistant() {
  const [conversations, setConversations] = useState([])
  const [activeConversation, setActiveConversation] = useState(null)
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [loadingMessages, setLoadingMessages] = useState(false)
  const [error, setError] = useState('')
  const [completedScans, setCompletedScans] = useState([])
  const [selectedScanId, setSelectedScanId] = useState('')
  const [loadingScans, setLoadingScans] = useState(false)

  const messagesEndRef = useRef(null)

  useEffect(() => {
    loadConversations()
    loadCompletedScans()
    }, [])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: 'smooth',
    })
  }, [messages, loading])

  const loadConversations = async () => {
    try {
      const data = await getConversations()
      setConversations(data)
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        err.message ||
        'Unable to load conversation history.'
      )
    }
  }
  const loadCompletedScans = async () => {
  setLoadingScans(true)

  try {
    const websites = await getWebsites()

    const scanHistories = await Promise.all(
      websites.map(async (website) => {
        const scans = await getWebsiteScanHistory(website.id)

        return scans
          .filter((scan) => scan.status === 'completed')
          .map((scan) => ({
            ...scan,
            websiteName: website.name,
            websiteUrl: website.url,
          }))
      })
    )

    setCompletedScans(scanHistories.flat())
  } catch (err) {
    console.error('Unable to load completed scans:', err)
    setError('Unable to retrieve completed security scans.')
  } finally {
    setLoadingScans(false)
  }
}

  const startNewChat = () => {
    setActiveConversation(null)
    setSelectedScanId('')
    setMessages([])
    setInput('')
    setError('')
  }

  const openConversation = async (conversation) => {
    setActiveConversation(conversation)
    setSelectedScanId(
        conversation.scan_id ? String(conversation.scan_id) : ''
        )
    setMessages([])
    setError('')
    setLoadingMessages(true)

    try {
      const data = await getChatMessages(conversation.id)
      setMessages(data)
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        'Unable to load this conversation.'
      )
    } finally {
      setLoadingMessages(false)
    }
  }

  const handleSend = async (event) => {
    event.preventDefault()

    const message = input.trim()

    if (!message || loading) return

    setInput('')
    setError('')
    setLoading(true)

    try {
      let conversation = activeConversation

      if (!conversation) {
        conversation = await createConversation({
            scan_id: selectedScanId
            ? Number(selectedScanId)
            : null,
            title:
            message.length > 45
                ? `${message.slice(0, 45)}...`
                : message,
        })

        setActiveConversation(conversation)
      }

      const userMessage = {
        id: `user-${Date.now()}`,
        role: 'user',
        content: message,
      }

      setMessages((previous) => [...previous, userMessage])

      const assistantMessage = await sendChatMessage(
        conversation.id,
        message
      )

      setMessages((previous) => [
        ...previous,
        assistantMessage,
      ])

      await loadConversations()
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        err.message ||
        'Unable to send your message. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="assistant-page">

      <aside className="assistant-history">

        <div className="assistant-history-header">
          <div>
            <span className="assistant-eyebrow">WORKSPACE</span>
            <h2>Conversations</h2>
          </div>

          <button
            className="assistant-new-chat"
            onClick={startNewChat}
            title="Start a new conversation"
          >
            <Plus size={18} />
          </button>
        </div>

        <button
          className={`assistant-history-item ${
            !activeConversation ? 'selected' : ''
          }`}
          onClick={startNewChat}
        >
          <MessageSquare size={16} />
          <span>New conversation</span>
        </button>

        <div className="assistant-history-list">
          <span className="assistant-section-label">
            RECENT CHATS
          </span>

          {conversations.length === 0 ? (
            <p className="assistant-history-empty">
              Your conversations will appear here.
            </p>
          ) : (
            conversations.map((conversation) => (
              <button
                key={conversation.id}
                className={`assistant-history-item ${
                  activeConversation?.id === conversation.id
                    ? 'selected'
                    : ''
                }`}
                onClick={() => openConversation(conversation)}
              >
                <MessageSquare size={16} />
                <span>{conversation.title}</span>
              </button>
            ))
          )}
        </div>

        <div className="assistant-history-footer">
          <ShieldCheck size={17} />
          <span>Security-focused AI assistance</span>
        </div>

      </aside>

      <main className="assistant-main">

        <header className="assistant-topbar">
          <div className="assistant-heading">
            <div className="assistant-heading-icon">
              <Bot size={21} />
            </div>

            <div>
              <h1>WebShield AI</h1>
              <p>Your intelligent cybersecurity assistant</p>
            </div>
          </div>
          <div className="assistant-scan-selector">
    <label htmlFor="scan-selection">SCAN CONTEXT</label>

    <select
        id="scan-selection"
        value={selectedScanId}
        onChange={(event) => setSelectedScanId(event.target.value)}
        disabled={loadingScans || !!activeConversation}
    >
        <option value="">
        General cybersecurity chat
        </option>

        {completedScans.map((scan) => (
        <option key={scan.id} value={String(scan.id)}>
            {scan.websiteName} — Scan #{scan.id}
            {scan.security_score !== null &&
            scan.security_score !== undefined
            ? ` (${scan.security_score}/100)`
            : ''}
        </option>
        ))}
        </select>

        {loadingScans && <span>Loading completed scans...</span>}
        </div>
          <div className="assistant-status">
            <span className="assistant-status-dot" />
            GEMINI CONNECTED
          </div>
        </header>

        <section className="assistant-chat-area">

          {loadingMessages ? (
            <div className="assistant-loading-state">
              <LoaderCircle className="assistant-spinner" size={25} />
              <p>Loading conversation...</p>
            </div>
          ) : messages.length === 0 ? (
            <div className="assistant-welcome">

              <div className="assistant-welcome-icon">
                <Sparkles size={30} />
              </div>

              <span className="assistant-eyebrow">
                WEB APPLICATION SECURITY
              </span>

              <h2>
                Your security questions,
                <span> answered intelligently.</span>
              </h2>

              <p>
                Ask WebShield AI about cybersecurity concepts,
                vulnerability findings, security best practices,
                and practical remediation strategies.
              </p>

              <div className="assistant-suggestions">
                <button
                  onClick={() =>
                    setInput(
                      'Explain the OWASP Top 10 in simple English.'
                    )
                  }
                >
                  <ShieldCheck size={17} />
                  Explain OWASP Top 10
                </button>

                <button
                  onClick={() =>
                    setInput(
                      'What are HTTP security headers and why do they matter?'
                    )
                  }
                >
                  <MessageSquare size={17} />
                  Explain security headers
                </button>

                <button
                  onClick={() =>
                    setInput(
                      'How can I improve the security of my website?'
                    )
                  }
                >
                  <Sparkles size={17} />
                  Improve website security
                </button>
              </div>

            </div>
          ) : (
            <div className="assistant-messages">

              {messages.map((message) => (
                <article
                  key={message.id}
                  className={`assistant-message ${
                    message.role === 'user'
                      ? 'user-message'
                      : 'ai-message'
                  }`}
                >
                  <div className="assistant-message-avatar">
                    {message.role === 'user' ? (
                      <User size={18} />
                    ) : (
                      <Bot size={19} />
                    )}
                  </div>

                  <div className="assistant-message-content">
                    <span className="assistant-message-author">
                      {message.role === 'user'
                        ? 'YOU'
                        : 'WEBSHIELD AI'}
                    </span>

                    <div className="assistant-markdown">
                      {message.role === 'assistant' ? (
                        <ReactMarkdown>
                          {message.content}
                        </ReactMarkdown>
                      ) : (
                        <p>{message.content}</p>
                      )}
                    </div>
                  </div>
                </article>
              ))}

              {loading && (
                <div className="assistant-typing">
                  <LoaderCircle
                    size={17}
                    className="assistant-spinner"
                  />
                  WebShield AI is thinking...
                </div>
              )}

              <div ref={messagesEndRef} />

            </div>
          )}

        </section>

        {error && (
          <div className="assistant-error">
            <AlertCircle size={17} />
            <span>{error}</span>
          </div>
        )}

        <div className="assistant-composer-area">
          <form
            className="assistant-composer"
            onSubmit={handleSend}
          >
            <textarea
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Ask WebShield AI anything about cybersecurity..."
              rows={1}
              maxLength={2000}
              disabled={loading || loadingMessages}
              onKeyDown={(event) => {
                if (
                  event.key === 'Enter' &&
                  !event.shiftKey
                ) {
                  event.preventDefault()
                  handleSend(event)
                }
              }}
            />

            <button
              type="submit"
              disabled={!input.trim() || loading || loadingMessages}
              title="Send message"
            >
              {loading ? (
                <LoaderCircle
                  size={19}
                  className="assistant-spinner"
                />
              ) : (
                <Send size={19} />
              )}
            </button>
          </form>

          <p className="assistant-disclaimer">
            AI-generated responses may require verification.
            Scan-specific answers use evidence available in WebShield.
          </p>
        </div>

      </main>
    </div>
  )
}

export default Assistant
