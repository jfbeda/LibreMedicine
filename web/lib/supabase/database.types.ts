/**
 * Database types for supabase-js, in the format `supabase gen types typescript` produces.
 *
 * Written by hand to match supabase/migrations/0001 to 0010, because generating needs
 * the owner's Supabase credentials. Once you have them, replace this file with the real
 * output: `npm run db:types` (see docs/SETUP-local-database.md). Keep it in step with
 * every new migration until then.
 */

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

type UserRole = "user" | "contributor" | "reviewer" | "admin";
type SubmissionStatus = "pending" | "changes_requested" | "accepted" | "rejected";
type ReportReason = "answer_wrong" | "explanation_wrong" | "unclear" | "reference_problem" | "other";
type ReportStatus = "open" | "resolved" | "dismissed";

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          display_name: string | null;
          role: UserRole;
          created_at: string;
          updated_at: string;
          suspended_at: string | null;
          /** 0030: show the "write a question" note (39.3). */
          write_prompts: boolean;
          /** 0037: the exam the Practise page starts on (42.3); null = the UKMLA. */
          default_exam: string | null;
        };
        Insert: {
          id: string;
          display_name?: string | null;
          role?: UserRole;
          created_at?: string;
          updated_at?: string;
          suspended_at?: string | null;
          write_prompts?: boolean;
          default_exam?: string | null;
        };
        Update: {
          id?: string;
          display_name?: string | null;
          role?: UserRole;
          created_at?: string;
          updated_at?: string;
          suspended_at?: string | null;
          write_prompts?: boolean;
          default_exam?: string | null;
        };
        Relationships: [];
      };
      attempts: {
        Row: {
          id: number;
          user_id: string;
          question_id: string;
          chosen: string;
          correct: boolean;
          created_at: string;
          chosen_text: string | null;
        };
        Insert: {
          id?: never;
          user_id?: string;
          question_id: string;
          chosen: string;
          correct: boolean;
          created_at?: string;
          chosen_text?: string | null;
        };
        Update: {
          id?: never;
          user_id?: string;
          question_id?: string;
          chosen?: string;
          correct?: boolean;
          created_at?: string;
          chosen_text?: string | null;
        };
        Relationships: [];
      };
      /** 0036: unfinished questions, private to their writer (RLS). `content` is the editor's form. */
      question_drafts: {
        Row: {
          id: string;
          user_id: string;
          content: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          content: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          content?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      ratings: {
        Row: {
          user_id: string;
          question_id: string;
          stars: number;
          unclear: boolean;
          unhelpful_explanation: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          user_id?: string;
          question_id: string;
          stars: number;
          unclear?: boolean;
          unhelpful_explanation?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          user_id?: string;
          question_id?: string;
          stars?: number;
          unclear?: boolean;
          unhelpful_explanation?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      difficulty_votes: {
        Row: { user_id: string; question_id: string; level: number; created_at: string };
        Insert: { user_id?: string; question_id: string; level: number; created_at?: string };
        Update: { user_id?: string; question_id?: string; level?: number; created_at?: string };
        Relationships: [];
      };
      submissions: {
        Row: {
          id: string;
          author_id: string;
          question_id: string;
          content: Json;
          status: SubmissionStatus;
          reviewer_comment: string | null;
          reviewed_by: string | null;
          pull_request_url: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          author_id?: string;
          question_id: string;
          content: Json;
          status?: SubmissionStatus;
          reviewer_comment?: string | null;
          reviewed_by?: string | null;
          pull_request_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          author_id?: string;
          question_id?: string;
          content?: Json;
          status?: SubmissionStatus;
          reviewer_comment?: string | null;
          reviewed_by?: string | null;
          pull_request_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      reports: {
        Row: {
          id: string;
          reporter_id: string;
          question_id: string;
          reason: ReportReason;
          details: string;
          source: string | null;
          status: ReportStatus;
          resolution_note: string | null;
          resolved_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          reporter_id?: string;
          question_id: string;
          reason: ReportReason;
          details: string;
          source?: string | null;
          status?: ReportStatus;
          resolution_note?: string | null;
          resolved_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          reporter_id?: string;
          question_id?: string;
          reason?: ReportReason;
          details?: string;
          source?: string | null;
          status?: ReportStatus;
          resolution_note?: string | null;
          resolved_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      bank_questions: {
        Row: {
          id: string;
          content: Json;
          source: "site" | "file";
          created_by: string | null;
          hidden: boolean;
          version: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          content: Json;
          source: "site" | "file";
          created_by?: string | null;
          hidden?: boolean;
          version?: number;
        };
        Update: { content?: Json; hidden?: boolean; version?: number };
        Relationships: [];
      };
      question_versions: {
        Row: {
          id: number;
          question_id: string;
          version: number;
          content: Json;
          editor_id: string | null;
          summary: string | null;
          created_at: string;
          minor: boolean;
          option_renames: Json;
        };
        Insert: {
          question_id: string;
          version: number;
          content: Json;
          editor_id?: string | null;
          summary?: string | null;
          minor?: boolean;
          option_renames?: Json;
        };
        Update: { summary?: string | null };
        Relationships: [];
      };
      question_moderation: {
        Row: {
          question_id: string;
          keep_visible: boolean;
          note: string | null;
          updated_by: string | null;
          updated_at: string;
        };
        Insert: {
          question_id: string;
          keep_visible?: boolean;
          note?: string | null;
          updated_by?: string | null;
          updated_at?: string;
        };
        Update: { keep_visible?: boolean; note?: string | null; updated_by?: string | null; updated_at?: string };
        Relationships: [];
      };
      /** 0017: current tag descriptions. Readable by anyone; written only through save_tag_description(). */
      tag_descriptions: {
        Row: { tag: string; description: string; version: number; updated_at: string };
        Insert: { tag: string; description: string };
        Update: { description?: string };
        Relationships: [];
      };
      /** 0016: merged tags. Readable by anyone; written only through merge_tag(). */
      tag_synonyms: {
        Row: { from_tag: string; to_tag: string; created_at: string };
        Insert: { from_tag: string; to_tag: string };
        Update: { to_tag?: string };
        Relationships: [];
      };
      /**
       * 0021: questions deleted by an admin (soft delete). Anyone can read question_id and
       * deleted_at; deleted_by and reason only through deleted_question_list(). No direct writes.
       */
      deleted_questions: {
        Row: { question_id: string; deleted_at: string };
        Insert: { question_id: string };
        Update: { question_id?: string };
        Relationships: [];
      };
      /** 0023: feedback from the Feedback page. Admins read it and set done; written only by submit_feedback(). */
      feedback: {
        Row: {
          id: number;
          kind: string;
          message: string;
          reply_email: string | null;
          user_id: string | null;
          done: boolean;
          created_at: string;
        };
        Insert: { kind: string; message: string; reply_email?: string | null };
        Update: { done?: boolean };
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_reviewer: { Args: Record<PropertyKey, never>; Returns: boolean };
      question_stats: {
        Args: Record<PropertyKey, never>;
        Returns: { question_id: string; people: number; correct: number }[];
      };
      answer_choice_counts: {
        Args: { p_question_id: string };
        Returns: { chosen_text: string; people: number }[];
      };
      question_rating_stats: {
        Args: Record<PropertyKey, never>;
        Returns: {
          question_id: string;
          ratings: number;
          mean_stars: number;
          unclear: number;
          unhelpful_explanation: number;
        }[];
      };
      first_attempts_for_difficulty: {
        Args: Record<PropertyKey, never>;
        Returns: { user_key: number; question_id: string; correct: boolean; created_at: string }[];
      };
      question_difficulty_votes: {
        Args: Record<PropertyKey, never>;
        Returns: { question_id: string; votes: number; mean_level: number }[];
      };
      user_trust_stats: {
        Args: Record<PropertyKey, never>;
        Returns: {
          user_id: string;
          email: string;
          display_name: string | null;
          role: UserRole;
          joined: string;
          accepted_questions: number;
          upheld_reports: number;
          dismissed_reports: number;
        }[];
      };
      answer_choice_counts_by_version: {
        Args: { p_question_id: string };
        Returns: { chosen_text: string; version: number; people: number }[];
      };
      question_option_renames: {
        Args: { p_question_id: string };
        Returns: { version: number; renames: Json }[];
      };
      /** 0014: true when an image file was saved in a question but no current question uses it. */
      question_image_deletable: {
        Args: { p_name: string };
        Returns: boolean;
      };
      save_question: {
        Args: {
          p_id: string;
          p_content: Json;
          p_summary?: string | null;
          p_source?: string;
          p_minor?: boolean;
          p_renames?: Json;
          /** 0019: the version the edit started from (0 for a file question never saved); refused with LM409 if out of date. */
          p_base_version?: number | null;
        };
        Returns: number;
      };
      question_history: {
        Args: { p_id: string };
        Returns: {
          version: number;
          summary: string | null;
          created_at: string;
          editor_name: string;
          content: Json;
          /** Missing until migration 0013 runs. */
          minor?: boolean;
        }[];
      };
      my_questions: {
        Args: Record<PropertyKey, never>;
        Returns: {
          id: string;
          content: Json;
          version: number;
          hidden: boolean;
          created_at: string;
          updated_at: string;
        }[];
      };
      /** Admin-only before 0015; anyone signed in after it, with an optional summary. */
      revert_question: {
        /** 0019: p_base_version as for save_question. 0020: p_renames, live wording -> restored wording (22.2). */
        Args: {
          p_id: string;
          p_version: number;
          p_summary?: string | null;
          p_base_version?: number | null;
          p_renames?: Json;
        };
        Returns: number;
      };
      /** 0017: anyone signed in saves a tag's description (empty clears it); returns the new version. */
      save_tag_description: { Args: { p_tag: string; p_description: string }; Returns: number };
      /** 0017: versions of a tag's description, newest first, with usernames only. */
      tag_description_history: {
        Args: { p_tag: string };
        Returns: { version: number; description: string; created_at: string; editor_name: string }[];
      };
      /** 0016: admins merge p_from into p_to; returns how many questions changed. */
      merge_tag: { Args: { p_from: string; p_to: string; p_file_questions?: Json }; Returns: number };
      /** 0015: true once anyone signed in may restore (errors before the migration runs). */
      restore_available: { Args: Record<PropertyKey, never>; Returns: boolean };
      set_question_hidden: { Args: { p_id: string; p_hidden: boolean }; Returns: undefined };
      /** 0021: admins only. Deleting twice is harmless. */
      delete_question: { Args: { p_id: string; p_reason?: string | null }; Returns: undefined };
      /** 0031: flag a version as vandalism (once per person; 10 an hour). */
      flag_edit: { Args: { p_question_id: string; p_version: number }; Returns: undefined };
      /** 0031: the versions of one question the caller has flagged. */
      my_edit_flags: { Args: { p_question_id: string }; Returns: number[] };
      /** 0031: admins only, most flagged first. */
      flagged_edits: {
        Args: Record<PropertyKey, never>;
        Returns: {
          question_id: string;
          version: number;
          flags: number;
          last_flagged_at: string;
          editor_name: string;
          summary: string | null;
          edited_at: string;
          current_version: number;
        }[];
      };
      /** 0031: admins only. */
      clear_edit_flags: { Args: { p_question_id: string; p_version: number }; Returns: undefined };
      /** 0033: everything stored about the caller, for "Download my data". */
      my_data: { Args: Record<PropertyKey, never>; Returns: Json };
      /** 0029: a question's comments, oldest first, with usernames (never ids). Signed-in only. */
      question_comments_for: {
        Args: { p_question_id: string };
        Returns: {
          id: number;
          body: string;
          created_at: string;
          author_name: string;
          mine: boolean;
          can_delete: boolean;
        }[];
      };
      /** 0029: adds a comment as the caller; returns its id. 20 an hour. */
      add_question_comment: { Args: { p_question_id: string; p_body: string }; Returns: number };
      /** 0029: deletes your own comment, or anyone's for reviewers and admins. */
      delete_question_comment: { Args: { p_id: number }; Returns: undefined };
      /** 0023: anyone, signed in or not; rate-limited. The reply address is kept only for logged-out senders. */
      /** 0024: deletes the caller's own account; their questions stay, credited "Anonymous". */
      delete_my_account: {
        Args: Record<PropertyKey, never>;
        Returns: undefined;
      };
      is_suspended: { Args: Record<PropertyKey, never>; Returns: boolean };
      /** 0028: how many different questions the caller has answered. */
      my_answered_question_count: { Args: Record<PropertyKey, never>; Returns: number };
      /** 0027: whether nobody else has this username (case-insensitive). */
      username_available: { Args: { p_name: string }; Returns: boolean };
      set_user_suspended: {
        Args: { p_user: string; p_suspended: boolean };
        Returns: undefined;
      };
      submit_feedback: {
        Args: { p_kind: string; p_message: string; p_reply_email?: string | null };
        Returns: undefined;
      };
      /** 0021: admins only; errors if the question isn't deleted. */
      undelete_question: { Args: { p_id: string }; Returns: undefined };
      /** 0021: admins only, newest first. */
      deleted_question_list: {
        Args: Record<PropertyKey, never>;
        Returns: { question_id: string; reason: string | null; deleted_at: string; deleted_by_name: string }[];
      };
      question_open_reports: {
        Args: Record<PropertyKey, never>;
        Returns: { question_id: string; reporters: number }[];
      };
    };
    Enums: {
      user_role: UserRole;
      submission_status: SubmissionStatus;
      report_reason: ReportReason;
      report_status: ReportStatus;
    };
    CompositeTypes: { [_ in never]: never };
  };
};
