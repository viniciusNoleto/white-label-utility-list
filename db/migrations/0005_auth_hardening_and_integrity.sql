ALTER TABLE "list_records" DROP CONSTRAINT "list_records_created_by_users_id_fk";
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "privacy_accepted_at" timestamp;--> statement-breakpoint
ALTER TABLE "refresh_tokens" ADD COLUMN "revoked_at" timestamp;--> statement-breakpoint
ALTER TABLE "list_records" ADD CONSTRAINT "list_records_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "access_tokens_user_id_idx" ON "access_tokens" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "refresh_tokens_user_id_idx" ON "refresh_tokens" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "refresh_tokens_family_id_idx" ON "refresh_tokens" USING btree ("family_id");--> statement-breakpoint
CREATE INDEX "refresh_tokens_access_token_id_idx" ON "refresh_tokens" USING btree ("access_token_id");--> statement-breakpoint
CREATE INDEX "list_records_created_at_idx" ON "list_records" USING btree ("created_at");--> statement-breakpoint
ALTER TABLE "object_fields" ADD CONSTRAINT "object_fields_object_id_key_unique" UNIQUE("object_id","key");