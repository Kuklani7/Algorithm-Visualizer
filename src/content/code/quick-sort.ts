/** Sorts a[low..high] in place. */
export function quickSort(a: number[], low = 0, high = a.length - 1): void {
  while (low < high) {
    // A random pivot makes the quadratic case unlikely for every input.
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
    // Recurse into the smaller part, which limits the depth to O(log n).
    if (j - low < high - i) {
      quickSort(a, low, j);
      low = i;
    } else {
      quickSort(a, i, high);
      high = j;
    }
  }
}
