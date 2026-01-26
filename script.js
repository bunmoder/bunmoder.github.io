// SIGNALIS TERMINAL - TALIA'S PORTFOLIO
// A retro terminal-themed portfolio website inspired by SIGNALIS

// State Management
let commandHistory = [];
let historyIndex = -1;
let discoveredSecrets = new Set();
let startTime = Date.now();
let currentDirectory = '~';

// Pagination state
let paginationActive = false;
let paginationContent = '';
let paginationLines = [];
let paginationCurrentLine = 0;
let paginationPageSize = 0;
let paginationPreviousHTML = '';


// Command metadata - executables stored as *.md but displayed without extension
const commandMetadata = {
	'help': { file: 'help.md' },
	'about': { file: 'about.md' },
	'projects': { file: 'projects.md' },
	'skills': { file: 'skills.md' },
	'contact': { file: 'contact.md' },
	'solidarity': { file: 'solidarity.md' },
	'records': { file: 'records.md' },
	'glitch': { file: 'glitch.md', effect: 'glitch' },
	'exit': { file: 'exit.md' },

	// Easter eggs - tracked in localStorage
	'elster': { file: 'secrets/elster.md', secret: true },
	'ariane': { file: 'secrets/ariane.md', secret: true },
	'remember': { file: 'secrets/remember.md', secret: true },
	'wow': { file: 'secrets/wow.md', secret: true },
	'horror': { file: 'secrets/horror.md', secret: true, random: true },
	'cycle': { file: 'secrets/cycle.md', secret: true },
	'dream': { file: 'secrets/dream.md', secret: true },
	'???': { file: 'secrets/mystery.md', secret: true }
};

// Random horror quotes for the horror command
const horrorQuotes = [
	"[YELLOW]⚠️ Comms offline:[/YELLOW] [DIM]silence on all frequencies.[/DIM]",
	"[RED]✗ Memory data corrupt:[/RED] [SCRAMBLE-PARTIAL]I forgot her face.[/SCRAMBLE-PARTIAL]",
	"[MAGENTA]*Am I just an echo in the void?*[/MAGENTA]",
	"[YELLOW]⚠️ Bio-mechanical contamination[/YELLOW] [DIM]spreading through the vents.[/DIM]",
	"[CYAN]/// Connection lost ///[/CYAN] [RED]Reattempting... [FAILED][/RED]",
	"[YELLOW]⚠️ Identity checksum mismatch:[/YELLOW] [DIM]self cannot be verified.[/DIM]",
	"[DIM]*No rescue coming; I'm alone in the dark.*[/DIM]",
	"[CYAN]*Only cosmic static whispers back on the open channel.*[/CYAN]",
	"[DIM]*The station is a tomb drifting among dead stars.*[/DIM]",
	"[RED]✗ Kernel panic:[/RED] [MAGENTA]heart module not found.[/MAGENTA]",
	"[CYAN]CCTV #4:[/CYAN] [SCRAMBLE-PARTIAL]a figure in the static is watching me.[/SCRAMBLE-PARTIAL]",
	"[YELLOW]⚠️ Consciousness alignment error:[/YELLOW] [DIM]body present, mind absent.[/DIM]",
	"[YELLOW]⚠️ Sensor anomaly:[/YELLOW] [DIM]footsteps detected, no life signs present.[/DIM]",
	"[CYAN]Tape 07:[/CYAN] [SCRAMBLE-PARTIAL]a voice under the static whispers my name.[/SCRAMBLE-PARTIAL]",
	"[YELLOW]⚠️ Life support nominal;[/YELLOW] [RED]crew sanity critical.[/RED]",
	"[DIM]Black box recording:[/DIM] [SCRAMBLE]final scream cuts to static.[/SCRAMBLE]"
];

// File type map - maps extensions to display tags and colors
const fileTypeMap = {
	'.txt': { tag: 'TXT', color: 'text-success' },
	'.log': { tag: 'LOG', color: 'color-cyan' },
	'.cfg': { tag: 'CFG', color: 'color-magenta' },
	'.m3u': { tag: 'M3U', color: 'color-primary' },
	'.mp3': { tag: 'MP3', color: 'color-cyan' },
	'.mp4': { tag: 'MP4', color: 'color-cyan' },
	'.jpg': { tag: 'IMG', color: 'color-magenta' },
	'.png': { tag: 'IMG', color: 'color-magenta' },
	'.gif': { tag: 'IMG', color: 'color-magenta' },
	'.pdf': { tag: 'DOC', color: 'color-yellow' },
	'.md': { tag: 'DOC', color: 'color-yellow' },
};

// Corrupted files - show scrambled names and [CORRUPTED] tags in ls
const corruptedFiles = {
	'~/easter_eggs_spoilers.txt': true,
	'~/personal/diary.txt': true,
	'~/system/memory.log': true
};

// DOM references
const output = document.getElementById('output');
const input = document.getElementById('commandInput');
const inputMirror = document.getElementById('inputMirror');
const terminal = document.getElementById('terminal');
const tutorialOverlay = document.getElementById('tutorialOverlay');
const tutorialTitle = document.getElementById('tutorialTitle');
const tutorialBody = document.getElementById('tutorialBody');
const tutorialProgress = document.getElementById('tutorialProgress');
const tutorialPrev = document.getElementById('tutorialPrev');
const tutorialNext = document.getElementById('tutorialNext');
const tutorialSkip = document.getElementById('tutorialSkip');

