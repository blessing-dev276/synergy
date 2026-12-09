import { useState } from "react";
import { Link } from "react-router-dom";
import PageMeta from "../components/PageMeta.jsx";
import { SITE, STATUS_OPTIONS } from "../data/site.js";
import { whatsappLink } from "../lib/whatsapp.js";
import { submitToWeb3Forms } from "../lib/web3forms.js";
import { trackTikTok } from "../lib/tiktok.js";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Join() {
  const [form, setForm] = useState(() => ({
    name: "",
    phone: "",
    email: "",
    location: "",
    status: "",
    message: "",
    consent: false,
    botcheck: false, // honeypot, real users never see this field
  }));
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitNote, setSubmitNote] = useState("");


  function update(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  }

  function validate() {
    const next = {};
    if (form.name.trim().length < 2) next.name = "Enter your full name.";
    const digits = form.phone.replace(/\D/g, "");
    if (digits.length < 7)
      next.phone = "Enter a valid phone / WhatsApp number.";
    if (form.email && !EMAIL_RE.test(form.email))
      next.email = "That email doesn't look right.";
    if (!form.consent)
      next.consent = "Please confirm you understand before applying.";
    return next;
  }

  function buildMessage() {
    const lines = [
      "New SynergyTeam application:",
      `Name: ${form.name}`,
      `Phone: ${form.phone}`,
      form.email && `Email: ${form.email}`,
      form.location && `Location: ${form.location}`,

      form.status && `Current status: ${form.status}`,
      form.message && `Why they want to join: ${form.message}`,
    ].filter(Boolean);
    return lines.join("\n");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (submitting || form.botcheck) return;
    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    const message = buildMessage();
    window.open(whatsappLink(message), "_blank", "noopener,noreferrer");
    setSubmitting(true);
    let saved = false;
    let emailed = false;
    try {
      const res = await fetch("/api/prospects", {
        method: "POST", headers: {"Content-Type":"application/json"},
        body: JSON.stringify({...form, source:"application", statusOfApplicant:form.status})
      });
      const data = await res.json();
      saved = res.ok && data.saved === true;
    } catch { /* WhatsApp remains available. */ }
    try {
      if (SITE.web3formsAccessKey) {
        const result = await submitToWeb3Forms(form);
        emailed = result.sent;
      }
    } catch { /* Email is optional. */ }
    if (saved || emailed) {
      trackTikTok("Lead", {content_name:"SynergyTeam application"});
      trackTikTok("CompleteRegistration", {content_name:"SynergyTeam application"});
    }
    setSubmitNote(saved ? "Your application was securely saved for the team." + (emailed ? " An email notification was also accepted." : "") : emailed ? "Your application was accepted by our email submission service." : "Online delivery could not be confirmed. Please send your prepared WhatsApp message.");
    setSubmitting(false);
    setSubmitted(true);
  }

  if (submitted) {
    return (
      <>
        <PageMeta title="Application next steps" />
        <section className="page-hero">
          <div className="wrap">
            <div
              className="form-success"
              style={{ maxWidth: 620, margin: "0 auto" }}
            >
              <h3>
                Thanks, {form.name.split(" ")[0] || "there"}!
              </h3>
              <p>
                A WhatsApp chat should have opened with your details prefilled. Send that message to speak with our team about your next steps.
              </p>
              {submitNote && <p>{submitNote}</p>}
              <a
                href={whatsappLink(buildMessage())}
                target="_blank"
                rel="noreferrer"
                className="btn btn-primary"
                onClick={() => trackTikTok("Contact")}
              >
                Open WhatsApp chat
              </a>
            </div>
          </div>
        </section>
      </>
    );
  }

  return (
    <>
      <PageMeta
        title="Join The Team"
        description="Apply to join SynergyTeam and discuss your goals with our team."
      />

      <section className="page-hero">
        <div className="wrap">
          <div className="breadcrumb">
            <Link to="/">Home</Link> <span>/</span> <span>Join The Team</span>
          </div>
          <div className="eyebrow">Let's get you onboarded</div>
          <h1>Apply to join SynergyTeam.</h1>
          <p className="lede">New here? <Link to="/orientation">Watch the business orientation first.</Link></p>
        </div>
      </section>

      <section style={{ paddingTop: 24 }}>
        <div className="wrap">
          <div className="form-shell">
            <form className="form-card" onSubmit={handleSubmit} noValidate>
              <div className="form-row">
                <div className={`field ${errors.name ? "has-error" : ""}`}>
                  <label htmlFor="name">Full name</label>
                  <input
                    id="name"
                    type="text"
                    value={form.name}
                    onChange={(e) => update("name", e.target.value)}
                    aria-invalid={!!errors.name}
                    autoComplete="name"
                  />
                  {errors.name && (
                    <div className="field-error">{errors.name}</div>
                  )}
                </div>
                <div className={`field ${errors.phone ? "has-error" : ""}`}>
                  <label htmlFor="phone">Phone / WhatsApp number</label>
                  <input
                    id="phone"
                    type="tel"
                    value={form.phone}
                    onChange={(e) => update("phone", e.target.value)}
                    aria-invalid={!!errors.phone}
                    autoComplete="tel"
                    placeholder="e.g. 080..."
                  />
                  {errors.phone && (
                    <div className="field-error">{errors.phone}</div>
                  )}
                </div>
              </div>

              <div className={`field ${errors.email ? "has-error" : ""}`}>
                <label htmlFor="email">
                  Email <span className="hint">(optional)</span>
                </label>
                <input
                  id="email"
                  type="email"
                  value={form.email}
                  onChange={(e) => update("email", e.target.value)}
                  aria-invalid={!!errors.email}
                  autoComplete="email"
                />
                {errors.email && (
                  <div className="field-error">{errors.email}</div>
                )}
              </div>

              <div className="form-row">
                <div className="field">
                  <label htmlFor="location">
                    Location <span className="hint">(optional)</span>
                  </label>
                  <input
                    id="location"
                    type="text"
                    value={form.location}
                    onChange={(e) => update("location", e.target.value)}
                    autoComplete="address-level2"
                    placeholder="e.g. Lagos, Nigeria"
                  />
                </div>
                <div className="field">
                  <label htmlFor="status">
                    Current status <span className="hint">(optional)</span>
                  </label>
                  <select
                    id="status"
                    value={form.status}
                    onChange={(e) => update("status", e.target.value)}
                  >
                    <option value="">Select one…</option>
                    {STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="field">
                <label htmlFor="message">
                  Why do you want to join SynergyTeam?{" "}
                  <span className="hint">(optional)</span>
                </label>
                <textarea
                  id="message"
                  value={form.message}
                  onChange={(e) => update("message", e.target.value)}
                />
              </div>

              {/* Honeypot for spam bots, hidden from real users, never focusable. */}
              <div className="hp-field" aria-hidden="true">
                <label htmlFor="company">Company</label>
                <input
                  id="company"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={form.botcheck ? "spam" : ""}
                  onChange={(e) =>
                    update("botcheck", e.target.value.length > 0)
                  }
                />
              </div>

              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={form.consent}
                  onChange={(e) => update("consent", e.target.checked)}
                  aria-invalid={!!errors.consent}
                />
                <span>
                  I understand this involves genuine training and effort on my
                  part, freelancing income and network marketing income are not
                  passive or guaranteed. Read the{" "}
                  <Link to="/disclaimer">income disclaimer</Link>.
                </span>
              </label>
              {errors.consent && (
                <div
                  className="field-error"
                  style={{ marginTop: -12, marginBottom: 16 }}
                >
                  {errors.consent}
                </div>
              )}

              <button
                type="submit"
                className="btn btn-primary btn-block btn-lg"
                disabled={submitting}
              >
                {submitting ? "Sending…" : "Apply to join SynergyTeam →"}
              </button>
            </form>

            <div className="form-side">
              <div className="form-side-card whatsapp">
                <h4>Prefer WhatsApp? Skip the form.</h4>
                <p>
                  Submitting opens a prefilled WhatsApp chat for you
                  automatically. You can also start that chat directly.
                </p>
                <a
                  href={whatsappLink()}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-secondary btn-block"
                  style={{ marginTop: 14 }}
                  onClick={() => trackTikTok("Contact")}
                >
                  Chat on WhatsApp
                </a>
              </div>
              <div className="form-side-card">
                <h4>What happens after you apply</h4>
                <p>
                  1. We review your application.
                  <br />
                  2. You get a reply within 48 hours.
                  <br />
                  3. We discuss your goals and agree on your next steps.
                </p>
              </div>
              <div className="form-side-card">
                <h4>Your information</h4>
                <p>
                  Used only to contact you about joining SynergyTeam, never
                  sold. See our <Link to="/privacy">privacy note</Link> for
                  details.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
