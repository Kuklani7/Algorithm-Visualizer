/** The k-th smallest value, counted from 1. Changes the order of the array. */
export function quickSelect(a: number[], k: number): number {
  let low = 0;
  let high = a.length - 1;
  while (low < high) {
    const pivot = a[low + Math.floor(Math.random() * (high - low + 1))];
    let i = low;
    let j = high;
    while (i <= j) {
      while (a[i] < pivot) i++;
      while (a[j] > pivot) j--;
      if (i <= j) {
        [a[i], a[j]] = [a[j], a[i]];
        i++;
        j--;
      }
    }
    if (k - 1 <= j) high = j;
    else if (k - 1 >= i) low = i;
    else break; // Everything between j and i equals the pivot.
  }
  return a[k - 1];
}
