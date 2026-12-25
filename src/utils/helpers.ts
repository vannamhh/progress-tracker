/**
 * Remove code blocks from content to avoid counting tasks inside them
 * @param content - Content with potential code blocks
 * @returns Content without code blocks
 */
export function removeCodeBlocks(content: string): string {
	// Remove fenced code blocks (```)
	let result = content.replace(/```[\s\S]*?```/g, '');
	
	// Remove inline code blocks (`)
	result = result.replace(/`[^`\n]+`/g, '');
	
	return result;
}

// ============================================================================
// Checkbox Parsing
// ============================================================================

/**
 * A list item that starts with a checkbox: exactly one character between the
 * brackets, followed by whitespace or the end of the line. This excludes links
 * such as "- [[Note]]" and "- [text](url)". Items inside blockquotes match too.
 */
const CHECKBOX_PATTERN = /^((?:\s*>)*\s*[-*+] )\[([^\[\]])\](?=\s|$)/u;

/**
 * Parts of a list item that starts with a checkbox
 */
export interface ParsedCheckbox {
	prefix: string; // Everything before the checkbox, e.g. "\t- "
	state: string; // Character between the brackets
	rest: string; // Everything after the checkbox
}

/**
 * Parse the checkbox at the start of a list item
 * @param line - Single line of Markdown
 * @returns Parsed parts, or null if the line has no checkbox
 */
export function parseCheckbox(line: string): ParsedCheckbox | null {
	const match = line.match(CHECKBOX_PATTERN);
	if (!match) return null;

	return {
		prefix: match[1],
		state: match[2],
		rest: line.substring(match[0].length),
	};
}

/**
 * Parse the checkbox of a Kanban card line. Cards always use the "-" marker.
 * @param line - Single line of a Kanban board
 * @returns Parsed parts, or null if the line has no card checkbox
 */
export function parseCardCheckbox(line: string): ParsedCheckbox | null {
	const checkbox = parseCheckbox(line);
	return checkbox?.prefix.trim() === "-" ? checkbox : null;
}

// ============================================================================
// Task Counting
// ============================================================================

/**
 * Interface for task count results
 */
export interface TaskCounts {
	incomplete: number;
	completed: number;
	customStates: number;
	total: number;
}

/**
 * Count all tasks in content with support for custom checkbox states
 * @param content - Content to parse
 * @param enableCustomCheckboxStates - Whether to use enhanced counting for custom states
 * @returns TaskCounts object with breakdown of task states
 */
export function countAllTasks(content: string, enableCustomCheckboxStates: boolean): TaskCounts {
	const taskCounts = countTasksByCheckboxState(content);
	const incomplete = taskCounts[" "] || 0;
	let completed = taskCounts["x"] || 0;
	let customStates = 0;
	
	if (enableCustomCheckboxStates) {
		// Count all custom states
		for (const [state, count] of Object.entries(taskCounts)) {
			if (state !== " " && state !== "x" && state.trim() !== "") {
				customStates += count;
			}
		}
	} else {
		// Only [ ], [x] and [X]
		completed += taskCounts["X"] || 0;
	}
	
	const total = incomplete + completed + customStates;
	
	return { incomplete, completed, customStates, total };
}

// ============================================================================
// UI Constants
// ============================================================================

/**
 * CSS class names used throughout the plugin UI
 */
export const UI_CLASSES = {
	// Container classes
	PROGRESS_CONTAINER: "task-progress-container",
	PROGRESS_LAYOUT: "progress-layout",
	PROGRESS_BAR_CONTAINER: "pt-progress-bar-container",
	PROGRESS_ELEMENT: "progress-element",
	PROGRESS_VALUE: "progress-value",
	PROGRESS_STATS: "progress-stats-compact",
	PROGRESS_PERCENTAGE: "progress-percentage-small",
	
	// Message classes
	NO_TASKS_MESSAGE: "no-tasks-message",
	LOADING_INDICATOR: "loading-indicator",
	DATAVIEW_WARNING: "dataview-warning-compact",
	DATAVIEW_WARNING_TEXT: "dataview-warning-text",
	DEBUG_INFO: "debug-info",
	
	// Leaf classes
	PROGRESS_TRACKER_LEAF: "progress-tracker-leaf",
} as const;



/**
 * Safely escape regex special characters in a string
 * Used by multiple methods that need to create regex patterns
 * @param string - String to escape
 * @returns Escaped string safe for use in regex
 */
export function escapeRegExp(string: string): string {
	if (!string) return "";
	return string.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Validate CSS value to prevent XSS injection
 * @param value - CSS value to validate
 * @returns true if value is safe to use
 */
export function isValidCSSValue(value: string): boolean {
	if (!value || typeof value !== "string") return false;

	// Allow specific safe values
	if (value === "auto" || value === "none") return true;

	// Allow valid CSS length values (px, em, rem, vh, %)
	const validCSSPattern = /^(\d+(\.\d+)?)(px|em|rem|vh|%)$/;
	return validCSSPattern.test(value.trim());
}

/**
 * Check if content is safe to process
 * @param content - Content to validate
 * @param maxSize - Maximum allowed content size in bytes (default 5MB)
 * @returns Object with isValid flag and optional error message
 */
export function validateContent(
	content: string,
	maxSize: number = 5 * 1024 * 1024
): { isValid: boolean; error?: string } {
	if (typeof content !== "string") {
		return { isValid: false, error: "Content is not a string" };
	}

	// Check content size
	if (content.length > maxSize) {
		return {
			isValid: false,
			error: `Content too large: ${content.length} characters`,
		};
	}

	// Check for suspicious patterns that might indicate injection
	const suspiciousPatterns = [
		/<script[^>]*>/i,
		/javascript:/i,
		/data:text\/html/i,
		/vbscript:/i,
	];

	for (const pattern of suspiciousPatterns) {
		if (pattern.test(content)) {
			return {
				isValid: false,
				error: "Suspicious content pattern detected",
			};
		}
	}

	return { isValid: true };
}

/**
 * Check if content has tasks using extended pattern
 * Supports custom checkbox states like [/], [-], [~], etc.
 * @param content - Content to check
 * @returns true if content contains tasks
 */
export function hasTasksInContent(content: string): boolean {
	// Remove code blocks before checking for tasks
	const contentWithoutCodeBlocks = removeCodeBlocks(content);
	return contentWithoutCodeBlocks
		.split("\n")
		.some((line) => parseCheckbox(line) !== null);
}

/**
 * Count tasks with different checkbox states
 * @param content - Content to parse
 * @returns Object with checkbox state as key and count as value
 */
export function countTasksByCheckboxState(content: string): {
	[state: string]: number;
} {
	const taskCounts: { [state: string]: number } = {};
	
	// Remove code blocks before counting tasks
	const contentWithoutCodeBlocks = removeCodeBlocks(content);
	const lines = contentWithoutCodeBlocks.split("\n");

	for (const line of lines) {
		const checkbox = parseCheckbox(line);
		if (checkbox) {
			const { state } = checkbox;
			taskCounts[state] = (taskCounts[state] || 0) + 1;
		}
	}

	return taskCounts;
}

/**
 * Check if content changes are related to tasks
 * Supports custom checkbox states like [/], [-], [~], etc.
 * @param oldContent - Previous file content
 * @param newContent - Current file content
 * @returns true if task-related changes detected
 */
export function hasTaskContentChanged(
	oldContent: string,
	newContent: string
): boolean {
	// Remove code blocks before comparing
	const oldContentWithoutCodeBlocks = removeCodeBlocks(oldContent);
	const newContentWithoutCodeBlocks = removeCodeBlocks(newContent);
	
	// Split content into lines
	const oldLines = oldContentWithoutCodeBlocks.split("\n");
	const newLines = newContentWithoutCodeBlocks.split("\n");

	// Find task lines in both contents - support all checkbox states
	const oldTasks = oldLines.filter((line) => parseCheckbox(line) !== null);
	const newTasks = newLines.filter((line) => parseCheckbox(line) !== null);

	// Compare task count
	if (oldTasks.length !== newTasks.length) {
		return true;
	}

	// Compare each task
	for (let i = 0; i < oldTasks.length; i++) {
		if (oldTasks[i] !== newTasks[i]) {
			return true;
		}
	}

	return false;
}

/**
 * Normalize card content for comparison by removing checkbox states and extra whitespace
 * This allows us to detect card movements regardless of checkbox state changes
 * @param cardContent - Card content to normalize
 * @returns Normalized card content
 */
export function normalizeCardContentForComparison(cardContent: string): string {
	return cardContent
		.split("\n")
		.map((line) => {
			const checkbox = parseCardCheckbox(line);
			return checkbox ? checkbox.prefix + checkbox.rest : line;
		})
		.join("\n")
		.trim(); // Remove extra whitespace
}

/**
 * Update checkbox state in a single card text
 * Only updates the main card checkbox, preserving sub-items and nested checkboxes.
 * Cards without a checkbox are returned unchanged.
 * @param cardText - Card text to update
 * @param targetCheckboxState - Target checkbox state (e.g., "[x]", "[ ]", "[/]")
 * @returns Updated card text
 */
export function updateCheckboxStateInCardText(
	cardText: string,
	targetCheckboxState: string
): string {
	// Split content into lines to process only the first line (main card)
	const lines = cardText.split("\n");
	const checkbox = parseCardCheckbox(lines[0]);
	if (!checkbox) return cardText;

	lines[0] = `${checkbox.prefix}${targetCheckboxState}${checkbox.rest}`;

	// Join lines back together, preserving sub-items unchanged
	return lines.join("\n");
}

/**
 * Extract Obsidian-style links from content
 * @param content - Content to extract links from
 * @returns Array of objects with path and optional alias
 */
export function extractObsidianLinks(
	content: string
): Array<{ path: string; alias?: string }> {
	const links: Array<{ path: string; alias?: string }> = [];
	const linkPattern = /\[\[(.*?)\]\]/g;
	let match;

	while ((match = linkPattern.exec(content)) !== null) {
		const [_, linkContent] = match;
		const [path, alias] = linkContent.split("|").map((s) => s.trim());
		links.push({ path, alias });
	}

	return links;
}

/**
 * Extract Markdown-style links from content
 * @param content - Content to extract links from
 * @returns Array of objects with text and url
 */
export function extractMarkdownLinks(
	content: string
): Array<{ text: string; url: string }> {
	const links: Array<{ text: string; url: string }> = [];
	const linkPattern = /\[(.*?)\]\((.*?)\)/g;
	let match;

	while ((match = linkPattern.exec(content)) !== null) {
		const [_, text, url] = match;
		links.push({ text: text.trim(), url: url.trim() });
	}

	return links;
}

/**
 * Extract the main link content from a card
 * @param cardText - Card text to extract link from
 * @returns Link path or null if not found
 */
export function extractMainLinkFromCard(cardText: string): string | null {
	// Look for [[link]] pattern
	const obsidianMatch = cardText.match(/\[\[([^\]]+)\]\]/);
	if (obsidianMatch) {
		return obsidianMatch[1];
	}

	// Look for [text](url) pattern
	const markdownMatch = cardText.match(/\[([^\]]+)\]\(([^)]+)\)/);
	if (markdownMatch) {
		return markdownMatch[2]; // Return the URL part
	}

	return null;
}
