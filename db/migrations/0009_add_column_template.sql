ALTER TABLE "list_columns" ALTER COLUMN "field_key" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "list_columns" ADD COLUMN "template" varchar(500);