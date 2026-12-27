"use client";
import { useState } from "react";
import { savePhoto } from "./photo-actions";

export function PhotoForm({ image, initials }: { image: string | null; initials: string }) {
  const [preview, setPreview] = useState(image);
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  async function save(value: string | null) {
    setPending(true);
    try {
      const result = await savePhoto(value);
      if (result.success) setPreview(value);
      setMessage(result.message);
    } catch { setMessage("Unable to update photo."); }
    finally { setPending(false); }
  }
  async function upload(file?: File) {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5000000) {
      setMessage("Choose a JPEG, PNG or WebP image under 5 MB."); return;
    }
    try {
      const bitmap = await createImageBitmap(file);
      const canvas = document.createElement("canvas");
      const scale = Math.min(1, 256 / Math.max(bitmap.width, bitmap.height));
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const ctx = canvas.getContext("2d");
      if (!ctx) throw Error();
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close();
      await save(canvas.toDataURL("image/jpeg", 0.8));
    } catch { setMessage("Unable to read this image."); }
  }
  return <div className="flex shrink-0 flex-col items-start gap-2">
    {preview ? <img src={preview} alt="Profile photo" className="size-16 rounded-full object-cover" /> :
      <span className="grid size-16 place-items-center rounded-full bg-[#ded7f6] text-xl font-bold text-[#5141a5]">{initials}</span>}
    <label className="cursor-pointer text-xs font-semibold text-brand-violet">
      {preview ? "Replace photo" : "Add photo"}
      <input type="file" accept="image/jpeg,image/png,image/webp" disabled={pending} className="sr-only" onChange={e => { void upload(e.target.files?.[0]); e.target.value = ""; }} />
    </label>
    {preview && <button type="button" disabled={pending} onClick={() => void save(null)} className="text-xs underline">Remove photo</button>}
    {message && <p role="status" className="text-xs">{message}</p>}
  </div>;
}
