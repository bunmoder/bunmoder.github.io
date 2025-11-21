#!/usr/bin/env node

// File System Generator for SIGNALIS Terminal
// Scans /files directory and generates files.json
// Usage: node generate-files.js

const fs = require('fs');
const path = require('path');

const FILES_DIR = path.join(__dirname, 'files');
const OUTPUT_FILE = path.join(__dirname, 'files.json');

// Recursively scan a directory and return its structure
function scanDirectory(dirPath, relativePath) {
	const items = fs.readdirSync(dirPath);
	const files = [];
	const directories = [];
	const subdirs = {};

	for (const item of items) {
		const fullPath = path.join(dirPath, item);
		const stat = fs.statSync(fullPath);

		if (stat.isDirectory()) {
			directories.push(item);
			const subPath = relativePath === '~' ? `~/${item}` : `${relativePath}/${item}`;
			Object.assign(subdirs, scanDirectory(fullPath, subPath));
		} else if (stat.isFile()) {
			if (item.endsWith('.md')) {
				files.push(item);
			}
		}
	}

	return {
		[relativePath]: {
			files: files.sort(),
			directories: directories.sort()
		},
		...subdirs
	};
}

// Generate files.json from the /files directory
function generateFilesJson() {
	if (!fs.existsSync(FILES_DIR)) {
		console.error(`Error: ${FILES_DIR} directory not found`);
		process.exit(1);
	}

	console.log('Scanning files directory...');
	const structure = scanDirectory(FILES_DIR, '~');

	console.log('Writing files.json...');
	fs.writeFileSync(OUTPUT_FILE, JSON.stringify(structure, null, 2));

	console.log('✓ files.json generated successfully');
	console.log('\nDirectory structure:');
	for (const [dir, contents] of Object.entries(structure)) {
		console.log(`  ${dir}`);
		if (contents.directories.length > 0) {
			console.log(`    Directories: ${contents.directories.join(', ')}`);
		}
		if (contents.files.length > 0) {
			console.log(`    Files: ${contents.files.join(', ')}`);
		}
	}
}

try {
	generateFilesJson();
} catch (error) {
	console.error('Error generating files.json:', error);
	process.exit(1);
}
