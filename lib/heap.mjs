/** Binary min-heap. compare(a, b) < 0 gives a priority over b. */
export class Heap {
  constructor(compare) {
    this.values = [];
    this.compare = compare;
  }
  get size() { return this.values.length; }
  peek() { return this.values[0]; }

  push(value) {
    const items = this.values;
    let pos = items.length;
    items.push(value);
    while (pos > 0) {
      const parent = Math.floor((pos - 1) / 2);
      if (this.compare(items[parent], value) <= 0) break;
      items[pos] = items[parent];
      pos = parent;
    }
    items[pos] = value;
  }

  pop() {
    if (!this.size) return undefined;
    const items = this.values;
    const first = items[0], last = items.pop();
    if (items.length) {
      let pos = 0;
      while (2 * pos + 1 < items.length) {
        let child = 2 * pos + 1;
        if (child + 1 < items.length && this.compare(items[child + 1], items[child]) < 0) child++;
        if (this.compare(items[child], last) >= 0) break;
        items[pos] = items[child];
        pos = child;
      }
      items[pos] = last;
    }
    return first;
  }
}
