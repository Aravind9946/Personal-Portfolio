CREATE TYPE "public"."auto_calculate_from" AS ENUM('years_of_experience', 'number_of_skills', 'number_of_projects');--> statement-breakpoint
CREATE TYPE "public"."chip_colour" AS ENUM('normal', 'tinted', 'warm');--> statement-breakpoint
CREATE TYPE "public"."creator_link_type" AS ENUM('youtube_channel', 'blog', 'other');--> statement-breakpoint
CREATE TYPE "public"."file_type" AS ENUM('image', 'video', 'audio');--> statement-breakpoint
CREATE TYPE "public"."publish_status" AS ENUM('draft', 'live');--> statement-breakpoint
CREATE TYPE "public"."read_status" AS ENUM('new', 'read', 'archived');--> statement-breakpoint
CREATE TYPE "public"."reason_for_contact" AS ENUM('job_opportunity', 'freelance_project', 'collaboration', 'just_saying_hi');--> statement-breakpoint
CREATE TYPE "public"."section_name" AS ENUM('about', 'experience', 'skills', 'selected_work', 'before_after', 'contact');--> statement-breakpoint
CREATE TYPE "public"."social_platform" AS ENUM('github', 'linkedin', 'youtube', 'instagram', 'other');--> statement-breakpoint
CREATE TYPE "public"."stored_in" AS ENUM('cloudflare_r2', 'local_disk');--> statement-breakpoint
CREATE TYPE "public"."theme_choice" AS ENUM('dark', 'light', 'system');--> statement-breakpoint
CREATE TYPE "public"."upload_status" AS ENUM('uploading', 'ready', 'rejected');--> statement-breakpoint
CREATE TYPE "public"."view_type" AS ENUM('developer', 'creator');--> statement-breakpoint
CREATE TYPE "public"."work_type" AS ENUM('ad', 'reel', 'short_film', 'ai_film', 'song');--> statement-breakpoint
CREATE TABLE "uploaded_files" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"file_type" "file_type" NOT NULL,
	"stored_in" "stored_in" NOT NULL,
	"storage_path" text NOT NULL,
	"original_file_name" text NOT NULL,
	"file_format" text NOT NULL,
	"file_size_bytes" bigint NOT NULL,
	"width_px" integer,
	"height_px" integer,
	"duration_seconds" numeric(10, 3),
	"alt_text" text DEFAULT '' NOT NULL,
	"upload_status" "upload_status" DEFAULT 'uploading' NOT NULL,
	CONSTRAINT "uploaded_files_storage_path_unique" UNIQUE("storage_path"),
	CONSTRAINT "uploaded_files_file_size_bytes_not_negative" CHECK ("uploaded_files"."file_size_bytes" >= 0),
	CONSTRAINT "uploaded_files_size_px_positive" CHECK (("uploaded_files"."width_px" IS NULL OR "uploaded_files"."width_px" > 0) AND ("uploaded_files"."height_px" IS NULL OR "uploaded_files"."height_px" > 0))
);
--> statement-breakpoint
CREATE TABLE "social_media_links" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"platform_name" "social_platform" NOT NULL,
	"button_text" text NOT NULL,
	"mobile_button_text" text DEFAULT '' NOT NULL,
	"link_url" text DEFAULT '' NOT NULL,
	"display_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "website_settings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"website_title" text DEFAULT '' NOT NULL,
	"seo_description" text DEFAULT '' NOT NULL,
	"share_image_id" uuid,
	"default_theme" "theme_choice" DEFAULT 'dark' NOT NULL,
	"default_view" "view_type" DEFAULT 'developer' NOT NULL,
	"contact_email" text DEFAULT '' NOT NULL,
	"footer_text" text DEFAULT '' NOT NULL,
	"show_open_to_work_badge" boolean DEFAULT false NOT NULL,
	"open_to_work_badge_text" text DEFAULT '' NOT NULL,
	"visible_sections" jsonb DEFAULT '{}'::jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "hero_numbers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"view" "view_type" NOT NULL,
	"number_value" text DEFAULT '' NOT NULL,
	"number_suffix" text DEFAULT '' NOT NULL,
	"label_text" text DEFAULT '' NOT NULL,
	"auto_calculate_from" "auto_calculate_from",
	"display_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "hero_rotating_words" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"view" "view_type" NOT NULL,
	"word_text" text NOT NULL,
	"display_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "hero_section" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"view" "view_type" NOT NULL,
	"headline_text" text DEFAULT '' NOT NULL,
	"intro_paragraph" text DEFAULT '' NOT NULL,
	"main_button_text" text DEFAULT '' NOT NULL,
	"second_button_text" text DEFAULT '' NOT NULL,
	"seo_page_title" text DEFAULT '' NOT NULL,
	"seo_page_description" text DEFAULT '' NOT NULL,
	"share_image_id" uuid,
	CONSTRAINT "hero_section_view_unique" UNIQUE("view")
);
--> statement-breakpoint
CREATE TABLE "my_profile" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"full_name" text DEFAULT '' NOT NULL,
	"greeting_text" text DEFAULT '' NOT NULL,
	"profile_photo_id" uuid
);
--> statement-breakpoint
CREATE TABLE "about_terminal_commands" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"command_text" text NOT NULL,
	"output_lines" text[] DEFAULT '{}'::text[] NOT NULL,
	"is_shown_first" boolean DEFAULT false NOT NULL,
	"display_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "creator_links" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"link_type" "creator_link_type" NOT NULL,
	"title" text DEFAULT '' NOT NULL,
	"subtitle" text DEFAULT '' NOT NULL,
	"link_url" text DEFAULT '' NOT NULL,
	"display_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "creator_passions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"passion_name" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"is_shown_first" boolean DEFAULT false NOT NULL,
	"display_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "section_texts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"view" "view_type" NOT NULL,
	"section_name" "section_name" NOT NULL,
	"small_heading" text DEFAULT '' NOT NULL,
	"main_heading" text DEFAULT '' NOT NULL,
	"paragraphs" text[] DEFAULT '{}'::text[] NOT NULL,
	"extra_details" jsonb DEFAULT '{}'::jsonb NOT NULL,
	CONSTRAINT "section_texts_view_section" UNIQUE("view","section_name")
);
--> statement-breakpoint
CREATE TABLE "work_experience" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"view" "view_type" NOT NULL,
	"job_title" text NOT NULL,
	"company_name" text DEFAULT '' NOT NULL,
	"company_note" text DEFAULT '' NOT NULL,
	"extra_info" text DEFAULT '' NOT NULL,
	"short_description" text DEFAULT '' NOT NULL,
	"badge_text" text DEFAULT '' NOT NULL,
	"start_date" date,
	"end_date" date,
	"is_current_job" boolean DEFAULT false NOT NULL,
	"is_open_by_default" boolean DEFAULT false NOT NULL,
	"publish_status" "publish_status" DEFAULT 'draft' NOT NULL,
	"display_order" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "work_experience_end_after_start" CHECK ("work_experience"."end_date" IS NULL OR "work_experience"."start_date" IS NULL OR "work_experience"."end_date" >= "work_experience"."start_date")
);
--> statement-breakpoint
CREATE TABLE "work_experience_highlights" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"work_experience_id" uuid NOT NULL,
	"title" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"display_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "skill_groups" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"view" "view_type" NOT NULL,
	"group_name" text NOT NULL,
	"intro_text" text DEFAULT '' NOT NULL,
	"display_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "skills" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"view" "view_type" NOT NULL,
	"skill_name" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"skill_group_id" uuid,
	"scrolling_row" smallint,
	"show_as_card" boolean DEFAULT false NOT NULL,
	"chip_colour" "chip_colour" DEFAULT 'normal' NOT NULL,
	"display_order" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "skills_scrolling_row_1_or_2" CHECK ("skills"."scrolling_row" IS NULL OR "skills"."scrolling_row" IN (1, 2))
);
--> statement-breakpoint
CREATE TABLE "before_after_showcase" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"small_heading" text DEFAULT '' NOT NULL,
	"main_heading" text DEFAULT '' NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"before_image_id" uuid,
	"after_image_id" uuid,
	"before_caption" text DEFAULT '' NOT NULL,
	"after_caption" text DEFAULT '' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "creative_works" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"work_type" "work_type" NOT NULL,
	"title" text NOT NULL,
	"credits_text" text DEFAULT '' NOT NULL,
	"video_file_id" uuid,
	"thumbnail_image_id" uuid,
	"audio_file_id" uuid,
	"external_video_url" text DEFAULT '' NOT NULL,
	"placeholder_colour_start" text,
	"placeholder_colour_end" text,
	"is_now_singing" boolean DEFAULT false NOT NULL,
	"publish_status" "publish_status" DEFAULT 'draft' NOT NULL,
	"display_order" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "creative_works_placeholder_colours_hex" CHECK (("creative_works"."placeholder_colour_start" IS NULL OR "creative_works"."placeholder_colour_start" ~ '^#[0-9A-Fa-f]{6}$')
        AND ("creative_works"."placeholder_colour_end" IS NULL OR "creative_works"."placeholder_colour_end" ~ '^#[0-9A-Fa-f]{6}$'))
);
--> statement-breakpoint
CREATE TABLE "dev_projects" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"project_title" text NOT NULL,
	"url_name" text NOT NULL,
	"short_summary" text DEFAULT '' NOT NULL,
	"full_details" text DEFAULT '' NOT NULL,
	"technologies_used" text[] DEFAULT '{}'::text[] NOT NULL,
	"source_code_url" text DEFAULT '' NOT NULL,
	"live_demo_url" text DEFAULT '' NOT NULL,
	"cover_image_id" uuid,
	"is_featured" boolean DEFAULT false NOT NULL,
	"publish_status" "publish_status" DEFAULT 'draft' NOT NULL,
	"display_order" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "dev_projects_url_name_unique" UNIQUE("url_name")
);
--> statement-breakpoint
CREATE TABLE "contact_form_messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"sender_name" text NOT NULL,
	"sender_email" text NOT NULL,
	"reason_for_contact" "reason_for_contact" NOT NULL,
	"interested_in" "view_type" NOT NULL,
	"message_text" text NOT NULL,
	"read_status" "read_status" DEFAULT 'new' NOT NULL,
	"sender_ip_hash" text,
	"sender_browser" text,
	"received_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "website_settings" ADD CONSTRAINT "website_settings_share_image_id_uploaded_files_id_fk" FOREIGN KEY ("share_image_id") REFERENCES "public"."uploaded_files"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hero_section" ADD CONSTRAINT "hero_section_share_image_id_uploaded_files_id_fk" FOREIGN KEY ("share_image_id") REFERENCES "public"."uploaded_files"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "my_profile" ADD CONSTRAINT "my_profile_profile_photo_id_uploaded_files_id_fk" FOREIGN KEY ("profile_photo_id") REFERENCES "public"."uploaded_files"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "work_experience_highlights" ADD CONSTRAINT "work_experience_highlights_work_experience_id_work_experience_id_fk" FOREIGN KEY ("work_experience_id") REFERENCES "public"."work_experience"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "skills" ADD CONSTRAINT "skills_skill_group_id_skill_groups_id_fk" FOREIGN KEY ("skill_group_id") REFERENCES "public"."skill_groups"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "before_after_showcase" ADD CONSTRAINT "before_after_showcase_before_image_id_uploaded_files_id_fk" FOREIGN KEY ("before_image_id") REFERENCES "public"."uploaded_files"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "before_after_showcase" ADD CONSTRAINT "before_after_showcase_after_image_id_uploaded_files_id_fk" FOREIGN KEY ("after_image_id") REFERENCES "public"."uploaded_files"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "creative_works" ADD CONSTRAINT "creative_works_video_file_id_uploaded_files_id_fk" FOREIGN KEY ("video_file_id") REFERENCES "public"."uploaded_files"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "creative_works" ADD CONSTRAINT "creative_works_thumbnail_image_id_uploaded_files_id_fk" FOREIGN KEY ("thumbnail_image_id") REFERENCES "public"."uploaded_files"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "creative_works" ADD CONSTRAINT "creative_works_audio_file_id_uploaded_files_id_fk" FOREIGN KEY ("audio_file_id") REFERENCES "public"."uploaded_files"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dev_projects" ADD CONSTRAINT "dev_projects_cover_image_id_uploaded_files_id_fk" FOREIGN KEY ("cover_image_id") REFERENCES "public"."uploaded_files"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "website_settings_single_row" ON "website_settings" USING btree ((true));--> statement-breakpoint
