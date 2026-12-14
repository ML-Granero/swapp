const paths = {
  book: 'M12 6q-4-3-10-2v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 3q-1 .5-1 2m0 3v.1',
  sliders:
    'M3 6h3m5 0h10M3 18h11m5 0h2M6 6a2.5 2.5 0 1 0 5 0 2.5 2.5 0 0 0-5 0m8 12a2.5 2.5 0 1 0 5 0 2.5 2.5 0 0 0-5 0',
  plus: 'M5 12h14M12 5v14',
  minus: 'M5 12h14',
  spark:
    'm10 4 2.4 6.6L19 13l-6.6 2.4L10 22l-2.4-6.6L1 13l6.6-2.4ZM19 1v6m-3-3h6m-2 14v4m-2-2h4',
  swap: 'M3 8h18l-4-4M21 16H3l4 4',
  lock: 'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3m-4 5v2',
  open: 'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0m-4 8v2',
  close: 'M6 6l12 12M6 18 18 6',
  trash: 'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15m-8 4v7m4-7v7',
  reset: 'M3 10a9 9 0 1 1 2 8M3 4v6h6',
  flame:
    'M12 2q0 5-5 9l-1-4q-6 11 3 14c-2-4 2-5 3-9 2 4 5 5 3 9 11-4 4-15-3-19Z',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',
  arrow: 'M5 12h14l-6-6m6 6-6 6',
}
export const icon = (name) =>
  '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
  paths[name] +
  '"/></svg>'
