import './Publications.css'

export default function Publications() {
  const handleGoHome = () => {
    window.history.pushState(null, '', '/home')
    window.dispatchEvent(new PopStateEvent('popstate'))
  }

  return (
    <div className="publications-page-container">
      <div className="publications-page-temp">
        <div className="publications-page-temp-card">
          <div className="publications-badge">
            <span className="publications-badge-dot">✦</span>
            <span>IN DEVELOPMENT • LAUNCHING IN v1.1</span>
          </div>

          <h1 className="publications-page-temp-text">
            RESEARCH &amp; PUBLICATIONS ARCHIVE
          </h1>

          <p className="publications-page-desc">
            The national open-access research repository for student astrophysics preprints, 
            collegiate observational bulletins, and computational astronomy workflows is currently under active construction.
          </p>

          <div className="publications-action-wrap">
            <button
              type="button"
              className="publications-home-btn"
              onClick={handleGoHome}
            >
              <span>Return to Orbit</span>
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="5" y1="12" x2="19" y2="12" />
                <polyline points="12 5 19 12 12 19" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
