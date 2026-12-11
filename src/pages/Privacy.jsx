import { Link } from "react-router-dom";
import PageMeta from "../components/PageMeta.jsx";
import { SITE } from "../data/site.js";

export default function Privacy() {
  return (
    <>
      <PageMeta
        title="Privacy"
        description="How SynergyTeam handles the information you share when you apply to join."
      />

      <section className="page-hero">
        <div className="wrap">
          <div className="breadcrumb">
            <Link to="/">Home</Link> <span>/</span> <span>Privacy</span>
          </div>
          <div className="eyebrow">In plain language</div>
          <h1>Privacy</h1>
        </div>
      </section>

      <section style={{ paddingTop: 8 }}>
        <div className="wrap">
          <div className="prose">
            <span className="updated">Last updated: 2026</span>

            <h2>What we collect</h2>
            <p>
              When you apply through the <Link to="/join">Join</Link> page or submit <Link to="/orientation">orientation feedback</Link>, we
              collect the information you type in: your name, phone/WhatsApp
              number, email (if you provide one), your interests, goals, orientation feedback (including voice recordings you choose to submit) and anything else you choose to share.
            </p>

            <h2>How it's used</h2>
            <p>
              Your answers and contact details may be delivered through Web3Forms email delivery and WhatsApp. WhatsApp messages are sent only when you choose to send them. Voice notes are stored separately in private Vercel storage and are not attached to email or WhatsApp notifications. We store prospect responses in private Vercel storage for authorized team administrators to follow up, respond to questions and support onboarding. We do not sell, rent, or share your
              information with third parties for marketing purposes.
            </p>

            <h2>Cookies &amp; tracking</h2>
            <p>
              This site uses the TikTok advertising pixel for visitor and conversion measurement. Our orientation video uses Mux for video delivery and playback performance measurement. We record whether playback reached the end or viewing was self-reported when you submit feedback. We do not pass your contact details to the video player. Your browser settings can limit cookies and tracking.
            </p>

            <h2>Your choices</h2>
            <p>
              You can ask us to delete any information you've shared at any time
              , just message us on WhatsApp or email{" "}
              <a href={`mailto:${SITE.email}`}>{SITE.email}</a> and we'll action
              it.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
