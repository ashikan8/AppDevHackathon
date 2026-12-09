import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react'
import {
  ArrowDown, ArrowDownRight, ArrowRight, ArrowUpRight, Bell, Bookmark, CalendarDays, ChevronDown,
  Clock3, Compass, Leaf, MapPin, Menu, Plus, Search, Utensils, Users, X,
} from 'lucide-react'

type Drop = {
  id: number; name: string; org: string; initials: string; location: string; detail: string;
  info: string; servings: number; diet: string; type: string; time: number; upcoming?: boolean;
  image?: string; alt?: string; own?: boolean;
}
type Panel = 'post' | 'map' | 'events' | 'dashboard' | 'alerts' | 'profile'
const minute = 60_000
const hour = 60 * minute
const origin = Date.now()
const locations = ['Iribe Center', 'STAMP Student Union', 'McKeldin Library', 'Edward St. John']
const diets = ['Vegetarian options', 'Vegan options', 'Gluten-free options', 'No dietary label']
const types = ['Pizza', 'Bakery', 'Meals', 'Snacks', 'Dessert']
const seed: Drop[] = [
  { id: 1, name: 'Pizza from the Hackathon', org: 'Terrapin Hackers', initials: 'TH', location: locations[0], detail: '1st floor lobby', info: 'We over-ordered for demo day. Pepperoni and cheese slices are on the lobby table. Come grab a slice (or two)!', servings: 24, diet: diets[0], type: types[0], time: origin + 42 * minute, image: '/images/pizza.webp', alt: 'Pepperoni pizzas in open cardboard boxes' },
  { id: 2, name: 'Bagels & pastries after the coffee chat', org: 'Student Sustainability Council', initials: 'SC', location: locations[1], detail: 'Adele H. Stamp Gallery entrance', info: 'Everything bagels, croissants, and a few pastries are left from our coffee chat. Please take what you’ll eat!', servings: 16, diet: diets[0], type: types[1], time: origin + 68 * minute, image: '/images/bagels.webp', alt: 'A box of bagels and pastries on a café table' },
  { id: 3, name: 'Build-your-own grain bowls', org: 'Food Recovery Network', initials: 'FR', location: locations[2], detail: 'Terrapin Learning Commons', info: 'Extra grain bowls with chickpeas, roasted vegetables, and lemon dressing from our volunteer lunch.', servings: 12, diet: diets[1], type: types[2], time: origin + 91 * minute },
  { id: 4, name: 'Dinner at the Sustainability Fair', org: 'Terps for Sustainability', initials: 'TS', location: locations[1], detail: 'Grand Ballroom', info: 'Meet campus sustainability groups and grab a free vegetarian dinner while supplies last.', servings: 60, diet: diets[0], type: types[2], time: origin + 5 * hour, upcoming: true },
  { id: 5, name: 'Coffee & pastries with the Design Club', org: 'UMD Design Club', initials: 'DC', location: locations[0], detail: 'Ground floor atrium', info: 'Bring a mug and stop by for coffee, pastries, and an informal design meetup.', servings: 35, diet: diets[0], type: types[1], time: origin + 27 * hour, upcoming: true, image: '/images/bagels.webp', alt: 'A box of bagels and pastries on a café table' },
]
const dateLabel = (t: number) => new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'America/New_York' }).format(t)
const remaining = (t: number, now: number) => {
  const mins = Math.max(1, Math.ceil((t - now) / minute))
  return mins < 60 ? `${mins} min left` : `${Math.floor(mins / 60)}h ${mins % 60}m left`
}
const outline = 'inline-flex min-h-11 items-center justify-center gap-2 border border-[#dedbd5] bg-white px-3.5 text-sm font-semibold transition hover:border-[#101114] hover:bg-[#f8f7f4]'
const primary = 'inline-flex min-h-11 items-center justify-center gap-2 bg-[#c8102e] px-4 text-sm font-bold text-white transition hover:bg-[#a80e26]'
const input = 'min-h-11 w-full rounded-md border border-[#dcd9d1] bg-white px-3 text-sm text-ink placeholder:text-muted'

function Mark({ className = '' }: { className?: string }) {
  return <svg aria-hidden="true" viewBox="0 0 36 36" className={className} fill="none">
    <path d="M18 7v-2.5M18 31v-2.5M7 18H4.5m27 0H29M9.5 9.5l-2-2m21 21-2-2m0-17 2-2m-21 21 2-2" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"/>
    <path d="M18 7.5c5.8 0 10.5 4.6 10.5 10.5S23.8 28.5 18 28.5 7.5 23.9 7.5 18 12.2 7.5 18 7.5Z" stroke="currentColor" strokeWidth="2"/>
    <path d="m18 11.6 5.6 3.2v6.4L18 24.4l-5.6-3.2v-6.4l5.6-3.2Zm0-4.1v4.1m-9.1 1.3 3.5 1.9m11.2 0 3.5-1.9m0 10.2-3.5-1.9m-11.2 0-3.5 1.9m9.1 1.3v4.1" stroke="currentColor" strokeWidth="1.55" strokeLinejoin="round"/>
  </svg>
}

