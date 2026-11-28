"use client";

import { useId, useRef, useState } from "react";
import { cleanImage } from "@/lib/images/clean";
import { IMAGE_LICENCES, MAX_CREDIT_LENGTH, MAX_IMAGE_NOTE_LENGTH, newImageInput, type ImageInput } from "@/lib/images/credit";
import { checkImageFile, IMAGE_BUCKET, imageObjectPath, imagePath, MAX_ALT_LENGTH } from "@/lib/images/image";
import { createClient } from "@/lib/supabase/client";

/**
 * "Upload image" below the stem (16.8), with its credit and licence (21.3).
 * The picture is cleaned in the browser first (hidden data such as GPS location
 * removed, shrunk to 1 MB), uploaded into the user's own folder, then the writer
 * describes it, says where it's from and confirms patient privacy.
 */
export function ImageUpload({
  value,
  onChange,
  savedUrl,
  ownWorkCredit,
}: {
  value: ImageInput | null | undefined;
  onChange: (image: ImageInput | null) => void;
  /** The image saved on the question when the form opened: never deleted from here. */
  savedUrl?: string;
  /** How an own-work image will be credited, e.g. "your username (jdoe)" or "Anonymous". */
  ownWorkCredit: string;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  // Files uploaded during this visit; one that's replaced or removed is deleted straight away.
  const uploadedHere = useRef(new Set<string>());
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  async function discardIfUploadedHere(url: string | undefined) {
    if (!url || url === savedUrl || !uploadedHere.current.has(url)) return;
    uploadedHere.current.delete(url);
    const path = imageObjectPath(url);
    if (path) await createClient().storage.from(IMAGE_BUCKET).remove([path]);
  }

  async function upload(file: File) {
    setError(null);
    const problem = checkImageFile(file);
    if (problem) {
      setError(problem);
      return;
    }
    setUploading(true);
    try {
      const clean = await cleanImage(file);
      const supabase = createClient();
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error("Please log in again to upload an image.");
      const path = imagePath(auth.user.id, clean.type);
      const { error: uploadError } = await supabase.storage
        .from(IMAGE_BUCKET)
        .upload(path, clean, { contentType: clean.type, upsert: false });
      if (uploadError) throw new Error("The image couldn't be uploaded. Please try again.");
      const { data } = supabase.storage.from(IMAGE_BUCKET).getPublicUrl(path);
      uploadedHere.current.add(data.publicUrl);
      const previous = value?.url;
      // A replacement keeps the description and credit typed so far; check they still fit.
      onChange(value ? { ...value, url: data.publicUrl } : newImageInput(data.publicUrl));
      await discardIfUploadedHere(previous);
    } catch (e) {
      setError(e instanceof Error ? e.message : "The image couldn't be uploaded.");
    } finally {
      setUploading(false);
      if (input.current) input.current.value = "";
    }
  }

  const set = <K extends keyof ImageInput>(key: K, v: ImageInput[K]) => value && onChange({ ...value, [key]: v });

  return (
    <div className="stack image-upload">
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="visually-hidden"
        id="question-image"
        // Opened by the visible Upload/Replace button, so it needs a name but no tab stop of its own.
        aria-label="Image file"
        tabIndex={-1}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void upload(file);
        }}
      />
      {value ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element -- user images from our own storage bucket */}
          <img
            src={value.url}
            alt={value.alt || "Uploaded image (add a description below)"}
            className="question-image"
          />
          <label className="field">
            <span>
              Describe the image <span className="muted small">(read aloud by screen readers)</span>
            </span>
            <input
              value={value.alt}
              maxLength={MAX_ALT_LENGTH}
              onChange={(e) => set("alt", e.target.value)}
              placeholder="e.g. ECG showing ST elevation in leads II, III and aVF"
            />
          </label>

          <fieldset className="image-credit stack">
            <legend>Where is this image from?</legend>
            <label className="row">
              <input
                type="radio"
                name={`${id}-source`}
                checked={value.source === "own-work"}
                onChange={() => set("source", "own-work")}
              />
              I made this image myself
            </label>
            <label className="row">
              <input
                type="radio"
                name={`${id}-source`}
                checked={value.source === "external"}
                onChange={() => set("source", "external")}
              />
              It&apos;s someone else&apos;s image
            </label>

            {value.source === "own-work" && (
              <label className="row confirm">
                <input
                  type="checkbox"
                  checked={value.ownWorkConfirmed}
                  onChange={(e) => set("ownWorkConfirmed", e.target.checked)}
                />
                <span>
                  This image is my own work. I keep the copyright and release it under CC BY-SA 4.0, like the
                  question, credited to {ownWorkCredit}.
                </span>
              </label>
            )}

            {value.source === "external" && (
              <div className="stack">
                <p className="muted small">
                  Only images anyone may reuse and change can go here, because questions are shared under CC BY-SA.
                  So images marked non-commercial (NC) or no-derivatives (ND), &ldquo;all rights reserved&rdquo; or
                  simply found through a search engine can&apos;t be used. Wikimedia Commons is a good place to look.
                </p>
                <label className="field">
                  <span>
                    Author <span className="muted small">(the creator&apos;s name, as the source gives it)</span>
                  </span>
                  <input
                    value={value.author}
                    maxLength={MAX_CREDIT_LENGTH}
                    onChange={(e) => set("author", e.target.value)}
                  />
                </label>
                <label className="field">
                  <span>
                    Source page{" "}
                    <span className="muted small">(https://, the image&apos;s own page, e.g. on Wikimedia Commons)</span>
                  </span>
                  <input type="url" value={value.sourceUrl} onChange={(e) => set("sourceUrl", e.target.value)} />
                </label>
                <label className="field">
                  <span>Licence</span>
                  <select value={value.licence} onChange={(e) => set("licence", e.target.value)}>
                    <option value="">Choose…</option>
                    {IMAGE_LICENCES.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  <span>
                    Title <span className="muted small">(optional)</span>
                  </span>
                  <input
                    value={value.title}
                    maxLength={MAX_IMAGE_NOTE_LENGTH}
                    onChange={(e) => set("title", e.target.value)}
                  />
                </label>
                <label className="field">
                  <span>
                    Changes I made <span className="muted small">(optional, e.g. cropped, arrows added)</span>
                  </span>
                  <input
                    value={value.changes}
                    maxLength={MAX_IMAGE_NOTE_LENGTH}
                    onChange={(e) => set("changes", e.target.value)}
                  />
                </label>
              </div>
            )}

            <label className="row confirm">
              <input
                type="checkbox"
                checked={value.privacyConfirmed}
                onChange={(e) => set("privacyConfirmed", e.target.checked)}
              />
              <span>
                Nothing in this image could identify a patient (face, name, hospital number, dates, distinctive
                tattoos), or the patient has given written consent for open publication.
              </span>
            </label>
          </fieldset>

          <p className="row">
            <button
              type="button"
              className="button button-secondary"
              onClick={() => input.current?.click()}
              disabled={uploading}
            >
              {uploading ? "Uploading…" : "Replace image"}
            </button>
            <button
              type="button"
              className="button button-secondary"
              onClick={() => {
                const previous = value.url;
                onChange(null);
                void discardIfUploadedHere(previous);
              }}
            >
              Remove image
            </button>
          </p>
        </>
      ) : (
        <p className="row">
          <button
            type="button"
            className="button button-secondary"
            onClick={() => input.current?.click()}
            disabled={uploading}
          >
            {uploading ? "Uploading…" : "Upload image"}
          </button>
          <span className="muted small">
            Optional: one JPEG, PNG or WebP image. Large photos are shrunk to 1 MB, and hidden data such as where a
            photo was taken is removed.
          </span>
        </p>
      )}
      {error && (
        <p role="alert" className="notice notice-error">
          <strong>Error: </strong>
          {error}
        </p>
      )}
    </div>
  );
}
