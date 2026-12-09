// Public listings from https://our.umd.edu/students and UMD Computer Science.
// Logo URLs point to the publishing department's originals.
export type CampusClub = {
  name: string;
  slug: string;
  category: string;
  aliases?: string;
  logo?: string;
};

export const terpLinkDirectory = 'https://terplink.umd.edu/organizations';

export const campusClubs: CampusClub[] = [
  { name: 'Accessible Prosthetics Initiative', slug: 'api', category: 'Health & engineering', aliases: 'API prosthetics' },
  { name: 'App Dev Club', slug: 'app-dev-club', category: 'Software development', aliases: 'AppDevUMD application development coding',
    logo: 'https://undergrad.cs.umd.edu/sites/undergrad.cs.umd.edu/files/app-dev-club-logo.png' },
  { name: 'Asian American Policy Union', slug: 'aapu', category: 'Public policy & advocacy', aliases: 'AAPU' },
  { name: 'Association for Computing Machinery', slug: 'acm', category: 'Computer science', aliases: 'ACM programming' },
  { name: 'Biomedical Engineering Society', slug: 'bmes-umd', category: 'Biomedical engineering', aliases: 'BMES' },
  { name: 'Bitcamp', slug: 'bitcamp', category: 'Hackathon', aliases: 'coding programming' },
  { name: 'DesignHub', slug: 'designhub', category: 'Design & development', aliases: 'Design Hub UX UI' },
  { name: 'Green Roots', slug: 'green-roots', category: 'Sustainable agriculture', aliases: 'hydroponics gardening' },
  { name: 'Hack4Impact', slug: 'hack4impact', category: 'Software for nonprofits', aliases: 'Hack for Impact coding',
    logo: 'https://undergrad.cs.umd.edu/sites/undergrad.cs.umd.edu/files/h4ilogoumd_0.png' },
  { name: 'Linguistics Club', slug: 'lingclub', category: 'Languages & linguistics' },
  { name: 'Math Club', slug: 'the-math-club', category: 'Mathematics' },
  { name: 'Mechatronics Club', slug: 'mechatronicsclub', category: 'Engineering & robotics' },
  { name: 'Robotics at Maryland', slug: 'ram', category: 'Robotics', aliases: 'RAM robotics @ Maryland' },
  { name: 'Society of Physics Students', slug: 'society-of-physics-students', category: 'Physics', aliases: 'SPS' },
  { name: 'Terrapin Rocket Team', slug: 'terrapin-rocket-team', category: 'Aerospace & rocketry', aliases: 'TRT' },
  { name: 'Terps Racing Formula IC', slug: 'terps_racing_ic', category: 'Motorsport engineering', aliases: 'Formula SAE' },
  { name: 'XR Club', slug: 'xr-club', category: 'Extended reality', aliases: 'AR VR augmented virtual reality' },
];

const normalize = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

export function findCampusClubs(query: string) {
  const term = normalize(query);
  if (!term) return [];
  const words = term.split(' ');
  return campusClubs.filter(({ name, category, aliases }) => {
    const searchable = normalize([name, category, aliases].join(' '));
    return words.every(word => searchable.includes(word));
  }).sort((a, b) => Number(normalize(b.name).startsWith(term)) - Number(normalize(a.name).startsWith(term))
    || a.name.localeCompare(b.name));
}