function CampusMap({ onPick, active }: { onPick: (s: string) => void; active?: string }) {
  const grid = useId()
  const buildings = [
    [5,12,40,23], [53,13,28,16], [89,3,31,24], [136,6,30,31], [175,10,24,15], [268,9,36,25], [310,16,27,22],
    [14,52,24,23], [48,48,35,28], [88,40,25,23], [120,58,33,16], [159,46,20,26], [222,37,33,22], [269,47,25,26], [304,50,35,19],
    [7,102,26,21], [47,101,40,12], [52,122,25,17], [121,99,15,27], [225,103,24,23], [271,100,25,23], [309,99,32,32],
    [14,151,32,21], [64,151,29,23], [102,146,34,15], [144,158,43,13], [206,147,34,20], [263,149,27,22], [306,152,36,29],
  ]
  const pins = [{ name: locations[0], x: 83, y: 47 }, { name: locations[1], x: 234, y: 59 }, { name: locations[2], x: 132, y: 116 }]
  return <div className="relative isolate aspect-[2.13] overflow-hidden bg-[#eeeee5]">
    <svg aria-hidden="true" viewBox="0 0 350 170" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
      <defs><pattern id={grid} width="12" height="12" patternUnits="userSpaceOnUse"><path d="M12 0H0V12" fill="none" stroke="#dcded4" strokeWidth=".5"/></pattern></defs>
      <rect width="350" height="170" fill={`url(#${grid})`} />
      <path d="M134 81h80v54h-80zM6 74h46v23H6zM246 0h23l4 42-26-7zM274 128h76v14h-78zM100 4h31v34h-15z" fill="#dbe4ce"/>
      <path d="M142 103h63m-36-22v54m-27-7 62-41m-61 1 62 40" stroke="#faf8f2" strokeWidth="2"/>
      <path d="M-12 142 87 142Q105 143 109 116L118 59 115 27 126-10M-8 88C62 81 88 85 129 80s77 0 103 4 75-6 126 1M27-12 46 41 34 84 40 143 44 181M254-7 255 49Q242 69 247 89L255 124 251 176M351 143l-94-3-49 1-99 2M190-12 194 51 186 77M309-10 301 44 301 85 295 142" fill="none" stroke="#ded9cc" strokeWidth="8"/>
      <path d="M-12 142 87 142Q105 143 109 116L118 59 115 27 126-10M-8 88C62 81 88 85 129 80s77 0 103 4 75-6 126 1M27-12 46 41 34 84 40 143 44 181M254-7 255 49Q242 69 247 89L255 124 251 176M351 143l-94-3-49 1-99 2M190-12 194 51 186 77M309-10 301 44 301 85 295 142" fill="none" stroke="#fcfbf7" strokeWidth="6"/>
      {buildings.map(([x,y,w,h]) => <rect key={`${x}-${y}`} x={x} y={y} width={w} height={h} rx="1.5" fill="#e5dfd3" stroke="#d8d1c5" strokeWidth=".6"/>)}
      <text x="179" y="111" fill="#46533f" textAnchor="middle" fontSize="8.5" fontWeight="600">MCKELDIN MALL</text>
    </svg>
    <Compass size={17} className="absolute right-2.5 top-2.5 text-[#4c554c]" aria-hidden="true" />
    {pins.map(pin => <button key={pin.name} type="button" aria-label={`Filter food at ${pin.name}`} aria-pressed={active === pin.name} title={pin.name} onClick={() => onPick(pin.name)} style={{ left: `${pin.x / 3.5}%`, top: `${pin.y / 1.7}%` }} className="group absolute grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full focus-visible:text-[#a80e26]">
      <span className={`grid size-7 place-items-center rounded-full border-2 border-white shadow-md transition group-hover:scale-110 ${active === pin.name ? 'bg-ink text-white' : 'bg-[#c8102e] text-white'}`}><MapPin size={14} strokeWidth={2.4}/></span>
    </button>)}
    <span className="absolute bottom-1.5 right-2 bg-[#f8f7f4] px-1 text-xs text-muted">Illustrative map</span>
  </div>
}

