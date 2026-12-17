import { isDevelopmentAssetAccessEnabled } from "@/lib/content/asset-upload-policy";

/** Explicit opt-in for trusted local development only. Not a production security boundary. */
export function isStudentHtmlDevelopmentEnabled(env: Readonly<Record<string, string | undefined>> = process.env): boolean {
  return isDevelopmentAssetAccessEnabled(env) && env.CONTENT_STUDENT_HTML_DEV === "true";
}
