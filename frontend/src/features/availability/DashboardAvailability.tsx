import { useState, useEffect } from 'react';
import { useAuth } from '../accounts/auth';
import { getAnalytics, getOrganizationPosts } from './api';
import type { Analytics } from './api';
import type { FoodPost } from '../posts/types';
import OrganizerAvailability from './OrganizerAvailability';
import './availability.css';

export default function DashboardAvailability() {
  const { user, officerOrgs, loading } = useAuth();

  const [selectedOrg, setSelectedOrg] = useState('');

  const organization =
    officerOrgs.find(
      (org) => org.organization_id === selectedOrg
    ) ?? officerOrgs[0];

  if (loading) {
    return <p>Checking your account...</p>;
  }

  if (!user || !organization) {
    return <p>Create or join an organization as an officer to view analytics.</p>;
  }

  return (
    <section className="impact-dashboard">
      <div className="impact-header">
        <span className="impact-eyebrow">
          TERPBITES / ORGANIZER TOOLS
        </span>

        <h2>How much did you SERVE?</h2>

        <select
          aria-label="Select organization"
          value={organization.organization_id}
          onChange={(event) => setSelectedOrg(event.target.value)}
        >
          {officerOrgs.map((org) => (
            <option
              key={org.organization_id}
              value={org.organization_id}
            >
              {org.organization_name}
            </option>
          ))}
        </select>
      </div>

      <OrganizationImpact
        key={`${user.id}:${organization.organization_id}`}
        organizationId={organization.organization_id}
      />
    </section>
  );
}

function OrganizationImpact({
  organizationId,
}: {
  organizationId: string;
}) {
  const [analytics, setAnalytics] =
    useState<Analytics | null>(null);

  const [posts, setPosts] = useState<FoodPost[]>([]);
  const [analyticsError, setAnalyticsError] = useState('');
  const [postsError, setPostsError] = useState('');
  const [postsLoading, setPostsLoading] = useState(true);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let cancelled = false;

    setAnalyticsError('');

    getAnalytics(organizationId)
      .then((data) => {
        if (!cancelled) setAnalytics(data);
      })
      .catch((error) => {
        if (!cancelled) {
          setAnalytics(null);
          setAnalyticsError(error.message);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [organizationId, revision]);

  useEffect(() => {
    let cancelled = false;

    getOrganizationPosts(organizationId)
      .then((data) => {
        if (!cancelled) setPosts(data);
      })
      .catch((error) => {
        if (!cancelled) setPostsError(error.message);
      })
      .finally(() => {
        if (!cancelled) setPostsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [organizationId]);

  return (
    <>
      {analyticsError ? (
        <p role="alert">{analyticsError}</p>
      ) : analytics ? (
        <div className="impact-grid">
          <div className="impact-card">
            <span className="impact-icon red">📋</span>
            <h3>Food posts</h3>
            <strong>{analytics.total_posts}</strong>
            <p>Total posts created</p>
          </div>

          <div className="impact-card">
            <span className="impact-icon gold">🍴</span>
            <h3>Estimated servings</h3>
            <strong>{analytics.estimated_servings_offered}</strong>
            <p>Food offered to students</p>
          </div>

          <div className="impact-card">
            <span className="impact-icon green">✓</span>
            <h3>Posts marked gone</h3>
            <strong>{analytics.posts_marked_gone}</strong>
            <p>No longer available</p>
          </div>
        </div>
      ) : (
        <p>Loading organization analytics...</p>
      )}

      <div className="manage-food">
        <h3>Manage your food drops</h3>

        {postsLoading ? (
          <p>Loading food posts...</p>
        ) : postsError ? (
          <p role="alert">
            Could not load organization posts: {postsError}
          </p>
        ) : posts.length === 0 ? (
          <p>No food posts yet.</p>
        ) : (
          posts.map((post) => (
            <div key={post.id}>
              <h4>{post.title}</h4>

              {Date.parse(post.expires_at) <= Date.now() ? (
                <p>Expired</p>
              ) : (
                <OrganizerAvailability
                  postId={post.id}
                  availability={post.availability}
                  onUpdated={(status) => {
                    setPosts((current) =>
                      current.map((item) =>
                        item.id === post.id
                          ? { ...item, availability: status }
                          : item
                      )
                    );

                    setRevision((value) => value + 1);
                  }}
                />
              )}
            </div>
          ))
        )}
      </div>

      <small>
        Servings are estimates, not verified consumption.
      </small>
    </>
  );
}