
import { useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../components/common/Icon.jsx'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import '../styles/ai-recommendations.css'

const examples = [
  {
    label: 'Robotics',
    prompt: 'I want to build an obstacle-avoiding robot using Arduino.'
  },
  {
    label: 'Smart Home',
    prompt: 'I want to create a smart home automation system using IoT.'
  },
  {
    label: 'IoT Project',
    prompt: 'I want to build an automatic plant watering system using sensors.'
  }
]

function parseRecommendations(markdown) {
  const lines = markdown.split('\n')
  const equipment = []
  let section = ''
  let current = null
  const workspaceLines = []
  let inWorkspace = false

  const saveCurrent = () => {
    if (current) equipment.push(current)
    current = null
  }

  for (const line of lines) {
    const heading = line.match(/^#{1,4}\s+(.+)/)

    if (heading) {
      saveCurrent()
      section = heading[1].toLowerCase()
      inWorkspace = section.includes('workspace')
      continue
    }

    if (inWorkspace) workspaceLines.push(line)

    const item = line.match(
      /^\s*[-*]\s+\*\*(.+?)\*\*\s*\(ID:\s*(\d+)\)/i
    )

    if (item) {
      saveCurrent()
      current = {
        name: item[1].trim(),
        id: item[2],
        category: '',
        quantity: '',
        price: '',
        reason: '',
        section
      }
      continue
    }

    if (!current) continue

    const category = line.match(/Category:\s*\**([^*\n]+)/i)
    const quantity = line.match(/Available Quantity:\s*\**([^*\n]+)/i)
    const price = line.match(/Daily Rental Price:\s*\**([^*\n]+)/i)
    const reason = line.match(
      /Why(?:\s+it's|\s+it is)?\s+(?:needed|required):\s*\**(.+)/i
    )

    if (category) current.category = category[1].trim()
    if (quantity) current.quantity = quantity[1].trim()
    if (price) current.price = price[1].trim()
    if (reason) {
      current.reason = reason[1].replace(/\*\*/g, '').trim()
    }
  }

  saveCurrent()

  return {
    recommended: equipment.filter(item =>
      item.section.includes('recommend')
    ),
    additional: equipment.filter(item =>
      item.section.includes('additional') ||
      item.section.includes('inventory') ||
      item.section.includes('not recommended')
    ),
    workspace: workspaceLines.join('\n').trim()
  }
}

function isAvailable(quantity) {
  if (!quantity) return false
  const match = quantity.trim().match(/^\d+/)
  return match ? Number(match[0]) > 0 : false
}

function StatCard({ icon, label, value, color = 'teal' }) {
  return (
    <article className={`ai-stat ai-stat--${color}`}>
      <div className="ai-stat__icon">
        <Icon name={icon} size={21} />
      </div>
      <div className="ai-stat__content">
        <p className="ai-stat__label">{label}</p>
        <p className="ai-stat__value">{value}</p>
      </div>
    </article>
  )
}

function EquipmentCard({ item }) {
  const available = isAvailable(item.quantity)

  return (
    <article className="ai-equipment-card">
      <div className="ai-equipment-card__top">
        <div className="ai-equipment-card__identity">
          <span className="ai-equipment-card__icon">
            <Icon name="flask" size={22} />
          </span>

          <div className="ai-equipment-card__heading">
            <h4 className="ai-equipment-card__name">{item.name}</h4>
            <span className="ai-equipment-card__id">
              Equipment ID: {item.id}
            </span>
          </div>
        </div>

        <span className={`ai-status ai-status--${available ? 'available' : 'unavailable'}`}>
          {available ? 'Available' : 'Unavailable'}
        </span>
      </div>

      <div className="ai-equipment-card__chips">
        {item.category && (
          <span className="ai-chip ai-chip--category">
            {item.category}
          </span>
        )}

        {item.quantity && (
          <span className="ai-chip">
            {item.quantity} in stock
          </span>
        )}
      </div>

      {item.reason && (
        <div className="ai-equipment-card__reason">
          <p className="ai-detail-label">Why this equipment?</p>
          <p>{item.reason}</p>
        </div>
      )}

      <div className="ai-equipment-card__footer">
        <div className="ai-equipment-card__price">
          <span>Daily rental price</span>
          <strong>{item.price || 'Check catalogue'}</strong>
        </div>

        <Link to="/equipment" className="btn btn--primary btn--sm">
          {available ? 'Book Equipment' : 'View Catalogue'}
          <span aria-hidden="true"> →</span>
        </Link>
      </div>
    </article>
  )
}

export default function AIRecommendations() {
  const [projectDescription, setProjectDescription] = useState('')
  const [recommendations, setRecommendations] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()

    if (!projectDescription.trim() || loading) return

    setLoading(true)
    setError('')
    setRecommendations('')

    try {
      const response = await fetch(
        'http://localhost:8080/api/ai/recommendations',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            projectDescription: projectDescription.trim()
          })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.error || 'Unable to generate recommendations.'
        )
      }

      setRecommendations(data.recommendations || '')
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const parsed = recommendations
    ? parseRecommendations(recommendations)
    : { recommended: [], additional: [], workspace: '' }

  const availableCount = parsed.recommended.filter(item =>
    isAvailable(item.quantity)
  ).length

  return (
    <div className="ai-page">

      {/* Page heading */}
      <header className="ws-page__header ai-page__header">
        <div className="ai-page__title-row">
          <div>
            <h1 className="ws-page__title">AI Recommendations</h1>
            <p className="ws-page__subtitle">
              Discover the right equipment and workspace for your next project.
            </p>
          </div>

          <span className="ai-powered">
            <Icon name="zap" size={15} />
            Powered by Gemini
          </span>
        </div>
      </header>

      {/* Project input */}
      <section className="ai-input-card">
        <div className="ai-input-card__header">
          <div className="ai-section-icon">
            <Icon name="flask" size={23} />
          </div>

          <div>
            <h2>What are you building?</h2>
            <p>
              Describe your project and let LabLink AI find suitable resources.
            </p>
          </div>
        </div>

        <div className="ai-input-card__body">
          <form onSubmit={handleSubmit}>
            <label className="ai-field__label" htmlFor="project-description">
              Project description
            </label>

            <textarea
              id="project-description"
              value={projectDescription}
              onChange={e => setProjectDescription(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                  handleSubmit(e)
                }
              }}
              placeholder="Example: I want to develop an obstacle-avoiding robot using Arduino and sensors..."
              rows={4}
              maxLength={2000}
              disabled={loading}
              className="ai-textarea"
            />

            <div className="ai-input-card__controls">
              <span className={`ai-character-count ${
                projectDescription.length > 1800 ? 'ai-character-count--warning' : ''
              }`}>
                {projectDescription.length}/2000 characters
              </span>

              <button
                type="submit"
                className="btn btn--primary ai-generate-btn"
                disabled={loading || !projectDescription.trim()}
              >
                <Icon name="zap" size={17} />
                {loading ? 'Generating...' : 'Generate Recommendations'}
              </button>
            </div>
          </form>

          <div className="ai-examples">
            <div className="ai-examples__heading">
              <div>
                <h3>Need some inspiration?</h3>
                <p>Start with one of these project ideas.</p>
              </div>
              <span>Sample prompts</span>
            </div>

            <div className="ai-examples__grid">
              {examples.map((example, index) => (
                <button
                  key={example.label}
                  type="button"
                  className="ai-example"
                  disabled={loading}
                  onClick={() => {
                    setProjectDescription(example.prompt)
                    setError('')
                  }}
                >
                  <span className="ai-example__number">
                    0{index + 1}
                  </span>
                  <span className="ai-example__content">
                    <strong>{example.label}</strong>
                    <span>Use sample prompt</span>
                  </span>
                  <span className="ai-example__arrow" aria-hidden="true">↗</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Error */}
      {error && (
        <div className="ai-error" role="alert">
          <strong>Unable to generate recommendations</strong>
          <p>{error}</p>
        </div>
      )}

      {/* Loading */}
      {loading && (
        <section className="ai-loading">
          <div className="ai-loading__heading">
            <span className="ai-spinner" />
            <div>
              <h2>Analysing your project</h2>
              <p>Finding suitable resources from the current inventory...</p>
            </div>
          </div>

          <div className="ai-loading__grid">
            <div className="ai-skeleton" />
            <div className="ai-skeleton" />
          </div>
        </section>
      )}

      {/* Results */}
      {recommendations && (
        <section className="ai-results">

          <div className="ai-results__heading">
            <div>
              <div className="ai-results__title-row">
                <h2>Your Project Resources</h2>
                <span className="ai-status ai-status--available">Ready</span>
              </div>
              <p>
                AI-generated suggestions matched with your laboratory inventory.
              </p>
            </div>

            <button
              type="button"
              className="btn btn--secondary btn--sm"
              onClick={() => {
                setRecommendations('')
                setError('')
              }}
            >
              Clear results
            </button>
          </div>

          {/* Statistics */}
          <div className="ai-stats">
            <StatCard
              icon="flask"
              label="Recommended items"
              value={parsed.recommended.length}
            />
            <StatCard
              icon="check"
              label="Available items"
              value={availableCount}
              color="green"
            />
            <StatCard
              icon="calendar"
              label="Workspace suggestions"
              value={parsed.workspace ? 'See below' : '—'}
              color="blue"
            />
            <StatCard
              icon="layers"
              label="Other inventory items"
              value={parsed.additional.length}
              color="amber"
            />
          </div>

          {/* Equipment */}
          <section className="ai-results-section">
            <div className="ai-section-heading">
              <div>
                <h3>Recommended Equipment</h3>
                <p>Resources selected for your project requirements.</p>
              </div>

              <span className="ai-count">
                {parsed.recommended.length} recommendations
              </span>
            </div>

            {parsed.recommended.length > 0 ? (
              <div className="ai-equipment-grid">
                {parsed.recommended.map(item => (
                  <EquipmentCard key={item.id} item={item} />
                ))}
              </div>
            ) : (
              <div className="ai-markdown-card">
                <p className="ai-detail-label">Complete AI response</p>
                <div className="ai-markdown">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {recommendations}
                  </ReactMarkdown>
                </div>
              </div>
            )}
          </section>

          {/* Workspace */}
          <section className="ai-results-section">
            <div className="ai-section-heading">
              <div>
                <h3>Suggested Workspace</h3>
                <p>Find a suitable place to work on your project.</p>
              </div>
            </div>

            <div className="ai-workspace-card">
              <div className="ai-workspace-card__icon">
                <Icon name="calendar" size={23} />
              </div>

              <div className="ai-workspace-card__content">
                <h4>Workspace Information</h4>

                {parsed.workspace ? (
                  <div className="ai-markdown ai-markdown--workspace">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {parsed.workspace}
                    </ReactMarkdown>
                  </div>
                ) : (
                  <p>
                    Check the available workspaces in LabLink to find a suitable
                    place for your project.
                  </p>
                )}

                <Link to="/workspaces" className="btn btn--primary btn--sm">
                  Explore Workspaces →
                </Link>
              </div>
            </div>
          </section>

          {/* Additional inventory */}
          {parsed.additional.length > 0 && (
            <details className="ai-details">
              <summary>
                <span>Additional Inventory Information</span>
                <span className="ai-count">
                  {parsed.additional.length} items
                </span>
              </summary>

              <div className="ai-equipment-grid ai-details__content">
                {parsed.additional.map(item => (
                  <EquipmentCard key={item.id} item={item} />
                ))}
              </div>
            </details>
          )}

          {/* Full response */}
          <details className="ai-details">
            <summary>View Full AI Response</summary>
            <div className="ai-markdown ai-full-response">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {recommendations}
              </ReactMarkdown>
            </div>
          </details>

          {/* Bottom action */}
          <div className="ai-bottom-action">
            <div>
              <h3>Ready to get started?</h3>
              <p>
                Browse the catalogue and check the equipment available for your project.
              </p>
            </div>

            <Link to="/equipment" className="btn btn--primary">
              Browse Equipment →
            </Link>
          </div>
        </section>
      )}

      {/* Initial empty state */}
      {!recommendations && !loading && !error && (
        <section className="ai-empty-state">
          <div className="ai-empty-state__icon">
            <Icon name="zap" size={27} />
          </div>
          <h3>Your recommendations will appear here</h3>
          <p>
            Enter your project description above. LabLink AI will analyse your
            requirements and suggest suitable equipment from the current inventory.
          </p>
          <span className="ai-empty-state__hint">
            Your project. The right resources. One place.
          </span>
        </section>
      )}
    </div>
  )
}
