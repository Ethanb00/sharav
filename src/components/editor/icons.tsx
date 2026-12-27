const PATHS = {
	back: 'M15 5l-7 7 7 7',
	forward: 'M9 5l7 7-7 7',
	up: 'M5 15l7-7 7 7',
	down: 'M5 9l7 7 7-7',
	plus: 'M12 5v14M5 12h14',
	close: 'M6 6l12 12M18 6L6 18',
	trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
};

export function Icon({ name }: { name: keyof typeof PATHS }) {
	return (
		<svg className="icon" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
			<path d={PATHS[name]} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square" />
		</svg>
	);
}