function FoodCard({ drop, now, saved, onSave }: { drop: Drop; now: number; saved: boolean; onSave: () => void }) {
  const [failed, setFailed] = useState(false)
  return <article className="overflow-hidden rounded-lg border border-line bg-white shadow-[0_2px_3px_#21191005]">
    <div className="px-4 pt-3.5 pb-3.5 sm:px-5">
      <div className="flex items-center gap-3">
        <div className={`grid size-10 shrink-0 place-items-center rounded-md font-heading text-sm font-bold ${drop.id === 1 ? 'bg-[#fce8e9] text-[#a80e26]' : 'bg-[#e6ede0] text-[#315236]'}`}>{drop.initials}</div>
        <div className="min-w-0">
          <p className="text-sm leading-tight font-bold">{drop.org}</p>
          <p className="mt-1 font-mono text-xs text-muted">{drop.upcoming ? 'CAMPUS EVENT' : drop.own && now - drop.id < minute ? 'JUST POSTED' : `${Math.floor((now - (drop.own ? drop.id : origin)) / minute) + (drop.own ? 0 : drop.id === 1 ? 8 : drop.id === 2 ? 17 : 24)}M AGO`}</p>
        </div>
        <span className={`ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${drop.upcoming ? 'bg-[#fff1ce] text-[#644703]' : 'bg-[#e9f4e9] text-[#235c38]'}`}><span className="size-1.5 rounded-full bg-current"/>{drop.upcoming ? 'Upcoming' : 'Available'}</span>
      </div>
      <h3 className="mt-3 font-heading text-[24px] leading-tight font-bold tracking-[-.035em]">{drop.name}</h3>
      <p className="mt-1.5 text-sm leading-relaxed text-muted">{drop.info}</p>
    </div>
    {drop.image && <div className="mx-4 overflow-hidden rounded-md bg-[#efebe1] sm:mx-5">
      {failed ? <div className="grid aspect-[2.65] place-items-center text-sm text-muted"><span className="flex items-center gap-2"><Utensils size={18}/> Food photo unavailable</span></div> : <img src={drop.image} alt={drop.alt} onError={() => setFailed(true)} loading={drop.id === 1 ? 'eager' : 'lazy'} className="aspect-[2.65] w-full object-cover object-[center_53%]"/>}
    </div>}
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2 text-sm text-muted sm:px-5">
      <span className="inline-flex items-center gap-1.5" title={drop.detail}><MapPin size={15} className="shrink-0"/>{drop.location}{drop.detail && <span className="hidden lg:inline"> · {drop.detail}</span>}</span>
      <span className="inline-flex items-center gap-1.5"><Users size={15}/>~{drop.servings} servings</span>
      <span className="inline-flex items-center gap-1.5"><Leaf size={15}/>{drop.diet}</span>
      <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[#a80e26]"><Clock3 size={15}/>{drop.upcoming ? dateLabel(drop.time) : remaining(drop.time, now)}</span>
      <button type="button" aria-label={saved ? 'Remove bookmark' : 'Bookmark food drop'} aria-pressed={saved} onClick={onSave} className="ml-auto grid size-11 place-items-center rounded-md text-ink transition hover:bg-[#f1efea]"><Bookmark size={18} fill={saved ? 'currentColor' : 'none'}/></button>
    </div>
  </article>
}

function Filter({ label, value, options, onChange, icon }: { label: string; value: string; options: string[]; onChange: (s: string) => void; icon: ReactNode }) {
  return <label className="relative inline-flex min-h-11 min-w-0 items-center text-sm font-medium">
    <span className="pointer-events-none absolute left-3 text-muted">{icon}</span>
    <select aria-label={label} value={value} onChange={event => onChange(event.target.value)} className={`min-h-11 max-w-full cursor-pointer appearance-none truncate rounded-md border py-2 pr-8 pl-9 ${value ? 'border-[#d7a4aa] bg-[#fff3f3] text-[#9c1026]' : 'border-line bg-white text-ink'}`}>
      <option value="">{label}</option>{options.map(item => <option key={item} value={item}>{item}</option>)}
    </select><ChevronDown size={14} className="pointer-events-none absolute right-2.5 text-muted"/>
  </label>
}

export default function App() {
  const [drops, setDrops] = useState(seed)
  const [now, setNow] = useState(origin)
  const [tab, setTab] = useState<'live' | 'upcoming'>('live')
  const [query, setQuery] = useState('')
  const [location, setLocation] = useState('')
  const [diet, setDiet] = useState('')
  const [type, setType] = useState('')
  const [saved, setSaved] = useState<number[]>([])
  const [alerts, setAlerts] = useState(false)
  const [alertLocation, setAlertLocation] = useState('')
  const [heroFailed, setHeroFailed] = useState(false)
  const [panel, setPanel] = useState<Panel | null>(null)
  const [menu, setMenu] = useState(false)
  const [message, setMessage] = useState('')
  const [postError, setPostError] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)
  const focusReturn = useRef<HTMLElement | null>(null)
  const feed = useRef<HTMLElement>(null)
  const tabs = useRef<HTMLDivElement>(null)
  useEffect(() => { const timer = window.setInterval(() => setNow(Date.now()), 15000); return () => window.clearInterval(timer) }, [])
  useEffect(() => {
    if (panel && !dialog.current?.open) dialog.current?.showModal()
    else if (!panel && dialog.current?.open) dialog.current.close()
  }, [panel])
  const live = drops.filter(d => !d.upcoming && d.time > now)
  const alertDrops = live.filter(d => !alertLocation || d.location === alertLocation)
  const events = drops.filter(d => d.upcoming && d.time > now).sort((a, b) => a.time - b.time)
  const servings = live.reduce((sum, d) => sum + d.servings, 0)
  const visible = (tab === 'live' ? live : events).filter(d => (!location || d.location === location) && (!type || d.type === type) && (!diet || d.diet === diet) && `${d.name} ${d.org} ${d.location} ${d.info} ${d.diet} ${d.type}`.toLowerCase().includes(query.trim().toLowerCase()))
  const reset = () => { setQuery(''); setLocation(''); setType(''); setDiet('') }
  const discover = () => {
    setMenu(false)
    feed.current?.scrollIntoView()
    feed.current?.focus({ preventScroll: true })
  }
  const open = (next: Panel) => { if (!panel) focusReturn.current = document.activeElement as HTMLElement; setMenu(false); setPostError(''); setPanel(next) }
  const close = () => { setPanel(null); window.requestAnimationFrame(() => { if (focusReturn.current?.isConnected) focusReturn.current.focus(); else document.getElementById('nav-toggle')?.focus() }) }
  const pickLocation = (name: string) => { reset(); setLocation(name); setTab('live'); if (panel) setPanel(null); requestAnimationFrame(discover) }
  const post = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const name = String(data.get('name')).trim(), org = String(data.get('org')).trim(), info = String(data.get('info')).trim()
    if (!name || !org || !info) { setPostError('Please enter a title, organization, and pickup details.'); return }
    const timestamp = Date.now()
    setDrops(prev => [{ id: timestamp, name, org, initials: org.split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase(), location: String(data.get('location')), detail: '', info, servings: Number(data.get('servings')), diet: String(data.get('diet')), type: String(data.get('type')), time: timestamp + Number(data.get('duration')) * minute, own: true }, ...prev])
    setMessage('Food drop posted for this session.'); setNow(timestamp); reset(); setTab('live'); setPanel(null); requestAnimationFrame(discover)
  }
  const panelTitles: Record<Panel, string> = { post: 'Share a food drop', map: 'Campus Map', events: 'Upcoming Events', dashboard: 'Organization Dashboard', alerts: 'Campus alerts', profile: 'Your TerpBites' }
  const nav = [{ text: 'Discover' }, { text: 'Campus Map', panel: 'map' }, { text: 'Upcoming Events', panel: 'events' }, { text: 'Organization Dashboard', panel: 'dashboard' }] as const
  const sidebarTitle = 'font-heading text-[19px] leading-tight font-bold tracking-[-.035em]'

  return <div className="min-h-screen bg-paper text-ink">
    <title>TerpBites — Campus food, shared.</title>
    <a href="#discover" className="sr-only z-50 bg-white p-3 focus:not-sr-only focus:absolute">Skip to food feed</a>
    <header className="relative z-10 border-b border-[#222326] bg-[#101114] text-white">
      <div className="mx-auto flex min-h-[68px] max-w-[1360px] items-center justify-between gap-3 px-4 sm:px-8 lg:px-12">
        <a href="#" aria-label="TerpBites home" className="flex shrink-0 items-center gap-2">
          <Mark className="size-8 text-brand"/><span className="font-heading text-[25px] leading-none font-bold tracking-[-.07em]">Terp<span className="text-[#ff5263]">Bites</span><span className="text-gold">.</span></span>
        </a>
        <nav aria-label="Main navigation" className="hidden self-stretch lg:flex lg:gap-6 xl:gap-8">
          {nav.map(item => <button key={item.text} type="button" aria-current={'panel' in item ? undefined : 'page'} onClick={() => 'panel' in item ? open(item.panel) : discover()} className={`relative min-h-11 text-sm font-medium whitespace-nowrap transition hover:text-white ${'panel' in item ? 'text-[#c3c3c6]' : 'text-white after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:bg-brand'}`}>{item.text}</button>)}
        </nav>
        <div className="flex items-center gap-1 sm:gap-2">
          <button type="button" aria-label="Notifications" onClick={() => open('alerts')} className="relative grid size-11 place-items-center rounded-md text-[#e2e1df] hover:bg-white/10"><Bell size={18}/><span className="absolute top-2.5 right-2.5 size-2 rounded-full border border-ink bg-brand"/></button>
          <button type="button" aria-label="Profile" onClick={() => open('profile')} className="grid size-11 place-items-center rounded-md hover:bg-white/10"><span className="grid size-8 place-items-center rounded-full border border-[#534946] bg-[#2f2423] text-xs font-bold text-[#ffded7]">JD</span></button>
          <button type="button" onClick={() => open('post')} className={`${primary} hidden rounded-md sm:inline-flex`}><Plus size={17}/> Post Food</button>
          <button id="nav-toggle" type="button" aria-label={menu ? 'Close navigation' : 'Open navigation'} aria-expanded={menu} aria-controls={menu ? 'mobile-navigation' : undefined} className="grid size-11 place-items-center rounded-md hover:bg-white/10 lg:hidden" onClick={() => setMenu(!menu)}>{menu ? <X size={21}/> : <Menu size={21}/>}</button>
        </div>
      </div>
      {menu && <nav id="mobile-navigation" aria-label="Mobile navigation" className="absolute inset-x-0 top-full grid gap-1 border-t border-white/15 bg-ink p-4 shadow-lg lg:hidden">
        {nav.map(item => <button key={item.text} type="button" onClick={() => 'panel' in item ? open(item.panel) : discover()} className="min-h-11 rounded-md px-3 text-left text-sm font-semibold hover:bg-white/10">{item.text}</button>)}
        <button type="button" onClick={() => open('post')} className={`${primary} rounded-md`}><Plus size={17}/> Post Food</button>
      </nav>}
    </header>

    <main>
      <section aria-labelledby="hero-title" className="relative isolate overflow-hidden bg-[#232522] text-white">
        {!heroFailed ? <img src="/images/mckeldin.webp" alt="McKeldin Library and the lawn at the University of Maryland" onError={() => setHeroFailed(true)} fetchPriority="high" className="absolute inset-0 -z-20 h-full w-full object-cover object-[63%_48%]"/> : <div className="absolute right-5 bottom-4 text-sm text-white">Campus photo unavailable</div>}
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(12,13,14,.96)_0%,rgba(12,13,14,.88)_25%,rgba(12,13,14,.66)_49%,rgba(12,13,14,.22)_78%,rgba(12,13,14,.16)_100%)]" />
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(0deg,rgba(12,13,14,.58),transparent_42%)]" />
        <div className="relative mx-auto flex min-h-[440px] max-w-[1360px] flex-col items-start justify-center px-5 pt-8 pb-9 sm:px-8 lg:px-12">
          <div className="mb-4 inline-flex min-h-7 items-center gap-2 rounded-full border border-white/25 bg-[#161819]/75 px-3 font-mono text-xs font-semibold tracking-[.11em] text-[#f7f6f2] uppercase"><span className="size-1.5 rounded-full bg-gold"/> The campus food network</div>
          <h1 id="hero-title" className="max-w-[850px] font-heading text-[clamp(2.85rem,5.5vw,4.5rem)] leading-[.94] font-bold tracking-[-.075em]">Good food.<br/>Great campus.<br/><span className="text-gold">Less waste.</span></h1>
          <p className="mt-4 max-w-[32rem] text-[17px] leading-relaxed text-[#f2efea]">Discover free food and never miss another bite at Maryland.</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <button type="button" onClick={discover} className={`${primary} min-h-12 rounded-md px-5`}>Explore Food <ArrowDown size={17}/></button>
            <button type="button" onClick={() => open('post')} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-md border border-[#d5d3ce] bg-[#141514]/60 px-4 text-sm font-bold transition hover:bg-[#171817]"><Plus size={17}/> Share Food</button>
          </div>
          <p className="mt-4 flex items-center gap-2 text-sm font-medium text-[#f0ede5]"><Mark className="size-5 text-gold"/> Built by Terps, for Terps.</p>
          {!heroFailed && <a href="https://commons.wikimedia.org/wiki/File:McKeldin_Library_Mall_University_Maryland_College_Park.jpg" target="_blank" rel="noreferrer" title="Photo: Blacktupelo, CC BY-SA 4.0" className="absolute right-5 bottom-4 hidden min-h-11 items-center gap-1.5 rounded-md border border-white/30 bg-[#101114]/85 px-3 font-mono text-xs text-white hover:bg-ink sm:inline-flex lg:right-12"><MapPin size={14}/> McKeldin Mall <ArrowUpRight size={13}/></a>}
        </div>
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1 bg-brand"><div className="flag-strip h-full w-2/5 max-w-[520px]"/></div>
      </section>

      <div className="border-b border-line bg-[#fffdf9]">
        <div className="mx-auto flex min-h-12 max-w-[1360px] flex-wrap items-center gap-x-4 gap-y-1 px-5 py-2 text-sm sm:px-8 lg:px-12">
          <span className="flex items-center gap-2 font-mono text-xs font-bold tracking-[.1em] text-[#27593b]"><span className="size-2 rounded-full bg-[#37754b] ring-4 ring-[#e8f0e4]"/> CAMPUS PULSE</span>
          <span aria-hidden="true" className="h-4 w-px bg-line"/>
          <span className="text-muted"><strong className="text-ink">{live.length}</strong> {live.length === 1 ? 'drop' : 'drops'} live now</span>
          <span className="hidden text-[#6b645e] sm:inline">·</span>
          <span className="hidden text-muted sm:inline"><strong className="text-ink">{servings}</strong> servings up for grabs</span>
          <span className="ml-auto hidden items-center gap-1.5 font-mono text-xs tracking-[.08em] text-muted uppercase md:inline-flex"><MapPin size={14}/> College Park, MD</span>
        </div>
      </div>

      <section id="discover" ref={feed} tabIndex={-1} aria-labelledby="feed-title" className="mx-auto grid max-w-[1360px] scroll-mt-5 gap-6 px-5 pt-8 pb-14 outline-none sm:px-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-8 lg:px-12 xl:grid-cols-[minmax(0,1fr)_356px]">
        <div className="min-w-0">
          <div className="mb-4 flex items-end justify-between gap-3">
            <div><p className="mb-1 flex items-center gap-1.5 font-mono text-xs font-bold tracking-[.13em] text-[#a80e26] uppercase"><ArrowDownRight size={14}/> The feed</p>
              <h2 id="feed-title" className="font-heading text-[clamp(2.05rem,4vw,3.1rem)] leading-[1.05] font-bold tracking-[-.065em]">Discover Food</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">Free food, fresh drops, and good reasons to get across campus.</p>
            </div>
          </div>
          <label className="relative block"><Search size={18} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted"/><input aria-label="Search food, organizations, or locations" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search food, orgs, or locations..." className={`${input} min-h-12 pr-11 pl-10`}/>{query && <button type="button" aria-label="Clear search" onClick={() => setQuery('')} className="absolute top-0 right-0 grid size-12 place-items-center text-muted hover:text-ink"><X size={17}/></button>}</label>
          <div className="my-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-line">
            <div role="tablist" aria-label="Food availability" ref={tabs} className="flex gap-4" onKeyDown={event => {
              if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return
              event.preventDefault()
              const next = event.key === 'Home' ? 'live' : event.key === 'End' ? 'upcoming' : tab === 'live' ? 'upcoming' : 'live'
              setTab(next); tabs.current?.querySelector<HTMLButtonElement>(`#tab-${next}`)?.focus()
            }}>
              {(['live', 'upcoming'] as const).map(value => <button key={value} id={`tab-${value}`} role="tab" type="button" aria-selected={tab === value} aria-controls="drop-results" tabIndex={tab === value ? 0 : -1} onClick={() => setTab(value)} className={`inline-flex min-h-12 items-center gap-1.5 border-b-2 px-0.5 text-sm font-bold whitespace-nowrap ${tab === value ? 'border-brand text-[#a80e26]' : 'border-transparent text-muted hover:text-ink'}`}>{value === 'live' ? 'Available Now' : 'Upcoming'} <span className={`rounded px-1.5 py-0.5 font-mono text-xs ${tab === value ? 'bg-[#fae8e9]' : 'bg-[#efede7]'}`}>{value === 'live' ? live.length : events.length}</span></button>)}
            </div>
            <div className="flex flex-wrap gap-2 pb-1">
              <Filter label="Location" value={location} options={locations} onChange={setLocation} icon={<MapPin size={16}/>}/>
              <Filter label="Dietary" value={diet} options={diets} onChange={setDiet} icon={<Leaf size={16}/>}/>
              <Filter label="Food Type" value={type} options={types} onChange={setType} icon={<Utensils size={16}/>}/>
              {(query || location || diet || type) && <button type="button" className="min-h-11 rounded-md px-2 text-sm font-semibold text-[#a80e26] hover:underline" onClick={reset}>Clear filters</button>}
            </div>
          </div>
          <p role="status" className={message ? 'mb-3 rounded-md border border-[#cbdfc8] bg-[#edf5e9] px-3 py-2 text-sm text-[#235c38]' : 'sr-only'}>{message || `${visible.length} results`}</p>
          <div id="drop-results" role="tabpanel" aria-labelledby={`tab-${tab}`} tabIndex={0} className="grid gap-4">
            {visible.length ? visible.map(drop => <FoodCard key={drop.id} drop={drop} now={now} saved={saved.includes(drop.id)} onSave={() => setSaved(prev => prev.includes(drop.id) ? prev.filter(id => id !== drop.id) : [...prev, drop.id])}/>) : <div className="rounded-lg border border-line bg-white p-7 text-center"><Search size={23} className="mx-auto text-muted"/><h3 className="mt-2 font-heading text-xl font-bold">No matching food drops</h3><p className="mt-1 text-sm text-muted">Try a different search or clear your filters.</p><button type="button" className={`${outline} mt-4 rounded-md`} onClick={reset}>Clear filters</button></div>}
          </div>
        </div>

        <aside aria-label="Around campus" className="min-w-0 space-y-4">
          <section className="overflow-hidden rounded-lg border border-line bg-white shadow-[0_2px_3px_#21191005]">
            <div className="flex min-h-14 items-center justify-between gap-2 px-4"><h2 className={`${sidebarTitle} flex items-center gap-2`}><MapPin size={18} className="text-[#a80e26]"/> Campus Map</h2><button onClick={() => open('map')} type="button" className="inline-flex min-h-11 items-center gap-1 rounded-md text-sm font-semibold text-[#a80e26] hover:underline">Open map <ArrowUpRight size={15}/></button></div>
            <div className="mx-3 overflow-hidden rounded-md border border-[#e4e1d8]"><CampusMap onPick={pickLocation} active={location}/></div>
            <div className="px-4 pt-3 pb-2">
              <h3 className="font-mono text-xs font-bold tracking-[.09em] text-muted uppercase">Popular locations</h3>
              {locations.slice(0, 3).map(name => {
                const count = live.filter(drop => drop.location === name).length
                return <button type="button" key={name} onClick={() => pickLocation(name)} className="flex min-h-11 w-full items-center gap-2.5 border-b border-[#f0eee9] text-left text-sm last:border-b-0 hover:text-[#a80e26]"><span className={`size-1.5 shrink-0 rounded-full ${count ? 'bg-[#38804f]' : 'bg-[#a7a298]'}`}/><span className="font-semibold">{name}</span><span className="ml-auto shrink-0 text-muted">{count ? `${count} live` : 'No drops'}</span><ArrowUpRight size={13} className="shrink-0 text-muted"/></button>
              })}
            </div>
          </section>

          <section className="rounded-lg border border-line bg-white px-4 pt-2 pb-2 shadow-[0_2px_3px_#21191005]">
            <div className="flex min-h-11 items-center justify-between gap-2"><h2 className={`${sidebarTitle} flex items-center gap-2`}><CalendarDays size={18} className="text-[#a80e26]"/> Upcoming Events</h2><button type="button" onClick={() => open('events')} className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold whitespace-nowrap text-[#a80e26] hover:underline">View all <ArrowRight size={14}/></button></div>
            {events.slice(0, 2).map(drop => <button key={drop.id} type="button" onClick={() => { reset(); setTab('upcoming'); setQuery(drop.name); discover() }} className="block min-h-11 w-full border-t border-[#f0eee9] py-2.5 text-left hover:text-[#a80e26]"><span className="block text-sm font-semibold">{drop.name}</span><span className="mt-1 block font-mono text-xs text-muted">{dateLabel(drop.time)}</span></button>)}
            {!events.length && <p className="pb-2 text-sm text-muted">No upcoming events in this preview.</p>}
          </section>

          <section className="rounded-lg border border-[#343231] bg-[#1b1b1d] p-4 text-white">
            <h2 className={`${sidebarTitle} flex items-center gap-2`}><Bell size={18} className="text-gold"/> Your Alerts</h2><p className="mt-2 text-sm leading-relaxed text-[#ddd9d2]">Get notified about the foods and campus spots you care about.</p><button type="button" onClick={() => open('alerts')} className="mt-2 inline-flex min-h-11 items-center gap-2 text-sm font-bold text-gold hover:underline">{alerts ? 'Manage alert preview' : 'Set up alerts'} <ArrowRight size={15}/></button>
          </section>
        </aside>
      </section>
    </main>

    <footer className="border-t border-line bg-[#fffdf9]"><div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-2 px-5 py-4 text-sm text-muted sm:px-8 lg:px-12"><span className="flex items-center gap-2 font-semibold text-ink"><Mark className="size-6 text-[#a80e26]"/> TerpBites · Built by Terps, for Terps.</span><span>Campus photo: <a href="https://commons.wikimedia.org/wiki/File:McKeldin_Library_Mall_University_Maryland_College_Park.jpg" className="inline-flex min-h-11 items-center underline">Blacktupelo</a> / <a href="https://creativecommons.org/licenses/by-sa/4.0/" className="inline-flex min-h-11 items-center underline">CC BY-SA 4.0</a> (cropped)</span></div></footer>

    <dialog ref={dialog} aria-labelledby="panel-title" onCancel={event => { event.preventDefault(); close() }} onClick={event => { if (event.target === event.currentTarget) close() }} className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg overflow-auto rounded-xl border border-line bg-white text-ink shadow-2xl backdrop:bg-[#101114]/60">
      {panel && <div className="p-5 sm:p-6">
        <div className="mb-3 flex items-center justify-between gap-2"><h2 id="panel-title" className="font-heading text-[27px] leading-tight font-bold tracking-[-.05em]">{panelTitles[panel]}</h2><button type="button" aria-label="Close dialog" onClick={close} className="grid size-11 shrink-0 place-items-center rounded-md hover:bg-paper"><X size={20}/></button></div>
        {panel === 'post' && <form onSubmit={post} className="grid gap-3 text-sm">
          <p className="text-muted">Share extras in this preview. Posts are visible only during this session.</p>
          <label className="grid gap-1 font-semibold">Food drop title<input name="name" className={input} required maxLength={80} placeholder="e.g. Pizza after the club meeting"/></label>
          <label className="grid gap-1 font-semibold">Organization<input name="org" className={input} required maxLength={60} placeholder="e.g. Maryland Design Club"/></label>
          <label className="grid gap-1 font-semibold">Pickup location<select className={input} name="location">{locations.map(name => <option key={name}>{name}</option>)}</select></label>
          <label className="grid gap-1 font-semibold">Pickup details<textarea className={`${input} py-2`} name="info" required maxLength={250} placeholder="What’s available and where should people go?"/></label>
          <div className="grid grid-cols-2 gap-3"><label className="grid gap-1 font-semibold">Servings<input className={input} name="servings" type="number" min="1" max="1000" defaultValue="10" required/></label><label className="grid gap-1 font-semibold">Available for<select className={input} name="duration"><option value="30">30 minutes</option><option value="60">1 hour</option><option value="120">2 hours</option></select></label></div>
          <div className="grid grid-cols-2 gap-3"><label className="grid gap-1 font-semibold">Dietary<select className={input} name="diet" defaultValue={diets[3]}>{diets.map(v => <option key={v}>{v}</option>)}</select></label><label className="grid gap-1 font-semibold">Food type<select className={input} name="type">{types.map(v => <option key={v}>{v}</option>)}</select></label></div>
          <button type="submit" className={`${primary} mt-2 rounded-md`}><Plus size={17}/> Post Food</button>
          {postError && <p role="alert" className="text-[#a80e26]">{postError}</p>}
        </form>}
        {panel === 'map' && <><p className="mb-4 text-sm text-muted">Choose a pin or campus location to see available food nearby.</p><div className="overflow-hidden rounded-md border border-line"><CampusMap onPick={pickLocation} active={location}/></div><ul className="mt-3">{locations.map(name => <li key={name} className="border-b border-line last:border-0"><button type="button" className="flex min-h-11 w-full items-center justify-between gap-2 text-left text-sm font-semibold hover:text-[#a80e26]" onClick={() => pickLocation(name)}>{name}<span className="text-muted">{live.filter(d => d.location === name).length} live</span></button></li>)}</ul></>}
        {panel === 'events' && <><p className="mb-3 text-sm text-muted">A look at upcoming campus events with food. Times are Eastern.</p><div className="grid gap-3">{events.map(drop => <div key={drop.id} className="rounded-md border border-line p-3"><p className="font-mono text-xs text-[#a80e26]">{dateLabel(drop.time)}</p><h3 className="mt-1 font-heading text-lg font-bold">{drop.name}</h3><p className="text-sm text-muted">{drop.location} · {drop.detail}</p></div>)}{!events.length && <p className="text-sm text-muted">No upcoming events right now.</p>}</div><button type="button" className={`${outline} mt-4 rounded-md`} onClick={() => { reset(); setTab('upcoming'); setPanel(null); requestAnimationFrame(discover) }}>Open upcoming feed <ArrowRight size={16}/></button></>}
        {panel === 'dashboard' && <><p className="mb-3 text-sm text-muted">Manage food drops you’ve posted in this session.</p>{drops.filter(d => d.own).length ? <ul>{drops.filter(d => d.own).map(d => <li key={d.id} className="flex min-h-12 items-center justify-between gap-3 border-b border-line text-sm"><span>{d.name} · {d.time > now ? 'Available' : 'Expired'}</span><button type="button" className="min-h-11 px-2 font-semibold text-[#a80e26] hover:underline" onClick={() => { setDrops(prev => prev.filter(item => item.id !== d.id)); setSaved(prev => prev.filter(id => id !== d.id)); setMessage('Food drop removed.')}}>Remove</button></li>)}</ul> : <p className="rounded-md bg-paper p-4 text-sm">No food drops posted by you yet.</p>}<button type="button" className={`${primary} mt-4 rounded-md`} onClick={() => open('post')}><Plus size={17}/> Post Food</button></>}
        {panel === 'alerts' && <><p className="mb-3 text-sm text-muted">Preview personalized alerts for available food nearby. This session does not send push notifications.</p><label className="flex min-h-12 items-center gap-3 rounded-md border border-line px-3 text-sm font-semibold"><input type="checkbox" checked={alerts} onChange={event => setAlerts(event.target.checked)} className="size-5 accent-[#a80e26]"/> Show campus food alerts</label>{alerts && <div className="mt-3 grid gap-2 rounded-md bg-paper p-3 text-sm"><Filter label="All campus locations" value={alertLocation} options={locations} onChange={setAlertLocation} icon={<MapPin size={16}/>}/><strong>{alertDrops.length} live {alertDrops.length === 1 ? 'drop' : 'drops'}</strong><p className="text-muted">{alertDrops.length ? alertDrops.map(d => d.name).join(' · ') : 'Check back for new food drops.'}</p></div>}</>}
        {panel === 'profile' && <><p className="mb-3 text-sm text-muted">Bookmarks are kept for this session only.</p><h3 className="font-heading text-lg font-bold">Saved food drops</h3>{saved.length ? <ul className="mt-1">{drops.filter(d => saved.includes(d.id)).map(d => <li key={d.id} className="flex min-h-12 items-center justify-between gap-4 border-b border-line text-sm"><span>{d.name}</span><button type="button" className="min-h-11 px-2 font-semibold text-[#a80e26] hover:underline" onClick={() => setSaved(prev => prev.filter(id => id !== d.id))}>Remove</button></li>)}</ul> : <p className="mt-2 rounded-md bg-paper p-4 text-sm text-muted">Bookmark a drop to find it here later.</p>}</>}
      </div>}
    </dialog>
  </div>
}
