import { useState } from 'react';
import { Link } from 'react-router-dom';
import PostAvailability from '../availability/PostAvailability';
import { timeLabel } from './demoStore';
import { Icon } from './FeedIcons';
import type { FoodPost } from './types';
import pizzaPhoto from './images/demo-pizza.webp';
import bakeryPhoto from './images/demo-bakery.webp';
import './posts.css';

const demoPhotos = {
  'demo-1': { src: pizzaPhoto, alt: 'Illustrative photo of a pizza in a takeout box' },
  'demo-2': { src: bakeryPhoto, alt: 'Illustrative photo of an assortment of bagels and pastries' },
};

export default function FoodCard({ post, now = Date.now(), demo = false, saved, onSave }: {
  post: FoodPost;
  now?: number;
  demo?: boolean;
  saved?: boolean;
  onSave?: () => void;
}) {
  const upcoming = Date.parse(post.starts_at) > now;
  const ended = Date.parse(post.expires_at) <= now;
  const longCopy = post.description.length > 180;
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const location = post.building + (post.room ? ` · ${post.room}` : '');
  const initials = post.organization_name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
  const status = ended || post.availability === 'gone' ? 'ended' : upcoming ? 'upcoming' : post.availability;
  const photo = demo && (post.id === 'demo-1' || post.id === 'demo-2') && demoPhotos[post.id];

  async function copyLocation() {
    try {
      await navigator.clipboard.writeText(location);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  return (
    <article className="tb-card tb-drop">
      <div className="tb-drop-content">
        <div className="tb-card-top">
          <div className="tb-avatar" aria-hidden="true">{initials}</div>
          <div className="tb-author">
            <strong>{post.organization_name}</strong>
            <small>{post.post_type === 'event' ? 'Campus event' : 'Leftover food'} · {post.food_type}</small>
          </div>
                 <span className={'tb-status tb-status-' + status}>
            <span className="tb-dot" />
            {status === 'ended'
              ? 'Ended'
              : status === 'upcoming'
                ? 'Upcoming'
                : status === 'low'
                  ? 'Running low'
                  : 'Available'}
          </span>
        </div>

        <h3>{post.title}</h3>

        <p className="tb-description">
          {longCopy && !open
            ? `${post.description.slice(0, 180).trim()}…`
            : post.description}
        </p>

        {longCopy && (
          <button
            type="button"
            className="tb-text-button"
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? 'Show less' : 'Show more'}
          </button>
        )}

        <PostAvailability post={post} demo={demo} />
      </div>
      {photo && !imageFailed && <img className="tb-drop-photo" src={photo.src} alt={photo.alt} loading="lazy" onError={() => setImageFailed(true)} />}
      <div className="tb-drop-meta">
        <span><Icon name="MapPin" size={15} /> {location}</span>
        <span><Icon name="Users" size={15} /> {post.estimated_servings == null ? 'Servings not specified' : `~${post.estimated_servings} servings`}</span>
        {post.dietary_tags.length > 0 && <span><Icon name="Leaf" size={15} /> {post.dietary_tags.join(' · ')}</span>}
        <span className="tb-drop-time"><Icon name="Clock3" size={15} /> {timeLabel(post, now)}</span>
        {onSave && <button className="tb-bookmark" type="button" aria-pressed={saved} aria-label={saved ? 'Remove bookmark' : 'Bookmark food drop'} onClick={onSave}><Icon name="Bookmark" size={18} /></button>}
      </div>
      {post.allergen_info && <p className="tb-allergens">Organizer notes: {post.allergen_info}</p>}
      <div className="tb-card-actions">
        <button type="button" className="tb-action" onClick={() => void copyLocation()}>{copied ? 'Location copied' : 'Copy location'}</button>
        <Link className="tb-action" to="/map">Open campus map</Link>
      </div>
    </article>
  );
}
