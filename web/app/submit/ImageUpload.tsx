"use client";

import { useRef, useState } from "react";
import { checkImageFile, IMAGE_BUCKET, imagePath, MAX_ALT_LENGTH, type QuestionImage } from "@/lib/images/image";
import { createClient } from "@/lib/supabase/client";

/**
 * "Upload image" below the stem: one image per question, 1 MB max, JPEG / PNG / WebP.
 * Uploads straight to Supabase Storage (into the user's own folder), then shows a
 * preview and asks for a short description for screen readers.
 */
export function ImageUpload({
  value,
  onChange,
}: {
  value: QuestionImage | null | undefined;
  onChange: (image: QuestionImage | null) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  async function upload(file: File) {
    setError(null);
    const problem = checkImageFile(file);
    if (problem) {
      setError(problem);
      return;
    }
    setUploading(true);
    try {
      const supabase = createClient();
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error("Please log in again to upload an image.");
      const path = imagePath(auth.user.id, file.type);
      const { error: uploadError } = await supabase.storage
        .from(IMAGE_BUCKET)
        .upload(path, file, { contentType: file.type, upsert: false });
      if (uploadError) throw new Error("The image couldn't be uploaded. Check it's under 1 MB and try again.");
      const { data } = supabase.storage.from(IMAGE_BUCKET).getPublicUrl(path);
      onChange({ url: data.publicUrl, alt: value?.alt ?? "" });
    } catch (e) {
      setError(e instanceof Error ? e.message : "The image couldn't be uploaded.");
    } finally {
      setUploading(false);
      if (input.current) input.current.value = "";
    }
  }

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
              onChange={(e) => onChange({ ...value, alt: e.target.value })}
              placeholder="e.g. ECG showing ST elevation in leads II, III and aVF"
            />
          </label>
          <p className="row">
            <button type="button" className="button button-secondary" onClick={() => input.current?.click()}>
              Replace image
            </button>
            <button type="button" className="button button-secondary" onClick={() => onChange(null)}>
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
          <span className="muted small">Optional: one image, up to 1 MB (JPEG, PNG or WebP).</span>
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
