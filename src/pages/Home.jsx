import { Link } from "react-router-dom";
import PageMeta from "../components/PageMeta.jsx";
import teamLead from "../assets/images/team-lead.jpg";
import { whatsappLink } from "../lib/whatsapp.js";
import { trackTikTok } from "../lib/tiktok.js";
import { SITE, ABOUT, TRUST_STATS, WHY_US } from "../data/site.js";
import { STORIES } from "../data/stories.js";
import StoryCard from "../components/StoryCard.jsx";

export default function Home() {
  return (
    <>
      <PageMeta
        title="Learn, Grow and Build with SynergyTeam"
        description={SITE.metaDescription}
      />

      {/* HERO */}
      <section className="hero">
        <div className="wrap">
          <div className="hero-grid">
            <div>
              <div className="eyebrow">
                SynergyTeam · Skills, Mentorship & Business
              </div>
              <h1>
                Build your future{" "}
                <span className="accent">with SynergyTeam.</span>
              </h1>
              <p className="lede">
                Learn practical digital skills, explore freelancing and network marketing, and grow with a team that supports your development. Start by understanding how SynergyTeam works.
              </p>
              <div className="hero-ctas">
                <Link
                  to="/orientation"
                  className="btn btn-primary"
                  onClick={() => trackTikTok("ClickButton", { content_name: "Start orientation (hero)" })}
                >
                  Start Business Orientation →
                </Link>
                <a href="#about" className="btn btn-secondary">
                  See how it works
                </a>
              </div>
            </div>
            <div className="hero-photo">
              <img src={teamLead} alt="SynergyTeam lead" />
              <div className="hero-photo-tag">
                <span className="dot" />
                <div>
                  <strong>Team Lead, Synergy</strong>
                  <span>Freelance dev · Network marketing builder</span>
                </div>
              </div>
            </div>
          </div>

          <div className="trust-strip">
            {TRUST_STATS.map((stat) => (
              <div className="trust-item" key={stat.label}>
                <div className="num mono">{stat.num}</div>
                <div className="label">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ABOUT */}
      <section id="about">
        <div className="wrap">
          <div className="section-head center">
            <div className="eyebrow">{ABOUT.eyebrow}</div>
            <h2>{ABOUT.heading}</h2>
          </div>
          <div className="about-body">
            {ABOUT.body.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        </div>
      </section>

      <section className="home-funnel" id="start"><div className="wrap">
        <div className="section-head"><div className="eyebrow">Your next step</div><h2>Start with clarity, not guesswork.</h2><p>Understand our training, community and business opportunity before making a decision.</p></div>
        <div className="funnel-steps"><div className="funnel-step"><span>01 · DISCOVER</span><h3>Watch the orientation</h3><p>Understand our skills training, freelancing, mentorship and network marketing business.</p></div><div className="funnel-step"><span>02 · REFLECT</span><h3>Share your feedback</h3><p>Tell us what you learned, your goals and questions.</p></div><div className="funnel-step"><span>03 · CONNECT</span><h3>Speak with a mentor</h3><p>Discuss your next step, the training schedule and any costs before committing.</p></div></div>
        <Link className="btn btn-primary" to="/orientation">Start orientation →</Link>
      </div></section>
      <section><div className="wrap"><div className="section-head"><div className="eyebrow">Practical training</div><h2>Learn digital skills with hands-on support.</h2><p>Free practical introductory training in AI content and video creation and social media marketing around LAUTECH, Ogbomoso. Business membership is separate, with applicable costs explained before you commit. Outside Ogbomoso? Speak with a mentor about an orientation call.</p></div><div className="hero-ctas"><Link className="btn btn-primary" to="/orientation">Learn how to get started</Link><Link className="btn btn-secondary" to="/gallery">See our team in action</Link></div></div></section>
      {/* WHY US */}
      <section>
        <div className="wrap">
          <div className="section-head">
            <div className="eyebrow">Why people join and stay</div>
            <h2>This isn't a group chat with motivational quotes.</h2>
          </div>
          <div className="why-grid">
            {WHY_US.map((item) => (
              <div className="why-card" key={item.title}>
                <div className="icon">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                    <path
                      d="M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z"
                      stroke="#9A6A15"
                      strokeWidth="1.6"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
                <h4>{item.title}</h4>
                <p>{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* LEADER TEASER */}
      <section id="leader">
        <div className="wrap">
          <div className="leader">
            <div className="leader-photo">
              <img src={teamLead} alt="SynergyTeam lead" />
            </div>
            <div className="leader-copy">
              <div className="name-row">
                <h3>Meet your team lead</h3>
                <span className="leader-badge">Verified builder</span>
              </div>
              <p className="leader-role">
                Mobile app developer · Neolife team leader · SynergyTeam founder
              </p>
              <p className="bio">
                Five years building mobile apps for clients across Fiverr and
                Upwork, alongside running an active network marketing team.
                SynergyTeam exists because both paths were built and tested
                first-hand, not copied from a course.
              </p>
              <Link to="/leadership" className="engine-link">
                Read the full story →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section id="stories">
        <div className="wrap">
          <div className="section-head">
            <div className="eyebrow">From the team</div>
            <h2>What members are saying</h2>
          </div>
          {STORIES.length === 0 ? (
            <p className="placeholder-note">
              Stories are on their way, check back soon, or{" "}
              <Link to="/stories">see the stories page →</Link>
            </p>
          ) : (
            <>
              <div className="testimonials">
                {STORIES.slice(0, 3).map((s) => (
                  <StoryCard story={s} key={s.slug} />
                ))}
              </div>
              <p className="see-all-link">
                <Link to="/stories">See all stories →</Link>
              </p>
            </>
          )}
        </div>
      </section>

      {/* FINAL CTA */}
      <section id="join">
        <div className="wrap">
          <div className="final-cta">
            <h2>Ready to get started with SynergyTeam?</h2>
            <p>
              Tell us about your goals and we'll guide you through the next steps.
            </p>
            <div className="hero-ctas">
              <Link
                to="/orientation"
                className="btn btn-primary"
                onClick={() => trackTikTok("ClickButton", { content_name: "Watch the orientation (final CTA)" })}
              >
                Apply to join SynergyTeam
              </Link>
              <a
                href={whatsappLink()}
                target="_blank"
                rel="noreferrer"
                className="btn btn-secondary"
                onClick={() => trackTikTok("Contact")}
              >
                Chat with us on WhatsApp
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
