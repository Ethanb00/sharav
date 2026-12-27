import { useId, useRef, useState } from 'react';
import type { Field } from '../../lib/content/schema';
import { formatPrice, shortDate, todayInMaryland } from '../../lib/content/text';
import { Icon } from './icons';

export interface ListTarget {
	open: (index: number) => void;
	add: () => void;
	move: (index: number, by: 1 | -1) => void;
	remove: (index: number) => void;
}

interface Props {
	field: Field;
	value: any;
	onChange: (value: any) => void;
	onError: (err: unknown) => void;
	list?: ListTarget;
}

/**
 * Photos added in this session, shown from the device. Wix can take a minute after an upload
 * before it serves the photo everywhere.
 */
const justAdded = new Map<string, string>();

/** A small version of a stored photo. Wix Media resizes by URL. */
function thumbnail(image: string, width: number, height: number): string {
	const local = justAdded.get(image);
	if (local) return local;
	const id = image.match(/^wix:image:\/\/v1\/([^/]+)\//)?.[1];
	if (!id) return image;
	return `https://static.wixstatic.com/media/${id}/v1/fill/w_${width},h_${height},al_c,q_80/${id.replace('~', '_')}`;
}

export function FieldInput(props: Props) {
	const { field, value, onChange } = props;
	const id = useId();
	const help = field.help && (
		<small className="hint" id={`${id}-help`}>
			{field.help}
		</small>
	);
	const common = { id, 'aria-describedby': field.help ? `${id}-help` : undefined };

	switch (field.type) {
		case 'id':
			return null;
		case 'switch':
			return (
				<div className="field">
					<label className="switch">
						<input type="checkbox" role="switch" checked={value} onChange={(e) => onChange(e.target.checked)} {...common} />
						<span>{field.label}</span>
					</label>
					{help}
				</div>
			);
		case 'choice':
			return (
				<fieldset className="field choice">
					<legend>{field.label}</legend>
					<div>
						{field.options!.map((option) => (
							<label key={option.value}>
								<input type="radio" name={id} checked={value === option.value} onChange={() => onChange(option.value)} />
								<span>{option.label}</span>
							</label>
						))}
					</div>
					{help}
				</fieldset>
			);
		case 'list':
			return <ListInput {...props} />;
		case 'dates':
			return <DatesInput {...props} help={help} />;
		case 'photo':
			return <PhotoInput {...props} help={help} />;
		case 'lines':
			return (
				<div className="field">
					<label htmlFor={id}>{field.label}</label>
					<textarea
						{...common}
						rows={Math.max(4, value.length + 1)}
						value={value.join('\n')}
						onChange={(e) => onChange(e.target.value.split('\n'))}
						onBlur={() => onChange(value.map((line: string) => line.trim()).filter(Boolean))}
					/>
					{help}
				</div>
			);
		case 'long':
			return (
				<div className="field">
					<label htmlFor={id}>{field.label}</label>
					<textarea {...common} rows={field.rows ?? 5} value={value} onChange={(e) => onChange(e.target.value)} />
					{help}
				</div>
			);
		case 'price':
			return (
				<div className="field price">
					<label htmlFor={id}>{field.label}</label>
					<div>
						<span>$</span>
						<input
							{...common}
							inputMode="decimal"
							autoComplete="off"
							value={typeof value === 'number' ? formatPrice(value).slice(1) : value}
							onChange={(e) => onChange(e.target.value)}
							// Typing is kept as text so "7." isn't cut to "7"; it becomes a number when you leave the box.
							onBlur={() => String(value).trim() && Number.isFinite(Number(value)) && onChange(Number(value))}
						/>
					</div>
					{help}
				</div>
			);
		default:
			return (
				<div className="field">
					<label htmlFor={id}>{field.label}</label>
					<input
						{...common}
						type={field.type === 'link' ? 'url' : 'text'}
						value={value}
						onChange={(e) => onChange(e.target.value)}
					/>
					{help}
				</div>
			);
	}
}

function ListInput({ field, value, list }: Props) {
	const entries = value as Record<string, any>[];
	const hasPhotos = field.fields!.some(({ type }) => type === 'photo');
	return (
		<div className="field">
			<h2 className="label">{field.label}</h2>
			<ul className="entries">
				{entries.map((entry, i) => {
					const title = entry[field.titleKey!] || `New ${field.noun}`;
					return (
						<li key={entry.sku ?? i} className={entry.hidden ? 'hidden-entry' : ''}>
							<button type="button" className="entry" onClick={() => list!.open(i)}>
								{hasPhotos && (entry.image ? <img src={thumbnail(entry.image, 120, 120)} alt="" /> : <span className="no-photo" />)}
								<span>
									<strong>{title}</strong>
									{'price' in entry && (
										<small>
											{Number(entry.price) ? formatPrice(Number(entry.price)) : 'No price yet'}
											{entry.size && ` · ${entry.size}`}
											{entry.hidden && ' · Hidden'}
										</small>
									)}
									{'day' in entry && <small>{entry.show_dates ? 'Shows the market dates' : [entry.day, entry.time].filter(Boolean).join(', ')}</small>}
								</span>
							</button>
							<button type="button" className="mini" aria-label={`Move ${title} up`} disabled={i === 0} onClick={() => list!.move(i, -1)}>
								<Icon name="up" />
							</button>
							<button
								type="button"
								className="mini"
								aria-label={`Move ${title} down`}
								disabled={i === entries.length - 1}
								onClick={() => list!.move(i, 1)}
							>
								<Icon name="down" />
							</button>
						</li>
					);
				})}
			</ul>
			<button type="button" className="button outline" onClick={list!.add}>
				<Icon name="plus" /> Add a {field.noun}
			</button>
		</div>
	);
}

function addDays(iso: string, days: number): string {
	const date = new Date(`${iso}T00:00:00Z`);
	date.setUTCDate(date.getUTCDate() + days);
	return date.toISOString().slice(0, 10);
}

function DatesInput({ field, value, onChange, help }: Props & { help: React.ReactNode }) {
	const id = useId();
	const [picked, setPicked] = useState('');
	const today = todayInMaryland();
	const dates = value as string[];
	const upcoming = dates.filter((date) => date >= today);
	const past = dates.length - upcoming.length;
	const last = dates.at(-1);

	const add = (date: string) => date && onChange([...new Set([...dates, date])].sort());

	return (
		<div className="field">
			<label htmlFor={id}>{field.label}</label>
			{upcoming.length === 0 && <p className="empty">No upcoming dates. Add the next one below.</p>}
			<ul className="dates">
				{upcoming.map((date) => (
					<li key={date}>
						{shortDate(date)}
						<button type="button" aria-label={`Remove ${shortDate(date)}`} onClick={() => onChange(dates.filter((d) => d !== date))}>
							<Icon name="close" />
						</button>
					</li>
				))}
			</ul>
			<div className="add-date">
				<input id={id} type="date" min={today} value={picked} onChange={(e) => setPicked(e.target.value)} />
				<button
					type="button"
					className="button outline"
					disabled={!picked}
					onClick={() => {
						add(picked);
						setPicked('');
					}}
				>
					Add date
				</button>
			</div>
			{last && addDays(last, 7) >= today && (
				<div className="quick-dates">
					{[7, 14].map((days) => (
						<button key={days} type="button" className="button quiet" onClick={() => add(addDays(last, days))}>
							<Icon name="plus" /> {shortDate(addDays(last, days))}
						</button>
					))}
				</div>
			)}
			{past > 0 && (
				<small className="hint">
					{past} past {past === 1 ? 'date is' : 'dates are'} hidden.{' '}
					<button type="button" className="text-button" onClick={() => onChange(upcoming)}>
						Clear {past === 1 ? 'it' : 'them'}
					</button>
				</small>
			)}
			{help}
		</div>
	);
}

/** Shrinks a phone photo before upload. Drawing it to a canvas also applies the camera's rotation. */
async function shrink(file: File): Promise<Blob> {
	const bitmap = await createImageBitmap(file).catch(() => {
		throw new Error("That file couldn't be opened as a photo.");
	});
	const scale = Math.min(1, 2400 / Math.max(bitmap.width, bitmap.height));
	const canvas = document.createElement('canvas');
	canvas.width = Math.round(bitmap.width * scale);
	canvas.height = Math.round(bitmap.height * scale);
	const context = canvas.getContext('2d')!;
	context.fillStyle = '#fff';
	context.fillRect(0, 0, canvas.width, canvas.height);
	context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
	bitmap.close();
	return new Promise((resolve, reject) =>
		canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("That photo couldn't be prepared."))), 'image/jpeg', 0.88),
	);
}

