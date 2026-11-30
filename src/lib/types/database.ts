export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type AppRole = "admin" | "user";
export type UserStatus = "active" | "banned";
export type OrderStatus =
  | "pending"
  | "processing"
  | "in_progress"
  | "completed"
  | "partial"
  | "cancelled"
  | "refunded"
  | "failed"
  | "rejected";
export type PaymentStatus = "pending" | "approved" | "rejected";
export type TicketStatus = "open" | "waiting" | "closed";
export type TransactionType =
  | "deposit"
  | "order_deduction"
  | "refund"
  | "adjustment"
  | "referral_commission"
  | "login_reward";
export type ProviderStatus = "active" | "inactive";
export type NotificationType =
  | "payment_approved"
  | "payment_rejected"
  | "order_completed"
  | "order_cancelled"
  | "system_announcement"
  | "ticket_reply"
  | "order_status"
  | "referral_commission"
  | "security_alert";
export type LogAction =
  | "create"
  | "update"
  | "delete"
  | "approve"
  | "reject"
  | "login"
  | "logout"
  | "order_create"
  | "order_cancel"
  | "order_refill"
  | "order_retry"
  | "provider_sync"
  | "service_import"
  | "balance_adjust"
  | "settings_update"
  | "coupon_apply"
  | "suspend"
  | "unsuspend"
  | "referral_commission"
  | "security_alert"
  | "provider_health";

export type Profile = {
  id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  avatar_url: string | null;
  balance: number;
  coin_balance: number;
  role: AppRole;
  status: UserStatus;
  country: string | null;
  currency: string;
  timezone: string;
  referral_code: string | null;
  created_at: string;
  updated_at: string;
};

export type Category = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type Provider = {
  id: string;
  name: string;
  api_url: string;
  api_key: string;
  api_key_encrypted: boolean;
  status: ProviderStatus;
  priority: number;
  balance: number | null;
  last_sync_at: string | null;
  refill_checked_at?: string | null;
  sync_status: string | null;
  sync_message: string | null;
  config: Json;
  created_at: string;
  updated_at: string;
};

export type Service = {
  id: string;
  category_id: string | null;
  provider_id: string | null;
  provider_service_id: string | null;
  name: string;
  slug: string;
  description: string | null;
  price: number;
  provider_price: number | null;
  min_quantity: number;
  max_quantity: number;
  average_time: string | null;
  type: string | null;
  is_active: boolean;
  is_featured: boolean;
  is_favorite: boolean;
  profit_margin: number;
  pricing_mode: "global" | "custom";
  meta: Json;
  created_at: string;
  updated_at: string;
};

export type Order = {
  refill_claimed_at?:string|null; provider_refill_id?:string|null; provider_refill_status?:string|null; refill_poll_after?:string|null; refill_checked_at?:string|null;
  checkout_terms?: Json | null;
  id: string;
  order_number: string;
  user_id: string;
  service_id: string | null;
  provider_id: string | null;
  provider_order_id: string | null;
  link: string;
  quantity: number;
  price: number;
  status: OrderStatus;
  start_count: number | null;
  remain: number | null;
  cancel_count: number | null;
  refill_count: number | null;
  charge: number | null;
  currency: string;
  provider_response: Json | null;
  error_message: string | null;
  created_at: string;
  updated_at: string;
};

export type PaymentRequest = {
  resume_service?:string|null; resume_draft?:Json|null; correction_reason?:string|null;
  id: string;
  user_id: string;
  method: string;
  sender_number: string;
  amount: number;
  currency: string;
  transaction_id: string;
  screenshot_url: string | null;
  note: string | null;
  status: PaymentStatus;
  admin_note: string | null;
  processed_by: string | null;
  processed_at: string | null;
  created_at: string;
  updated_at: string;
};

export type Transaction = {
  id: string;
  user_id: string;
  type: TransactionType;
  amount: number;
  balance_after: number | null;
  description: string | null;
  reference_id: string | null;
  reference_type: string | null;
  currency: string;
  meta: Json;
  created_at: string;
  updated_at: string;
};

export type Ticket = {
  id: string;
  ticket_number: string;
  user_id: string;
  subject: string;
  status: TicketStatus;
  priority: string;
  category: string | null;
  assigned_to: string | null;
  last_message_at: string;
  created_at: string;
  updated_at: string;
};

export type TicketMessage = {
  id: string;
  ticket_id: string;
  user_id: string;
  message: string;
  is_staff: boolean;
  attachment_url: string | null;
  created_at: string;
  updated_at: string;
};

