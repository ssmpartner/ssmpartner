export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.4"
  }
  public: {
    Tables: {
      agencies: {
        Row: {
          active: boolean
          address: string | null
          created_at: string
          description_de: string | null
          description_en: string | null
          description_fr: string | null
          description_it: string | null
          email: string | null
          gallery_urls: string[] | null
          id: string
          image_url: string | null
          leader_image_url: string | null
          leader_name: string | null
          leader_role: string | null
          map_lat: number | null
          map_lng: number | null
          name: string
          opening_hours: string | null
          phone: string | null
          slug: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          address?: string | null
          created_at?: string
          description_de?: string | null
          description_en?: string | null
          description_fr?: string | null
          description_it?: string | null
          email?: string | null
          gallery_urls?: string[] | null
          id?: string
          image_url?: string | null
          leader_image_url?: string | null
          leader_name?: string | null
          leader_role?: string | null
          map_lat?: number | null
          map_lng?: number | null
          name: string
          opening_hours?: string | null
          phone?: string | null
          slug: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          address?: string | null
          created_at?: string
          description_de?: string | null
          description_en?: string | null
          description_fr?: string | null
          description_it?: string | null
          email?: string | null
          gallery_urls?: string[] | null
          id?: string
          image_url?: string | null
          leader_image_url?: string | null
          leader_name?: string | null
          leader_role?: string | null
          map_lat?: number | null
          map_lng?: number | null
          name?: string
          opening_hours?: string | null
          phone?: string | null
          slug?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      agency_members: {
        Row: {
          agency_id: string
          created_at: string
          email: string | null
          id: string
          image_url: string | null
          name: string
          phone: string | null
          role: string | null
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          agency_id: string
          created_at?: string
          email?: string | null
          id?: string
          image_url?: string | null
          name: string
          phone?: string | null
          role?: string | null
          sort_order?: number
          updated_at?: string
        }
        Update: {
          agency_id?: string
          created_at?: string
          email?: string | null
          id?: string
          image_url?: string | null
          name?: string
          phone?: string | null
          role?: string | null
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "agency_members_agency_id_fkey"
            columns: ["agency_id"]
            isOneToOne: false
            referencedRelation: "agencies"
            referencedColumns: ["id"]
          },
        ]
      }
      agency_reviews: {
        Row: {
          active: boolean
          agency_id: string
          author_name: string
          created_at: string
          id: string
          rating: number
          sort_order: number
          text: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          agency_id: string
          author_name: string
          created_at?: string
          id?: string
          rating?: number
          sort_order?: number
          text?: string | null
        }
        Update: {
          active?: boolean
          agency_id?: string
          author_name?: string
          created_at?: string
          id?: string
          rating?: number
          sort_order?: number
          text?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "agency_reviews_agency_id_fkey"
            columns: ["agency_id"]
            isOneToOne: false
            referencedRelation: "agencies"
            referencedColumns: ["id"]
          },
        ]
      }
      auth_audit_log: {
        Row: {
          action: string
          created_at: string
          id: string
          ip_address: string | null
          metadata: Json | null
          project_key: string | null
          user_agent: string | null
          user_email: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          id?: string
          ip_address?: string | null
          metadata?: Json | null
          project_key?: string | null
          user_agent?: string | null
          user_email?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          id?: string
          ip_address?: string | null
          metadata?: Json | null
          project_key?: string | null
          user_agent?: string | null
          user_email?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      career_faqs: {
        Row: {
          active: boolean
          answer: string
          answer_de: string | null
          answer_en: string | null
          answer_fr: string | null
          answer_it: string | null
          created_at: string
          id: string
          question: string
          question_de: string | null
          question_en: string | null
          question_fr: string | null
          question_it: string | null
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          answer?: string
          answer_de?: string | null
          answer_en?: string | null
          answer_fr?: string | null
          answer_it?: string | null
          created_at?: string
          id?: string
          question?: string
          question_de?: string | null
          question_en?: string | null
          question_fr?: string | null
          question_it?: string | null
          sort_order?: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          answer?: string
          answer_de?: string | null
          answer_en?: string | null
          answer_fr?: string | null
          answer_it?: string | null
          created_at?: string
          id?: string
          question?: string
          question_de?: string | null
          question_en?: string | null
          question_fr?: string | null
          question_it?: string | null
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      career_videos: {
        Row: {
          active: boolean
          created_at: string
          id: string
          image_url: string | null
          sort_order: number
          title: string
          updated_at: string
          video_url: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          id?: string
          image_url?: string | null
          sort_order?: number
          title?: string
          updated_at?: string
          video_url?: string | null
        }
        Update: {
          active?: boolean
          created_at?: string
          id?: string
          image_url?: string | null
          sort_order?: number
          title?: string
          updated_at?: string
          video_url?: string | null
        }
        Relationships: []
      }
      chat_messages: {
        Row: {
          content: string
          created_at: string
          id: string
          role: string
          session_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          role: string
          session_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          role?: string
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_messages_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "chat_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_sessions: {
        Row: {
          created_at: string
          id: string
          page_url: string | null
          source: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          page_url?: string | null
          source?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          page_url?: string | null
          source?: string
          updated_at?: string
        }
        Relationships: []
      }
      chatbot_knowledge: {
        Row: {
          active: boolean
          answer: string
          category: string
          created_at: string
          id: string
          question: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          answer?: string
          category?: string
          created_at?: string
          id?: string
          question?: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          answer?: string
          category?: string
          created_at?: string
          id?: string
          question?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      deleted_records: {
        Row: {
          data: NonNullable<Json>
          deleted_at: string
          deleted_by: string | null
          id: string
          label: string | null
          record_id: string | null
          table_name: string
        }
        ComputedFields: never
        Insert: {
          data: NonNullable<Json>
          deleted_at?: string
          deleted_by?: string | null
          id?: string
          label?: string | null
          record_id?: string | null
          table_name: string
        }
        Update: {
          data?: NonNullable<Json>
          deleted_at?: string
          deleted_by?: string | null
          id?: string
          label?: string | null
          record_id?: string | null
          table_name?: string
        }
        Relationships: []
      }
      document_categories: {
        Row: {
          created_at: string
          icon: string
          id: string
          name: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          icon?: string
          id?: string
          name: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          icon?: string
          id?: string
          name?: string
          sort_order?: number
        }
        Relationships: []
      }
      event_registrations: {
        Row: {
          answers: NonNullable<Json>
          created_at: string
          event_id: string
          id: string
          note: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          answers?: NonNullable<Json>
          created_at?: string
          event_id: string
          id?: string
          note?: string | null
          user_id: string
        }
        Update: {
          answers?: NonNullable<Json>
          created_at?: string
          event_id?: string
          id?: string
          note?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_registrations_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          author_id: string | null
          capacity: number | null
          category_id: string | null
          confirmation_questions: NonNullable<Json>
          confirmation_text: string | null
          contact_person_id: string | null
          cover_image_url: string | null
          created_at: string
          description: string
          end_at: string | null
          id: string
          location: string | null
          location_url: string | null
          published: boolean
          registration_deadline: string | null
          registration_enabled: boolean
          slug: string
          start_at: string
          title: string
          updated_at: string
          visibility: string
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          capacity?: number | null
          category_id?: string | null
          confirmation_questions?: NonNullable<Json>
          confirmation_text?: string | null
          contact_person_id?: string | null
          cover_image_url?: string | null
          created_at?: string
          description?: string
          end_at?: string | null
          id?: string
          location?: string | null
          location_url?: string | null
          published?: boolean
          registration_deadline?: string | null
          registration_enabled?: boolean
          slug: string
          start_at: string
          title: string
          updated_at?: string
          visibility?: string
        }
        Update: {
          author_id?: string | null
          capacity?: number | null
          category_id?: string | null
          confirmation_questions?: NonNullable<Json>
          confirmation_text?: string | null
          contact_person_id?: string | null
          cover_image_url?: string | null
          created_at?: string
          description?: string
          end_at?: string | null
          id?: string
          location?: string | null
          location_url?: string | null
          published?: boolean
          registration_deadline?: string | null
          registration_enabled?: boolean
          slug?: string
          start_at?: string
          title?: string
          updated_at?: string
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "events_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "news_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_contact_person_id_fkey"
            columns: ["contact_person_id"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
        ]
      }
      form_rate_limits: {
        Row: {
          created_at: string
          id: string
          ip: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          ip: string
        }
        Update: {
          created_at?: string
          id?: string
          ip?: string
        }
        Relationships: []
      }
      gsc_monitor_issues: {
        Row: {
          acknowledged: boolean
          details: Json | null
          detected_at: string
          fingerprint: string
          id: string
          issue_code: string | null
          last_seen_at: string
          message: string
          resolved_at: string | null
          severity: string
          source: string
          url: string | null
        }
        ComputedFields: never
        Insert: {
          acknowledged?: boolean
          details?: Json | null
          detected_at?: string
          fingerprint: string
          id?: string
          issue_code?: string | null
          last_seen_at?: string
          message: string
          resolved_at?: string | null
          severity?: string
          source: string
          url?: string | null
        }
        Update: {
          acknowledged?: boolean
          details?: Json | null
          detected_at?: string
          fingerprint?: string
          id?: string
          issue_code?: string | null
          last_seen_at?: string
          message?: string
          resolved_at?: string | null
          severity?: string
          source?: string
          url?: string | null
        }
        Relationships: []
      }
      gsc_monitor_runs: {
        Row: {
          duration_ms: number | null
          error_message: string | null
          id: string
          issues_found: number
          performance: Json | null
          ran_at: string
          sitemap_status: Json | null
          status: string
          url_inspections: Json | null
        }
        ComputedFields: never
        Insert: {
          duration_ms?: number | null
          error_message?: string | null
          id?: string
          issues_found?: number
          performance?: Json | null
          ran_at?: string
          sitemap_status?: Json | null
          status?: string
          url_inspections?: Json | null
        }
        Update: {
          duration_ms?: number | null
          error_message?: string | null
          id?: string
          issues_found?: number
          performance?: Json | null
          ran_at?: string
          sitemap_status?: Json | null
          status?: string
          url_inspections?: Json | null
        }
        Relationships: []
      }
      inquiries: {
        Row: {
          agency_id: string | null
          agency_name: string | null
          assigned_to: string | null
          created_at: string
          email: string
          id: string
          message: string
          name: string
          notes: string | null
          phone: string | null
          recipient_name: string | null
          source: string
          status: string
          subject: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          agency_id?: string | null
          agency_name?: string | null
          assigned_to?: string | null
          created_at?: string
          email: string
          id?: string
          message: string
          name: string
          notes?: string | null
          phone?: string | null
          recipient_name?: string | null
          source?: string
          status?: string
          subject?: string | null
          updated_at?: string
        }
        Update: {
          agency_id?: string | null
          agency_name?: string | null
          assigned_to?: string | null
          created_at?: string
          email?: string
          id?: string
          message?: string
          name?: string
          notes?: string | null
          phone?: string | null
          recipient_name?: string | null
          source?: string
          status?: string
          subject?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "inquiries_agency_id_fkey"
            columns: ["agency_id"]
            isOneToOne: false
            referencedRelation: "agencies"
            referencedColumns: ["id"]
          },
        ]
      }
      job_positions: {
        Row: {
          active: boolean
          created_at: string
          department: string | null
          description_de: string | null
          description_en: string | null
          description_fr: string | null
          description_it: string | null
          id: string
          location: string | null
          publish_from: string | null
          publish_until: string | null
          sort_order: number
          title: string
          updated_at: string
          workload: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          department?: string | null
          description_de?: string | null
          description_en?: string | null
          description_fr?: string | null
          description_it?: string | null
          id?: string
          location?: string | null
          publish_from?: string | null
          publish_until?: string | null
          sort_order?: number
          title: string
          updated_at?: string
          workload?: string | null
        }
        Update: {
          active?: boolean
          created_at?: string
          department?: string | null
          description_de?: string | null
          description_en?: string | null
          description_fr?: string | null
          description_it?: string | null
          id?: string
          location?: string | null
          publish_from?: string | null
          publish_until?: string | null
          sort_order?: number
          title?: string
          updated_at?: string
          workload?: string | null
        }
        Relationships: []
      }
      nav_items: {
        Row: {
          active: boolean
          created_at: string
          id: string
          label_de: string
          label_en: string | null
          label_fr: string | null
          label_it: string | null
          sort_order: number
          updated_at: string
          url: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          id?: string
          label_de: string
          label_en?: string | null
          label_fr?: string | null
          label_it?: string | null
          sort_order?: number
          updated_at?: string
          url: string
        }
        Update: {
          active?: boolean
          created_at?: string
          id?: string
          label_de?: string
          label_en?: string | null
          label_fr?: string | null
          label_it?: string | null
          sort_order?: number
          updated_at?: string
          url?: string
        }
        Relationships: []
      }
      news_acknowledgements: {
        Row: {
          acknowledged_at: string
          id: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          acknowledged_at?: string
          id?: string
          post_id: string
          user_id: string
        }
        Update: {
          acknowledged_at?: string
          id?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "news_acknowledgements_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "news_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      news_categories: {
        Row: {
          color: string
          created_at: string
          id: string
          name: string
          slug: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          color?: string
          created_at?: string
          id?: string
          name: string
          slug: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          color?: string
          created_at?: string
          id?: string
          name?: string
          slug?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      news_comments: {
        Row: {
          content: string
          created_at: string
          hidden: boolean
          id: string
          post_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          hidden?: boolean
          id?: string
          post_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          hidden?: boolean
          id?: string
          post_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "news_comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "news_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      news_likes: {
        Row: {
          created_at: string
          id: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "news_likes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "news_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      news_posts: {
        Row: {
          archived_at: string | null
          attachments: NonNullable<Json>
          author_id: string | null
          category_id: string | null
          comments_enabled: boolean
          contact_person_id: string | null
          content: string
          cover_image_path: string | null
          cover_image_url: string | null
          cover_video_url: string | null
          created_at: string
          excerpt: string | null
          id: string
          import_source: string | null
          is_highlight: boolean
          is_important: boolean
          is_urgent_banner: boolean
          media_urls: string[]
          published: boolean
          published_at: string | null
          slug: string
          tags: string[]
          title: string
          updated_at: string
          visibility: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          attachments?: NonNullable<Json>
          author_id?: string | null
          category_id?: string | null
          comments_enabled?: boolean
          contact_person_id?: string | null
          content?: string
          cover_image_path?: string | null
          cover_image_url?: string | null
          cover_video_url?: string | null
          created_at?: string
          excerpt?: string | null
          id?: string
          import_source?: string | null
          is_highlight?: boolean
          is_important?: boolean
          is_urgent_banner?: boolean
          media_urls?: string[]
          published?: boolean
          published_at?: string | null
          slug: string
          tags?: string[]
          title: string
          updated_at?: string
          visibility?: string
        }
        Update: {
          archived_at?: string | null
          attachments?: NonNullable<Json>
          author_id?: string | null
          category_id?: string | null
          comments_enabled?: boolean
          contact_person_id?: string | null
          content?: string
          cover_image_path?: string | null
          cover_image_url?: string | null
          cover_video_url?: string | null
          created_at?: string
          excerpt?: string | null
          id?: string
          import_source?: string | null
          is_highlight?: boolean
          is_important?: boolean
          is_urgent_banner?: boolean
          media_urls?: string[]
          published?: boolean
          published_at?: string | null
          slug?: string
          tags?: string[]
          title?: string
          updated_at?: string
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "news_posts_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "news_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "news_posts_contact_person_id_fkey"
            columns: ["contact_person_id"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
        ]
      }
      news_views: {
        Row: {
          id: string
          post_id: string
          user_id: string
          viewed_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          post_id: string
          user_id: string
          viewed_at?: string
        }
        Update: {
          id?: string
          post_id?: string
          user_id?: string
          viewed_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "news_views_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "news_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      news_visibility_agencies: {
        Row: {
          agency_id: string
          created_at: string
          id: string
          post_id: string
        }
        ComputedFields: never
        Insert: {
          agency_id: string
          created_at?: string
          id?: string
          post_id: string
        }
        Update: {
          agency_id?: string
          created_at?: string
          id?: string
          post_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "news_visibility_agencies_agency_id_fkey"
            columns: ["agency_id"]
            isOneToOne: false
            referencedRelation: "agencies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "news_visibility_agencies_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "news_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      news_visibility_roles: {
        Row: {
          created_at: string
          id: string
          post_id: string
          role: Database["public"]["Enums"]["app_role"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          post_id: string
          role: Database["public"]["Enums"]["app_role"]
        }
        Update: {
          created_at?: string
          id?: string
          post_id?: string
          role?: Database["public"]["Enums"]["app_role"]
        }
        Relationships: [
          {
            foreignKeyName: "news_visibility_roles_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "news_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      org_charts: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          edges: NonNullable<Json>
          id: string
          is_published: boolean
          nodes: NonNullable<Json>
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          edges?: NonNullable<Json>
          id?: string
          is_published?: boolean
          nodes?: NonNullable<Json>
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          edges?: NonNullable<Json>
          id?: string
          is_published?: boolean
          nodes?: NonNullable<Json>
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      page_heroes: {
        Row: {
          alt_text: string | null
          created_at: string
          id: string
          image_url: string | null
          page_key: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          alt_text?: string | null
          created_at?: string
          id?: string
          image_url?: string | null
          page_key: string
          updated_at?: string
        }
        Update: {
          alt_text?: string | null
          created_at?: string
          id?: string
          image_url?: string | null
          page_key?: string
          updated_at?: string
        }
        Relationships: []
      }
      page_views: {
        Row: {
          country: string | null
          created_at: string
          id: string
          path: string
          referrer: string | null
          session_id: string | null
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          country?: string | null
          created_at?: string
          id?: string
          path: string
          referrer?: string | null
          session_id?: string | null
          user_agent?: string | null
        }
        Update: {
          country?: string | null
          created_at?: string
          id?: string
          path?: string
          referrer?: string | null
          session_id?: string | null
          user_agent?: string | null
        }
        Relationships: []
      }
      portal_documents: {
        Row: {
          category_id: string | null
          company: string
          created_at: string
          created_by: string | null
          created_by_name: string | null
          file_name: string
          file_path: string
          id: string
          mime_type: string | null
          size: number | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category_id?: string | null
          company?: string
          created_at?: string
          created_by?: string | null
          created_by_name?: string | null
          file_name: string
          file_path: string
          id?: string
          mime_type?: string | null
          size?: number | null
          title: string
          updated_at?: string
        }
        Update: {
          category_id?: string | null
          company?: string
          created_at?: string
          created_by?: string | null
          created_by_name?: string | null
          file_name?: string
          file_path?: string
          id?: string
          mime_type?: string | null
          size?: number | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "portal_documents_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "document_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          display_name: string
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string
          id: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      project_access: {
        Row: {
          active: boolean
          created_at: string
          granted_by: string | null
          id: string
          project_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          granted_by?: string | null
          id?: string
          project_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          active?: boolean
          created_at?: string
          granted_by?: string | null
          id?: string
          project_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_access_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "sso_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      seo_settings: {
        Row: {
          created_at: string
          description: string | null
          id: string
          label: string
          noindex: boolean
          og_image: string | null
          route: string
          title: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          label?: string
          noindex?: boolean
          og_image?: string | null
          route: string
          title?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          label?: string
          noindex?: boolean
          og_image?: string | null
          route?: string
          title?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      site_content: {
        Row: {
          body: string | null
          created_at: string
          id: string
          lang: string
          link_text: string | null
          link_url: string | null
          page: string
          section_key: string
          sort_order: number
          title: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          lang?: string
          link_text?: string | null
          link_url?: string | null
          page: string
          section_key: string
          sort_order?: number
          title?: string | null
          updated_at?: string
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          lang?: string
          link_text?: string | null
          link_url?: string | null
          page?: string
          section_key?: string
          sort_order?: number
          title?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      slider_images: {
        Row: {
          active: boolean
          alt_text: string | null
          created_at: string
          headline: string | null
          id: string
          image_url: string
          mobile_image_url: string | null
          sort_order: number
          subline: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          alt_text?: string | null
          created_at?: string
          headline?: string | null
          id?: string
          image_url: string
          mobile_image_url?: string | null
          sort_order?: number
          subline?: string | null
          updated_at?: string
        }
        Update: {
          active?: boolean
          alt_text?: string | null
          created_at?: string
          headline?: string | null
          id?: string
          image_url?: string
          mobile_image_url?: string | null
          sort_order?: number
          subline?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      smtp_settings: {
        Row: {
          enabled: boolean
          from_email: string
          from_name: string
          host: string
          id: number
          notify_email: string
          password: string
          port: number
          secure: boolean
          updated_at: string
          username: string
        }
        ComputedFields: never
        Insert: {
          enabled?: boolean
          from_email?: string
          from_name?: string
          host?: string
          id?: number
          notify_email?: string
          password?: string
          port?: number
          secure?: boolean
          updated_at?: string
          username?: string
        }
        Update: {
          enabled?: boolean
          from_email?: string
          from_name?: string
          host?: string
          id?: number
          notify_email?: string
          password?: string
          port?: number
          secure?: boolean
          updated_at?: string
          username?: string
        }
        Relationships: []
      }
      sso_projects: {
        Row: {
          active: boolean
          api_secret: string | null
          api_url: string | null
          created_at: string
          id: string
          name: string
          project_key: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          api_secret?: string | null
          api_url?: string | null
          created_at?: string
          id?: string
          name: string
          project_key: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          api_secret?: string | null
          api_url?: string | null
          created_at?: string
          id?: string
          name?: string
          project_key?: string
          updated_at?: string
        }
        Relationships: []
      }
      sso_redirect_tokens: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          project_key: string
          token: string
          used: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at: string
          id?: string
          project_key: string
          token: string
          used?: boolean
          user_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          project_key?: string
          token?: string
          used?: boolean
          user_id?: string
        }
        Relationships: []
      }
      starterbrief_editions: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          is_public: boolean
          is_published: boolean
          pdf_url: string
          published_at: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_public?: boolean
          is_published?: boolean
          pdf_url: string
          published_at?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_public?: boolean
          is_published?: boolean
          pdf_url?: string
          published_at?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      team_members: {
        Row: {
          active: boolean
          agency_id: string | null
          badge: string | null
          category: string
          created_at: string
          email: string | null
          id: string
          image_url: string | null
          is_agency_leader: boolean
          is_recruiting_partner: boolean
          name: string
          phone: string | null
          role_de: string | null
          role_en: string | null
          role_fr: string | null
          role_it: string | null
          sort_order: number
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          agency_id?: string | null
          badge?: string | null
          category?: string
          created_at?: string
          email?: string | null
          id?: string
          image_url?: string | null
          is_agency_leader?: boolean
          is_recruiting_partner?: boolean
          name: string
          phone?: string | null
          role_de?: string | null
          role_en?: string | null
          role_fr?: string | null
          role_it?: string | null
          sort_order?: number
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          active?: boolean
          agency_id?: string | null
          badge?: string | null
          category?: string
          created_at?: string
          email?: string | null
          id?: string
          image_url?: string | null
          is_agency_leader?: boolean
          is_recruiting_partner?: boolean
          name?: string
          phone?: string | null
          role_de?: string | null
          role_en?: string | null
          role_fr?: string | null
          role_it?: string | null
          sort_order?: number
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "team_members_agency_id_fkey"
            columns: ["agency_id"]
            isOneToOne: false
            referencedRelation: "agencies"
            referencedColumns: ["id"]
          },
        ]
      }
      user_app_favorites: {
        Row: {
          app_key: string
          created_at: string
          sort_order: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          app_key: string
          created_at?: string
          sort_order?: number
          user_id: string
        }
        Update: {
          app_key?: string
          created_at?: string
          sort_order?: number
          user_id?: string
        }
        Relationships: []
      }
      user_document_pins: {
        Row: {
          created_at: string
          document_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          document_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          document_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_document_pins_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "portal_documents"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      vag45_downloads: {
        Row: {
          active: boolean
          created_at: string
          description: string
          id: string
          lang: string
          sort_order: number
          updated_at: string
          url: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          description?: string
          id?: string
          lang: string
          sort_order?: number
          updated_at?: string
          url?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          description?: string
          id?: string
          lang?: string
          sort_order?: number
          updated_at?: string
          url?: string
        }
        Relationships: []
      }
      vag45_partners: {
        Row: {
          active: boolean
          address: string
          branch: string
          category: string
          company: string
          contact_email: string
          created_at: string
          id: string
          privacy_url: string
          section: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          address?: string
          branch?: string
          category?: string
          company?: string
          contact_email?: string
          created_at?: string
          id?: string
          privacy_url?: string
          section?: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          address?: string
          branch?: string
          category?: string
          company?: string
          contact_email?: string
          created_at?: string
          id?: string
          privacy_url?: string
          section?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      wizard_pricing: {
        Row: {
          active: boolean
          api_source: string | null
          category: string
          created_at: string
          description: string | null
          id: string
          label: string
          price_text: string
          price_value: number | null
          sort_order: number
          tier: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          api_source?: string | null
          category: string
          created_at?: string
          description?: string | null
          id?: string
          label?: string
          price_text?: string
          price_value?: number | null
          sort_order?: number
          tier?: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          api_source?: string | null
          category?: string
          created_at?: string
          description?: string | null
          id?: string
          label?: string
          price_text?: string
          price_value?: number | null
          sort_order?: number
          tier?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      can_view_news: {
        Args: { _post_id: string; _user_id: string }
        Returns: boolean
      }
      get_user_role: {
        Args: { _user_id: string }
        Returns: Database["public"]["Enums"]["app_role"]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_cms_editor: { Args: { _user_id: string }; Returns: boolean }
      is_published_starterbrief: { Args: { _name: string }; Returns: boolean }
      news_archive_facets: { Args: Record<PropertyKey, never>; Returns: Json }
      news_file_post_id: { Args: { _name: string }; Returns: string }
      restore_deleted_record: { Args: { _id: string }; Returns: undefined }
    }
    Enums: {
      app_role:
        | "superadmin"
        | "admin"
        | "backoffice"
        | "analyst"
        | "teamleiter"
        | "controlling"
        | "geschaeftsleitung"
        | "hr"
        | "agency_manager"
        | "vertriebsleiter"
        | "agenturleiter"
        | "finanzcoach"
        | "trainee"
        | "verkaufsleiter"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: [
        "superadmin",
        "admin",
        "backoffice",
        "analyst",
        "teamleiter",
        "controlling",
        "geschaeftsleitung",
        "hr",
        "agency_manager",
        "vertriebsleiter",
        "agenturleiter",
        "finanzcoach",
        "trainee",
        "verkaufsleiter",
      ],
    },
  },
} as const