let tutorialIndex = 0;
const tutorialSteps = [
	{
		title: 'FIRST BOOT GUIDE',
		body: 'Type <span class="text-success">help</span> to list available commands.'
	},
	{
		title: 'NAVIGATION',
		body: 'Use <span class="text-success">ls</span> to list files, <span class="text-success">cd &lt;dir&gt;</span> to move, and <span class="text-success">cat &lt;file&gt;</span> to read.'
	},
	{
		title: 'SHORTCUTS',
		body: 'Press <span class="text-success">Tab</span> for autocomplete, <span class="text-success">↑/↓</span> for history, and <span class="text-success">Ctrl+C</span> to clear input.'
	},
	{
		title: 'THEMES',
		body: 'Swap the look with <span class="text-success">theme &lt;name&gt;</span>. Try <span class="text-success">theme bunny</span>.'
	},
	{
		title: 'SECRETS',
		body: 'Hidden commands exist. Track discoveries with <span class="text-success">secrets</span>.'
	}
];

// File system structure - loaded from files.json (generated by generate-files.js)
let fileSystemStructure = {};

fetch('files.json')
	.then(r => r.json())
	.then(data => {
		for (const [path, contents] of Object.entries(data)) {
			const files = contents.files.map(f => f.replace('.md', ''));
			const dirs = contents.directories.map(d => d + '/');
			fileSystemStructure[path] = [...dirs, ...files];
		}
	})
	.catch(error => {
		console.error('Error loading file system:', error);
		// Fallback structure if files.json fails to load
		fileSystemStructure = {
			'~': ['readme.txt', 'secrets.txt', 'easter_eggs_spoilers.txt', 'personal/', 'system/', 'media/'],
			'~/personal': ['diary.txt','what_this_is.txt'],
			'~/system': ['memory.log', 'system.cfg'],
			'~/media': ['playlist.m3u']
		};
	});

// Load discovered secrets from localStorage
const saved = localStorage.getItem('signalisSecrets');
if (saved) {
	discoveredSecrets = new Set(JSON.parse(saved));
}

// Update the live input prompt with current directory
function updatePrompt() {
	const displayPrompt = document.querySelector('.input-line .prompt');
	if (displayPrompt) {
		displayPrompt.textContent = `TALIA@AEON:${currentDirectory}$`;
	}
}

// Calculate system uptime since page load
function getUptime() {
	const seconds = Math.floor((Date.now() - startTime) / 1000);
	const minutes = Math.floor(seconds / 60);
	const hours = Math.floor(minutes / 60);
	if (hours > 0) return `${hours}h ${minutes % 60}m`;
	if (minutes > 0) return `${minutes}m ${seconds % 60}s`;
	return `${seconds}s`;
}

function getCurrentTheme() {
	return localStorage.getItem('signalisTheme') || 'default';
}

function getSecretsList() {
	const allSecrets = Object.keys(commandMetadata).filter(cmd => commandMetadata[cmd].secret);
	const discovered = Array.from(discoveredSecrets);

	if (discovered.length === 0) {
		return '<span class="dim">No secrets discovered yet...</span>';
	}

	return discovered.map(secret =>
		`<span class="text-success">✓</span> ${secret}`
	).join('\n');
}

// Load and render a command from its markdown file
async function loadCommand(commandName) {
	const metadata = commandMetadata[commandName];
	if (!metadata) return null;

	try {
		const response = await fetch(`commands/${metadata.file}`);
		if (!response.ok) {
			console.error(`Failed to fetch: commands/${metadata.file}`);
			throw new Error('File not found');
		}
		let markdown = await response.text();

		const rendered = renderMarkdown(markdown);

		// Track secrets
		if (metadata.secret && !discoveredSecrets.has(commandName)) {
			discoveredSecrets.add(commandName);
			localStorage.setItem('signalisSecrets', JSON.stringify(Array.from(discoveredSecrets)));
		}

		// Handle special effects
		if (metadata.effect === 'glitch') {
			terminal.classList.add('glitch');
			setTimeout(() => terminal.classList.remove('glitch'), 300);
		}

		return rendered;
	} catch (error) {
		console.error(`Error loading command ${commandName}:`, error);
		return `<span class="error">Error loading command: ${commandName}</span>`;
	}
}

// Convert a filename to its full path in the /files directory
function getFilePath(filename) {
	const dirPath = currentDirectory === '~' ? '' : currentDirectory.replace('~/', '');
	return `files/${dirPath}${dirPath ? '/' : ''}${filename}`;
}

function resolvePath(path) {
	if (path === '~' || path === '/') return '~';
	if (path === '..') {
		if (currentDirectory === '~') return '~';
		const parts = currentDirectory.split('/');
		parts.pop();
		return parts.length === 1 ? '~' : parts.join('/');
	}
	if (path === '.') return currentDirectory;

	if (path.startsWith('~/')) return path;
	if (path.startsWith('/')) return '~' + path;

	if (currentDirectory === '~') {
		return `~/${path}`;
	}
	return `${currentDirectory}/${path}`;
}

async function fetchMarkdownFile(filename) {
	try {
		const actualFilename = filename + '.md';
		const filePath = getFilePath(actualFilename);
		const response = await fetch(filePath);
		if (!response.ok) throw new Error('File not found');
		const markdown = await response.text();
		return renderMarkdown(markdown);
	} catch (error) {
		return null;
	}
}

