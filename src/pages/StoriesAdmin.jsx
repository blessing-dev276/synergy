import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import PageMeta from "../components/PageMeta.jsx";
import AdminLogin from "../components/AdminLogin.jsx";
import { STORIES } from "../data/stories.js";
import { compressImage } from "../lib/compressImage.js";
import {
  useAdminSession,
  adminLogout,
  getIdentityToken,
} from "../lib/useAdminSession.js";

function slugify(text) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export default function StoriesAdmin() {
  const { user, ready } = useAdminSession();

  return (
    <>
      <PageMeta
        title="Stories Admin"
        description="Manage SynergyTeam success stories."
      />
      <section className="page-hero">
        <div className="wrap">
          <div className="breadcrumb">
            <Link to="/">Home</Link> <span>/</span> <span>Stories Admin</span>
          </div>
          <div className="eyebrow">Team only</div>
          <h1>Stories Admin</h1>
          <p className="lede">
            Add a member's story with their picture and results, or remove an
            old one.
          </p>
        </div>
      </section>

      <section>
        <div className="wrap">
          {!ready ? (
            <p className="mono">Loading…</p>
          ) : !user ? (
            <AdminLogin />
          ) : (
            <AdminPanel user={user} />
          )}
        </div>
      </section>
    </>
  );
}

export function StoriesManagement(){return <><div className="workspace-heading"><div><div className="workspace-kicker">WEBSITE MANAGEMENT</div><h1>Success stories</h1><p>Publish, edit, reorder and manage member stories.</p></div><a className="workspace-button secondary" href="/stories" target="_blank" rel="noreferrer">View public stories ↗</a></div><div className="workspace-panel"><AdminPanel user={{email:"Administrator"}} /></div></>;}