function PhotoInput({ field, value, onChange, onError, help }: Props & { help: React.ReactNode }) {
	const input = useRef<HTMLInputElement>(null);
	const [uploading, setUploading] = useState(false);

	const upload = async (file: File | undefined) => {
		if (!file) return;
		setUploading(true);
		try {
			const photo = await shrink(file);
			const response = await fetch('/api/editor/photo', {
				method: 'POST',
				headers: { 'Content-Type': 'image/jpeg' },
				body: photo,
			});
			const data = await response.json().catch(() => ({}));
			if (!response.ok) {
				throw Object.assign(new Error(data.error ?? "Couldn't upload that photo. Try again."), { status: response.status });
			}
			justAdded.set(data.image, URL.createObjectURL(photo));
			onChange(data.image);
		} catch (err) {
			onError(err);
		} finally {
			setUploading(false);
			if (input.current) input.current.value = '';
		}
	};

	return (
		<div className="field photo">
			<h2 className="label">{field.label}</h2>
			{value ? <img src={thumbnail(value, 640, 480)} alt="" /> : <p className="empty">No photo yet.</p>}
			<input ref={input} type="file" accept="image/*" hidden onChange={(e) => upload(e.target.files?.[0])} />
			<div className="buttons">
				<button type="button" className="button outline" disabled={uploading} onClick={() => input.current?.click()}>
					{uploading ? 'Uploading…' : value ? 'Change photo' : 'Add a photo'}
				</button>
				{value && !uploading && (
					<button type="button" className="button quiet" onClick={() => onChange('')}>
						Remove
					</button>
				)}
			</div>
			{justAdded.has(value) && <small className="hint">New photos can take a minute to show in the preview and on the site.</small>}
			{help}
		</div>
	);
}
