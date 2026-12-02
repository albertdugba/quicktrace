import { Component, ElementRef, viewChild } from '@angular/core';

const WORDS = 'depot route trailer manifest pallet dock driver shift'.split(' ');

@Component({
  selector: 'app-board',
  template: `
    <h1>Dock board</h1>
    <p class="sub">Every loading slot this week.</p>
    <button class="primary" (click)="arrange()">Arrange tiles</button>
    <div #grid class="board">
      @for (t of tiles; track t) {
        <div class="tile">{{ t }}</div>
      }
    </div>
  `,
})
export class Board {
  protected readonly tiles = Array.from({ length: 900 }, (_, i) => `${WORDS.slice(0, 2 + (i % 7)).join(' ')} #${i}`);
  private readonly grid = viewChild.required<ElementRef<HTMLElement>>('grid');

  /** Bug: writes a style, then reads layout, for every tile: one forced layout per tile. */
  arrange() {
    let tallest = 0;
    for (const tile of Array.from(this.grid().nativeElement.children) as HTMLElement[]) {
      tile.style.height = '';
      tallest = Math.max(tallest, tile.offsetHeight);
      tile.style.height = `${tallest}px`;
    }
  }
}