function AdminPanel({ user }) {
  const [stories, setStories] = useState(STORIES);
  const [deletingSlug, setDeletingSlug] = useState(null);
  const [editingSlug, setEditingSlug] = useState(null);
  const [reorderingSlug, setReorderingSlug] = useState(null);
  const [error, setError] = useState("");

  async function moveStory(index, direction) {
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= stories.length) return;

    const prevStories = stories;
    const next = [...stories];
    [next[index], next[nextIndex]] = [next[nextIndex], next[index]];
    setStories(next);
    setReorderingSlug(next[index].slug);
    setError("");

    try {
      const token = await getIdentityToken();
      const res = await fetch("/api/legacy?op=stories-reorder", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          stories: next.map(({ slug, name, status, story, picture, results }) => ({
            slug,
            name,
            status,
            story,
            picture,
            results,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Reorder failed");
    } catch (err) {
      setStories(prevStories);
      setError(err.message);
    } finally {
      setReorderingSlug(null);
    }
  }

  async function handleDelete(slug) {
    if (!window.confirm("Delete this story? This can't be undone.")) return;
    setDeletingSlug(slug);
    setError("");
    try {
      const token = await getIdentityToken();
      const res = await fetch("/api/legacy?op=stories-delete", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ slug }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Delete failed");
      setStories((prev) => prev.filter((s) => s.slug !== slug));
    } catch (err) {
      setError(err.message);
    } finally {
      setDeletingSlug(null);
    }
  }

  return (
    <div className="admin-panel">
      <div className="admin-header">
        <span>Logged in as {user.email}</span>
        <button
          className="admin-logout"
          onClick={() => adminLogout()}
        >
          Log out
        </button>
      </div>

      {error && <div className="admin-error">{error}</div>}

      <NewStoryForm
        onPublished={(story) => setStories((prev) => [story, ...prev])}
      />

      <h2 className="admin-section-title">Existing stories</h2>
      {stories.length > 1 && (
        <p className="admin-note" style={{ marginTop: -8, marginBottom: 14 }}>
          Use the arrows to set the order stories appear in on the site.
        </p>
      )}
      {stories.length === 0 ? (
        <p className="mono">No stories yet.</p>
      ) : (
        <div className="admin-event-list">
          {stories.map((s, i) =>
            editingSlug === s.slug ? (
              <EditStoryForm
                key={s.slug}
                story={s}
                onSaved={(updated) => {
                  setStories((prev) =>
                    prev.map((x) => (x.slug === s.slug ? updated : x)),
                  );
                  setEditingSlug(null);
                }}
                onCancel={() => setEditingSlug(null)}
              />
            ) : (
              <div className="admin-event-card" key={s.slug}>
                {s.picture ? (
                  <img src={s.picture} alt="" />
                ) : (
                  <span className="admin-avatar-placeholder" />
                )}
                <div className="admin-event-card-body">
                  <h4>{s.name}</h4>
                  <span className="mono">
                    {s.status || "No status set"}
                    {s.results?.length > 0 &&
                      ` · ${s.results.length} result${s.results.length === 1 ? "" : "s"}`}
                  </span>
                </div>
                <div className="admin-card-actions">
                  <button
                    type="button"
                    className="admin-reorder-btn"
                    aria-label="Move up"
                    disabled={i === 0 || reorderingSlug !== null}
                    onClick={() => moveStory(i, -1)}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className="admin-reorder-btn"
                    aria-label="Move down"
                    disabled={i === stories.length - 1 || reorderingSlug !== null}
                    onClick={() => moveStory(i, 1)}
                  >
                    ↓
                  </button>
                  <button
                    className="admin-edit-btn"
                    onClick={() => setEditingSlug(s.slug)}
                  >
                    Edit
                  </button>
                  <button
                    className="admin-delete-btn"
                    disabled={deletingSlug === s.slug}
                    onClick={() => handleDelete(s.slug)}
                  >
                    {deletingSlug === s.slug ? "Deleting…" : "Delete"}
                  </button>
                </div>
              </div>
            ),
          )}
        </div>
      )}
      <p className="admin-note">
        Changes here trigger a new deploy, give it a minute or two, then refresh
        the live <Link to="/stories">stories page</Link> to see it.
      </p>
    </div>
  );
}

function ImagePicker({ label, hint, photo, onChange, onRemove, disabled }) {
  const inputRef = useRef(null);

  return (
    <div className="admin-field">
      <span>{label}</span>
      {photo ? (
        <div className="admin-photo-thumb single">
          <img src={photo.previewUrl} alt={label} />
          <button
            type="button"
            onClick={onRemove}
            aria-label={`Remove ${label}`}
          >
            ×
          </button>
        </div>
      ) : (
        <div className="admin-dropzone compact">
          <input
            type="file"
            accept="image/*"
            ref={inputRef}
            onChange={(e) => e.target.files[0] && onChange(e.target.files[0])}
            hidden
            disabled={disabled}
          />
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => inputRef.current.click()}
            disabled={disabled}
          >
            Choose image
          </button>
          {hint && <p>{hint}</p>}
        </div>
      )}
    </div>
  );
}

function ResultsPicker({
  results,
  onAdd,
  onRemove,
  onCaptionChange,
  disabled,
}) {
  const inputRef = useRef(null);

  return (
    <div className="admin-field">
      <span>Result images (optional)</span>
      <div className="admin-dropzone compact">
        <input
          type="file"
          accept="image/*"
          multiple
          ref={inputRef}
          onChange={(e) => e.target.files.length > 0 && onAdd(e.target.files)}
          hidden
          disabled={disabled}
        />
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => inputRef.current.click()}
          disabled={disabled}
        >
          Choose images
        </button>
        <p>
          Add one photo per result, e.g. separate shots of an iPhone and a bike
          someone won, each with its own caption below.
        </p>
      </div>

      {results.length > 0 && (
        <div className="admin-results-grid">
          {results.map((r) => (
            <div className="admin-result-item" key={r.id}>
              <div className="admin-photo-thumb single">
                <img src={r.previewUrl} alt="" />
                <button
                  type="button"
                  onClick={() => onRemove(r.id)}
                  aria-label="Remove result image"
                >
                  ×
                </button>
              </div>
              <input
                type="text"
                value={r.caption}
                onChange={(e) => onCaptionChange(r.id, e.target.value)}
                placeholder="What is this? e.g. iPhone 17 Pro Max"
                disabled={disabled}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function NewStoryForm({ onPublished }) {
  const [name, setName] = useState("");
  const [status, setStatus] = useState("");
  const [story, setStory] = useState("");
  const [picture, setPicture] = useState(null); // { base64, previewUrl }
  const [results, setResults] = useState([]); // [{ id, base64, previewUrl, caption }]
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState("");

  async function handleImageSelect(file, setter) {
    try {
      const { base64, previewUrl } = await compressImage(file);
      setter({ base64, previewUrl });
    } catch {
      setError("Couldn't read that image, try a different file.");
    }
  }

  async function handleResultsAdd(fileList) {
    const files = Array.from(fileList).filter((f) =>
      f.type.startsWith("image/"),
    );
    try {
      const added = await Promise.all(
        files.map(async (file) => {
          const { base64, previewUrl } = await compressImage(file);
          return {
            id: `${Date.now()}-${Math.random()}`,
            base64,
            previewUrl,
            caption: "",
          };
        }),
      );
      setResults((prev) => [...prev, ...added]);
    } catch {
      setError("Couldn't read one of those images, try different files.");
    }
  }

  function removeResult(id) {
    setResults((prev) => prev.filter((r) => r.id !== id));
  }

  function setResultCaption(id, caption) {
    setResults((prev) =>
      prev.map((r) => (r.id === id ? { ...r, caption } : r)),
    );
  }

  async function handlePublish(e) {
    e.preventDefault();
    if (!name.trim() || !story.trim()) {
      setError("Add at least a name and a story.");
      return;
    }
    setPublishing(true);
    setError("");

    const slug = `${Date.now()}-${slugify(name)}`;

    try {
      const token = await getIdentityToken();
      const res = await fetch("/api/legacy?op=stories-publish", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          slug,
          name: name.trim(),
          status: status.trim(),
          story: story.trim(),
          picture: picture?.base64 || null,
          results: results.map((r) => ({
            image: r.base64,
            caption: r.caption.trim(),
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Publish failed");

      onPublished({
        slug,
        name: name.trim(),
        status: status.trim(),
        story: story.trim(),
        picture: data.picture,
        results: data.results,
      });
      setName("");
      setStatus("");
      setStory("");
      setPicture(null);
      setResults([]);
    } catch (err) {
      setError(err.message);
    } finally {
      setPublishing(false);
    }
  }

  return (
    <form className="admin-form" onSubmit={handlePublish}>
      <h2 className="admin-section-title">New story</h2>

      <label className="admin-field">
        <span>Team member name</span>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Jane Doe"
          disabled={publishing}
        />
      </label>

      <label className="admin-field">
        <span>Status</span>
        <input
          type="text"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          placeholder="Freelance track, landed first client"
          disabled={publishing}
        />
      </label>

      <label className="admin-field">
        <span>Story</span>
        <textarea
          value={story}
          onChange={(e) => setStory(e.target.value)}
          rows={4}
          placeholder="What happened, in their words…"
          disabled={publishing}
        />
      </label>

      <ImagePicker
        label="Profile picture (optional)"
        photo={picture}
        onChange={(file) => handleImageSelect(file, setPicture)}
        onRemove={() => setPicture(null)}
        disabled={publishing}
      />
      <ResultsPicker
        results={results}
        onAdd={handleResultsAdd}
        onRemove={removeResult}
        onCaptionChange={setResultCaption}
        disabled={publishing}
      />

      {error && <div className="admin-error">{error}</div>}

      <button className="btn btn-primary" type="submit" disabled={publishing}>
        {publishing ? "Publishing…" : "Publish story"}
      </button>
    </form>
  );
}

// Reuses ImagePicker/ResultsPicker as-is: an existing picture/result is just
// represented with its live URL as previewUrl, so the pickers can't tell it
// apart from a freshly chosen file, only this form needs to know the
// difference (to decide what to send to stories-update.js on save).
function EditStoryForm({ story, onSaved, onCancel }) {
  const [name, setName] = useState(story.name || "");
  const [status, setStatus] = useState(story.status || "");
  const [storyText, setStoryText] = useState(story.story || "");
  const [picture, setPicture] = useState(
    story.picture ? { existing: true, previewUrl: story.picture } : null,
  );
  const [pictureRemoved, setPictureRemoved] = useState(false);
  const [results, setResults] = useState(
    (story.results || []).map((r) => ({
      id: r.image,
      previewUrl: r.image,
      caption: r.caption || "",
      existingImage: r.image,
    })),
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleImageSelect(file) {
    try {
      const { base64, previewUrl } = await compressImage(file);
      setPicture({ base64, previewUrl });
      setPictureRemoved(false);
    } catch {
      setError("Couldn't read that image, try a different file.");
    }
  }

  function handleRemovePicture() {
    setPicture(null);
    setPictureRemoved(true);
  }

  async function handleResultsAdd(fileList) {
    const files = Array.from(fileList).filter((f) =>
      f.type.startsWith("image/"),
    );
    try {
      const added = await Promise.all(
        files.map(async (file) => {
          const { base64, previewUrl } = await compressImage(file);
          return {
            id: `${Date.now()}-${Math.random()}`,
            base64,
            previewUrl,
            caption: "",
          };
        }),
      );
      setResults((prev) => [...prev, ...added]);
    } catch {
      setError("Couldn't read one of those images, try different files.");
    }
  }

  function removeResult(id) {
    setResults((prev) => prev.filter((r) => r.id !== id));
  }

  function setResultCaption(id, caption) {
    setResults((prev) =>
      prev.map((r) => (r.id === id ? { ...r, caption } : r)),
    );
  }

  async function handleSave(e) {
    e.preventDefault();
    if (!name.trim() || !storyText.trim()) {
      setError("Add at least a name and a story.");
      return;
    }
    setSaving(true);
    setError("");

    const removedResultImages = (story.results || [])
      .map((r) => r.image)
      .filter((img) => !results.some((r) => r.existingImage === img));
    const keepResults = results
      .filter((r) => r.existingImage)
      .map((r) => ({ image: r.existingImage, caption: r.caption.trim() }));
    const newResults = results
      .filter((r) => !r.existingImage)
      .map((r) => ({ image: r.base64, caption: r.caption.trim() }));

    try {
      const token = await getIdentityToken();
      const res = await fetch("/api/legacy?op=stories-update", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          slug: story.slug,
          name: name.trim(),
          status: status.trim(),
          story: storyText.trim(),
          picture: picture && !picture.existing ? picture.base64 : undefined,
          removePicture: pictureRemoved,
          keepResults,
          newResults,
          removedResultImages,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Update failed");

      onSaved({
        ...story,
        name: name.trim(),
        status: status.trim(),
        story: storyText.trim(),
        picture: data.picture,
        results: data.results,
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="admin-form" onSubmit={handleSave}>
      <h2 className="admin-section-title">Edit story</h2>

      <label className="admin-field">
        <span>Team member name</span>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          disabled={saving}
        />
      </label>

      <label className="admin-field">
        <span>Status</span>
        <input
          type="text"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          disabled={saving}
        />
      </label>

      <label className="admin-field">
        <span>Story</span>
        <textarea
          value={storyText}
          onChange={(e) => setStoryText(e.target.value)}
          rows={4}
          disabled={saving}
        />
      </label>

      <ImagePicker
        label="Profile picture (optional)"
        photo={picture}
        onChange={handleImageSelect}
        onRemove={handleRemovePicture}
        disabled={saving}
      />
      <ResultsPicker
        results={results}
        onAdd={handleResultsAdd}
        onRemove={removeResult}
        onCaptionChange={setResultCaption}
        disabled={saving}
      />

      {error && <div className="admin-error">{error}</div>}

      <div className="admin-card-actions">
        <button className="btn btn-primary" type="submit" disabled={saving}>
          {saving ? "Saving…" : "Save changes"}
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={onCancel}
          disabled={saving}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