CREATE INDEX "hero_numbers_view_order" ON "hero_numbers" USING btree ("view","display_order");--> statement-breakpoint
CREATE INDEX "hero_rotating_words_view_order" ON "hero_rotating_words" USING btree ("view","display_order");--> statement-breakpoint
CREATE UNIQUE INDEX "my_profile_single_row" ON "my_profile" USING btree ((true));--> statement-breakpoint
CREATE UNIQUE INDEX "about_terminal_commands_one_shown_first" ON "about_terminal_commands" USING btree ("is_shown_first") WHERE "about_terminal_commands"."is_shown_first";--> statement-breakpoint
CREATE UNIQUE INDEX "creator_passions_one_shown_first" ON "creator_passions" USING btree ("is_shown_first") WHERE "creator_passions"."is_shown_first";--> statement-breakpoint
CREATE INDEX "work_experience_view_order" ON "work_experience" USING btree ("view","display_order");--> statement-breakpoint
CREATE INDEX "work_experience_highlights_job" ON "work_experience_highlights" USING btree ("work_experience_id");--> statement-breakpoint
CREATE INDEX "skill_groups_view_order" ON "skill_groups" USING btree ("view","display_order");--> statement-breakpoint
CREATE INDEX "skills_view_order" ON "skills" USING btree ("view","display_order");--> statement-breakpoint
CREATE INDEX "skills_group" ON "skills" USING btree ("skill_group_id");--> statement-breakpoint
CREATE UNIQUE INDEX "before_after_showcase_single_row" ON "before_after_showcase" USING btree ((true));--> statement-breakpoint
CREATE UNIQUE INDEX "creative_works_one_now_singing" ON "creative_works" USING btree ("is_now_singing") WHERE "creative_works"."is_now_singing";--> statement-breakpoint
CREATE INDEX "contact_form_messages_received" ON "contact_form_messages" USING btree ("received_at");--> statement-breakpoint
CREATE INDEX "contact_form_messages_status" ON "contact_form_messages" USING btree ("read_status");