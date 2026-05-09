export type UserRole = "manager" | "team";

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  created_at: string;
  created_by: string | null;
}

export interface Call {
  id: string;
  uploaded_by: string;
  order_id: string;
  file_url: string;
  file_name: string;
  score: number | null;
  manager_notes: string | null;
  status: "pending" | "reviewed";
  created_at: string;
  reviewed_at: string | null;
  profiles?: Profile;
}
