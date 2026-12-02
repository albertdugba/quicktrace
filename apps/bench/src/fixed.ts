/** `?fixed` swaps each planted bug for its fix, so the bench can re-measure. */
export const FIXED = new URLSearchParams(location.search).has('fixed')
