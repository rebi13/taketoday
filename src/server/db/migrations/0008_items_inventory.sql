CREATE TYPE "public"."costume_anchor" AS ENUM('head', 'body', 'paws');--> statement-breakpoint
CREATE TYPE "public"."item_acquisition" AS ENUM('starter', 'shop');--> statement-breakpoint
CREATE TYPE "public"."item_category" AS ENUM('wallpaper', 'floor', 'window_view', 'furniture_large', 'furniture', 'prop', 'costume');--> statement-breakpoint
CREATE TYPE "public"."room_slot_key" AS ENUM('wallpaper', 'floor', 'window', 'wall_deco_1', 'wall_deco_2', 'furniture_left', 'furniture_right', 'floor_deco_1', 'floor_deco_2', 'costume');--> statement-breakpoint
CREATE TYPE "public"."slot_type" AS ENUM('wallpaper', 'floor', 'window', 'furniture_left', 'furniture_right', 'wall_deco', 'floor_deco', 'costume');--> statement-breakpoint
CREATE TABLE "inventories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"item_id" text NOT NULL,
	"acquired_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "inventories_user_item_unique" UNIQUE("user_id","item_id")
);
--> statement-breakpoint
CREATE TABLE "item_sets" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"sort_order" smallint NOT NULL
);
--> statement-breakpoint
CREATE TABLE "items" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"slot_type" "slot_type" NOT NULL,
	"category" "item_category" NOT NULL,
	"price" integer NOT NULL,
	"acquisition" "item_acquisition" NOT NULL,
	"set_id" text,
	"costume_anchor" "costume_anchor",
	"asset_path" text,
	"sort_order" smallint NOT NULL,
	CONSTRAINT "items_price_non_negative" CHECK ("items"."price" >= 0),
	CONSTRAINT "items_starter_free" CHECK (("items"."acquisition" = 'starter') = ("items"."price" = 0)),
	CONSTRAINT "items_costume_anchor" CHECK (("items"."slot_type" = 'costume') = ("items"."costume_anchor" is not null))
);
--> statement-breakpoint
CREATE TABLE "room_placements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"slot_key" "room_slot_key" NOT NULL,
	"item_id" text NOT NULL,
	"x" real,
	"y" real,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "room_placements_coords_range" CHECK (("room_placements"."x" is null or "room_placements"."x" between 0 and 100) and ("room_placements"."y" is null or "room_placements"."y" between 0 and 100))
);
--> statement-breakpoint
ALTER TABLE "inventories" ADD CONSTRAINT "inventories_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inventories" ADD CONSTRAINT "inventories_item_id_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."items"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "items" ADD CONSTRAINT "items_set_id_item_sets_id_fk" FOREIGN KEY ("set_id") REFERENCES "public"."item_sets"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "room_placements" ADD CONSTRAINT "room_placements_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "room_placements" ADD CONSTRAINT "room_placements_inventory_fk" FOREIGN KEY ("user_id","item_id") REFERENCES "public"."inventories"("user_id","item_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "room_placements_user_slot_unique" ON "room_placements" USING btree ("user_id","slot_key");--> statement-breakpoint
CREATE UNIQUE INDEX "room_placements_user_item_unique" ON "room_placements" USING btree ("user_id","item_id");