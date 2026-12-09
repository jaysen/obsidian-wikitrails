import { App, Component, TFile } from 'obsidian';
import { movedPaths, pathsUnder } from '../trail/trail-paths';
import { isTrailFile } from './vault-trails';

/** What changed in the index: a trail edited, joined or left, or a trail renamed or deleted. */
export type TrailIndexChange =
	| { kind: 'changed'; path: string }
	| { kind: 'renamed'; from: string; to: string }
	| { kind: 'deleted'; path: string };

/**
 * Which notes are trails, kept up to date from vault and metadata events. The
 * one place that watches files for trails: views subscribe instead of watching
 * the vault themselves. It tracks paths only. Trails are read when needed, so
 * a node's link resolving or breaking can never leave a stale copy here.
 */
export class TrailIndex extends Component {
	private readonly trails = new Set<string>();
	private readonly listeners = new Set<(change: TrailIndexChange) => void>();

	constructor(private readonly app: App) {
		super();
	}

	onload(): void {
		const { metadataCache, vault, workspace } = this.app;
		workspace.onLayoutReady(() => this.rebuild());
		// Also fires for a new note once it's indexed, so a new trail joins here.
		this.registerEvent(metadataCache.on('changed', (file) => this.update(file)));
		this.registerEvent(
			vault.on('rename', (file, oldPath) => {
				for (const { from, to } of movedPaths(this.trails, oldPath, file.path)) {
					this.trails.delete(from);
					this.trails.add(to);
					this.emit({ kind: 'renamed', from, to });
				}
			}),
		);
		this.registerEvent(
			vault.on('delete', (file) => {
				for (const path of pathsUnder(this.trails, file.path)) {
					this.trails.delete(path);
					this.emit({ kind: 'deleted', path });
				}
			}),
		);
	}

	onunload(): void {
		this.listeners.clear();
	}

	has(path: string): boolean {
		return this.trails.has(path);
	}

	/** Every trail's path, in no particular order. */
	paths(): string[] {
		return Array.from(this.trails);
	}

	/** Calls `listener` on every change. Returns a function that stops it, for `Component.register`. */
	subscribe(listener: (change: TrailIndexChange) => void): () => void {
		this.listeners.add(listener);
		return () => this.listeners.delete(listener);
	}

	private rebuild(): void {
		this.trails.clear();
		for (const file of this.app.vault.getMarkdownFiles()) {
			if (isTrailFile(this.app, file)) this.trails.add(file.path);
		}
		for (const path of this.trails) this.emit({ kind: 'changed', path });
	}

	/** A note was edited: it may have become a trail, stopped being one, or changed as one. */
	private update(file: TFile): void {
		const was = this.trails.has(file.path);
		const is = isTrailFile(this.app, file);
		if (is) this.trails.add(file.path);
		else this.trails.delete(file.path);
		if (was || is) this.emit({ kind: 'changed', path: file.path });
	}

	private emit(change: TrailIndexChange): void {
		for (const listener of this.listeners) listener(change);
	}
}
