import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Aperture, ArrowDownUp, ArrowLeft, ArrowRight, BadgeCheck, Banknote, BookOpen, BrainCircuit,
  CalendarClock, CalendarDays, Check, CheckCircle2, ChevronDown, CircleHelp, Clock3, Code2, Compass,
  Coins, Download, Filter, Flame, GraduationCap, Guitar, Heart, Languages, Layers3,
  House, MessageCircle, Music2, PanelsTopLeft, Plus, Search, Send, ShieldCheck, Sparkles, Terminal,
  UsersRound, WalletCards, X, Zap, ChartNoAxesCombined, ChartPie, Sigma,
} from 'lucide-react'
import {
  bookSlot, cancelBooking, categories, completeBooking, createOffer, getActiveBookings,
  getBalance, getOffer, getOpenSlotCount, getRefund, levels, loadState, markConversationRead,
  rateBooking, resetState, saveState, sendMessage,
} from './store.js'

const icons = { Aperture, BrainCircuit, Code2, ChartNoAxesCombined, ChartPie, Guitar, Languages, MessageCircle, Music2, PanelsTopLeft, Sigma, Sparkles, Terminal }
const tabs = [
  { id: 'home', label: 'Home', icon: House },
  { id: 'marketplace', label: 'Explore skills', icon: Compass },
  { id: 'wallet', label: 'My wallet', icon: WalletCards },
  { id: 'sessions', label: 'My sessions', icon: CalendarDays },
  { id: 'mentor', label: 'Teach a skill', icon: GraduationCap },
  { id: 'chat', label: 'Messages', icon: MessageCircle },
]
const fontChoices = [
  { id: 'dm-sans', label: 'DM Sans' },
  { id: 'inter', label: 'Inter' },
  { id: 'nunito', label: 'Nunito' },
  { id: 'georgia', label: 'Georgia' },
]

function initials(name) { return name.split(' ').map((part) => part[0]).slice(0, 2).join('') }
function formatDate(value, options = {}) {
  return new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', ...options }).format(new Date(value))
}
function formatCompactDate(value) { return new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(value)) }
function moneyCredits(amount) { return `${amount > 0 ? '+' : ''}${amount}` }
function stars(value) { return '★'.repeat(Math.round(value || 0)) + '☆'.repeat(5 - Math.round(value || 0)) }
function Avatar({ member, size = 'md' }) {
  return <span className={`avatar avatar-${member?.color || 'violet'} avatar-${size}`} aria-label={member?.name}>{member?.initials || initials(member?.name || 'SS')}</span>
}
function Coin({ small = false }) { return <span className={`coin ${small ? 'coin-sm' : ''}`}><span>◈</span></span> }
function Stars({ value, count }) {
  return <span className="rating"><span className="rating-star">★</span><strong>{value ? value.toFixed(1) : 'New'}</strong>{count !== undefined && <span className="rating-count">({count})</span>}</span>
}
function Status({ status }) {
  return <span className={`status status-${status.toLowerCase()}`}><i />{status}</span>
}
function EmptyState({ icon: Icon = Search, title, detail }) {
  return <div className="empty-state"><span className="empty-icon"><Icon size={22} /></span><strong>{title}</strong><p>{detail}</p></div>
}

