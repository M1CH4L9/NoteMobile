export type Note = {
  id: string;
  title: string;
  content: string;
  created_at: number;
  updated_at: number;
  is_pinned: number;
};

export type NoteInput = {
  title?: string;
  content?: string;
  is_pinned?: number;
};
