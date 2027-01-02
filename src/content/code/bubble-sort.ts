export function bubbleSort(a: number[]): void {
  for (let end = a.length - 1; end > 0;) {
    let lastSwap = 0;
    for (let j = 0; j < end; j++) {
      if (a[j] > a[j + 1]) {
        [a[j], a[j + 1]] = [a[j + 1], a[j]];
        lastSwap = j;
      }
    }
    end = lastSwap; // Everything behind the last swap is in place.
  }
}