export default function App() {
  const [state, setState] = useState(loadState)
  const [activeMemberId, setActiveMemberId] = useState(() => loadState().activeMemberId)
  const [activeTab, setActiveTab] = useState('home')
  const [chatContactId, setChatContactId] = useState(null)
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('All categories')
  const [levelFilter, setLevelFilter] = useState('All levels')
  const [sort, setSort] = useState('featured')
  const [selectedOffer, setSelectedOffer] = useState(null)
  const [selectedSlot, setSelectedSlot] = useState('')
  const [bookingError, setBookingError] = useState('')
  const [cancelTarget, setCancelTarget] = useState(null)
  const [resetOpen, setResetOpen] = useState(false)
  const [newOffer, setNewOffer] = useState({ title: '', category: 'Programming', level: 'Beginner', duration: 60, creditCost: 2, slots: [''] })
  const [offerError, setOfferError] = useState('')
  const [toast, setToast] = useState(null)
  const [clock, setClock] = useState(Date.now())

  useEffect(() => { saveState(state) }, [state])
  useEffect(() => {
    const syncFromOtherTab = (event) => {
      if (event.key !== 'skillswap-demo-v1' || !event.newValue) return
      try {
        const incoming = JSON.parse(event.newValue)
        setState((current) => JSON.stringify(current) === JSON.stringify(incoming) ? current : incoming)
      } catch { /* Ignore a partial external write. */ }
    }
    window.addEventListener('storage', syncFromOtherTab)
    return () => window.removeEventListener('storage', syncFromOtherTab)
  }, [])
  useEffect(() => {
    const timer = window.setInterval(() => setClock(Date.now()), 30_000)
    return () => window.clearInterval(timer)
  }, [])
  useEffect(() => {
    if (!toast) return undefined
    const timer = window.setTimeout(() => setToast(null), 4200)
    return () => window.clearTimeout(timer)
  }, [toast])
  useEffect(() => {
    const onKeyDown = (event) => { if (event.key === 'Escape') { setSelectedOffer(null); setCancelTarget(null); setResetOpen(false) } }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])
  const member = state.members.find((item) => item.id === activeMemberId) || state.members[0]
  const balance = getBalance(state, member.id)
  const activeBookings = getActiveBookings(state, member.id)
  const bookingsForMember = state.bookings.filter((booking) => booking.learnerId === member.id).sort((a, b) => new Date(a.startTime) - new Date(b.startTime))
  const incomingBookings = state.bookings.filter((booking) => getOffer(state, booking.offerId)?.mentorId === member.id).sort((a, b) => new Date(a.startTime) - new Date(b.startTime))
  const entriesForMember = [...state.ledger.filter((entry) => entry.memberId === member.id)].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
  const chatUnread = (state.messages || []).filter((message) => message.recipientId === member.id && !message.readAt).length
  const chatContact = state.members.find((item) => item.id === chatContactId && item.id !== member.id) || state.members.find((item) => item.id !== member.id)
  useEffect(() => {
    if (activeTab === 'chat' && chatContact) setState((current) => markConversationRead(current, member.id, chatContact.id))
  }, [activeTab, member.id, chatContact?.id, state.messages])

  const visibleOffers = useMemo(() => {
    let offers = state.offers.filter((offer) => {
      const mentor = state.members.find((item) => item.id === offer.mentorId)
      return (!search || `${offer.title} ${mentor?.name || ''}`.toLowerCase().includes(search.toLowerCase()))
        && (categoryFilter === 'All categories' || offer.category === categoryFilter)
        && (levelFilter === 'All levels' || offer.level === levelFilter)
    })
    if (sort === 'cost-up') offers = [...offers].sort((a, b) => a.creditCost - b.creditCost)
    if (sort === 'cost-down') offers = [...offers].sort((a, b) => b.creditCost - a.creditCost)
    if (sort === 'rating') offers = [...offers].sort((a, b) => b.averageRating - a.averageRating)
    return offers
  }, [state.offers, state.members, search, categoryFilter, levelFilter, sort])

  const recommended = useMemo(() => {
    const interests = new Set(state.bookings.filter((booking) => booking.learnerId === member.id).map((booking) => getOffer(state, booking.offerId)?.category).filter(Boolean))
    const matches = state.offers.filter((offer) => offer.mentorId !== member.id && getOpenSlotCount(state, offer) > 0 && (!interests.size || interests.has(offer.category)))
    return matches.slice(0, 3)
  }, [state, member.id, clock])

  function showToast(message, kind = 'success') { setToast({ message, kind }) }
  function updateState(next) { setState(next) }
  function switchTab(tab) { setActiveTab(tab); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  function exploreAllSkills() {
    setActiveTab('marketplace')
    setSearch('')
    setCategoryFilter('All categories')
    setLevelFilter('All levels')
    setSort('featured')
    requestAnimationFrame(() => document.getElementById('marketplace-offers')?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }
  function openOffer(offer) {
    setSelectedOffer(offer)
    setSelectedSlot('')
    setBookingError('')
  }
  function handleBook() {
    const result = bookSlot(state, selectedOffer?.id, selectedSlot, member.id, Date.now())
    if (result.error) {
      setBookingError(result.error)
      showToast(result.error, 'error')
      return
    }
    updateState(result.state)
    setSelectedOffer(null)
    showToast(`You’re booked! Your session ID is ${result.bookingId}.`)
  }
  function handleCancel() {
    const result = cancelBooking(state, cancelTarget.id, member.id, Date.now())
    if (result.error) { showToast(result.error, 'error'); return }
    updateState(result.state)
    setCancelTarget(null)
    showToast(`${result.refund} credit${result.refund === 1 ? '' : 's'} refunded. The time slot is open again.`)
  }
  function handleComplete(booking) {
    const result = completeBooking(state, booking.id, member.id, Date.now())
    if (result.error) { showToast(result.error, 'error'); return }
    updateState(result.state)
    showToast(`${booking.id} completed. ${booking.credits} credits added to your wallet.`)
  }
  function handleRate(booking, rating) {
    const result = rateBooking(state, booking.id, member.id, rating)
    if (result.error) { showToast(result.error, 'error'); return }
    updateState(result.state)
    showToast('Thanks for sharing your rating.')
  }
  function handleCreateOffer(event) {
    event.preventDefault()
    setOfferError('')
    const result = createOffer(state, member.id, newOffer, Date.now())
    if (result.error) { setOfferError(result.error); showToast(result.error, 'error'); return }
    updateState(result.state)
    setNewOffer({ title: '', category: 'Programming', level: 'Beginner', duration: 60, creditCost: 2, slots: [''] })
    showToast('Your skill offer is live in the marketplace.')
  }
  function handleSendMessage(recipientId, body) {
    const result = sendMessage(state, member.id, recipientId, body)
    if (result.error) { showToast(result.error, 'error'); return false }
    updateState(result.state)
    return true
  }
  function toggleSavedOffer(offer) {
    const saved = state.savedOffers || []
    const isSaved = saved.includes(offer.id)
    updateState({ ...state, savedOffers: isSaved ? saved.filter((id) => id !== offer.id) : [...saved, offer.id] })
    showToast(isSaved ? 'Removed from saved skills.' : 'Saved for later.')
  }
  function resetDemo() {
    const next = resetState()
    updateState(next)
    setActiveMemberId(next.activeMemberId)
    setActiveTab('marketplace')
    setResetOpen(false)
    setSearch(''); setCategoryFilter('All categories'); setLevelFilter('All levels'); setSort('featured')
    showToast('Demo members, credits, sessions, and offers restored.')
  }
  function downloadLedger() {
    const rows = [['Timestamp', 'Transaction Type', 'Related Booking / Session ID', 'Skill Title', 'Signed Credit Amount'], ...entriesForMember.map((entry) => [entry.timestamp, entry.type, entry.bookingId, entry.title, moneyCredits(entry.amount)])]
    const csv = rows.map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(',')).join('\r\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url; link.download = `skillswap-ledger-${member.id}.csv`; link.click()
    URL.revokeObjectURL(url)
    showToast('Your ledger CSV has been downloaded.')
  }

  const completedEarnings = entriesForMember.filter((entry) => entry.type === 'Mentor Earning').reduce((sum, entry) => sum + entry.amount, 0)
  const netSpent = Math.max(0, -entriesForMember.filter((entry) => entry.type === 'Booking Debit' || entry.type === 'Cancellation Refund').reduce((sum, entry) => sum + entry.amount, 0))

  return (
    <div className={`app-shell theme-${state.theme} min-h-screen`} data-font={state.fontFamily || 'dm-sans'} data-font-size={state.fontSize || 'medium'}>
      <aside className="side-panel">
        <button className="side-brand" onClick={() => switchTab('home')} aria-label="Go to SkillSwap home"><span className="side-brand-mark"><span>✳</span></span><span><b>SkillSwap</b><small>PEER SKILL EXCHANGE</small></span></button>
        <section className="side-owner-card" aria-label="Student information"><span className="owner-label">BUILT BY</span><strong>Abhishek Raj</strong><span className="owner-roll-label">ROLL NUMBER</span><b className="owner-roll">2601040046</b><span className="owner-rule" /></section>
        <nav className="side-navigation" aria-label="Main navigation">{[
          { title: 'START HERE', ids: ['home', 'marketplace'] },
          { title: 'YOUR SPACE', ids: ['wallet', 'sessions'] },
          { title: 'SHARE & CONNECT', ids: ['mentor', 'chat'] },
        ].map((group) => <div className="side-nav-group" key={group.title}><span className="side-nav-heading">{group.title}</span>{group.ids.map((id) => { const tab = tabs.find((item) => item.id === id); return <button key={id} className={`side-nav-link ${activeTab === id ? 'active' : ''}`} onClick={() => switchTab(id)}><tab.icon size={18} /><span>{tab.label}</span>{id === 'sessions' && activeBookings.length > 0 && <small>{activeBookings.length}/3</small>}{id === 'chat' && chatUnread > 0 && <small>{chatUnread}</small>}</button> })}</div>)}</nav>
        <div className="side-spacer" />
        <div className="side-member-section"><label className="side-section-label" htmlFor="active-member">ACTIVE MEMBER</label><div className="side-member-select"><Avatar member={member} size="sm" /><select id="active-member" aria-label={`Active demo member: ${member.name}`} value={member.id} onChange={(event) => setActiveMemberId(event.target.value)}>{state.members.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}</select><ChevronDown size={15} /></div><div className="side-member-meta"><span>{member.role}</span><strong><Coin small />{balance} credits</strong></div></div>
        <div className="side-preferences"><span className="side-preferences-heading">APPEARANCE</span><label className="side-setting"><span>Theme</span><select aria-label="Choose theme" value={state.theme || 'light'} onChange={(event) => updateState({ ...state, theme: event.target.value })}><option value="light">Light</option><option value="dark">Dark</option></select></label><label className="side-setting"><span>Font family</span><select aria-label="Choose font family" value={state.fontFamily || 'dm-sans'} onChange={(event) => updateState({ ...state, fontFamily: event.target.value })}>{fontChoices.map((font) => <option key={font.id} value={font.id}>{font.label}</option>)}</select></label><label className="side-setting"><span>Text size</span><select aria-label="Choose text size" value={state.fontSize || 'medium'} onChange={(event) => updateState({ ...state, fontSize: event.target.value })}><option value="small">Small</option><option value="medium">Medium</option><option value="large">Large</option><option value="extra-large">Extra large</option></select></label><button className="side-reset-button" onClick={() => setResetOpen(true)}><ArrowDownUp size={15} /><span>Reset demo data</span></button></div>
        <div className="side-footer"><span>One hour. One honest credit.</span><span>Made for sharing what you know.</span></div>
      </aside>
      <div className="app-main">
        <header className="main-topbar"><div className="main-topbar-left"><span className="breadcrumb-label">SKILLSWAP <i>/</i> {tabs.find((tab) => tab.id === activeTab)?.label.toUpperCase()}</span><span className="main-topbar-subtitle">A little more human, one hour at a time.</span></div><div className="main-topbar-right"><span className="main-balance"><Coin small />{balance} credits</span><Avatar member={member} size="sm" /><span className="main-active-member">{member.name}</span></div></header>

      <main id="top">
        {activeTab === 'home' && <LandingView member={member} state={state} balance={balance} activeCount={activeBookings.length} onExplore={exploreAllSkills} onTeach={() => switchTab('mentor')} onMessage={() => switchTab('chat')} onOpenOffer={openOffer} />}
        {activeTab !== 'home' && <section className="workspace app-page-wrap">
          <div className="section-heading"><div><span className="eyebrow muted-eyebrow">THE SKILLSWAP EXCHANGE</span><h2>{tabs.find((tab) => tab.id === activeTab)?.label}</h2></div><div className="heading-credit"><span className="balance-indicator"><Coin small />{balance} credits</span><span className="heading-member"><Avatar member={member} size="sm" /> Your space</span></div></div>

          {activeTab === 'marketplace' && <section className="market-section">
            <div className="market-intro"><div><h3>Find your next <span>aha!</span></h3><p>A good swap starts with a good match. What are you curious about?</p></div><div className="market-stat"><UsersRound size={16} /><span><b>{state.members.length}</b> learners teaching each other</span></div></div>
            {recommended.length > 0 && <div className="recommendation-block"><div className="recommendation-title"><span className="reco-icon"><Heart size={15} fill="currentColor" /></span><div><h4>Picked for you</h4><p>Open sessions in skills you’ve explored</p></div><span className="reco-label">A LITTLE SPARK ✦</span></div><div className="recommendation-row">{recommended.map((offer) => <MiniOffer key={offer.id} offer={offer} state={state} onClick={() => openOffer(offer)} />)}</div></div>}
            <div id="marketplace-offers" className="market-toolbar"><label className="search-box"><Search size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Type a skill or person’s name" aria-label="Search offers by skill title or mentor" />{search && <button className="clear-search" onClick={() => setSearch('')} aria-label="Clear search"><X size={14} /></button>}</label><div className="toolbar-filters"><label className="filter-control"><span>Category</span><select aria-label="Filter by category" value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}><option>All categories</option>{categories.map((item) => <option key={item}>{item}</option>)}</select></label><label className="filter-control"><span>Skill level</span><select aria-label="Filter by level" value={levelFilter} onChange={(event) => setLevelFilter(event.target.value)}><option>All levels</option>{levels.map((item) => <option key={item}>{item}</option>)}</select></label><label className="filter-control"><span>Sort by</span><select aria-label="Sort offers" value={sort} onChange={(event) => setSort(event.target.value)}><option value="featured">Recommended</option><option value="cost-up">Lowest credit cost</option><option value="cost-down">Highest credit cost</option><option value="rating">Top rated</option></select></label></div></div>
            <div className="result-line"><span><b>{visibleOffers.length}</b> {visibleOffers.length === 1 ? 'skill' : 'skills'} to explore</span><span className="result-note"><ShieldCheck size={14} /> One credit = one honest hour</span></div>
            {visibleOffers.length ? <div className="offer-grid">{visibleOffers.map((offer) => <OfferCard key={offer.id} offer={offer} state={state} currentMember={member} onClick={() => openOffer(offer)} now={clock} saved={(state.savedOffers || []).includes(offer.id)} onToggleSaved={() => toggleSavedOffer(offer)} />)}</div> : <EmptyState title="No skills found (yet)" detail="Try a different search or loosen your filters. Your next favourite skill is out there." />}
            <div className="community-banner"><div className="community-symbol"><Sparkles size={19} /></div><div><strong>Know something worth sharing?</strong><span>Your experience could be someone else’s breakthrough.</span></div><button className="button button-soft" onClick={() => switchTab('mentor')}>Offer a skill <ArrowRight size={15} /></button></div>
            <Leaderboard state={state} />
          </section>}

          {activeTab === 'wallet' && <WalletView member={member} balance={balance} entries={entriesForMember} activeCount={activeBookings.length} earned={completedEarnings} spent={netSpent} onDownload={downloadLedger} />}
          {activeTab === 'sessions' && <SessionsView bookings={bookingsForMember} state={state} onCancel={setCancelTarget} onRate={handleRate} />}
          {activeTab === 'mentor' && <MentorView member={member} state={state} bookings={incomingBookings} form={newOffer} setForm={setNewOffer} error={offerError} onSubmit={handleCreateOffer} onComplete={handleComplete} />}
          {activeTab === 'chat' && <ChatView member={member} state={state} selectedId={chatContact?.id} onSelect={setChatContactId} onSend={handleSendMessage} />}
        </section>}
      </main>

      <footer className="app-footer"><span>SkillSwap <i>·</i> Teach one hour. Learn one hour. Every credit honest.</span><span>Abhishek Raj <b>2601040046</b></span></footer>
      {toast && <div className={`toast toast-${toast.kind}`} role="status"><span className="toast-symbol">{toast.kind === 'error' ? <CircleHelp size={17} /> : <CheckCircle2 size={17} />}</span><span>{toast.message}</span><button aria-label="Dismiss notification" onClick={() => setToast(null)}><X size={16} /></button></div>}

      {selectedOffer && <BookingModal offer={selectedOffer} state={state} member={member} selectedSlot={selectedSlot} setSelectedSlot={setSelectedSlot} error={bookingError} onClose={() => setSelectedOffer(null)} onBook={handleBook} now={clock} />}
      {cancelTarget && <CancelModal booking={cancelTarget} offer={getOffer(state, cancelTarget.offerId)} now={clock} onClose={() => setCancelTarget(null)} onConfirm={handleCancel} />}
      {resetOpen && <ConfirmModal title="Start fresh?" detail="This resets all demo members, balances, sessions, ratings, and offers back to the original SkillSwap story." confirm="Reset demo data" onClose={() => setResetOpen(false)} onConfirm={resetDemo} />}
      </div>
    </div>
  )
}

function LandingView({ member, state, balance, activeCount, onExplore, onTeach, onMessage, onOpenOffer }) {
  const featured = state.offers.filter((offer) => offer.mentorId !== member.id && getOpenSlotCount(state, offer) > 0).slice(0, 3)
  return <section className="landing-page">
    <section className="landing-hero">
      <div className="landing-copy"><span className="landing-kicker"><i /> YOUR CAMPUS, IN MOTION</span><p className="welcome-line">Good to see you, {member.name.split(' ')[0]}.</p><h1>Trade your skills.<br /><span>Share your time.</span></h1><p className="landing-description">Find someone who knows what you want to learn. Teach what you already know. Every hour makes the community stronger.</p><div className="landing-actions"><button className="button landing-primary" onClick={onExplore}><Compass size={17} /> Explore skills <ArrowRight size={16} /></button><button className="button landing-secondary" onClick={onTeach}><GraduationCap size={17} /> Teach a skill</button></div><div className="landing-tagline"><span>1 hour</span> <i /> <span>1 credit</span> <i /> <span>Fair for everyone</span></div></div>
      <div className="particle-stage"><div className="particle-aura" /><ParticleField /><div className="particle-caption"><span>SKILL EXCHANGE</span><i /><span>LIVE</span></div></div>
      <div className="landing-scroll-hint"><span /> SCROLL TO EXPLORE</div>
    </section>
    <div className="landing-stats"><div><span className="stat-value">{state.offers.length.toString().padStart(2, '0')}</span><span className="stat-label">skills to explore</span></div><div><span className="stat-value">{state.members.length.toString().padStart(2, '0')}</span><span className="stat-label">community members</span></div><div><span className="stat-value">{balance.toString().padStart(2, '0')}</span><span className="stat-label">credits in your wallet</span></div><div><span className="stat-value">{activeCount.toString().padStart(2, '0')}</span><span className="stat-label">active sessions</span></div></div>
    <section className="landing-discover"><div className="landing-section-heading"><div><span className="landing-kicker"><i /> A PLACE TO BEGIN</span><h2>Find your next <span>aha!</span></h2><p>Real people, sharing something they love.</p></div><button className="text-link" onClick={onExplore}>See all skills <ArrowRight size={15} /></button></div><div className="landing-offer-list">{featured.map((offer) => <MiniOffer key={offer.id} offer={offer} state={state} onClick={() => onOpenOffer(offer)} />)}</div></section>
    <section className="landing-how"><div className="landing-section-heading"><div><span className="landing-kicker"><i /> EASY AS ONE, TWO, SWAP</span><h2>Good things <span>go both ways.</span></h2><p>Simple, fair, and built around the time you share.</p></div></div><div className="how-steps"><article><span>01</span><div className="how-icon"><Search size={19} /></div><h3>Find a skill</h3><p>Explore practical sessions from people in your community.</p></article><article><span>02</span><div className="how-icon"><CalendarClock size={19} /></div><h3>Book an hour</h3><p>Choose a time that fits. One credit keeps every swap honest.</p></article><article><span>03</span><div className="how-icon"><Heart size={19} /></div><h3>Pass it on</h3><p>Teach what you know and earn credits when your session is done.</p></article></div></section>
    <div className="landing-bottom"><div><span className="landing-kicker"><i /> MAKE THE FIRST MOVE</span><h2>Curious about someone’s skill?</h2><p>Send a message, ask a question, get a good conversation going.</p></div><button className="button landing-secondary" onClick={onMessage}><MessageCircle size={17} /> Open messages <ArrowRight size={15} /></button></div>
    <div className="landing-leaderboard"><Leaderboard state={state} /></div>
  </section>
}

function ParticleField() {
  const canvasRef = useRef(null)
  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return undefined
    const stage = canvas.parentElement
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const spherePoints = Array.from({ length: 820 }, () => {
      const vertical = Math.random() * 2 - 1
      const angle = Math.random() * Math.PI * 2
      const radius = Math.sqrt(1 - vertical * vertical)
      return { x: radius * Math.cos(angle), y: vertical, z: radius * Math.sin(angle), size: .45 + Math.random() * 1.5, phase: Math.random() * Math.PI * 2 }
    })
    const ringPoints = Array.from({ length: 760 }, (_, index) => ({ angle: index / 760 * Math.PI * 2, size: .35 + Math.random() * 1.3, phase: Math.random() * 6 }))
    let width = 0
    let height = 0
    let frame = 0
    let pointer = { x: 0, y: 0 }
    const resize = () => {
      const bounds = stage.getBoundingClientRect()
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      width = bounds.width
      height = bounds.height
      canvas.width = width * ratio
      canvas.height = height * ratio
      context.setTransform(ratio, 0, 0, ratio, 0, 0)
    }
    const onPointerMove = (event) => {
      const bounds = stage.getBoundingClientRect()
      pointer = { x: (event.clientX - bounds.left) / bounds.width - .5, y: (event.clientY - bounds.top) / bounds.height - .5 }
    }
    const draw = (time) => {
      const t = reducedMotion ? 0 : time * .00022
      context.clearRect(0, 0, width, height)
      const cx = width * (.51 + pointer.x * .035)
      const cy = height * (.49 + pointer.y * .035)
      const radius = Math.min(width * .31, height * .51, 245)
      const glow = context.createRadialGradient(cx, cy, 2, cx, cy, radius * 1.25)
      glow.addColorStop(0, 'rgba(38, 190, 178, .10)')
      glow.addColorStop(.45, 'rgba(87, 67, 190, .07)')
      glow.addColorStop(1, 'rgba(4, 10, 21, 0)')
      context.fillStyle = glow
      context.fillRect(cx - radius * 1.3, cy - radius * 1.3, radius * 2.6, radius * 2.6)
      context.globalCompositeOperation = 'lighter'
      for (const point of spherePoints) {
        const angle = t * .8 + pointer.x * .5
        const x = point.x * Math.cos(angle) - point.z * Math.sin(angle)
        const z = point.x * Math.sin(angle) + point.z * Math.cos(angle)
        const perspective = 1 / (1.7 - z * .26)
        const px = cx + x * radius * perspective
        const py = cy + (point.y * Math.cos(.3 + pointer.y * .2) - z * Math.sin(.3 + pointer.y * .2)) * radius * .63 * perspective
        const alpha = Math.max(.05, .22 + (z + 1) * .18 + Math.sin(time * .001 + point.phase) * .08)
        const color = point.phase < 2.1 ? `55, 218, 195` : point.phase < 4.2 ? `80, 134, 248` : `158, 102, 255`
        context.fillStyle = `rgba(${color}, ${alpha})`
        context.beginPath()
        context.arc(px, py, point.size * (z > 0 ? 1 : .8), 0, Math.PI * 2)
        context.fill()
      }
      for (const point of ringPoints) {
        const a = point.angle + t * .34 + pointer.x * .11
        const wave = Math.sin(a * 4 + t * 2.1) * radius * .09
        const rx = radius * (1.22 + Math.sin(a * 3 + t) * .045)
        const x = cx + Math.cos(a) * rx
        const y = cy + Math.sin(a) * radius * .28 + wave
        const alpha = .14 + (Math.sin(a + t * 2) + 1) * .14
        context.fillStyle = point.angle < Math.PI ? `rgba(50, 220, 190, ${alpha})` : `rgba(121, 107, 255, ${alpha})`
        context.beginPath()
        context.arc(x, y, point.size, 0, Math.PI * 2)
        context.fill()
      }
      context.globalCompositeOperation = 'source-over'
      if (!reducedMotion) frame = requestAnimationFrame(draw)
    }
    resize()
    draw(0)
    const observer = new ResizeObserver(resize)
    observer.observe(stage)
    stage.addEventListener('pointermove', onPointerMove)
    return () => { cancelAnimationFrame(frame); observer.disconnect(); stage.removeEventListener('pointermove', onPointerMove) }
  }, [])
  return <canvas className="particle-canvas" ref={canvasRef} aria-label="An animated field of teal and violet particles" role="img" />
}

