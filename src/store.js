const STORAGE_KEY = 'skillswap-demo-v1'

export const membersSeed = [
  { id: 'aarav', name: 'Aarav Sharma', role: 'Product design student', initials: 'AS', color: 'violet' },
  { id: 'diya', name: 'Diya Nair', role: 'Frontend developer', initials: 'DN', color: 'coral' },
  { id: 'rohan', name: 'Rohan Verma', role: 'Music & maths tutor', initials: 'RV', color: 'blue' },
  { id: 'meera', name: 'Meera Kulkarni', role: 'Data science student', initials: 'MK', color: 'green' },
  { id: 'kabir', name: 'Kabir Das', role: 'Language enthusiast', initials: 'KD', color: 'amber' },
]

export const categories = ['Programming', 'Design', 'Music', 'Languages', 'Academics', 'Data & AI']
export const levels = ['Beginner', 'Intermediate', 'Advanced']

const hours = 60 * 60 * 1000
const day = 24 * hours
const at = (offsetHours) => new Date(Date.now() + offsetHours * hours).toISOString()
const onDay = (daysAhead, hour, minute = 0) => {
  const date = new Date(Date.now() + daysAhead * day)
  date.setHours(hour, minute, 0, 0)
  if (date.getTime() <= Date.now()) date.setDate(date.getDate() + 1)
  return date.toISOString()
}

const offerSeeds = [
  ['Build your first React app', 'diya', 'Programming', 'Beginner', 60, 3, 4.9, 28, 'Craft'],
  ['Figma to polished prototype', 'meera', 'Design', 'Intermediate', 60, 3, 4.8, 19, 'Sparkles'],
  ['Guitar chords without the pain', 'rohan', 'Music', 'Beginner', 30, 2, 4.9, 34, 'Music2'],
  ['Conversational Spanish, naturally', 'kabir', 'Languages', 'Beginner', 60, 2, 4.7, 16, 'Languages'],
  ['Algebra made visual', 'aarav', 'Academics', 'Intermediate', 30, 2, 4.8, 21, 'Sigma'],
  ['Prompting for everyday research', 'meera', 'Data & AI', 'Beginner', 30, 1, 4.6, 12, 'BrainCircuit'],
  ['TypeScript patterns that scale', 'diya', 'Programming', 'Advanced', 60, 5, 5, 11, 'Code2'],
  ['Portrait lighting with a window', 'aarav', 'Design', 'Beginner', 30, 2, 4.9, 25, 'Aperture'],
  ['Fingerstyle foundations', 'rohan', 'Music', 'Intermediate', 60, 4, 4.8, 15, 'Guitar'],
  ['Hindi pronunciation practice', 'kabir', 'Languages', 'Intermediate', 30, 1, 4.7, 18, 'MessageCircle'],
  ['Python for curious beginners', 'meera', 'Programming', 'Beginner', 60, 3, 4.9, 30, 'Terminal'],
  ['Statistics before the exam', 'rohan', 'Academics', 'Advanced', 60, 4, 4.8, 14, 'ChartNoAxesCombined'],
  ['Your first dashboard with AI', 'diya', 'Data & AI', 'Intermediate', 60, 4, 4.9, 9, 'ChartPie'],
  ['Design systems, one component at a time', 'aarav', 'Design', 'Advanced', 60, 5, 4.7, 8, 'PanelsTopLeft'],
]

function addSlot(offerId, offsetHours) {
  return { id: `${offerId}-s-${offsetHours}`, startTime: at(offsetHours) }
}

function makeOffers() {
  return offerSeeds.map((seed, index) => {
    const [title, mentorId, category, level, duration, creditCost, averageRating, reviewCount, icon] = seed
    const id = `offer-${index + 1}`
    const times = [20 + index * 2, 29 + index, 50 + index * 3]
    if (index === 0) times.unshift(-0.5, 0.75, 5)
    if (index === 1) times.unshift(0.75)
    if (index === 2) times.unshift(5)
    if (index === 13) times.length = 0
    return {
      id, title, mentorId, category, level, duration, creditCost, averageRating, reviewCount,
      ratingSum: averageRating * reviewCount,
      icon,
      slots: times.map((time) => addSlot(id, time)),
    }
  })
}

