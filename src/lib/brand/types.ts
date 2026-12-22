export type BrandValueStatus =
  | "approved"
  | "provisional"
  | "unavailable";

export type BrandDocumentEntry = {
  id: string;
  label: string;
  status: BrandValueStatus;
  content: string;
  note?: string;
};

export type BrandDocumentGroup = {
  id: string;
  title: string;
  summary?: string;
  source?: string;
  entries: readonly BrandDocumentEntry[];
};