function MiniOffer({ offer, state, onClick }) {
  const mentor = state.members.find((item) => item.id === offer.mentorId)
  const Icon = icons[offer.icon] || Sparkles
  return <button className="mini-offer" onClick={onClick}><span className={`mini-offer-icon category-${offer.category.toLowerCase().replaceAll(/[^a-z]+/g, '-')}`}><Icon size={17} /></span><span className="mini-offer-copy"><b>{offer.title}</b><small><Avatar member={mentor} size="xs" /> {mentor.name.split(' ')[0]} · {offer.creditCost} credits</small></span><ArrowRight size={15} className="mini-arrow" /></button>
}

function OfferCard({ offer, state, currentMember, onClick, now, saved, onToggleSaved }) {
  const mentor = state.members.find((item) => item.id === offer.mentorId)
  const open = getOpenSlotCount(state, offer)
  const own = offer.mentorId === currentMember.id
  const Icon = icons[offer.icon] || Sparkles
  const categoryClass = offer.category.toLowerCase().replaceAll(/[^a-z]+/g, '-')
  const disabled = open === 0
  return <article className="offer-card">
    <div className="offer-top"><span className={`offer-icon category-${categoryClass}`}><Icon size={18} /></span><span className={`category-badge category-text-${categoryClass}`}>{offer.category}</span><button className={`save-offer ${saved ? 'saved' : ''}`} aria-label={`${saved ? 'Remove' : 'Save'} ${offer.title}`} title={saved ? 'Remove from saved skills' : 'Save for later'} onClick={onToggleSaved}><Heart size={16} fill={saved ? 'currentColor' : 'none'} /></button></div>
    <div className="offer-card-title"><h4>{offer.title}</h4><div className="offer-card-meta"><span className={`level-pill level-${offer.level.toLowerCase()}`}>{offer.level}</span><span><Clock3 size={13} /> {offer.duration} min</span></div></div>
    <div className="offer-mentor"><Avatar member={mentor} size="sm" /><span><b>{mentor.name}</b><small>Peer mentor</small></span><span className="offer-rating"><span>★</span> {offer.averageRating ? offer.averageRating.toFixed(1) : 'New'} <small>({offer.reviewCount})</small></span></div>
    <div className="offer-card-footer"><span className="offer-cost"><Coin small /><b>{offer.creditCost}</b><small>credits</small></span><span className={`slots-label ${open === 0 ? 'no-slots' : ''}`}><i />{open === 0 ? 'Fully booked' : `${open} open slot${open === 1 ? '' : 's'}`}</span></div>
    {own && <span className="own-badge"><BadgeCheck size={12} /> Your offer</span>}
    <button className={`offer-action ${disabled || own ? 'disabled' : ''}`} onClick={onClick} disabled={disabled}>{own ? 'Your offer' : open === 0 ? 'Fully booked' : 'View available times'} {!disabled && !own && <ArrowRight size={14} />}</button>
  </article>
}

