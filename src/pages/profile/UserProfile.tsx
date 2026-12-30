import './UserProfile.css'

interface UserProfileProps {
  username: string
  onSignOut: () => void
}

export default function UserProfile({ username, onSignOut }: UserProfileProps) {
  const saved = localStorage.getItem('isaac_username')
  const own = localStorage.getItem('isaac_logged_in') === 'true' && saved && saved.toLowerCase() === username.toLowerCase()
  const fields = [
    ['Role', 'isaac_role'],
    ['Institution', 'isaac_institution'],
    ['State', 'isaac_state'],
    ['About me', 'isaac_bio'],
  ]

  return (
    <main className="profile-page-container">
      <section className="profile-glass-card" style={{ overflowWrap: 'anywhere' }}>
        {own ? <>
          <header className="profile-header">
            <div className="profile-meta-top">
              <h1 className="profile-name">{localStorage.getItem('isaac_fullname') || 'My profile'}</h1>
              <p className="profile-username">@{saved}</p>
            </div>
          </header>
          <div className="profile-details-grid">
            {fields.map(([name, key]) => {
              const value = localStorage.getItem(key)
              return value && <div key={key} className="detail-item">
                <span className="detail-label">{name}</span>
                <span className="detail-value">{value}</span>
              </div>
            })}
          </div>
          <div className="profile-actions">
            <a className="profile-btn establish-link-btn" href="/dashboard">Dashboard</a>
            <button type="button" className="profile-btn signout-btn" onClick={onSignOut}>Sign out</button>
          </div>
        </> : <>
          <header className="profile-header">
            <h1 className="profile-name">No public profile available</h1>
          </header>
          <div className="profile-actions">
            <a className="profile-btn establish-link-btn" href="/clubs">Find a club</a>
          </div>
        </>}
      </section>
    </main>
  )
}
