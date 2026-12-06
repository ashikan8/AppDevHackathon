import "./availability.css";

export default function DashboardAvailability() {
  const analytics = {
    total_posts: 3,
    estimated_servings_offered: 100,
    posts_marked_gone: 1
  };

  return (
    <section className="impact-dashboard"
      aria-label="Availability and analytics">

      <div className="impact-header">
        <span className="impact-eyebrow">
          TERPBITES / ORGANIZER TOOLS
        </span>
        <h2>How much did you SERVE?</h2>
        <span className="impact-demo">Demo data!!!</span>
      </div>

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

    </section>
  );
}