function ledgerEntry({ id, memberId, type, amount, bookingId = '', title, timestamp = new Date().toISOString() }) {
  return { id, memberId, type, amount, bookingId, title, timestamp }
}

function createSeedState() {
  const offers = makeOffers()
  const bookings = [
    { id: 'BK-1042', offerId: 'offer-1', slotId: 'offer-1-s--0.5', learnerId: 'aarav', startTime: at(-0.5), duration: 60, credits: 3, status: 'Booked', rating: null },
    { id: 'BK-1043', offerId: 'offer-2', slotId: 'offer-2-s-0.75', learnerId: 'aarav', startTime: at(0.75), duration: 60, credits: 3, status: 'Booked', rating: null },
    { id: 'BK-1044', offerId: 'offer-3', slotId: 'offer-3-s-5', learnerId: 'aarav', startTime: at(5), duration: 30, credits: 2, status: 'Booked', rating: null },
  ]
  const ledger = membersSeed.map((member) => ledgerEntry({
    id: `grant-${member.id}`, memberId: member.id, type: 'Initial Grant', amount: 10, title: 'Welcome to SkillSwap', timestamp: new Date(Date.now() - 6 * hours).toISOString(),
  }))
  bookings.forEach((booking, i) => {
    const offer = offers.find((item) => item.id === booking.offerId)
    ledger.push(ledgerEntry({ id: `seed-debit-${booking.id}`, memberId: booking.learnerId, type: 'Booking Debit', amount: -booking.credits, bookingId: booking.id, title: offer.title, timestamp: new Date(Date.now() - (3 - i) * 60_000).toISOString() }))
  })
  return { members: membersSeed, offers, bookings, ledger, messages: [], activeMemberId: 'aarav', theme: 'light', themeVersion: 4, fontFamily: 'dm-sans', fontSize: 'medium', savedOffers: [], nextBookingNumber: 1045, nextOfferNumber: 15, nextLedgerNumber: 1, nextMessageNumber: 1 }
}

export function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) {
      const state = JSON.parse(saved)
      if (state.members && state.offers && state.bookings && state.ledger) return { ...state, messages: state.messages || [], savedOffers: state.savedOffers || [], fontFamily: state.fontFamily || 'dm-sans', fontSize: state.fontSize || 'medium', theme: state.themeVersion === 4 ? (state.theme || 'light') : 'light', themeVersion: 4, nextMessageNumber: state.nextMessageNumber || 1 }
    }
  } catch (error) {
    console.warn('SkillSwap demo data could not be loaded; starting fresh.', error)
  }
  return createSeedState()
}

export function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
}

export function resetState() {
  localStorage.removeItem(STORAGE_KEY)
  return createSeedState()
}

export function getBalance(state, memberId) {
  // The +10 opening grant is shown in the ledger; add it only once to the running balance.
  return 10 + state.ledger.filter((entry) => entry.memberId === memberId && entry.type !== 'Initial Grant').reduce((sum, entry) => sum + entry.amount, 0)
}

export function getActiveBookings(state, memberId) {
  return state.bookings.filter((booking) => booking.learnerId === memberId && booking.status === 'Booked')
}

export function sendMessage(state, senderId, recipientId, body) {
  const text = String(body || '').trim()
  if (!text) return { state, error: 'Write a message before sending.' }
  if (senderId === recipientId || !state.members.some((member) => member.id === recipientId)) return { state, error: 'Choose another member to start a conversation.' }
  const number = state.nextMessageNumber || 1
  const message = { id: `MSG-${number}`, senderId, recipientId, body: text, timestamp: new Date().toISOString(), readAt: null }
  return { state: { ...state, nextMessageNumber: number + 1, messages: [...(state.messages || []), message] }, message }
}

