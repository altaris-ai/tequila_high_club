CREATE TABLE "add_yours_chains" (
	"id" serial PRIMARY KEY NOT NULL,
	"creator_id" integer NOT NULL,
	"prompt" text NOT NULL,
	"emoji" text DEFAULT '✨',
	"participant_count" integer DEFAULT 0,
	"view_count" integer DEFAULT 0,
	"is_active" boolean DEFAULT true,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "add_yours_participations" (
	"id" serial PRIMARY KEY NOT NULL,
	"chain_id" integer NOT NULL,
	"user_id" integer NOT NULL,
	"story_id" integer NOT NULL,
	"participated_at" timestamp DEFAULT now(),
	CONSTRAINT "add_yours_participations_chain_id_user_id_unique" UNIQUE("chain_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "collection_posts" (
	"id" serial PRIMARY KEY NOT NULL,
	"collection_id" integer NOT NULL,
	"post_id" integer NOT NULL,
	"added_at" timestamp DEFAULT now(),
	CONSTRAINT "collection_posts_collection_id_post_id_unique" UNIQUE("collection_id","post_id")
);
--> statement-breakpoint
CREATE TABLE "comment_likes" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"comment_id" integer NOT NULL,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "comment_likes_user_id_comment_id_unique" UNIQUE("user_id","comment_id")
);
--> statement-breakpoint
CREATE TABLE "content_tags" (
	"id" serial PRIMARY KEY NOT NULL,
	"post_id" integer NOT NULL,
	"tag_category" text NOT NULL,
	"tag_value" text NOT NULL,
	"confidence" real DEFAULT 1,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "email_log" (
	"id" serial PRIMARY KEY NOT NULL,
	"recipient_email" varchar(255) NOT NULL,
	"subject" varchar(500) NOT NULL,
	"status" varchar(50) DEFAULT 'queued' NOT NULL,
	"error_message" text,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "in_app_notifications" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"type" varchar(50) NOT NULL,
	"title" varchar(255) NOT NULL,
	"body" text,
	"data" jsonb,
	"is_read" boolean DEFAULT false,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "live_shopping_cart" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "live_shopping_cart_user_id_unique" UNIQUE("user_id")
);
--> statement-breakpoint
CREATE TABLE "live_shopping_cart_items" (
	"id" serial PRIMARY KEY NOT NULL,
	"cart_id" integer NOT NULL,
	"product_id" integer NOT NULL,
	"stream_id" integer,
	"quantity" integer DEFAULT 1 NOT NULL,
	"added_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "live_shopping_order_items" (
	"id" serial PRIMARY KEY NOT NULL,
	"order_id" integer NOT NULL,
	"product_id" integer NOT NULL,
	"product_name" text NOT NULL,
	"quantity" integer DEFAULT 1 NOT NULL,
	"unit_price" real NOT NULL,
	"total_price" real NOT NULL,
	"special_price" real
);
--> statement-breakpoint
CREATE TABLE "live_shopping_orders" (
	"id" serial PRIMARY KEY NOT NULL,
	"buyer_id" integer NOT NULL,
	"seller_id" integer NOT NULL,
	"stream_id" integer,
	"status" text DEFAULT 'pending' NOT NULL,
	"total_amount" real NOT NULL,
	"platform_fee" real NOT NULL,
	"seller_payout" real NOT NULL,
	"stripe_payment_intent_id" text,
	"stripe_checkout_session_id" text,
	"shipping_name" text,
	"shipping_address" text,
	"shipping_city" text,
	"shipping_state" text,
	"shipping_zip" text,
	"shipping_country" text,
	"tracking_number" text,
	"tracking_url" text,
	"notes" text,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	"paid_at" timestamp,
	"shipped_at" timestamp,
	"delivered_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "live_shopping_products" (
	"id" serial PRIMARY KEY NOT NULL,
	"seller_id" integer NOT NULL,
	"tequila_id" integer,
	"name" text NOT NULL,
	"description" text,
	"image_url" text,
	"price" real NOT NULL,
	"compare_at_price" real,
	"stock" integer DEFAULT 0,
	"category" text,
	"is_active" boolean DEFAULT true,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "live_shopping_sellers" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"business_name" text NOT NULL,
	"business_type" text NOT NULL,
	"description" text,
	"logo_url" text,
	"website_url" text,
	"status" text DEFAULT 'pending' NOT NULL,
	"admin_notes" text,
	"stripe_connect_account_id" text,
	"stripe_connect_onboarded" boolean DEFAULT false,
	"verified_at" timestamp,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "live_shopping_sellers_user_id_unique" UNIQUE("user_id")
);
--> statement-breakpoint
CREATE TABLE "live_stream_products" (
	"id" serial PRIMARY KEY NOT NULL,
	"stream_id" integer NOT NULL,
	"product_id" integer NOT NULL,
	"display_order" integer DEFAULT 0,
	"special_price" real,
	"is_flash_deal" boolean DEFAULT false,
	"flash_deal_ends_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "negative_feedback" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"target_type" text NOT NULL,
	"target_id" integer NOT NULL,
	"feedback_type" text NOT NULL,
	"reason" text,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "negative_feedback_user_id_target_type_target_id_unique" UNIQUE("user_id","target_type","target_id")
);
--> statement-breakpoint
CREATE TABLE "onboarding_preferences" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"favorite_types" text[],
	"experience_level" text,
	"interests" text[],
	"followed_topics" text[],
	"completed_at" timestamp,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "onboarding_preferences_user_id_unique" UNIQUE("user_id")
);
--> statement-breakpoint
CREATE TABLE "payment_audit_log" (
	"id" serial PRIMARY KEY NOT NULL,
	"event_type" varchar(100) NOT NULL,
	"shot_gift_id" integer,
	"user_id" integer,
	"stripe_event_id" varchar(255),
	"amount" numeric(10, 2),
	"status" varchar(50),
	"error_message" text,
	"metadata" jsonb,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "pinned_posts" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"post_id" integer NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"pinned_at" timestamp DEFAULT now(),
	CONSTRAINT "pinned_posts_user_id_post_id_unique" UNIQUE("user_id","post_id")
);
--> statement-breakpoint
CREATE TABLE "post_impressions" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"post_id" integer NOT NULL,
	"impression_type" text NOT NULL,
	"dwell_time" integer,
	"engaged" boolean DEFAULT false,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "post_impressions_user_id_post_id_impression_type_unique" UNIQUE("user_id","post_id","impression_type")
);
--> statement-breakpoint
CREATE TABLE "post_reactions" (
	"id" serial PRIMARY KEY NOT NULL,
	"post_id" integer NOT NULL,
	"user_id" integer NOT NULL,
	"emoji" text NOT NULL,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "post_reactions_user_id_post_id_emoji_unique" UNIQUE("user_id","post_id","emoji")
);
--> statement-breakpoint
CREATE TABLE "profile_analytics_daily" (
	"id" serial PRIMARY KEY NOT NULL,
	"date" date NOT NULL,
	"total_profile_views" integer DEFAULT 0 NOT NULL,
	"unique_profile_views" integer DEFAULT 0 NOT NULL,
	"total_shares" integer DEFAULT 0 NOT NULL,
	"qr_scans" integer DEFAULT 0 NOT NULL,
	"link_copies" integer DEFAULT 0 NOT NULL,
	"social_shares" integer DEFAULT 0 NOT NULL,
	"new_verified_profiles" integer DEFAULT 0 NOT NULL,
	"profile_completion_avg" real DEFAULT 0,
	"highlights_created" integer DEFAULT 0 NOT NULL,
	"achievements_unlocked" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "profile_highlights" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"title" text NOT NULL,
	"cover_image_url" text,
	"story_ids" integer[] DEFAULT '{}',
	"order_index" integer DEFAULT 0 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "profile_shares" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"share_type" text NOT NULL,
	"referral_code" text,
	"click_count" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "profile_views" (
	"id" serial PRIMARY KEY NOT NULL,
	"viewed_user_id" integer NOT NULL,
	"viewer_user_id" integer,
	"viewer_ip" text,
	"source" text DEFAULT 'direct' NOT NULL,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "rate_limits" (
	"id" serial PRIMARY KEY NOT NULL,
	"key" varchar(255) NOT NULL,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "refund_requests" (
	"id" serial PRIMARY KEY NOT NULL,
	"shot_gift_id" integer NOT NULL,
	"user_id" integer NOT NULL,
	"reason" text NOT NULL,
	"status" varchar(50) DEFAULT 'pending' NOT NULL,
	"admin_notes" text,
	"stripe_refund_id" varchar(255),
	"created_at" timestamp DEFAULT now(),
	"resolved_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "reposts" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"original_post_id" integer NOT NULL,
	"quote_content" text,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "reposts_user_id_original_post_id_unique" UNIQUE("user_id","original_post_id")
);
--> statement-breakpoint
CREATE TABLE "save_collections" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"cover_image" text,
	"is_private" boolean DEFAULT true,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "share_analytics" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"post_id" integer NOT NULL,
	"share_destination" text NOT NULL,
	"recipient_id" integer,
	"metadata" jsonb,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "shot_gift_items" (
	"id" serial PRIMARY KEY NOT NULL,
	"shot_gift_id" integer NOT NULL,
	"item_name" varchar(255) NOT NULL,
	"item_category" varchar(50) NOT NULL,
	"quantity" integer DEFAULT 1 NOT NULL,
	"redeemed_quantity" integer DEFAULT 0 NOT NULL,
	"unit_price" numeric(10, 2) NOT NULL,
	"total_price" numeric(10, 2) NOT NULL,
	"description" text,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "story_countdown_reminders" (
	"id" serial PRIMARY KEY NOT NULL,
	"countdown_id" integer NOT NULL,
	"user_id" integer NOT NULL,
	"set_at" timestamp DEFAULT now(),
	CONSTRAINT "story_countdown_reminders_countdown_id_user_id_unique" UNIQUE("countdown_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "story_countdowns" (
	"id" serial PRIMARY KEY NOT NULL,
	"story_id" integer NOT NULL,
	"title" text NOT NULL,
	"end_time" timestamp NOT NULL,
	"reminder_count" integer DEFAULT 0,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "story_link_clicks" (
	"id" serial PRIMARY KEY NOT NULL,
	"link_id" integer NOT NULL,
	"user_id" integer,
	"clicked_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "story_links" (
	"id" serial PRIMARY KEY NOT NULL,
	"story_id" integer NOT NULL,
	"url" text NOT NULL,
	"title" text,
	"thumbnail_url" text,
	"click_count" integer DEFAULT 0,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "story_poll_votes" (
	"id" serial PRIMARY KEY NOT NULL,
	"poll_id" integer NOT NULL,
	"user_id" integer NOT NULL,
	"selected_option" text NOT NULL,
	"voted_at" timestamp DEFAULT now(),
	CONSTRAINT "story_poll_votes_poll_id_user_id_unique" UNIQUE("poll_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "story_polls" (
	"id" serial PRIMARY KEY NOT NULL,
	"story_id" integer NOT NULL,
	"question" text NOT NULL,
	"options" json NOT NULL,
	"votes" json DEFAULT '{}'::json,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "story_quiz_attempts" (
	"id" serial PRIMARY KEY NOT NULL,
	"quiz_id" integer NOT NULL,
	"user_id" integer NOT NULL,
	"selected_option" integer NOT NULL,
	"is_correct" boolean NOT NULL,
	"attempted_at" timestamp DEFAULT now(),
	CONSTRAINT "story_quiz_attempts_quiz_id_user_id_unique" UNIQUE("quiz_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "story_quizzes" (
	"id" serial PRIMARY KEY NOT NULL,
	"story_id" integer NOT NULL,
	"question" text NOT NULL,
	"options" json NOT NULL,
	"correct_answer" integer NOT NULL,
	"attempts" json DEFAULT '{}'::json,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "story_slider_responses" (
	"id" serial PRIMARY KEY NOT NULL,
	"slider_id" integer NOT NULL,
	"user_id" integer NOT NULL,
	"value" real NOT NULL,
	"responded_at" timestamp DEFAULT now(),
	CONSTRAINT "story_slider_responses_slider_id_user_id_unique" UNIQUE("slider_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "story_sliders" (
	"id" serial PRIMARY KEY NOT NULL,
	"story_id" integer NOT NULL,
	"question" text NOT NULL,
	"emoji" text DEFAULT '😍',
	"average_value" real DEFAULT 0,
	"response_count" integer DEFAULT 0,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "stripe_webhook_events" (
	"id" serial PRIMARY KEY NOT NULL,
	"event_id" varchar(255) NOT NULL,
	"event_type" varchar(100) NOT NULL,
	"processed_at" timestamp DEFAULT now(),
	CONSTRAINT "stripe_webhook_events_event_id_unique" UNIQUE("event_id")
);
--> statement-breakpoint
CREATE TABLE "user_app_settings" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"price_alerts" boolean DEFAULT true,
	"new_masterclasses" boolean DEFAULT true,
	"club_updates" boolean DEFAULT false,
	"profile_visibility" text DEFAULT 'public',
	"data_sharing" boolean DEFAULT false,
	"two_factor_auth" boolean DEFAULT false,
	"language" text DEFAULT 'English',
	"currency" text DEFAULT 'USD',
	"measurement_units" text DEFAULT 'Imperial',
	"offline_mode" boolean DEFAULT true,
	"auto_play_videos" boolean DEFAULT true,
	"reduce_motion" boolean DEFAULT false,
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "user_app_settings_user_id_unique" UNIQUE("user_id")
);
--> statement-breakpoint
CREATE TABLE "user_blocks" (
	"id" serial PRIMARY KEY NOT NULL,
	"blocker_id" integer NOT NULL,
	"blocked_id" integer NOT NULL,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "user_blocks_blocker_id_blocked_id_unique" UNIQUE("blocker_id","blocked_id")
);
--> statement-breakpoint
CREATE TABLE "user_interest_scores" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"category" text NOT NULL,
	"value" text NOT NULL,
	"score" real DEFAULT 0 NOT NULL,
	"interaction_count" integer DEFAULT 0 NOT NULL,
	"last_updated" timestamp DEFAULT now(),
	CONSTRAINT "user_interest_scores_user_id_category_value_unique" UNIQUE("user_id","category","value")
);
--> statement-breakpoint
CREATE TABLE "user_profiles" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"is_verified" boolean DEFAULT false NOT NULL,
	"verified_at" timestamp,
	"category" text DEFAULT 'Tequila Enthusiast',
	"bio" text,
	"location" text,
	"website" text,
	"favorite_tequila" text,
	"bottles_scanned" integer DEFAULT 0 NOT NULL,
	"reviews_written" integer DEFAULT 0 NOT NULL,
	"favorites_count" integer DEFAULT 0 NOT NULL,
	"completion_percentage" integer DEFAULT 0 NOT NULL,
	"has_active_story" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "user_profiles_user_id_unique" UNIQUE("user_id")
);
--> statement-breakpoint
CREATE TABLE "watch_time_events" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"post_id" integer NOT NULL,
	"watch_duration" integer NOT NULL,
	"total_duration" integer NOT NULL,
	"completion_rate" real NOT NULL,
	"loops" integer DEFAULT 0,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
ALTER TABLE "community_posts" ADD COLUMN "is_pinned" boolean DEFAULT false;--> statement-breakpoint
ALTER TABLE "community_posts" ADD COLUMN "is_archived" boolean DEFAULT false;--> statement-breakpoint
ALTER TABLE "community_posts" ADD COLUMN "hide_like_count" boolean DEFAULT false;--> statement-breakpoint
ALTER TABLE "community_posts" ADD COLUMN "comments_disabled" boolean DEFAULT false;--> statement-breakpoint
ALTER TABLE "live_streams" ADD COLUMN "is_featured" boolean DEFAULT false;--> statement-breakpoint
ALTER TABLE "shot_gifts" ADD COLUMN "occasion" varchar(50);--> statement-breakpoint
ALTER TABLE "shot_gifts" ADD COLUMN "tip_amount" numeric(10, 2) DEFAULT '0';--> statement-breakpoint
ALTER TABLE "shot_gifts" ADD COLUMN "idempotency_key" varchar(100);--> statement-breakpoint
ALTER TABLE "stories" ADD COLUMN "is_close_friends" boolean DEFAULT false;--> statement-breakpoint
ALTER TABLE "venues" ADD COLUMN "owner_user_id" integer;--> statement-breakpoint
ALTER TABLE "add_yours_chains" ADD CONSTRAINT "add_yours_chains_creator_id_users_id_fk" FOREIGN KEY ("creator_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "add_yours_participations" ADD CONSTRAINT "add_yours_participations_chain_id_add_yours_chains_id_fk" FOREIGN KEY ("chain_id") REFERENCES "public"."add_yours_chains"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "add_yours_participations" ADD CONSTRAINT "add_yours_participations_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "add_yours_participations" ADD CONSTRAINT "add_yours_participations_story_id_stories_id_fk" FOREIGN KEY ("story_id") REFERENCES "public"."stories"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "collection_posts" ADD CONSTRAINT "collection_posts_collection_id_save_collections_id_fk" FOREIGN KEY ("collection_id") REFERENCES "public"."save_collections"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "collection_posts" ADD CONSTRAINT "collection_posts_post_id_community_posts_id_fk" FOREIGN KEY ("post_id") REFERENCES "public"."community_posts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "comment_likes" ADD CONSTRAINT "comment_likes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "comment_likes" ADD CONSTRAINT "comment_likes_comment_id_post_comments_id_fk" FOREIGN KEY ("comment_id") REFERENCES "public"."post_comments"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_tags" ADD CONSTRAINT "content_tags_post_id_community_posts_id_fk" FOREIGN KEY ("post_id") REFERENCES "public"."community_posts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "in_app_notifications" ADD CONSTRAINT "in_app_notifications_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "live_shopping_cart" ADD CONSTRAINT "live_shopping_cart_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "live_shopping_cart_items" ADD CONSTRAINT "live_shopping_cart_items_cart_id_live_shopping_cart_id_fk" FOREIGN KEY ("cart_id") REFERENCES "public"."live_shopping_cart"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "live_shopping_cart_items" ADD CONSTRAINT "live_shopping_cart_items_product_id_live_shopping_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."live_shopping_products"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "live_shopping_cart_items" ADD CONSTRAINT "live_shopping_cart_items_stream_id_live_streams_id_fk" FOREIGN KEY ("stream_id") REFERENCES "public"."live_streams"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "live_shopping_order_items" ADD CONSTRAINT "live_shopping_order_items_order_id_live_shopping_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."live_shopping_orders"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "live_shopping_order_items" ADD CONSTRAINT "live_shopping_order_items_product_id_live_shopping_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."live_shopping_products"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "live_shopping_orders" ADD CONSTRAINT "live_shopping_orders_buyer_id_users_id_fk" FOREIGN KEY ("buyer_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "live_shopping_orders" ADD CONSTRAINT "live_shopping_orders_seller_id_live_shopping_sellers_id_fk" FOREIGN KEY ("seller_id") REFERENCES "public"."live_shopping_sellers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "live_shopping_orders" ADD CONSTRAINT "live_shopping_orders_stream_id_live_streams_id_fk" FOREIGN KEY ("stream_id") REFERENCES "public"."live_streams"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "live_shopping_products" ADD CONSTRAINT "live_shopping_products_seller_id_live_shopping_sellers_id_fk" FOREIGN KEY ("seller_id") REFERENCES "public"."live_shopping_sellers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "live_shopping_products" ADD CONSTRAINT "live_shopping_products_tequila_id_tequilas_id_fk" FOREIGN KEY ("tequila_id") REFERENCES "public"."tequilas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "live_shopping_sellers" ADD CONSTRAINT "live_shopping_sellers_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "live_stream_products" ADD CONSTRAINT "live_stream_products_stream_id_live_streams_id_fk" FOREIGN KEY ("stream_id") REFERENCES "public"."live_streams"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "live_stream_products" ADD CONSTRAINT "live_stream_products_product_id_live_shopping_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."live_shopping_products"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "negative_feedback" ADD CONSTRAINT "negative_feedback_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "onboarding_preferences" ADD CONSTRAINT "onboarding_preferences_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payment_audit_log" ADD CONSTRAINT "payment_audit_log_shot_gift_id_shot_gifts_id_fk" FOREIGN KEY ("shot_gift_id") REFERENCES "public"."shot_gifts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payment_audit_log" ADD CONSTRAINT "payment_audit_log_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pinned_posts" ADD CONSTRAINT "pinned_posts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pinned_posts" ADD CONSTRAINT "pinned_posts_post_id_community_posts_id_fk" FOREIGN KEY ("post_id") REFERENCES "public"."community_posts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "post_impressions" ADD CONSTRAINT "post_impressions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "post_impressions" ADD CONSTRAINT "post_impressions_post_id_community_posts_id_fk" FOREIGN KEY ("post_id") REFERENCES "public"."community_posts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "post_reactions" ADD CONSTRAINT "post_reactions_post_id_community_posts_id_fk" FOREIGN KEY ("post_id") REFERENCES "public"."community_posts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "post_reactions" ADD CONSTRAINT "post_reactions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profile_highlights" ADD CONSTRAINT "profile_highlights_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profile_shares" ADD CONSTRAINT "profile_shares_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profile_views" ADD CONSTRAINT "profile_views_viewed_user_id_users_id_fk" FOREIGN KEY ("viewed_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profile_views" ADD CONSTRAINT "profile_views_viewer_user_id_users_id_fk" FOREIGN KEY ("viewer_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "refund_requests" ADD CONSTRAINT "refund_requests_shot_gift_id_shot_gifts_id_fk" FOREIGN KEY ("shot_gift_id") REFERENCES "public"."shot_gifts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "refund_requests" ADD CONSTRAINT "refund_requests_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reposts" ADD CONSTRAINT "reposts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reposts" ADD CONSTRAINT "reposts_original_post_id_community_posts_id_fk" FOREIGN KEY ("original_post_id") REFERENCES "public"."community_posts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "save_collections" ADD CONSTRAINT "save_collections_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "share_analytics" ADD CONSTRAINT "share_analytics_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "share_analytics" ADD CONSTRAINT "share_analytics_post_id_community_posts_id_fk" FOREIGN KEY ("post_id") REFERENCES "public"."community_posts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "share_analytics" ADD CONSTRAINT "share_analytics_recipient_id_users_id_fk" FOREIGN KEY ("recipient_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shot_gift_items" ADD CONSTRAINT "shot_gift_items_shot_gift_id_shot_gifts_id_fk" FOREIGN KEY ("shot_gift_id") REFERENCES "public"."shot_gifts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "story_countdown_reminders" ADD CONSTRAINT "story_countdown_reminders_countdown_id_story_countdowns_id_fk" FOREIGN KEY ("countdown_id") REFERENCES "public"."story_countdowns"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "story_countdown_reminders" ADD CONSTRAINT "story_countdown_reminders_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "story_countdowns" ADD CONSTRAINT "story_countdowns_story_id_stories_id_fk" FOREIGN KEY ("story_id") REFERENCES "public"."stories"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "story_link_clicks" ADD CONSTRAINT "story_link_clicks_link_id_story_links_id_fk" FOREIGN KEY ("link_id") REFERENCES "public"."story_links"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "story_link_clicks" ADD CONSTRAINT "story_link_clicks_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "story_links" ADD CONSTRAINT "story_links_story_id_stories_id_fk" FOREIGN KEY ("story_id") REFERENCES "public"."stories"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "story_poll_votes" ADD CONSTRAINT "story_poll_votes_poll_id_story_polls_id_fk" FOREIGN KEY ("poll_id") REFERENCES "public"."story_polls"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "story_poll_votes" ADD CONSTRAINT "story_poll_votes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "story_polls" ADD CONSTRAINT "story_polls_story_id_stories_id_fk" FOREIGN KEY ("story_id") REFERENCES "public"."stories"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "story_quiz_attempts" ADD CONSTRAINT "story_quiz_attempts_quiz_id_story_quizzes_id_fk" FOREIGN KEY ("quiz_id") REFERENCES "public"."story_quizzes"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "story_quiz_attempts" ADD CONSTRAINT "story_quiz_attempts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "story_quizzes" ADD CONSTRAINT "story_quizzes_story_id_stories_id_fk" FOREIGN KEY ("story_id") REFERENCES "public"."stories"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "story_slider_responses" ADD CONSTRAINT "story_slider_responses_slider_id_story_sliders_id_fk" FOREIGN KEY ("slider_id") REFERENCES "public"."story_sliders"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "story_slider_responses" ADD CONSTRAINT "story_slider_responses_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "story_sliders" ADD CONSTRAINT "story_sliders_story_id_stories_id_fk" FOREIGN KEY ("story_id") REFERENCES "public"."stories"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_app_settings" ADD CONSTRAINT "user_app_settings_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_blocks" ADD CONSTRAINT "user_blocks_blocker_id_users_id_fk" FOREIGN KEY ("blocker_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_blocks" ADD CONSTRAINT "user_blocks_blocked_id_users_id_fk" FOREIGN KEY ("blocked_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_interest_scores" ADD CONSTRAINT "user_interest_scores_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_profiles" ADD CONSTRAINT "user_profiles_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "watch_time_events" ADD CONSTRAINT "watch_time_events_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "watch_time_events" ADD CONSTRAINT "watch_time_events_post_id_community_posts_id_fk" FOREIGN KEY ("post_id") REFERENCES "public"."community_posts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "venues" ADD CONSTRAINT "venues_owner_user_id_users_id_fk" FOREIGN KEY ("owner_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;