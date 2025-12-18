CREATE TABLE `clothing_items` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`name` varchar(255) NOT NULL,
	`category` enum('tops','bottoms','outerwear','shoes','accessories') NOT NULL,
	`color` varchar(50) NOT NULL,
	`imageUrl` text NOT NULL,
	`brand` varchar(255),
	`purchaseDate` timestamp,
	`lastWornDate` timestamp,
	`wearCount` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `clothing_items_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `outfits` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`date` timestamp NOT NULL,
	`weather` varchar(50),
	`temperature` int,
	`itemIds` text NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `outfits_id` PRIMARY KEY(`id`)
);