export function markConversationRead(state, recipientId, senderId) {
  const unread = (state.messages || []).some((message) => message.recipientId === recipientId && message.senderId === senderId && !message.readAt)
  if (!unread) return state
  const readAt = new Date().toISOString()
  return { ...state, messages: state.messages.map((message) => message.recipientId === recipientId && message.senderId === senderId && !message.readAt ? { ...message, readAt } : message) }
}

export function getOpenSlotCount(state, offer) {
  const now = Date.now()
  return offer.slots.filter((slot) => slot.startTime && new Date(slot.startTime).getTime() > now && !state.bookings.some((booking) => booking.offerId === offer.id && booking.slotId === slot.id && booking.status !== 'Cancelled')).length
}

export function getRefund(booking, now = Date.now()) {
  const beforeStart = new Date(booking.startTime).getTime() - now
  return beforeStart >= 120 * 60 * 1000 ? booking.credits : Math.floor(booking.credits * 0.5)
}

function appendLedger(state, memberId, type, amount, bookingId, title) {
  const number = state.nextLedgerNumber || 1
  return {
    ...state,
    nextLedgerNumber: number + 1,
    ledger: [...state.ledger, ledgerEntry({ id: `TX-${String(number).padStart(4, '0')}`, memberId, type, amount, bookingId, title })],
  }
}

export function validateBooking(state, offerId, slotId, memberId, now = Date.now()) {
  const offer = state.offers.find((item) => item.id === offerId)
  const slot = offer?.slots.find((item) => item.id === slotId)
  if (!offer || !slot) return 'This time slot is no longer available or has already passed.'
  if (offer.mentorId === memberId) return 'You cannot book your own skill offer.'
  const balance = getBalance(state, memberId)
  if (balance < offer.creditCost) return `Insufficient credits: you need ${offer.creditCost} credits but have ${balance}.`
  if (new Date(slot.startTime).getTime() <= now || state.bookings.some((booking) => booking.offerId === offer.id && booking.slotId === slot.id && booking.status !== 'Cancelled')) {
    return 'This time slot is no longer available or has already passed.'
  }
  if (getActiveBookings(state, memberId).length >= 3) return 'Booking limit reached: you can hold at most 3 active bookings at a time.'
  const slotEnd = new Date(slot.startTime).getTime() + offer.duration * 60_000
  const overlap = getActiveBookings(state, memberId).some((booking) => {
    const end = new Date(booking.startTime).getTime() + booking.duration * 60_000
    return new Date(slot.startTime).getTime() < end && slotEnd > new Date(booking.startTime).getTime()
  })
  if (overlap) return 'Schedule conflict: this slot overlaps with another active session you booked.'
  return null
}

export function bookSlot(state, offerId, slotId, memberId, now = Date.now()) {
  const error = validateBooking(state, offerId, slotId, memberId, now)
  if (error) return { state, error }
  const offer = state.offers.find((item) => item.id === offerId)
  const slot = offer.slots.find((item) => item.id === slotId)
  const bookingId = `BK-${state.nextBookingNumber}`
  let next = {
    ...state,
    nextBookingNumber: state.nextBookingNumber + 1,
    bookings: [...state.bookings, {
      id: bookingId, offerId, slotId, learnerId: memberId, startTime: slot.startTime,
      duration: offer.duration, credits: offer.creditCost, status: 'Booked', rating: null,
    }],
  }
  next = appendLedger(next, memberId, 'Booking Debit', -offer.creditCost, bookingId, offer.title)
  return { state: next, bookingId }
}