function BookingModal({ offer, state, member, selectedSlot, setSelectedSlot, error, onClose, onBook, now }) {
  const mentor = state.members.find((item) => item.id === offer.mentorId)
  const openCount = getOpenSlotCount(state, offer)
  const own = offer.mentorId === member.id
  const balance = getBalance(state, member.id)
  const slots = [...offer.slots].filter((slot) => new Date(slot.startTime).getTime() > now - 7 * 24 * 60 * 60 * 1000 && new Date(slot.startTime).getTime() < now + 7 * 24 * 60 * 60 * 1000).sort((a, b) => new Date(a.startTime) - new Date(b.startTime))
  function statusOf(slot) {
    if (state.bookings.some((booking) => booking.offerId === offer.id && booking.slotId === slot.id && booking.status !== 'Cancelled')) return 'Booked'
    if (new Date(slot.startTime).getTime() <= now) return 'Past'
    return 'Available'
  }
  const selectedStatus = slots.find((slot) => slot.id === selectedSlot) ? statusOf(slots.find((slot) => slot.id === selectedSlot)) : ''
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}><section className="modal booking-modal" role="dialog" aria-modal="true" aria-labelledby="booking-title">
    <div className="modal-heading"><button className="back-button" onClick={onClose}><ArrowLeft size={17} /> <span>Back to skills</span></button><button className="close-button" aria-label="Close slot selection" onClick={onClose}><X size={18} /></button></div>
    <div className="booking-modal-content"><div className="booking-summary"><div className="modal-mentor"><Avatar member={mentor} /><span><b>{mentor.name}</b><small>Peer mentor · <Stars value={offer.averageRating} count={offer.reviewCount} /></small></span></div><h2 id="booking-title">{offer.title}</h2><div className="booking-tags"><span>{offer.category}</span><span>{offer.level}</span><span>{offer.duration} minutes</span><span><Coin small /> {offer.creditCost} credits</span></div><p>Choose a time that works for you. Each session is a one-to-one exchange, made better by showing up curious.</p><div className="booking-balance"><span>Your balance</span><span><Coin small /> <b>{balance} credits</b></span></div></div>
      <div className="slot-picker"><div className="slot-picker-heading"><span><CalendarClock size={17} /> Choose a time</span><small>Next 7 days · your local time</small></div>{slots.length ? <div className="slot-list">{slots.map((slot) => { const status = statusOf(slot); const disabled = status !== 'Available' || own; return <button key={slot.id} className={`slot-option ${selectedSlot === slot.id ? 'selected' : ''} ${disabled ? 'unavailable' : ''}`} disabled={disabled} onClick={() => { setSelectedSlot(slot.id) }}><span className="slot-date"><b>{formatCompactDate(slot.startTime)}</b><small>{formatDate(slot.startTime, { weekday: undefined, day: undefined, month: undefined, year: undefined })}</small></span><span className={`slot-state slot-${status.toLowerCase()}`}><i />{status}</span>{selectedSlot === slot.id && status === 'Available' && <Check size={15} />}</button> })}</div> : <EmptyState icon={CalendarDays} title="No times on the calendar" detail="This mentor hasn’t added a time slot in the next seven days." />}
        {own && <div className="inline-message error-message">You cannot book your own skill offer.</div>}{balance < offer.creditCost && <div className="inline-message error-message">Insufficient credits: you need {offer.creditCost} credits but have {balance}.</div>}{error && <div className="inline-message error-message">{error}</div>}
        <div className="booking-modal-footer"><span><ShieldCheck size={14} /> Credits transfer after the session</span><button className="button button-primary" onClick={onBook} disabled={!selectedSlot || selectedStatus !== 'Available' || own || openCount === 0}>Book this session <ArrowRight size={15} /></button></div>
      </div></div>
  </section></div>
}

