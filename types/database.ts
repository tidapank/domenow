export interface Database {
  public: {
    Tables: {
      daily_records: {
        Row: {
          id: string;
          user_id: string;
          date: string;
          arrival_time: string | null;
          departure_time: string | null;
          daily_objective: string | null;
          pages_read: number | null;
          training_done: boolean;
          income_fcfa: number | null;
          appointments: string | null;
          contacts: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          date: string;
          arrival_time?: string | null;
          departure_time?: string | null;
          daily_objective?: string | null;
          pages_read?: number | null;
          training_done?: boolean;
          income_fcfa?: number | null;
          appointments?: string | null;
          contacts?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          date?: string;
          arrival_time?: string | null;
          departure_time?: string | null;
          daily_objective?: string | null;
          pages_read?: number | null;
          training_done?: boolean;
          income_fcfa?: number | null;
          appointments?: string | null;
          contacts?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      tasks: {
        Row: {
          id: string;
          daily_record_id: string;
          title: string;
          duration_minutes: number;
          priority: 'A' | 'B' | 'C' | 'D';
          completed: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          daily_record_id: string;
          title: string;
          duration_minutes: number;
          priority: 'A' | 'B' | 'C' | 'D';
          completed?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          daily_record_id?: string;
          title?: string;
          duration_minutes?: number;
          priority?: 'A' | 'B' | 'C' | 'D';
          completed?: boolean;
          created_at?: string;
          updated_at?: string;
        };
      };
      appointments: {
        Row: {
          id: string;
          daily_record_id: string;
          time: string;
          title: string;
          honored: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          daily_record_id: string;
          time: string;
          title: string;
          honored?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          daily_record_id?: string;
          time?: string;
          title?: string;
          honored?: boolean;
          created_at?: string;
          updated_at?: string;
        };
      };
      contacts: {
        Row: {
          id: string;
          daily_record_id: string;
          name: string;
          phone: string | null;
          notes: string | null;
          called: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          daily_record_id: string;
          name: string;
          phone?: string | null;
          notes?: string | null;
          called?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          daily_record_id?: string;
          name?: string;
          phone?: string | null;
          notes?: string | null;
          called?: boolean;
          created_at?: string;
          updated_at?: string;
        };
      };
      daily_objectives: {
        Row: {
          id: string;
          daily_record_id: string;
          title: string;
          achieved: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          daily_record_id: string;
          title: string;
          achieved?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          daily_record_id?: string;
          title?: string;
          achieved?: boolean;
          created_at?: string;
          updated_at?: string;
        };
      };
    };
  };
}

export type DailyRecord = Database['public']['Tables']['daily_records']['Row'];
export type Task = Database['public']['Tables']['tasks']['Row'];
export type Appointment = Database['public']['Tables']['appointments']['Row'];
export type Contact = Database['public']['Tables']['contacts']['Row'];
export type DailyObjective = Database['public']['Tables']['daily_objectives']['Row'];
export type Priority = 'A' | 'B' | 'C' | 'D';