export type Notification = {
  id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  body: string | null;
  is_read: boolean;
  link: string | null;
  created_at: string;
  updated_at: string;
};

export type SettingsRow = {
  id: string;
  key: string;
  value: Json;
  is_public: boolean;
  created_at: string;
  updated_at: string;
};

export type Coupon = {
  id: string;
  code: string;
  discount_type: "percent" | "fixed";
  discount_value: number;
  min_amount: number | null;
  max_discount: number | null;
  usage_limit: number | null;
  used_count: number;
  per_user_limit: number | null;
  starts_at: string | null;
  expires_at: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type Log = {
  id: string;
  user_id: string | null;
  action: LogAction;
  entity_type: string | null;
  entity_id: string | null;
  description: string | null;
  ip: string | null;
  user_agent: string | null;
  meta: Json;
  created_at: string;
  updated_at: string;
};

export type ApiKey = {
  id: string;
  user_id: string | null;
  name: string;
  key_prefix: string;
  key_hash: string;
  permissions: Json;
  last_used_at: string | null;
  expires_at: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type Favorite = {
  id: string;
  user_id: string;
  service_id: string;
  created_at: string;
  updated_at: string;
};

export type Referral = {
  id: string;
  referrer_id: string;
  referred_user_id: string;
  created_at: string;
  updated_at: string;
};

export type ReferralCommission = {
  id: string;
  referrer_id: string;
  referred_user_id: string;
  payment_request_id: string;
  transaction_id: string | null;
  deposit_amount: number;
  rate_percent: number;
  amount: number;
  currency: string;
  status: PaymentStatus;
  created_at: string;
  updated_at: string;
};

export type UserSession = {
  id: string;
  user_id: string;
  auth_session_id: string | null;
  user_agent: string;
  browser: string | null;
  os: string | null;
  device: string;
  device_type: string;
  city: string | null;
  region: string | null;
  country: string | null;
  last_seen_at: string;
  created_at: string;
  updated_at: string;
};

export type ProviderHealthStatus = "healthy" | "slow" | "down" | "unknown";

export type ProviderHealth = {
  provider_id: string;
  status: ProviderHealthStatus;
  latency_ms: number | null;
  last_checked_at: string | null;
  last_success_at: string | null;
  last_failure_at: string | null;
  last_error: string | null;
  total_checks: number;
  total_failures: number;
  updated_at: string;
};

export type NoticeCategory = "announcement" | "update" | "maintenance" | "offer";

export type Notice = {
  id: string;
  title: string;
  body: string | null;
  category: NoticeCategory;
  is_published: boolean;
  published_at: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

export type NoticeRead = {
  notice_id: string;
  user_id: string;
  read_at: string;
};

export type OrderGoalMetric = "followers" | "views" | "likes" | "comments" | "custom";
export type OrderGoalStatus = "active" | "completed" | "cancelled";

export type OrderGoal = {
  id: string;
  user_id: string;
  title: string;
  metric: OrderGoalMetric;
  target_quantity: number;
  service_id: string | null;
  link: string | null;
  status: OrderGoalStatus;
  created_at: string;
  updated_at: string;
};

export type LoginStreak = {
  user_id: string;
  current_streak: number;
  longest_streak: number;
  last_claim_date: string | null;
  total_claims: number;
  cycle_start_date: string | null;
  cycle_coins: number;
  updated_at: string;
};

export type LoginReward = {
  id: string;
  user_id: string;
  claim_date: string;
  streak_day: number;
  amount: number;
  currency: string;
  transaction_id: string | null;
  coins: number;
  usd_value: number;
  created_at: string;
};

export type HelpArticleCategory =
  | "getting-started"
  | "ordering"
  | "payments"
  | "services"
  | "orders-safety"
  | "rewards"
  | "referrals"
  | "notices"
  | "advisor"
  | "security"
  | "support"
  | "troubleshooting";

export type HelpArticle = {
  id: string;
  slug: string;
  category: HelpArticleCategory;
  title: string;
  excerpt: string | null;
  body: string;
  sort_order: number;
  is_published: boolean;
  is_popular: boolean;
  helpful_yes: number;
  helpful_no: number;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

export type HelpArticleFeedback = {
  article_id: string;
  user_id: string;
  helpful: boolean;
  created_at: string;
  updated_at: string;
};

type UserTable<T> = {Row:T;Insert:Partial<T>;Update:Partial<T>;Relationships:[]};
type CustomerOrder = Pick<Order,"id"|"order_number"|"provider_order_id"|"link"|"status"|"quantity"|"price"|"currency"|"created_at"> & {provider_status:string|null;service_name:string|null;category_name:string|null;note:string|null};
export type Database = {
  public: {
    Tables: {
      refill_catalog_evidence:UserTable<{provider_id:string;checked_at:string;flags:Json}>;
      customer_settings:UserTable<{user_id:string;key:string;value:Json}>;
      refill_reminders:UserTable<{order_id:string;user_id:string;deadline:string;sent_at:string|null}>;
      profiles: {
        Row: Profile;
        Insert: Partial<Profile> & { id: string };
        Update: Partial<Profile>;
        Relationships: [];
      };
      categories: {
        Row: Category;
        Insert: Partial<Category>;
        Update: Partial<Category>;
        Relationships: [];
      };
      providers: {
        Row: Provider;
        Insert: Partial<Provider>;
        Update: Partial<Provider>;
        Relationships: [];
      };
      services: {
        Row: Service;
        Insert: Partial<Service>;
        Update: Partial<Service>;
        Relationships: [
          {
            foreignKeyName: "services_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "services_provider_id_fkey";
            columns: ["provider_id"];
            isOneToOne: false;
            referencedRelation: "providers";
            referencedColumns: ["id"];
          }
        ];
      };
      orders: {
        Row: Order;
        Insert: Partial<Order>;
        Update: Partial<Order>;
        Relationships: [
          {
            foreignKeyName: "orders_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "orders_service_id_fkey";
            columns: ["service_id"];
            isOneToOne: false;
            referencedRelation: "services";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "orders_provider_id_fkey";
            columns: ["provider_id"];
            isOneToOne: false;
            referencedRelation: "providers";
            referencedColumns: ["id"];
          }
        ];
      };
      payment_requests: {
        Row: PaymentRequest;
        Insert: Partial<PaymentRequest>;
        Update: Partial<PaymentRequest>;
        Relationships: [
          {
            foreignKeyName: "payment_requests_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      transactions: {
        Row: Transaction;
        Insert: Partial<Transaction>;
        Update: Partial<Transaction>;
        Relationships: [
          {
            foreignKeyName: "transactions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      order_notes:UserTable<{order_id:string;user_id:string;note:string}>;
      drop_updates:UserTable<{id:string;ticket_id:string;user_id:string;current_count:number|null;screenshot_path:string|null;created_at:string}>;
      customer_alert_preferences:UserTable<{user_id:string;inbox:string[];email:string[]}>;
      customer_email_queue:UserTable<{id:string;user_id:string;topic:string;attempts:number;created_at:string;delivered_at:string|null}>;
      order_drop_reports: {
        Row: { ticket_id:string; order_id:string; user_id:string; request_id:string; current_count:number|null; screenshot_path:string|null; created_at:string };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      tickets: {
        Row: Ticket;
        Insert: Partial<Ticket>;
        Update: Partial<Ticket>;
        Relationships: [
          {
            foreignKeyName: "tickets_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      ticket_messages: {
        Row: TicketMessage;
        Insert: Partial<TicketMessage>;
        Update: Partial<TicketMessage>;
        Relationships: [
          {
            foreignKeyName: "ticket_messages_ticket_id_fkey";
            columns: ["ticket_id"];
            isOneToOne: false;
            referencedRelation: "tickets";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ticket_messages_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      notifications: {
        Row: Notification;
        Insert: Partial<Notification>;
        Update: Partial<Notification>;
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      settings: {
        Row: SettingsRow;
        Insert: Partial<SettingsRow>;
        Update: Partial<SettingsRow>;
        Relationships: [];
      };
      coupons: {
        Row: Coupon;
        Insert: Partial<Coupon>;
        Update: Partial<Coupon>;
        Relationships: [];
      };
      logs: {
        Row: Log;
        Insert: Partial<Log>;
        Update: Partial<Log>;
        Relationships: [
          {
            foreignKeyName: "logs_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      api_keys: {
        Row: ApiKey;
        Insert: Partial<ApiKey>;
        Update: Partial<ApiKey>;
        Relationships: [
          {
            foreignKeyName: "api_keys_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      favorites: {
        Row: Favorite;
        Insert: Partial<Favorite>;
        Update: Partial<Favorite>;
        Relationships: [
          {
            foreignKeyName: "favorites_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "favorites_service_id_fkey";
            columns: ["service_id"];
            isOneToOne: false;
            referencedRelation: "services";
            referencedColumns: ["id"];
          }
        ];
      };
      referrals: {
        Row: Referral;
        Insert: Partial<Referral>;
        Update: Partial<Referral>;
        Relationships: [
          {
            foreignKeyName: "referrals_referrer_id_fkey";
            columns: ["referrer_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "referrals_referred_user_id_fkey";
            columns: ["referred_user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      referral_commissions: {
        Row: ReferralCommission;
        Insert: Partial<ReferralCommission>;
        Update: Partial<ReferralCommission>;
        Relationships: [
          {
            foreignKeyName: "referral_commissions_referrer_id_fkey";
            columns: ["referrer_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "referral_commissions_referred_user_id_fkey";
            columns: ["referred_user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "referral_commissions_payment_request_id_fkey";
            columns: ["payment_request_id"];
            isOneToOne: false;
            referencedRelation: "payment_requests";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "referral_commissions_transaction_id_fkey";
            columns: ["transaction_id"];
            isOneToOne: false;
            referencedRelation: "transactions";
            referencedColumns: ["id"];
          }
        ];
      };
      user_sessions: {
        Row: UserSession;
        Insert: Partial<UserSession>;
        Update: Partial<UserSession>;
        Relationships: [
          {
            foreignKeyName: "user_sessions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      provider_health: {
        Row: ProviderHealth;
        Insert: Partial<ProviderHealth>;
        Update: Partial<ProviderHealth>;
        Relationships: [
          {
            foreignKeyName: "provider_health_provider_id_fkey";
            columns: ["provider_id"];
            isOneToOne: false;
            referencedRelation: "providers";
            referencedColumns: ["id"];
          }
        ];
      };
      notices: {
        Row: Notice;
        Insert: Partial<Notice>;
        Update: Partial<Notice>;
        Relationships: [];
      };
      notice_reads: {
        Row: NoticeRead;
        Insert: Partial<NoticeRead> & { notice_id: string; user_id: string };
        Update: Partial<NoticeRead>;
        Relationships: [
          {
            foreignKeyName: "notice_reads_notice_id_fkey";
            columns: ["notice_id"];
            isOneToOne: false;
            referencedRelation: "notices";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "notice_reads_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      order_goals: {
        Row: OrderGoal;
        Insert: Partial<OrderGoal> & { user_id: string; title: string; target_quantity: number };
        Update: Partial<OrderGoal>;
        Relationships: [
          {
            foreignKeyName: "order_goals_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "order_goals_service_id_fkey";
            columns: ["service_id"];
            isOneToOne: false;
            referencedRelation: "services";
            referencedColumns: ["id"];
          }
        ];
      };
      login_streaks: {
        Row: LoginStreak;
        Insert: Partial<LoginStreak> & { user_id: string };
        Update: Partial<LoginStreak>;
        Relationships: [
          {
            foreignKeyName: "login_streaks_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      login_rewards: {
        Row: LoginReward;
        Insert: Partial<LoginReward> & { user_id: string; claim_date: string; streak_day: number; amount: number };
        Update: Partial<LoginReward>;
        Relationships: [
          {
            foreignKeyName: "login_rewards_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      help_articles: {
        Row: HelpArticle;
        Insert: Partial<HelpArticle> & { slug: string; category: HelpArticleCategory; title: string; body: string };
        Update: Partial<HelpArticle>;
        Relationships: [
          {
            foreignKeyName: "help_articles_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      help_article_feedback: {
        Row: HelpArticleFeedback;
        Insert: Partial<HelpArticleFeedback> & { article_id: string; user_id: string; helpful: boolean };
        Update: Partial<HelpArticleFeedback>;
        Relationships: [
          {
            foreignKeyName: "help_article_feedback_article_id_fkey";
            columns: ["article_id"];
            isOneToOne: false;
            referencedRelation: "help_articles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "help_article_feedback_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
    };
    Views: {customer_action_orders:{Row:CustomerOrder & {issue:string;ticket_id:string|null};Relationships:[]};customer_order_index:{Row:CustomerOrder;Relationships:[]};customer_refill_activity:{Row:{id:string;order_id:string;order_number:string;event:string;ticket_id:string|null;created_at:string};Relationships:[]}};
    Functions: {
      claim_order_checks:{Args:Record<never,never>;Returns:Pick<Order,"id"|"provider_id"|"provider_order_id"|"status"|"start_count"|"remain">[]};
      deposit_help:{Args:{p_id:string};Returns:string};
      save_order_batch:{Args:{p_id:string;p_version:number;p_batch:Json};Returns:number};
      delivery_sample:{Args:{p_service:string};Returns:{samples:number;minutes:number|null}[]};
      today_wallet_spend:{Args:{p_currency:string};Returns:number};
      monthly_order_statement:{Args:{p_month:string};Returns:{project:string;order_number:string;posted:string;entry:string;amount:number;currency:string}[]};
      deliver_refill_reminders:{Args:Record<never,never>;Returns:undefined};
      my_payment_reference:{Args:{p_method:string;p_tx:string};Returns:string|null};
      customer_spending:{Args:Record<string,never>;Returns:{category_name:string;currency:string;spent:number;refunded:number}[]};
      service_incident:{Args:{p_service:string};Returns:string|null};
      is_admin: { Args: Record<never, never>; Returns: boolean };
      is_banned: { Args: Record<never, never>; Returns: boolean };
      current_profile: { Args: Record<never, never>; Returns: Profile };
      generate_referral_code: { Args: Record<never, never>; Returns: string };
      get_coupon: { Args: { p_code: string }; Returns: Coupon };
      deduct_order_cost: { Args: { p_order_id: string; p_user_id: string }; Returns: Order };
      order_quote_usd: { Args: { p_user_id: string; p_service_id: string; p_quantity: number; p_coupon: string }; Returns: number };
      create_and_charge_order: {
        Args: {
          p_user_id: string;
          p_order_number: string;
          p_service_id: string;
          p_provider_id: string;
          p_link: string;
          p_quantity: number;
          p_price: number;
          p_coupon: string;
          p_cost: number;
        };
        Returns: Order;
      };
      create_drop_report: {
        Args: { p_order:string; p_request:string; p_count:number|null; p_path:string|null };
        Returns: string;
      };
      create_ticket_with_message: {
        Args: {
          p_ticket_number: string;
          p_subject: string;
          p_priority: string;
          p_category?: string | null;
          p_message: string;
        };
        Returns: Ticket;
      };
      create_ticket_message: {
        Args: { p_ticket_id: string; p_message: string; p_is_staff?: boolean };
        Returns: TicketMessage;
      };
      refund_order: { Args: { p_order_id: string; p_refunded_by: string | null }; Returns: Order };
      create_notification: {
        Args: {
          p_user_id: string;
          p_type: NotificationType;
          p_title: string;
          p_body?: string | null;
          p_link?: string | null;
        };
        Returns: undefined;
      };
      use_coupon: {
        Args: {
          p_user_id: string;
          p_coupon_id: string;
          p_balance_after: number;
          p_currency: string;
          p_description: string;
        };
        Returns: undefined;
      };
      approve_payment: {
        Args: { p_id: string; admin_id: string; p_note?: string };
        Returns: PaymentRequest;
      };
      reject_payment: {
        Args: { p_id: string; admin_id: string; p_reason?: string };
        Returns: PaymentRequest;
      };
      adjust_balance: {
        Args: {
          target_user_id: string;
          amount: number;
          description: string;
          admin_id: string;
          tx_type?: TransactionType;
        };
        Returns: undefined;
      };
      apply_global_profit: {
        Args: { p_percentage: number; p_rounding: string };
        Returns: number;
      };
      sync_refill_evidence: { Args: { p_provider: string; p_flags: Json; p_checked_at: string; p_website: Json }; Returns: number };
      sync_refill_flags: { Args: { p_provider: string; p_flags: Json; p_checked_at: string }; Returns: number };
      sync_provider_services: {
        Args: { p_provider_id: string; p_items: unknown };
        Returns: { imported: number; updated: number }[];
      };
      list_user_sessions: {
        Args: Record<never, never>;
        Returns: {
          id: string;
          created_at: string;
          last_seen_at: string;
          user_agent: string | null;
          city: string | null;
          region: string | null;
          country: string | null;
        }[];
      };
      revoke_user_session: {
        Args: { p_session_id: string };
        Returns: boolean;
      };
      revoke_other_user_sessions: {
        Args: { p_current_session: string };
        Returns: number;
      };
      claim_daily_login_reward: {
        Args: Record<never, never>;
        Returns: Json;
      };
    };
    Enums: {
      app_role: AppRole;
      user_status: UserStatus;
      order_status: OrderStatus;
      payment_status: PaymentStatus;
      ticket_status: TicketStatus;
      transaction_type: TransactionType;
      provider_status: ProviderStatus;
      notification_type: NotificationType;
      log_action: LogAction;
    };
    CompositeTypes: Record<string, never>;
  };
};