function WalletView({ member, balance, entries, activeCount, earned, spent, onDownload }) {
  return <section className="panel-page wallet-page"><div className="page-lead"><div><span className="eyebrow muted-eyebrow">THE HONEST HOUR ECONOMY</span><h3>Your time has <span>value.</span></h3><p>Every credit is tracked, so you always know where yours went.</p></div><button className="button button-outline" onClick={onDownload}><Download size={15} /> Download CSV</button></div>
    <div className="wallet-kpis"><div className="wallet-kpi kpi-balance"><span className="kpi-icon"><WalletCards size={18} /></span><small>Current balance</small><strong>{balance}<i> cr</i></strong><span className="kpi-caption">Ready for your next good swap</span></div><div className="wallet-kpi"><span className="kpi-icon kpi-green"><ArrowRight size={18} /></span><small>Credits earned</small><strong>{earned}<i> cr</i></strong><span className="kpi-caption">From completed sessions</span></div><div className="wallet-kpi"><span className="kpi-icon kpi-rose"><ArrowLeft size={18} /></span><small>Credits spent</small><strong>{spent}<i> cr</i></strong><span className="kpi-caption">Net of any refunds</span></div><div className="wallet-kpi"><span className="kpi-icon kpi-amber"><CalendarDays size={18} /></span><small>Active bookings</small><strong>{activeCount}<i> / 3</i></strong><span className="kpi-caption">A little room to learn</span></div></div>
    <div className="ledger-panel"><div className="ledger-header"><div><h4>Transaction ledger</h4><p>Your complete, honest credit history.</p></div><span className="ledger-lock"><ShieldCheck size={14} /> Always in balance</span></div>
      {entries.length ? <div className="ledger-table-wrap"><table className="ledger-table"><thead><tr><th>Transaction</th><th>When</th><th>Related session</th><th className="amount-heading">Credits</th></tr></thead><tbody>{entries.map((entry) => <tr key={entry.id}><td><span className={`transaction-icon transaction-${entry.type.toLowerCase().replaceAll(' ', '-')}`}>{entry.type === 'Initial Grant' ? <Sparkles size={15} /> : entry.type === 'Booking Debit' ? <ArrowRight size={15} /> : entry.type === 'Cancellation Refund' ? <ArrowLeft size={15} /> : <GraduationCap size={15} />}</span><span className="transaction-name"><b>{entry.type}</b><small>{entry.title}</small></span></td><td className="ledger-date">{formatDate(entry.timestamp)}</td><td className="ledger-id">{entry.bookingId || <span className="muted-dash">—</span>}</td><td className={`ledger-amount ${entry.amount > 0 ? 'positive' : 'negative'}`}>{moneyCredits(entry.amount)} <small>cr</small></td></tr>)}</tbody></table></div> : <EmptyState icon={Coins} title="Your story starts with a swap" detail="Your credit activity will show up here." />}
      <div className="ledger-footer"><span><span className="ledger-dot" /> Credits move when a session is completed or cancelled.</span><span>Showing all {entries.length} transactions</span></div>
    </div><div className="wallet-note"><span><CircleHelp size={17} /></span><p><b>How the credits work</b><br />Everyone starts with 10 credits. When you teach, you earn credits only after your learner marks the session complete.</p></div>
  </section>
}

