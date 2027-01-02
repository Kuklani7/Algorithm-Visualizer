export function insertionSort(a: number[]): void {
  for (let i = 1; i < a.length; i++) {
    const key = a[i];
    let j = i;
    while (j > 0 && a[j - 1] > key) {
      a[j] = a[j - 1];
      j--;
    }
    a[j] = key;
  }
}
