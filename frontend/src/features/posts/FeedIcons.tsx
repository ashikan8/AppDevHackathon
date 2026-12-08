// Icon geometry from Lucide. See Lucide-LICENSE.txt.
const shapes = {
  ArrowDown: <><path d="M12 5v14" /><path d="m19 12-7 7-7-7" /></>,
  ArrowDownRight: <><path d="m7 7 10 10" /><path d="M17 7v10H7" /></>,
  ArrowRight: <><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></>,
  ArrowUpRight: <><path d="M7 7h10v10" /><path d="M7 17 17 7" /></>,
  Bell: <><path d="M10.268 21a2 2 0 0 0 3.464 0" /><path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326" /></>,
  Bookmark: <><path d="M17 3a2 2 0 0 1 2 2v15a1 1 0 0 1-1.496.868l-4.512-2.578a2 2 0 0 0-1.984 0l-4.512 2.578A1 1 0 0 1 5 20V5a2 2 0 0 1 2-2z" /></>,
  CalendarDays: <><path d="M8 2v3" /><path d="M16 2v3" /><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M3 9h18" /><path d="M8 13h.01" /><path d="M12 13h.01" /><path d="M16 13h.01" /><path d="M8 17h.01" /><path d="M12 17h.01" /><path d="M16 17h.01" /></>,
  ChevronDown: <><path d="m6 9 6 6 6-6" /></>,
  Clock3: <><circle cx="12" cy="12" r="10" /><path d="M12 6v6h4" /></>,
  Compass: <><circle cx="12" cy="12" r="10" /><path d="m16.24 7.76-1.804 5.411a2 2 0 0 1-1.265 1.265L7.76 16.24l1.804-5.411a2 2 0 0 1 1.265-1.265z" /></>,
  Leaf: <><path d="M11 20a10 10 0 0 0 10-10 25.9 25.9 0 0 0-1.04-7.281 1 1 0 0 0-1.755-.325C15.833 5.5 13 5.5 9.8 6.1A7 7 0 0 0 11 20" /><path d="M2 21a5 5 0 0 1 2.911-4.544C7.613 15.212 8.351 15.24 11 13" /></>,
  MapPin: <><path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0" /><circle cx="12" cy="10" r="3" /></>,
  Plus: <><path d="M5 12h14" /><path d="M12 5v14" /></>,
  Search: <><path d="m21 21-4.34-4.34" /><circle cx="11" cy="11" r="8" /></>,
  Utensils: <><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2" /><path d="M7 2v20" /><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2zm0 0v7" /></>,
  Users: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><path d="M16 3.128a4 4 0 0 1 0 7.744" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><circle cx="9" cy="7" r="4" /></>,
  X: <><path d="M18 6 6 18" /><path d="m6 6 12 12" /></>,
};

export type IconName = keyof typeof shapes;

export function Icon({ name, size = 16 }: { name: IconName; size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{shapes[name]}</svg>;
}

export function Mark({ className = '' }: { className?: string }) {
  return <svg aria-hidden="true" viewBox="0 0 36 36" className={className} fill="none">
    <path d="M18 7v-2.5M18 31v-2.5M7 18H4.5m27 0H29M9.5 9.5l-2-2m21 21-2-2m0-17 2-2m-21 21 2-2" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"/>
    <path d="M18 7.5c5.8 0 10.5 4.6 10.5 10.5S23.8 28.5 18 28.5 7.5 23.9 7.5 18 12.2 7.5 18 7.5Z" stroke="currentColor" strokeWidth="2"/>
    <path d="m18 11.6 5.6 3.2v6.4L18 24.4l-5.6-3.2v-6.4l5.6-3.2Zm0-4.1v4.1m-9.1 1.3 3.5 1.9m11.2 0 3.5-1.9m0 10.2-3.5-1.9m-11.2 0-3.5 1.9m9.1 1.3v4.1" stroke="currentColor" strokeWidth="1.55" strokeLinejoin="round"/>
  </svg>
}