function SessionsView({ bookings, state, onCancel, onRate }) {
  const sorted = [...bookings].sort((a, b) => new Date(b.startTime) - new Date(a.startTime))
  const upcoming = sorted.filter((booking) => booking.status === 'Booked')
  const complete = sorted.filter((booking) => booking.status === 'Completed')
  return <section className="panel-page sessions-page"><div className="page-lead"><div><span className="eyebrow muted-eyebrow">YOUR LEARNING JOURNEY</span><h3>Make time for <span>curiosity.</span></h3><p>Sessions you’re learning from, all in one place.</p></div><div className="session-summary"><span className="session-count"><b>{upcoming.length}</b><small>upcoming</small></span><span className="session-divider" /><span className="session-count"><b>{complete.length}</b><small>completed</small></span></div></div>
    {sorted.length ? <div className="session-list">{sorted.map((booking) => { const offer = getOffer(state, booking.offerId); const mentor = state.members.find((item) => item.id === offer?.mentorId); return <article className="session-card" key={booking.id}><div className="session-date"><b>{new Intl.DateTimeFormat('en-IN', { day: '2-digit' }).format(new Date(booking.startTime))}</b><span>{new Intl.DateTimeFormat('en-IN', { month: 'short' }).format(new Date(booking.startTime)).toUpperCase()}</span></div><div className="session-detail"><div className="session-name-row"><h4>{offer?.title || 'Peer skill session'}</h4><Status status={booking.status} /></div><p><Avatar member={mentor} size="xs" /> with <b>{mentor?.name || 'SkillSwap mentor'}</b><span className="session-id">{booking.id}</span></p><div className="session-facts"><span><CalendarClock size={13} /> {formatDate(booking.startTime)}</span><span><Clock3 size={13} /> {booking.duration} min</span><span><Coin small /> {booking.credits} credits</span></div>
        {booking.status === 'Completed' && <div className="rating-row"><b>{booking.rating ? 'Your rating' : 'How was the session?'}</b><div className={`star-picker ${booking.rating ? 'locked' : ''}`} aria-label={booking.rating ? `Rated ${booking.rating} out of 5 stars` : 'Rate this session'}>{[1, 2, 3, 4, 5].map((rating) => <button key={rating} title={`${rating} star${rating > 1 ? 's' : ''}`} disabled={Boolean(booking.rating)} onClick={() => onRate(booking, rating)} className={booking.rating >= rating ? 'lit' : ''}>★</button>)}</div>{booking.rating && <span className="rated-note"><Check size={13} /> Rated</span>}</div>}
      </div><div className="session-actions">{booking.status === 'Booked' ? <><span className="session-credit"><Coin small /><b>{booking.credits}</b></span><button className="button button-cancel" onClick={() => onCancel(booking)}>Cancel session</button></> : booking.status === 'Completed' ? <span className="completion-note"><CheckCircle2 size={15} /> Session complete</span> : <span className="cancelled-note">Session cancelled</span>}</div></article> })}</div> : <EmptyState icon={CalendarDays} title="A little room for what’s next" detail="When you book a skill session, all the details will be waiting here." />}
    <div className="sessions-tip"><Sparkles size={17} /><span><b>Good swaps are built on showing up.</b> Need to cancel? You’ll see your refund before you confirm.</span></div>
  </section>
}

