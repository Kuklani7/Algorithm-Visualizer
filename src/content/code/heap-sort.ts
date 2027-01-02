export function heapSort(a: number[]): void {
  const siftDown = (i: number, size: number) => {
    for (;;) {
      let largest = i;
      for (const child of [2 * i + 1, 2 * i + 2])
        if (child < size && a[child] > a[largest]) largest = child;
      if (largest === i) return;
      [a[i], a[largest]] = [a[largest], a[i]];
      i = largest;
    }
  };
  for (let i = (a.length >> 1) - 1; i >= 0; i--) siftDown(i, a.length);
  for (let end = a.length - 1; end > 0; end--) {
    [a[0], a[end]] = [a[end], a[0]];
    siftDown(0, end);
  }
}
