CREATE TABLE "allies" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text DEFAULT '' NOT NULL,
	"image" text NOT NULL,
	"order" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "certificates" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"course_id" integer NOT NULL,
	"enrollment_id" integer NOT NULL,
	"code" text NOT NULL,
	"student_name" text NOT NULL,
	"program_title" text NOT NULL,
	"issued_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "contacts" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"message" text NOT NULL,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "countries" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"code" text NOT NULL,
	"students" text NOT NULL,
	"order" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "courses" (
	"id" serial PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"slug" text NOT NULL,
	"description" text NOT NULL,
	"short_description" text NOT NULL,
	"level" text NOT NULL,
	"category" text NOT NULL,
	"duration" integer NOT NULL,
	"modules" integer NOT NULL,
	"image" text NOT NULL,
	"instructor" text NOT NULL,
	"featured" boolean DEFAULT false,
	"popular" boolean DEFAULT false,
	"new" boolean DEFAULT false,
	"is_live" boolean DEFAULT false,
	"live_details" jsonb,
	"is_disabled" boolean DEFAULT false,
	"coming_soon" boolean DEFAULT false,
	"tech_human_specialization" boolean DEFAULT false,
	"lxp_enrollment_url" text,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "courses_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "email_automation_logs" (
	"id" serial PRIMARY KEY NOT NULL,
	"kind" text NOT NULL,
	"week_index" integer,
	"template_id" integer,
	"send_date" text,
	"recipients" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"subject" text DEFAULT '' NOT NULL,
	"status" text NOT NULL,
	"error_message" text,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "email_automation_settings" (
	"id" serial PRIMARY KEY NOT NULL,
	"enabled" boolean DEFAULT false NOT NULL,
	"recipients" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"cc_recipients" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"bcc_recipients" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"start_date" text DEFAULT '2026-09-14' NOT NULL,
	"send_hour" integer DEFAULT 9 NOT NULL,
	"send_weekday" integer DEFAULT 1 NOT NULL,
	"sender_id" text DEFAULT 'contacto' NOT NULL,
	"active_semester" text DEFAULT 'AD26' NOT NULL,
	"calendar_version" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "email_groups" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"kind" text DEFAULT 'semester' NOT NULL,
	"color" text DEFAULT 'blue' NOT NULL,
	"start_date" text,
	"end_date" text,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "email_week_templates" (
	"id" serial PRIMARY KEY NOT NULL,
	"week_index" integer NOT NULL,
	"label" text NOT NULL,
	"send_date" text,
	"subject" text NOT NULL,
	"body_text" text NOT NULL,
	"body_html" text NOT NULL,
	"enabled" boolean DEFAULT true NOT NULL,
	"group_id" integer,
	"preset_key" text,
	"recipients_override" jsonb,
	"send_hour" integer,
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "email_week_templates_week_index_unique" UNIQUE("week_index")
);
--> statement-breakpoint
CREATE TABLE "enrollments" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"course_id" integer NOT NULL,
	"progress" integer DEFAULT 0 NOT NULL,
	"completed" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "inedito_landing_settings" (
	"id" serial PRIMARY KEY NOT NULL,
	"is_enabled" boolean DEFAULT true NOT NULL,
	"content" jsonb,
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "inedito_reto_settings" (
	"id" serial PRIMARY KEY NOT NULL,
	"video_url" text DEFAULT '' NOT NULL,
	"email_subject" text DEFAULT 'WCA | INÉDITO — Tu acceso al Reto' NOT NULL,
	"email_body_text" text DEFAULT '' NOT NULL,
	"email_body_html" text DEFAULT '' NOT NULL,
	"link_ttl_hours" integer DEFAULT 72 NOT NULL,
	"sender_id" text DEFAULT 'contacto' NOT NULL,
	"from_name" text DEFAULT 'WCA | INÉDITO' NOT NULL,
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "inedito_reto_tokens" (
	"id" serial PRIMARY KEY NOT NULL,
	"token" text NOT NULL,
	"email" text DEFAULT '' NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"is_test" boolean DEFAULT false NOT NULL,
	"expires_at" timestamp,
	"opened_at" timestamp,
	"completed_at" timestamp,
	"created_by" integer,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "inedito_reto_tokens_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "integration_forms" (
	"id" serial PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"slug" text NOT NULL,
	"schema" jsonb NOT NULL,
	"spreadsheet_id" text,
	"spreadsheet_tab" text DEFAULT 'Respuestas',
	"is_published" boolean DEFAULT true NOT NULL,
	"access_mode" text DEFAULT 'public' NOT NULL,
	"allowed_user_ids" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"allow_multiple_submissions" boolean DEFAULT false NOT NULL,
	"icon" text,
	"notify_enabled" boolean DEFAULT true NOT NULL,
	"notify_sender_id" text DEFAULT 'contacto' NOT NULL,
	"notify_recipients" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"pinned_at" timestamp,
	"view_count" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "integration_forms_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "integration_responses" (
	"id" serial PRIMARY KEY NOT NULL,
	"form_id" integer NOT NULL,
	"email" text NOT NULL,
	"answers" jsonb NOT NULL,
	"submitted_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "live_course_registrations" (
	"id" serial PRIMARY KEY NOT NULL,
	"course_id" integer NOT NULL,
	"user_id" integer,
	"first_name" text NOT NULL,
	"last_name" text NOT NULL,
	"email" text NOT NULL,
	"phone_number" text NOT NULL,
	"age" integer NOT NULL,
	"guardian_first_name" text,
	"guardian_last_name" text,
	"guardian_phone_number" text,
	"preferred_modality" text NOT NULL,
	"has_laptop" boolean NOT NULL,
	"registered_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "module_comments" (
	"id" serial PRIMARY KEY NOT NULL,
	"module_id" integer NOT NULL,
	"user_id" integer NOT NULL,
	"body" text NOT NULL,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "module_progress" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"module_id" integer NOT NULL,
	"completed" boolean DEFAULT false NOT NULL,
	"video_progress" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "modules" (
	"id" serial PRIMARY KEY NOT NULL,
	"course_id" integer NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"duration" integer NOT NULL,
	"order" integer NOT NULL,
	"difficulty" text NOT NULL,
	"instructor" text NOT NULL,
	"video_url" text DEFAULT '' NOT NULL,
	"video_parts" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"presentation_url" text DEFAULT '' NOT NULL,
	"resources_url" text DEFAULT '' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "org_chart_people" (
	"id" serial PRIMARY KEY NOT NULL,
	"sede_id" text DEFAULT 'monterrey' NOT NULL,
	"parent_id" integer,
	"direction_key" text NOT NULL,
	"role_kind" text DEFAULT 'member' NOT NULL,
	"name" text NOT NULL,
	"role_title" text DEFAULT '' NOT NULL,
	"email" text,
	"phone" text,
	"photo_url" text,
	"social_links" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "presentation_cards" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"role_title" text NOT NULL,
	"bio" text DEFAULT '' NOT NULL,
	"image" text DEFAULT '' NOT NULL,
	"slug" text NOT NULL,
	"direction" text DEFAULT 'direccion-sede' NOT NULL,
	"theme" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"linked_in" text,
	"instagram" text,
	"twitter" text,
	"github" text,
	"youtube" text,
	"tiktok" text,
	"whatsapp" text,
	"email" text,
	"website" text,
	"links" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"assigned_user_id" integer,
	"is_published" boolean DEFAULT false NOT NULL,
	"pinned_at" timestamp,
	"view_count" integer DEFAULT 0 NOT NULL,
	"order" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "presentation_cards_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "qr_codes" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text DEFAULT '' NOT NULL,
	"target_url" text NOT NULL,
	"short_code" text,
	"use_short_url" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "qr_codes_short_code_unique" UNIQUE("short_code")
);
--> statement-breakpoint
CREATE TABLE "sections" (
	"id" serial PRIMARY KEY NOT NULL,
	"module_id" integer NOT NULL,
	"title" text NOT NULL,
	"content" text NOT NULL,
	"duration" integer NOT NULL,
	"order" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "teams" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"role" text NOT NULL,
	"bio" text NOT NULL,
	"image" text NOT NULL,
	"linked_in" text,
	"github" text,
	"twitter" text,
	"instagram" text,
	"role_color" text DEFAULT 'blue' NOT NULL,
	"order" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "testimonials" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"course_name" text NOT NULL,
	"image" text NOT NULL,
	"text" text NOT NULL,
	"rating" integer NOT NULL,
	"order" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" serial PRIMARY KEY NOT NULL,
	"username" text NOT NULL,
	"email" text NOT NULL,
	"password" text NOT NULL,
	"name" text NOT NULL,
	"role" text DEFAULT 'student' NOT NULL,
	"profile_image" text,
	"bio" text,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "users_username_unique" UNIQUE("username"),
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "certificates" ADD CONSTRAINT "certificates_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "certificates" ADD CONSTRAINT "certificates_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "certificates" ADD CONSTRAINT "certificates_enrollment_id_enrollments_id_fk" FOREIGN KEY ("enrollment_id") REFERENCES "public"."enrollments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enrollments" ADD CONSTRAINT "enrollments_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enrollments" ADD CONSTRAINT "enrollments_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inedito_reto_tokens" ADD CONSTRAINT "inedito_reto_tokens_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "integration_responses" ADD CONSTRAINT "integration_responses_form_id_integration_forms_id_fk" FOREIGN KEY ("form_id") REFERENCES "public"."integration_forms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "live_course_registrations" ADD CONSTRAINT "live_course_registrations_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "live_course_registrations" ADD CONSTRAINT "live_course_registrations_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "module_comments" ADD CONSTRAINT "module_comments_module_id_modules_id_fk" FOREIGN KEY ("module_id") REFERENCES "public"."modules"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "module_comments" ADD CONSTRAINT "module_comments_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "module_progress" ADD CONSTRAINT "module_progress_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "module_progress" ADD CONSTRAINT "module_progress_module_id_modules_id_fk" FOREIGN KEY ("module_id") REFERENCES "public"."modules"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "modules" ADD CONSTRAINT "modules_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "presentation_cards" ADD CONSTRAINT "presentation_cards_assigned_user_id_users_id_fk" FOREIGN KEY ("assigned_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sections" ADD CONSTRAINT "sections_module_id_modules_id_fk" FOREIGN KEY ("module_id") REFERENCES "public"."modules"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "certificates_user_course_unique" ON "certificates" USING btree ("user_id","course_id");--> statement-breakpoint
CREATE UNIQUE INDEX "certificates_code_unique" ON "certificates" USING btree ("code");--> statement-breakpoint
CREATE UNIQUE INDEX "integration_responses_form_email_unique" ON "integration_responses" USING btree ("form_id","email");--> statement-breakpoint
CREATE UNIQUE INDEX "module_progress_user_module_unique" ON "module_progress" USING btree ("user_id","module_id");--> statement-breakpoint
CREATE UNIQUE INDEX "presentation_cards_assigned_user_unique" ON "presentation_cards" USING btree ("assigned_user_id");