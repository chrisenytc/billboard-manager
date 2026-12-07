PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_billboards` (
	`id` text PRIMARY KEY NOT NULL,
	`ref_id` text NOT NULL,
	`image_id` text,
	`website_id` text NOT NULL,
	`name` text NOT NULL,
	`location` text NOT NULL,
	`status` text DEFAULT 'created' NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`image_id`) REFERENCES `images`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`website_id`) REFERENCES `websites`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "billboards_status_check" CHECK("__new_billboards"."status" in ('created', 'active', 'paused', 'completed'))
);
--> statement-breakpoint
INSERT INTO `__new_billboards`("id", "ref_id", "image_id", "website_id", "name", "location", "status", "created_at", "updated_at") SELECT "id", "ref_id", "image_id", "website_id", "name", "location", "status", "created_at", "updated_at" FROM `billboards`;--> statement-breakpoint
DROP TABLE `billboards`;--> statement-breakpoint
ALTER TABLE `__new_billboards` RENAME TO `billboards`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE INDEX `billboards_status_idx` ON `billboards` (`status`);