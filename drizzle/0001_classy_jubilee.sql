CREATE TABLE `gameRooms` (
	`code` varchar(6) NOT NULL,
	`hostPlayerId` varchar(32) NOT NULL,
	`state` text NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `gameRooms_code` PRIMARY KEY(`code`)
);
--> statement-breakpoint
ALTER TABLE `users` MODIFY COLUMN `role` varchar(16) NOT NULL DEFAULT 'user';