function MentorView({ member, state, bookings, form, setForm, error, onSubmit, onComplete }) {
  const dateValue = (value) => value
  const updateSlot = (index, value) => setForm({ ...form, slots: form.slots.map((slot, i) => i === index ? dateValue(value) : slot) })
  const addSlot = () => setForm({ ...form, slots: [...form.slots, ''] })
  const removeSlot = (index) => setForm({ ...form, slots: form.slots.filter((_, i) => i !== index) })
  return <section className="panel-page mentor-page"><div className="page-lead"><div><span className="eyebrow muted-eyebrow">SHARE WHAT YOU KNOW</span><h3>Your turn to <span>teach.</span></h3><p>One hour of your time can change someone’s whole week.</p></div><div className="mentor-mark"><span><GraduationCap size={20} /></span><div><b>Good at something?</b><small>Make room to pass it on.</small></div></div></div>
    <div className="mentor-layout"><form className="offer-form" onSubmit={onSubmit}><div className="form-heading"><div className="form-number">01</div><div><h4>Put a skill out there</h4><p>Give your future learner a feel for what you’ll share.</p></div></div>
      <label className="form-label">Skill session title<input type="text" maxLength={64} placeholder="e.g. Make your first portfolio site" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /></label>
      <div className="form-two-col"><label className="form-label">Category<select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>{categories.map((category) => <option key={category}>{category}</option>)}</select></label><label className="form-label">Experience level<select value={form.level} onChange={(event) => setForm({ ...form, level: event.target.value })}>{levels.map((level) => <option key={level}>{level}</option>)}</select></label></div>
      <div className="form-two-col"><label className="form-label">Session length<select value={form.duration} onChange={(event) => setForm({ ...form, duration: Number(event.target.value) })}><option value={30}>30 minutes</option><option value={60}>60 minutes</option></select></label><label className="form-label">Credit cost<select value={form.creditCost} onChange={(event) => setForm({ ...form, creditCost: Number(event.target.value) })}>{[1, 2, 3, 4, 5].map((credit) => <option value={credit} key={credit}>{credit} credit{credit === 1 ? '' : 's'}</option>)}</select></label></div>
      <div className="form-label slot-builder-label">When are you free?<small>Add one or more dates in the next week.</small></div><div className="slot-builder">{form.slots.map((slot, index) => <div className="slot-builder-row" key={index}><CalendarClock size={16} /><input type="datetime-local" value={slot} min={new Date(Date.now() + 60_000 - new Date().getTimezoneOffset() * 60_000).toISOString().slice(0, 16)} onChange={(event) => updateSlot(index, event.target.value)} aria-label={`Time slot ${index + 1}`} /><button type="button" className="remove-slot" onClick={() => removeSlot(index)} disabled={form.slots.length <= 1} aria-label="Remove this time slot"><X size={15} /></button></div>)}<button type="button" className="add-slot" onClick={addSlot}><Plus size={15} /> Add another time</button></div>
      {error && <div className="inline-message error-message form-error">{error}</div>}
      <div className="form-submit-row"><span><ShieldCheck size={14} /> You receive credits after teaching</span><button type="submit" className="button button-primary">Publish my skill <ArrowRight size={15} /></button></div>
    </form>
    <section className="incoming-panel"><div className="incoming-heading"><div className="incoming-icon"><UsersRound size={17} /></div><div><h4>Mentor desk</h4><p>People learning from you</p></div><span className="incoming-count">{bookings.filter((booking) => booking.status === 'Booked').length} active</span></div>
      {bookings.length ? <div className="incoming-list">{bookings.map((booking) => { const offer = getOffer(state, booking.offerId); const learner = state.members.find((item) => item.id === booking.learnerId); const started = new Date(booking.startTime).getTime() <= Date.now(); return <article className="incoming-booking" key={booking.id}><div className="incoming-person"><Avatar member={learner} size="sm" /><div><b>{learner?.name || 'Learner'}</b><small>{booking.id} · {formatDate(booking.startTime)}</small></div><Status status={booking.status} /></div><div className="incoming-skill"><span>{offer?.title || 'Peer skill session'}</span><span><Coin small /> {booking.credits}</span></div>{booking.status === 'Booked' && <button className="button button-complete" disabled={!started} onClick={() => onComplete(booking)}>{started ? <><Check size={15} /> Mark completed</> : <><Clock3 size={14} /> Available at session time</>}</button>}{booking.status === 'Completed' && <div className="earning-note"><CheckCircle2 size={14} /> {booking.credits} credits earned</div>}{booking.status === 'Cancelled' && <div className="cancelled-note incoming-cancelled">Learner cancelled this session</div>}</article> })}</div> : <EmptyState icon={BookOpen} title="Your teaching story starts here" detail="Publish a skill and your learners will appear in this space." />}
      <div className="mentor-earn-note"><span><Coins size={16} /></span><p><b>Credits follow the learning.</b><br />They move to your wallet once a session is marked complete.</p></div>
    </section></div>
  </section>
}

function Leaderboard({ state }) {
  const mentors = state.members.map((member) => {
    const completed = state.bookings.filter((booking) => booking.status === 'Completed' && getOffer(state, booking.offerId)?.mentorId === member.id).length
    const offers = state.offers.filter((offer) => offer.mentorId === member.id && offer.reviewCount)
    const reviewCount = offers.reduce((sum, offer) => sum + offer.reviewCount, 0)
    const ratingSum = offers.reduce((sum, offer) => sum + offer.ratingSum, 0)
    return { member, completed, rating: reviewCount ? ratingSum / reviewCount : 0 }
  }).sort((a, b) => b.completed - a.completed || b.rating - a.rating).slice(0, 4)
  return <section className="leaderboard"><div className="leaderboard-head"><div className="leaderboard-burst"><Flame size={16} /></div><div><h4>Good people to learn from</h4><p>A little love for the teachers who show up.</p></div><span className="leaderboard-tag">COMMUNITY FAVOURITES</span></div><div className="leaderboard-grid">{mentors.map(({ member, completed, rating }, index) => <div className="mentor-rank" key={member.id}><span className={`rank-number ${index === 0 ? 'rank-first' : ''}`}>{String(index + 1).padStart(2, '0')}</span><Avatar member={member} size="sm" /><span className="rank-name"><b>{member.name}</b><small>{completed} completed session{completed === 1 ? '' : 's'}</small></span><span className="rank-rating">★ {rating.toFixed(1)}</span></div>)}</div></section>
}

