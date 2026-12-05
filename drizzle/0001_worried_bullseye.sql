CREATE TABLE `analysis_metrics` (
	`id` int AUTO_INCREMENT NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`riskLevel` enum('SAFE','SUSPICIOUS','LIKELY_SCAM') NOT NULL,
	`engine` enum('LLM','rule-based') NOT NULL,
	`model` varchar(80),
	`latencyMs` int NOT NULL,
	`inputTokens` int NOT NULL DEFAULT 0,
	`outputTokens` int NOT NULL DEFAULT 0,
	CONSTRAINT `analysis_metrics_id` PRIMARY KEY(`id`)
);
