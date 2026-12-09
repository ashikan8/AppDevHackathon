import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../lib/api';
import { campusClubs, findCampusClubs, terpLinkDirectory, type CampusClub } from './campusClubs';
import { initials } from './format';
import type { Organization } from './types';

function ClubLogo({ club }: { club: CampusClub }) {
  const [failed, setFailed] = useState(false);
  return club.logo && !failed
    ? <img className="ta-club-logo" src={club.logo} alt="" width={38} height={38} loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(true)} />
    : <span className="ta-avatar" aria-hidden="true">{initials(club.name)}</span>;
}

export default function OrganizationDirectory() {
  const [search, setSearch] = useState('');
  const [local, setLocal] = useState<{ query: string; orgs: Organization[]; failed: boolean }>();
  const query = search.trim();
  const campusResults = (query ? findCampusClubs(query) : campusClubs).slice(0, 8);
  const campusLinks = useRef<HTMLUListElement>(null);
  const localResults = local?.query === query ? local : undefined;

  useEffect(() => {
    const request = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const orgs = await api<Organization[]>('/organizations' + (query ? '?q=' + encodeURIComponent(query) : ''), { signal: request.signal });
        if (!request.signal.aborted) setLocal({ query, orgs, failed: false });
      } catch {
        if (!request.signal.aborted) setLocal({ query, orgs: [], failed: true });
      }
    }, 250);
    return () => {
      window.clearTimeout(timer);
      request.abort();
    };
  }, [query]);

  return <section className="ta-section ta-club-directory" aria-labelledby="ta-find-organizations">
    <h2 id="ta-find-organizations">Find organizations</h2>
    <label htmlFor="ta-org-search">Search by club name, abbreviation, or interest</label>
    <input id="ta-org-search" type="search" placeholder="Try App Dev Club, ACM, or robotics…" value={search}
      onChange={event => setSearch(event.target.value)} aria-controls="ta-campus-matches"
      onKeyDown={event => {
        if (event.key !== 'ArrowDown') return;
        const first = campusLinks.current?.querySelector('a');
        if (first) { event.preventDefault(); first.focus(); }
      }} />

    <div className="ta-directory-heading">
      <h3>UMD club directory</h3>
      <a href={terpLinkDirectory} target="_blank" rel="noreferrer">Browse all on TerpLink ↗</a>
    </div>
    <p className="ta-muted" role="status">{query
      ? `${campusResults.length} matching campus ${campusResults.length === 1 ? 'listing' : 'listings'} shown`
      : 'Explore a selection of UMD clubs. Open a TerpLink profile to see how to get involved.'}</p>
    <ul className="ta-list" id="ta-campus-matches" ref={campusLinks}>
      {campusResults.map(club => <li key={club.slug} className="ta-row">
        <a className="ta-campus-match" href={`https://terplink.umd.edu/organization/${club.slug}`} target="_blank" rel="noreferrer">
          <ClubLogo club={club} />
          <span className="ta-row-main"><strong>{club.name}</strong><small>{club.category} · TerpLink</small></span>
          <span aria-hidden="true">↗</span>
        </a>
      </li>)}
    </ul>

    <div className="ta-directory-heading"><h3>On TerpBites</h3></div>
    {!localResults ? <p className="ta-muted" role="status">Searching TerpBites groups…</p>
      : localResults.failed ? <p role="alert">TerpBites groups couldn’t load. You can still browse the campus directory.</p>
      : !localResults.orgs.length ? <p className="ta-muted">No matching TerpBites groups.</p>
      : <ul className="ta-list">{localResults.orgs.map(org => <li key={org.id} className="ta-row">
        <span className="ta-avatar" aria-hidden="true">{initials(org.name)}</span>
        <div className="ta-row-main"><Link to={'/organizations/' + org.id}>{org.name}</Link><small>{org.member_count} {org.member_count === 1 ? 'member' : 'members'} · {org.join_policy === 'open' ? 'Open to join' : 'Invite only'}</small></div>
        {org.my_role && <span className={'ta-pill ta-pill-' + org.my_role}>{org.my_role}</span>}
      </li>)}</ul>}
  </section>;
}