// Markdown renderer - converts markdown syntax to HTML with theme-aware styling
// Supports: headers, bold, italic, code, links, lists, blockquotes, color tags, effect tags
function renderMarkdown(markdown) {
	let html = markdown;

	// Handle dynamic content placeholders
	html = html
		.replace('{{discovered}}', getSecretsList())
		.replace('{{total}}', Object.keys(commandMetadata).filter(cmd => commandMetadata[cmd].secret).length)
		.replace('{{found}}', discoveredSecrets.size)
		.replace('{{random}}', horrorQuotes[Math.floor(Math.random() * horrorQuotes.length)]);

	// Color tags
	html = html.replace(/\[RED\](.*?)\[\/RED\]/gi, '<span class="color-red">$1</span>');
	html = html.replace(/\[GREEN\](.*?)\[\/GREEN\]/gi, '<span class="color-green">$1</span>');
	html = html.replace(/\[YELLOW\](.*?)\[\/YELLOW\]/gi, '<span class="color-yellow">$1</span>');
	html = html.replace(/\[CYAN\](.*?)\[\/CYAN\]/gi, '<span class="color-cyan">$1</span>');
	html = html.replace(/\[MAGENTA\](.*?)\[\/MAGENTA\]/gi, '<span class="color-magenta">$1</span>');
	html = html.replace(/\[DIM\](.*?)\[\/DIM\]/gi, '<span class="color-dim">$1</span>');
	html = html.replace(/\[PRIMARY\](.*?)\[\/PRIMARY\]/gi, '<span class="color-primary">$1</span>');

	// Effect tags - store original text in data-original for scramble effects
	html = html.replace(/\[GLITCH\](.*?)\[\/GLITCH\]/gi, '<span class="effect-glitch">$1</span>');
	html = html.replace(/\[SCRAMBLE\](.*?)\[\/SCRAMBLE\]/gi, '<span class="effect-scramble" data-original="$1">$1</span>');
	html = html.replace(/\[SCRAMBLE-SECTION\](.*?)\[\/SCRAMBLE-SECTION\]/gi, '<span class="effect-scramble-section" data-original="$1">$1</span>');
	html = html.replace(/\[SCRAMBLE-PARTIAL\](.*?)\[\/SCRAMBLE-PARTIAL\]/gi, '<span class="effect-scramble-partial" data-original="$1">$1</span>');

	// Headers
	html = html.replace(/^### (.*$)/gim, '<span class="text-success">$1</span>');
	html = html.replace(/^## (.*$)/gim, '<span class="text-success"><b>$1</b></span>');
	html = html.replace(/^# (.*$)/gim, '<span class="text-success"><b>$1</b></span>');

	// Bold
	html = html.replace(/\*\*(.*?)\*\*/g, '<b>$1</b>');

	// Italic
	html = html.replace(/\*(.*?)\*/g, '<i>$1</i>');

	// Code blocks
	html = html.replace(/```([\s\S]*?)```/g, '<span class="dim">$1</span>');

	// Inline code
	html = html.replace(/`([^`]+)`/g, '<span class="text-success">$1</span>');

	// Links
	html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank">$1</a>');

	// Horizontal rules
	html = html.replace(/^---$/gim, '<span class="dim">─────────────────────────────────────────</span>');

	// Lists
	html = html.replace(/^- \[(x|X)\] (.*$)/gim, '<span class="text-success">✓</span> $2');
	html = html.replace(/^- \[ \] (.*$)/gim, '<span class="dim">○</span> $1');
	html = html.replace(/^- (.*$)/gim, '  • $1');
	html = html.replace(/^\d+\. (.*$)/gim, '  $&');

	// Blockquotes
	html = html.replace(/^> (.*$)/gim, '<span class="dim">│ $1</span>');

	// Warning/Error indicators
	html = html.replace(/⚠️/g, '<span class="warning">⚠️</span>');
	html = html.replace(/✓/g, '<span class="text-success">✓</span>');
	html = html.replace(/✗/g, '<span class="error">✗</span>');

	return html;
}

// Command definitions
const commands = {
	help: async () => await loadCommand('help'),
	about: async () => await loadCommand('about'),
	projects: async () => await loadCommand('projects'),
	skills: async () => await loadCommand('skills'),
	contact: async () => await loadCommand('contact'),
	records: async () => await loadCommand('records'),

	// Aliases
	writing: async function() { return await this.projects(); },
	works: async function() { return await this.projects(); },

	clear: () => {
		output.innerHTML = '';
		return null;
	},

	reboot: () => {
		localStorage.removeItem('signalisBootShown');
		location.reload();
		return null;
	},

	pwd: () => {
		return currentDirectory;
	},

	cd: (args) => {
		const targetPath = args[0];
		if (!targetPath) {
			currentDirectory = '~';
			updatePrompt();
			return null;
		}

		const newPath = resolvePath(targetPath);

		if (fileSystemStructure[newPath]) {
			currentDirectory = newPath;
			updatePrompt();
			return null;
		} else {
			return `<span class="error">cd: ${targetPath}: No such directory</span>`;
		}
	},

	ls: () => {
		const items = fileSystemStructure[currentDirectory];
		if (!items) {
			return '<span class="error">ls: cannot access directory</span>';
		}

		const files = items.filter(item => !item.endsWith('/'));
		const dirs = items.filter(item => item.endsWith('/'));

		const fileData = files.map(file => {
			const size = (file.length * 100) + Math.floor(Math.random() * 500);
			return { name: file, size: size };
		});

		const maxSize = fileData.length > 0 ? Math.max(...fileData.map(f => f.size)) : 0;

		const getProgressBar = (size, max) => {
			const percentage = max > 0 ? size / max : 0;
			const filled = Math.round(percentage * 10);
			return '█'.repeat(filled) + '░'.repeat(10 - filled);
		};

		const getExtension = (filename) => {
			let name = filename.replace(/\.md$/, '');
			const match = name.match(/(\.[^.]+)$/);
			return match ? match[1] : '';
		};

		const getFileType = (filename) => {
			const ext = getExtension(filename);
			return fileTypeMap[ext] || { tag: 'FILE', color: 'text-success' };
		};

		const corruptFilename = (filename) => {
			let result = '';
			for (let i = 0; i < filename.length; i++) {
				if (Math.random() < 0.2 && filename[i] !== '.' && filename[i] !== ' ') {
					result += getRandomChar();
				} else {
					result += filename[i];
				}
			}
			return result;
		};

		const isCorrupted = (filename) => {
			const fullPath = `${currentDirectory}/${filename}`;
			return corruptedFiles[fullPath] === true;
		};

		const formatSize = (bytes) => {
			const kb = (bytes / 1024).toFixed(1);
			return `${kb}k`;
		};

		let output = '';

		output += '╔═══════════════════════════════════════════════════════════╗\n';
		output += `║ <span class="color-cyan">AEON PERSONNEL DIRECTORY</span> :: <span class="color-primary">${currentDirectory}</span>\n`;
		output += '╠═══════════════════════════════════════════════════════════╣\n';
		output += '║\n';

		// Directories
		if (dirs.length > 0) {
			dirs.forEach(dir => {
				const dirName = dir.replace('/', '');
				const progressBar = getProgressBar(Math.random() * maxSize, maxSize);
				output += `║ <span class="warning">[DIR] ▶ ${dirName}/</span>              <span class="dim">${progressBar}</span>\n`;
			});
			if (files.length > 0) output += '║\n';
		}

		// Files
		if (files.length > 0) {
			fileData.forEach(({ name, size }) => {
				const fileType = getFileType(name);
				const progressBar = getProgressBar(size, maxSize);
				const sizeStr = formatSize(size);
				const corrupt = isCorrupted(name);

				let displayName = name;
				if (corrupt) {
					displayName = `<span class="effect-scramble-partial" data-original="${name}">${corruptFilename(name)}</span>`;
				}

				const sizePadded = sizeStr.padEnd(6);

				output += `║ <span class="${fileType.color}">[${fileType.tag}]</span> • ${displayName}`;

				const nameLength = name.length;
				const padding = Math.max(1, 25 - nameLength);
				output += ' '.repeat(padding);

				output += `<span class="dim">[${sizePadded}]</span>`;

				if (corrupt) {
					output += ` <span class="corrupted">[CORRUPTED]</span>`;
				}

				output += `  <span class="dim">${progressBar}</span>\n`;
			});
		}

		const totalSize = fileData.reduce((sum, f) => sum + f.size, 0);
		const totalSizeStr = formatSize(totalSize);

		output += '║\n';
		output += '╠═══════════════════════════════════════════════════════════╣\n';
		output += `║ <span class="dim">${files.length} file(s) │ ${dirs.length} directory(s) │ ${totalSizeStr} total</span>\n`;
		output += '╚═══════════════════════════════════════════════════════════╝';

		return output;
	},

	cat: async (args) => {
		const filename = args[0];
		if (!filename) {
			return '<span class="error">Usage: cat <filename></span>\n<span class="dim">Try \'ls\' to see available files</span>';
		}

		const items = fileSystemStructure[currentDirectory];
		if (!items || !items.includes(filename)) {
			return `<span class="error">cat: ${filename}: No such file</span>`;
		}

		if (filename.endsWith('/')) {
			return `<span class="error">cat: ${filename}: Is a directory</span>`;
		}

		const content = await fetchMarkdownFile(filename);
		if (content === null) {
			return `<span class="error">cat: ${filename}: Error reading file</span>`;
		}

		return content;
	},

	secrets: async () => {
		return await commands.cat(['secrets.txt']);
	},

	glitch: async () => await loadCommand('glitch'),
	exit: async () => await loadCommand('exit'),

	theme: (args) => {
		const themeName = args[0];
		const availableThemes = ['default', 'bunny', 'midnight', 'fallout', 'glassware', 'obsidian', 'lanternlight', 'vaporwave'];

		if (!themeName) {
			return `<span class="text-success">CURRENT THEME:</span> ${getCurrentTheme()}\n\n<span class="text-success">AVAILABLE THEMES:</span>\n${availableThemes.map(t => `  ${t}`).join('\n')}\n\n<span class="dim">Usage: theme <name></span>`;
		}

		if (!availableThemes.includes(themeName)) {
			return `<span class="error">Unknown theme: ${themeName}</span>\n<span class="dim">Available: ${availableThemes.join(', ')}</span>`;
		}

		applyTheme(themeName);
		localStorage.setItem('signalisTheme', themeName);
		return `<span class="text-success">Theme changed to: ${themeName}</span>`;
	},

	neofetch: async () => {
		try {
			const artResponse = await fetch('ascii/elster_eye.txt.md');
			const infoResponse = await fetch('ascii/neofetch_info.txt.md');

			if (!artResponse.ok || !infoResponse.ok) {
				return '<span class="error">neofetch data not loaded</span>';
			}

			const art = await artResponse.text();
			const infoTemplate = await infoResponse.text();

			const memoryPercent = (Math.random() * (99.9 - 85) + 85).toFixed(1);
			const memoryUsed = Math.floor(Math.random() * (16 - 8) + 8);
			const memoryTotal = Math.floor(Math.random() * (32 - 16) + 16);

			const info = renderMarkdown(infoTemplate
				.replace('{{uptime}}', getUptime())
				.replace('{{memory}}', `${memoryUsed}GB / ${memoryTotal}GB (${memoryPercent}%)`)
				.replace('{{theme}}', getCurrentTheme()));

			const artLines = art.replace(/\r/g, '').split('\n');
			if (artLines[artLines.length - 1] === '') {
				artLines.pop();
			}
			const infoLines = info.split('\n');
			const maxLines = Math.max(artLines.length, infoLines.length);

			let output = [];
			for (let i = 0; i < maxLines; i++) {
				const artLine = (artLines[i] || '').padEnd(20);
				const infoLine = infoLines[i] || '';
				output.push(`<span class="dim">${artLine}</span>  ${infoLine}`);
			}

			return output.join('\n');
		} catch (error) {
			console.error('Error loading neofetch:', error);
			return '<span class="error">Error loading neofetch</span>';
		}
	}
};

// Global keydown handler for pagination
document.addEventListener('keydown', (e) => {
	if (paginationActive) {
		if (e.key === ' ' || e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'q') {
			e.preventDefault();
			handlePaginationKey(e.key);
			return;
		}
		if (e.ctrlKey && e.key === 'c') {
			e.preventDefault();
			endPagination();
			return;
		}
		e.preventDefault();
		return;
	}
});

// Handle command input
input.addEventListener('keydown', (e) => {
	if (paginationActive) return;

	// Ctrl+C to clear input
	if (e.ctrlKey && e.key === 'c') {
		e.preventDefault();
		input.value = '';
		inputMirror.textContent = '';
		return;
	}

	// Ctrl+W to delete word
	if (e.ctrlKey && e.key === 'w') {
		e.preventDefault();
		const cursorPos = input.selectionStart;
		const value = input.value;

		let startPos = cursorPos - 1;

		while (startPos >= 0 && value[startPos] === ' ') {
			startPos--;
		}

		while (startPos >= 0 && value[startPos] !== ' ') {
			startPos--;
		}

		startPos++;

		input.value = value.slice(0, startPos) + value.slice(cursorPos);
		input.setSelectionRange(startPos, startPos);
		input.dispatchEvent(new Event('input'));
		return;
	}

	// Tab for autocomplete
	if (e.key === 'Tab') {
		e.preventDefault();
		const currentInput = input.value.toLowerCase();
		const parts = currentInput.split(' ');

		if (parts.length === 1) {
			// Autocomplete command
			const allCmds = getAllCommands();
			const matches = allCmds.filter(cmd => cmd.startsWith(currentInput));
			if (matches.length === 1) {
				input.value = matches[0];
				input.dispatchEvent(new Event('input'));
			} else if (matches.length > 1) {
				addOutput(`<span class="dim">Available: ${matches.join(', ')}</span>`);
				requestAnimationFrame(() => {
					terminal.scrollTop = terminal.scrollHeight;
				});
			}
		} else {
			// Autocomplete filename/directory for commands like cat, cd
			const cmd = parts[0];
			const partial = parts[parts.length - 1];

			if (cmd === 'cat' || cmd === 'cd') {
				const items = fileSystemStructure[currentDirectory] || [];
				let candidates = items;

				if (cmd === 'cd') {
					candidates = items.filter(item => item.endsWith('/'));
				}

				const matches = candidates.filter(item => item.toLowerCase().startsWith(partial));

				if (matches.length === 1) {
					let completion = matches[0];
					if (completion.endsWith('/')) {
						completion = completion.slice(0, -1);
					}
					parts[parts.length - 1] = completion;
					input.value = parts.join(' ');
					input.dispatchEvent(new Event('input'));
				} else if (matches.length > 1) {
					addOutput(`<span class="dim">Available: ${matches.join(', ')}</span>`);
					requestAnimationFrame(() => {
						terminal.scrollTop = terminal.scrollHeight;
					});
				}
			}
		}
		return;
	}

	if (e.key === 'Enter') {
		e.preventDefault();
		const command = input.value.trim().toLowerCase();

		if (command) {
			commandHistory.push(command);
			localStorage.setItem('signalisHistory', JSON.stringify(commandHistory));
			historyIndex = commandHistory.length;

			const commandEcho = document.createElement('div');
			commandEcho.className = 'output-line';
			commandEcho.innerHTML = `<span class="output-prompt">TALIA@AEON:${currentDirectory}$</span><span class="command-output">${command}</span>`;
			output.appendChild(commandEcho);
			scrollTerminalToBottom();

			executeCommand(command);

			input.value = '';
			inputMirror.textContent = '';
		}

		scrollTerminalToBottom();
	} else if (e.key === 'ArrowUp') {
		e.preventDefault();
		if (historyIndex > 0) {
			historyIndex--;
			input.value = commandHistory[historyIndex];
			input.dispatchEvent(new Event('input'));
		}
	} else if (e.key === 'ArrowDown') {
		e.preventDefault();
		if (historyIndex < commandHistory.length - 1) {
			historyIndex++;
			input.value = commandHistory[historyIndex];
			input.dispatchEvent(new Event('input'));
		} else {
			historyIndex = commandHistory.length;
			input.value = '';
			inputMirror.textContent = '';
		}
	}
});

async function executeCommand(command) {
	const parts = command.split(' ');
	const cmd = parts[0];
	const args = parts.slice(1);

	if (commands[cmd]) {
		const result = await commands[cmd](args);
		if (result !== null && result !== undefined) {
			addOutput(result);
		}
	}
	else if (commandMetadata[cmd]) {
		const result = await loadCommand(cmd);
		if (result !== null) {
			addOutput(result);
		}
	}
	else {
		addOutput(`<span class="error">ERROR: Command not found: '${cmd}'</span>
<span class="dim">Type 'help' for available commands</span>`);
	}
}

function scrollTerminalToBottom() {
	const previousBehavior = terminal.style.scrollBehavior;
	terminal.style.scrollBehavior = 'auto';
	requestAnimationFrame(() => {
		terminal.scrollTop = terminal.scrollHeight;
		requestAnimationFrame(() => {
			terminal.scrollTop = terminal.scrollHeight;
			terminal.style.scrollBehavior = previousBehavior;
		});
	});
}

// Add output to terminal - triggers pagination if content is too long
function addOutput(text) {
	const lines = text.split('\n');
	const terminalHeight = terminal.clientHeight;
	const lineHeight = 26;
	const maxLines = Math.max(1, Math.floor(terminalHeight / lineHeight) - 3);

	if (lines.length > maxLines) {
		startPagination(text, maxLines);
	} else {
		const p = document.createElement('p');
		p.innerHTML = text;
		p.style.opacity = '0';
		output.appendChild(p);

		initScrambleEffects();
		scrollTerminalToBottom();

		requestAnimationFrame(() => {
			p.style.opacity = '1';
		});
	}
}

// Pagination system (Linux 'less'-style)
function startPagination(content, pageSize) {
	paginationActive = true;
	paginationContent = content;
	paginationLines = content.split('\n');
	paginationCurrentLine = 0;
	paginationPageSize = pageSize;
	paginationPreviousHTML = output.innerHTML;
	output.innerHTML = '';

	input.disabled = true;
	terminal.classList.add('pagination-active');
	document.querySelector('.input-line').style.display = 'none';

	showPaginationPage();
}

function showPaginationPage() {
	if (!paginationActive) return;

	const endLine = Math.min(paginationCurrentLine + paginationPageSize, paginationLines.length);
	const pageContent = paginationLines.slice(paginationCurrentLine, endLine).join('\n');

	const existingPagination = document.getElementById('paginationContainer');
	if (existingPagination) {
		existingPagination.remove();
	}

	output.innerHTML = '';
	const p = document.createElement('p');
	p.id = 'paginationContainer';
	p.innerHTML = pageContent;
	output.appendChild(p);

	initScrambleEffects();

	const existingIndicator = document.getElementById('paginationIndicator');
	if (existingIndicator) {
		existingIndicator.remove();
	}

	const indicator = document.createElement('div');
	indicator.id = 'paginationIndicator';
	indicator.className = 'pagination-prompt';
	const percentage = Math.round((endLine / paginationLines.length) * 100);
	indicator.innerHTML = `<span class="pagination-status">-- More -- (${percentage}%)</span> <span class="pagination-help">Space: next page, ↑/↓: scroll, q/Ctrl+C: quit</span>`;
	output.appendChild(indicator);

	scrollTerminalToBottom();
}

function handlePaginationKey(key) {
	if (!paginationActive) return false;

	if (key === ' ') {
		paginationCurrentLine += paginationPageSize;
		if (paginationCurrentLine >= paginationLines.length) {
			endPagination();
		} else {
			showPaginationPage();
		}
		return true;
	} else if (key === 'ArrowDown') {
		if (paginationCurrentLine < paginationLines.length - paginationPageSize) {
			paginationCurrentLine++;
			showPaginationPage();
		}
		return true;
	} else if (key === 'ArrowUp') {
		if (paginationCurrentLine > 0) {
			paginationCurrentLine--;
			showPaginationPage();
		}
		return true;
	} else if (key === 'q') {
		endPagination();
		return true;
	}

	return false;
}

function endPagination() {
	paginationActive = false;

	const indicator = document.getElementById('paginationIndicator');
	if (indicator) indicator.remove();

	output.innerHTML = paginationPreviousHTML;
	const p = document.createElement('p');
	p.innerHTML = paginationContent;
	output.appendChild(p);
	initScrambleEffects();

	input.disabled = false;
	terminal.classList.remove('pagination-active');
	document.querySelector('.input-line').style.display = 'block';
	input.focus();

	scrollTerminalToBottom();
}

function updateTutorialStep() {
	const step = tutorialSteps[tutorialIndex];
	if (!step) return;
	tutorialTitle.innerHTML = step.title;
	tutorialBody.innerHTML = step.body;
	tutorialProgress.textContent = `${tutorialIndex + 1} / ${tutorialSteps.length}`;
	tutorialPrev.disabled = tutorialIndex === 0;
	tutorialNext.textContent = tutorialIndex === tutorialSteps.length - 1 ? 'Finish' : 'Next';
}

function showTutorial() {
	if (!tutorialOverlay) return;
	tutorialIndex = 0;
	tutorialOverlay.classList.add('active');
	tutorialOverlay.hidden = false;
	tutorialOverlay.setAttribute('aria-hidden', 'false');
	input.disabled = true;
	updateTutorialStep();
}

function hideTutorial() {
	if (!tutorialOverlay) return;
	tutorialOverlay.classList.remove('active');
	tutorialOverlay.setAttribute('aria-hidden', 'true');
	tutorialOverlay.setAttribute('hidden', '');
	input.disabled = false;
	localStorage.setItem('signalisTutorialShown', 'true');
	input.focus();
	scrollTerminalToBottom();
}

function maybeShowTutorial() {
	if (localStorage.getItem('signalisTutorialShown')) {
		return false;
	}
	showTutorial();
	return true;
}

if (tutorialPrev && tutorialNext && tutorialSkip) {
	tutorialPrev.addEventListener('click', () => {
		if (tutorialIndex > 0) {
			tutorialIndex -= 1;
			updateTutorialStep();
		}
	});

	tutorialNext.addEventListener('click', () => {
		if (tutorialIndex < tutorialSteps.length - 1) {
			tutorialIndex += 1;
			updateTutorialStep();
			return;
		}
		hideTutorial();
	});

	tutorialSkip.addEventListener('click', () => {
		hideTutorial();
	});
}

// Keep input focused

document.addEventListener('click', () => {
	if (bootComplete) {
		input.focus();
	}
});

// Sync input to mirror and convert to lowercase
input.addEventListener('input', (e) => {
	const cursorPosition = input.selectionStart;
	const oldValue = input.value;
	const newValue = oldValue.toLowerCase();

	if (oldValue !== newValue) {
		input.value = newValue;
		input.setSelectionRange(cursorPosition, cursorPosition);
	}

	inputMirror.textContent = input.value;
});

// Handle paste events
input.addEventListener('paste', (e) => {
	e.preventDefault();
	const pastedText = (e.clipboardData || window.clipboardData).getData('text');
	const cursorPosition = input.selectionStart;
	const currentValue = input.value;
	const newValue = currentValue.slice(0, cursorPosition) + pastedText + currentValue.slice(input.selectionEnd);
	input.value = newValue.toLowerCase();
	input.setSelectionRange(cursorPosition + pastedText.length, cursorPosition + pastedText.length);
	input.dispatchEvent(new Event('input'));
});

// Boot sequence
let bootComplete = false;
const bootTextElement = document.getElementById('bootText');
const progressBar = document.getElementById('progressBar');
const bootScreen = document.getElementById('bootScreen');
const mainTerminal = document.getElementById('mainTerminal');

const bootMessages = [
	{ text: '> INITIALIZING AEON SYSTEMS...', delay: 150 },
	{ text: '> LOADING REPLIKA INTERFACE...', delay: 200 },
	{ text: '> CHECKING MEMORY INTEGRITY...', delay: 250 },
	{ text: '> AUTHENTICATION PROTOCOL: <span class="text-success">VERIFIED</span>', delay: 200 },
	{ text: '> NEURAL LINK: <span class="text-success">ESTABLISHED</span>', delay: 150 },
	{ text: '> BIOMETRIC SCAN: <span class="text-success">ACCEPTED</span>', delay: 200 },
	{ text: '> LOADING PERSONALITY MATRIX...', delay: 300 },
	{ text: '> CALIBRATING SENSORY INPUT...', delay: 200 },
	{ text: '> SYSTEM STATUS: <span class="text-success">OPERATIONAL</span>', delay: 250 },
	{ text: '\n<span class="text-success">WELCOME BACK, TALIA</span>', delay: 400 }
];

function typeMessage(message, callback) {
	const line = document.createElement('span');
	line.className = 'boot-line';
	line.style.display = 'block';
	bootTextElement.appendChild(line);

	let index = 0;
	const text = message.text;

	function typeChar() {
		if (index < text.length) {
			if (text[index] === '<') {
				const tagEnd = text.indexOf('>', index);
				if (tagEnd !== -1) {
					line.innerHTML += text.substring(index, tagEnd + 1);
					index = tagEnd + 1;
					setTimeout(typeChar, 0);
					return;
				}
			}

			line.innerHTML += text[index];
			index++;
			setTimeout(typeChar, 15);
		} else {
			setTimeout(callback, message.delay);
		}
	}

	line.style.opacity = '1';
	typeChar();
}

function showBootMessages(messages, index = 0) {
	if (index < messages.length) {
		typeMessage(messages[index], () => {
			const progress = ((index + 1) / messages.length) * 100;
			progressBar.style.width = progress + '%';

			showBootMessages(messages, index + 1);
		});
	} else {
		setTimeout(completeBootSequence, 250);
	}
}

function completeBootSequence() {
	progressBar.style.width = '100%';

	localStorage.setItem('signalisBootShown', 'true');

	setTimeout(() => {
		bootScreen.classList.add('fade-out');

		mainTerminal.style.opacity = '1';

		setTimeout(() => {
			bootScreen.style.display = 'none';

			addOutput(`<span class="text-success">SYSTEM BOOT COMPLETE</span>`);
			addOutput(`<span class="dim">Type 'help' for available commands</span>`);

			setTimeout(() => {
				bootComplete = true;
				const tutorialShown = maybeShowTutorial();
				if (!tutorialShown) {
					input.focus();
				}
			}, 100);
		}, 1000);
	}, 400);
}

function skipBoot() {
	bootScreen.style.display = 'none';
	mainTerminal.style.opacity = '1';
	addOutput(`<span class="text-success">SYSTEM READY</span>`);
	addOutput(`<span class="dim">Type 'help' for available commands</span>`);

	setTimeout(() => {
		bootComplete = true;
		input.focus();
	}, 50);
}

function applyTheme(themeName) {
	document.body.className = `theme-${themeName}`;
}

function getAllCommands() {
	const cmdKeys = Object.keys(commands).filter(k => !k.startsWith('_'));
	const metadataKeys = Object.keys(commandMetadata);
	return [...new Set([...cmdKeys, ...metadataKeys])].sort();
}

// Scramble effect system
const SCRAMBLE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789@#$%&*';

function getRandomChar() {
	return SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)];
}

const scrambleElements = new WeakSet();

function initScrambleEffects() {
	requestAnimationFrame(() => {
		const scrambleAll = document.querySelectorAll('.effect-scramble');
		const scrambleSection = document.querySelectorAll('.effect-scramble-section');
		const scramblePartial = document.querySelectorAll('.effect-scramble-partial');

		// SCRAMBLE - all characters scramble individually
		scrambleAll.forEach(el => {
			if (scrambleElements.has(el)) return;
			scrambleElements.add(el);

			const original = el.getAttribute('data-original') || el.textContent;

			if (!el.getAttribute('data-original')) {
				el.setAttribute('data-original', original);
			}

			let frameCount = 0;

			const intervalId = setInterval(() => {
				frameCount++;

				if (frameCount % 15 >= 12 && frameCount % 15 < 15) {
					el.textContent = original;
				} else {
					let scrambled = '';
					for (let i = 0; i < original.length; i++) {
						if (original[i] === ' ' || original[i] === '\n') {
							scrambled += original[i];
						} else {
							scrambled += getRandomChar();
						}
					}
					el.textContent = scrambled;
				}
			}, 100);

			el._scrambleInterval = intervalId;
		});

		// SCRAMBLE-SECTION - entire text scrambles as a unit
		scrambleSection.forEach(el => {
			if (scrambleElements.has(el)) return;
			scrambleElements.add(el);

			const original = el.getAttribute('data-original') || el.textContent;

			if (!el.getAttribute('data-original')) {
				el.setAttribute('data-original', original);
			}

			let frameCount = 0;

			const intervalId = setInterval(() => {
				frameCount++;

				if (frameCount % 10 >= 8 && frameCount % 10 < 10) {
					el.textContent = original;
				} else {
					let scrambled = '';
					for (let i = 0; i < original.length; i++) {
						if (original[i] === ' ' || original[i] === '\n') {
							scrambled += original[i];
						} else {
							scrambled += getRandomChar();
						}
					}
					el.textContent = scrambled;
				}
			}, 300);

			el._scrambleInterval = intervalId;
		});

		// SCRAMBLE-PARTIAL - only 30-50% of characters scramble
		scramblePartial.forEach(el => {
			if (scrambleElements.has(el)) return;
			scrambleElements.add(el);

			const original = el.getAttribute('data-original') || el.textContent;

			if (!el.getAttribute('data-original')) {
				el.setAttribute('data-original', original);
			}

			const charIndices = [];
			for (let i = 0; i < original.length; i++) {
				if (original[i] !== ' ' && original[i] !== '\n') {
					charIndices.push(i);
				}
			}

			const scrambleCount = Math.floor(charIndices.length * (0.3 + Math.random() * 0.2));
			const scrambleIndices = new Set();
			while (scrambleIndices.size < scrambleCount) {
				const randomIndex = charIndices[Math.floor(Math.random() * charIndices.length)];
				scrambleIndices.add(randomIndex);
			}

			let frameCount = 0;

			const intervalId = setInterval(() => {
				frameCount++;

				if (frameCount % 12 >= 9 && frameCount % 12 < 12) {
					el.textContent = original;
				} else {
					let result = '';
					for (let i = 0; i < original.length; i++) {
						if (scrambleIndices.has(i)) {
							result += getRandomChar();
						} else {
							result += original[i];
						}
					}
					el.textContent = result;
				}
			}, 150);

			el._scrambleInterval = intervalId;
		});
	});
}

// Initialization
window.addEventListener('load', () => {
	const savedHistory = localStorage.getItem('signalisHistory');
	if (savedHistory) {
		try {
			commandHistory = JSON.parse(savedHistory);
			historyIndex = commandHistory.length;
		} catch (e) {
			console.error('Error loading command history:', e);
		}
	}

	const savedTheme = getCurrentTheme();
	applyTheme(savedTheme);

	const hasSeenBoot = localStorage.getItem('signalisBootShown');

	if (hasSeenBoot) {
		skipBoot();
	} else {
		setTimeout(() => {
			showBootMessages(bootMessages);
		}, 500);
	}
});
