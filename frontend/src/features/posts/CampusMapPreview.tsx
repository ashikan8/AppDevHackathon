import { useId } from 'react';
import { Icon } from './FeedIcons';

export default function CampusMapPreview({ onPick, active }: { onPick: (s: string) => void; active?: string }) {
  const grid = useId()
  const locations = ['Iribe Center', 'Stamp Student Union', 'McKeldin Library']
  const buildings = [
    [5,12,40,23], [53,13,28,16], [89,3,31,24], [136,6,30,31], [175,10,24,15], [268,9,36,25], [310,16,27,22],
    [14,52,24,23], [48,48,35,28], [88,40,25,23], [120,58,33,16], [159,46,20,26], [222,37,33,22], [269,47,25,26], [304,50,35,19],
    [7,102,26,21], [47,101,40,12], [52,122,25,17], [121,99,15,27], [225,103,24,23], [271,100,25,23], [309,99,32,32],
    [14,151,32,21], [64,151,29,23], [102,146,34,15], [144,158,43,13], [206,147,34,20], [263,149,27,22], [306,152,36,29],
  ]
  const pins = [{ name: locations[0], x: 83, y: 47 }, { name: locations[1], x: 234, y: 59 }, { name: locations[2], x: 132, y: 116 }]
  return <div className="tb-map-preview">
    <svg aria-hidden="true" viewBox="0 0 350 170" preserveAspectRatio="none" className="tb-map-drawing">
      <defs><pattern id={grid} width="12" height="12" patternUnits="userSpaceOnUse"><path d="M12 0H0V12" fill="none" stroke="#dcded4" strokeWidth=".5"/></pattern></defs>
      <rect width="350" height="170" fill={`url(#${grid})`} />
      <path d="M134 81h80v54h-80zM6 74h46v23H6zM246 0h23l4 42-26-7zM274 128h76v14h-78zM100 4h31v34h-15z" fill="#dbe4ce"/>
      <path d="M142 103h63m-36-22v54m-27-7 62-41m-61 1 62 40" stroke="#faf8f2" strokeWidth="2"/>
      <path d="M-12 142 87 142Q105 143 109 116L118 59 115 27 126-10M-8 88C62 81 88 85 129 80s77 0 103 4 75-6 126 1M27-12 46 41 34 84 40 143 44 181M254-7 255 49Q242 69 247 89L255 124 251 176M351 143l-94-3-49 1-99 2M190-12 194 51 186 77M309-10 301 44 301 85 295 142" fill="none" stroke="#ded9cc" strokeWidth="8"/>
      <path d="M-12 142 87 142Q105 143 109 116L118 59 115 27 126-10M-8 88C62 81 88 85 129 80s77 0 103 4 75-6 126 1M27-12 46 41 34 84 40 143 44 181M254-7 255 49Q242 69 247 89L255 124 251 176M351 143l-94-3-49 1-99 2M190-12 194 51 186 77M309-10 301 44 301 85 295 142" fill="none" stroke="#fcfbf7" strokeWidth="6"/>
      {buildings.map(([x,y,w,h]) => <rect key={`${x}-${y}`} x={x} y={y} width={w} height={h} rx="1.5" fill="#e5dfd3" stroke="#d8d1c5" strokeWidth=".6"/>)}
      <text x="179" y="111" fill="#46533f" textAnchor="middle" fontSize="8.5" fontWeight="600">MCKELDIN MALL</text>
    </svg>
    <span className="tb-map-compass"><Icon name="Compass" size={17} /></span>
    {pins.map(pin => <button key={pin.name} type="button" aria-label={`Filter food at ${pin.name}`} aria-pressed={active === pin.name} title={pin.name} onClick={() => onPick(pin.name)} style={{ left: `${pin.x / 3.5}%`, top: `${pin.y / 1.7}%` }} className="tb-map-pin">
      <span className="tb-map-pin-icon"><Icon name="MapPin" size={14} /></span>
    </button>)}
    <span className="tb-map-caption">Illustrative map</span>
  </div>
}