export function cancelBooking(state, bookingId, memberId, now = Date.now()) {
  const booking = state.bookings.find((item) => item.id === bookingId)
  if (!booking || booking.learnerId !== memberId || booking.status !== 'Booked') return { state, error: 'Only booked sessions can be cancelled.' }
  const refund = getRefund(booking, now)
  let next = { ...state, bookings: state.bookings.map((item) => item.id === bookingId ? { ...item, status: 'Cancelled' } : item) }
  next = appendLedger(next, memberId, 'Cancellation Refund', refund, booking.id, getOffer(next, booking.offerId)?.title || 'Session refund')
  return { state: next, refund }
}

export function completeBooking(state, bookingId, mentorId, now = Date.now()) {
  const booking = state.bookings.find((item) => item.id === bookingId)
  if (!booking) return { state, error: 'This booking could not be found.' }
  const offer = getOffer(state, booking.offerId)
  if (offer?.mentorId !== mentorId) return { state, error: 'Only the mentor who owns this offer can complete the session.' }
  if (booking.status === 'Cancelled') return { state, error: 'Cancelled sessions cannot be marked complete.' }
  if (booking.status !== 'Booked') return { state, error: 'This session has already been completed.' }
  if (new Date(booking.startTime).getTime() > now) return { state, error: 'You can mark this session complete once its start time has arrived.' }
  let next = { ...state, bookings: state.bookings.map((item) => item.id === bookingId ? { ...item, status: 'Completed' } : item) }
  next = appendLedger(next, mentorId, 'Mentor Earning', booking.credits, booking.id, offer.title)
  return { state: next }
}

export function rateBooking(state, bookingId, memberId, rating) {
  const booking = state.bookings.find((item) => item.id === bookingId)
  if (!booking || booking.learnerId !== memberId || booking.status !== 'Completed') return { state, error: 'Only completed sessions can be rated.' }
  if (booking.rating) return { state, error: 'You have already rated this session.' }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return { state, error: 'Choose a rating from 1 to 5 stars.' }
  const offer = getOffer(state, booking.offerId)
  const reviews = offer.reviewCount + 1
  return {
    state: {
      ...state,
      bookings: state.bookings.map((item) => item.id === bookingId ? { ...item, rating } : item),
      offers: state.offers.map((item) => item.id === booking.offerId ? { ...item, ratingSum: item.ratingSum + rating, reviewCount: reviews, averageRating: (item.ratingSum + rating) / reviews } : item),
    },
  }
}

export function createOffer(state, memberId, fields, now = Date.now()) {
  const title = fields.title.trim()
  const creditCost = Number(fields.creditCost)
  const duration = Number(fields.duration)
  const uniqueValues = [...new Set((fields.slots || []).filter(Boolean))]
  const timestamps = uniqueValues.map((value) => new Date(value).getTime())
  if (timestamps.some((time) => !Number.isFinite(time) || time <= now || time > now + 7 * day)) return { state, error: 'Choose time slots in the future and within the next 7 days.' }
  const slots = uniqueValues.map((value, index) => ({ id: `offer-${state.nextOfferNumber}-s-new-${index + 1}`, startTime: new Date(value).toISOString() }))
  if (!title || !categories.includes(fields.category) || !levels.includes(fields.level) || ![30, 60].includes(duration) || !Number.isInteger(creditCost) || creditCost < 1 || creditCost > 5 || !slots.length) {
    return { state, error: 'Add a title, category, level, valid duration, 1–5 credit cost, and at least one future time slot.' }
  }
  const id = `offer-${state.nextOfferNumber}`
  const offer = { id, title, mentorId: memberId, category: fields.category, level: fields.level, duration, creditCost, averageRating: 0, reviewCount: 0, ratingSum: 0, icon: 'Sparkles', slots }
  return { state: { ...state, nextOfferNumber: state.nextOfferNumber + 1, offers: [offer, ...state.offers] }, offer }
}

export function getOffer(state, offerId) {
  return state.offers.find((item) => item.id === offerId)
}