function ChatView({ member, state, selectedId, onSelect, onSend }) {
  const [draft, setDraft] = useState('')
  const [contactSearch, setContactSearch] = useState('')
  const feedRef = useRef(null)
  const messages = state.messages || []
  const contacts = state.members.filter((contact) => contact.id !== member.id)
    .map((contact) => {
      const conversation = messages.filter((message) => (message.senderId === member.id && message.recipientId === contact.id) || (message.senderId === contact.id && message.recipientId === member.id))
      const last = conversation.at(-1)
      const unread = conversation.filter((message) => message.senderId === contact.id && message.recipientId === member.id && !message.readAt).length
      return { ...contact, last, unread }
    })
    .sort((a, b) => (b.last?.timestamp || '').localeCompare(a.last?.timestamp || ''))
  const filteredContacts = contacts.filter((contact) => `${contact.name} ${contact.role}`.toLowerCase().includes(contactSearch.toLowerCase()))
  const selected = contacts.find((contact) => contact.id === selectedId) || contacts[0]
  const conversation = selected ? messages.filter((message) => (message.senderId === member.id && message.recipientId === selected.id) || (message.senderId === selected.id && message.recipientId === member.id)).sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp)) : []

  useEffect(() => {
    if (feedRef.current) feedRef.current.scrollTop = feedRef.current.scrollHeight
  }, [conversation.length, selected?.id])

  function submit(event) {
    event.preventDefault()
    if (!selected || !draft.trim()) return
    if (onSend(selected.id, draft)) setDraft('')
  }

  return <section className="chat-page">
    <aside className="chat-sidebar">
      <div className="chat-sidebar-head"><div><span className="eyebrow muted-eyebrow">PEER TO PEER</span><h3>Your conversations</h3></div><span className="chat-online-dot" title="Messages sync across open browser tabs" /></div>
      <label className="chat-search"><Search size={15} /><input value={contactSearch} onChange={(event) => setContactSearch(event.target.value)} placeholder="Find a member..." aria-label="Search chat contacts" /></label>
      <div className="chat-contact-list">{filteredContacts.map((contact) => <button key={contact.id} className={`chat-contact ${selected?.id === contact.id ? 'selected' : ''}`} onClick={() => onSelect(contact.id)}><Avatar member={contact} size="md" /><span className="chat-contact-copy"><b>{contact.name}</b><small>{contact.last ? `${contact.last.senderId === member.id ? 'You: ' : ''}${contact.last.body}` : contact.role}</small></span><span className="chat-contact-tail">{contact.last && <time>{new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit' }).format(new Date(contact.last.timestamp))}</time>}{contact.unread > 0 && <i>{contact.unread}</i>}</span></button>)}
        {filteredContacts.length === 0 && <div className="chat-empty-contacts">No members match that search.</div>}
      </div>
      <div className="chat-sync-note"><ShieldCheck size={15} /><span>Messages are shared between demo profiles and open tabs in this browser.</span></div>
    </aside>

    {selected ? <section className="chat-conversation" aria-label={`Conversation with ${selected.name}`}>
      <header className="chat-conversation-head"><Avatar member={selected} size="md" /><span><b>{selected.name}</b><small>{selected.role}</small></span><span className="chat-peer-label"><i /> SkillSwap member</span></header>
      <div className="chat-message-feed" ref={feedRef} aria-live="polite">
        {conversation.length === 0 ? <div className="chat-empty"><span className="chat-empty-icon"><MessageCircle size={23} /></span><b>Start a conversation</b><p>Say hello to {selected.name.split(' ')[0]}. Your message will show up in their inbox when they switch to their member profile.</p></div> : <div className="chat-message-list">{conversation.map((message) => { const sent = message.senderId === member.id; return <article key={message.id} className={`chat-message ${sent ? 'message-sent' : 'message-received'}`}><span className="message-author">{sent ? 'You' : selected.name.split(' ')[0]}</span><div className="message-bubble">{message.body}</div><time>{new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit' }).format(new Date(message.timestamp))}</time></article> })}</div>}
      </div>
      <form className="chat-composer" onSubmit={submit}><textarea value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); submit(event) } }} placeholder={`Message ${selected.name.split(' ')[0]}…`} aria-label={`Message ${selected.name}`} rows={1} maxLength={1200} /><div className="chat-composer-bottom"><small>Enter to send · Shift + Enter for a new line</small><button className="button button-primary" type="submit" disabled={!draft.trim()}><span>Send</span><Send size={14} /></button></div></form>
    </section> : <EmptyState icon={MessageCircle} title="No members to message" detail="Choose a member profile to start a conversation." />}
  </section>
}

function CancelModal({ booking, offer, now, onClose, onConfirm }) {
  const refund = getRefund(booking, now)
  const full = new Date(booking.startTime).getTime() - now >= 120 * 60 * 1000
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}><section className="modal confirm-modal" role="dialog" aria-modal="true" aria-labelledby="cancel-title"><button className="close-button modal-close-corner" aria-label="Close" onClick={onClose}><X size={18} /></button><span className="confirm-icon refund-icon"><ArrowLeft size={20} /></span><span className="eyebrow muted-eyebrow">A CHANGE OF PLANS</span><h2 id="cancel-title">Cancel this session?</h2><p className="confirm-description">{offer?.title || 'Peer skill session'} · {formatDate(booking.startTime)}</p><div className="refund-preview"><div><span>Credit refund</span><small>{full ? 'At least 2 hours before start · 100% back' : 'Less than 2 hours before start · 50% back'}</small></div><b><Coin small /> {refund} <small>of {booking.credits} credits</small></b></div><div className="confirm-actions"><button className="button button-outline" onClick={onClose}>Keep session</button><button className="button button-danger" onClick={onConfirm}>Confirm cancellation</button></div></section></div>
}

function ConfirmModal({ title, detail, confirm, onClose, onConfirm }) {
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}><section className="modal confirm-modal" role="dialog" aria-modal="true" aria-labelledby="confirm-title"><button className="close-button modal-close-corner" aria-label="Close" onClick={onClose}><X size={18} /></button><span className="confirm-icon reset-icon"><ArrowDownUp size={20} /></span><span className="eyebrow muted-eyebrow">DEMO CONTROL</span><h2 id="confirm-title">{title}</h2><p className="confirm-description">{detail}</p><div className="confirm-actions"><button className="button button-outline" onClick={onClose}>Keep my data</button><button className="button button-danger" onClick={onConfirm}>{confirm}</button></div></section></div>
}
