import { DatePipe } from '@angular/common';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { Station, StationList, StationsApi } from '../../core/stations-api';
import { Icon } from '../../layout/icon';
import { MessageBoard } from '../../layout/message-board';
import { TitleBar } from '../../layout/title-bar';

@Component({
  selector: 'app-stations',
  imports: [DatePipe, Icon, MessageBoard, TitleBar],
  templateUrl: './stations.html',
  styleUrl: './stations.css',
})
export class Stations {
  private readonly api = inject(StationsApi);

  // "Information unavailable", for a station whose switch is unknown
  protected readonly noDetails = 'מידע לא זמין';

  protected readonly list = signal<StationList>('blocked');
  // null until the open list is loaded for the first time
  protected readonly stations = signal<Station[] | null>(null);
  protected readonly loadFailed = signal(false);
  protected readonly search = signal('');
  // The ids of the ticked stations, also of those that the search hides
  protected readonly ticked = signal<ReadonlySet<string>>(new Set());
  protected readonly releasing = signal(false);
  protected readonly releaseFailed = signal(false);
  // 0 means never
  protected readonly refreshSeconds = signal(10);
  protected readonly now = signal(Date.now());

  protected readonly visible = computed(() => {
    const search = this.search().trim().toLowerCase();
    return (this.stations() ?? []).filter((station) =>
      [
        station.mac,
        station.ip,
        station.switchDetails ?? this.noDetails,
        station.operatingSystem,
        station.faculty,
        station.blockType,
      ].some((text) => text.toLowerCase().includes(search)),
    );
  });

  protected readonly someTicked = computed(() =>
    this.visible().some((station) => this.ticked().has(station.id)),
  );
  protected readonly allTicked = computed(
    () => this.someTicked() && this.visible().every((station) => this.ticked().has(station.id)),
  );

  private loads = 0;
  private lastLoad = 0;

  constructor() {
    this.load();
    const timer = setInterval(() => this.tick(), 1_000);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }

  // Once a second: moves the countdowns on, and reloads the list when it is time for that.
  private tick() {
    const now = Date.now();
    this.now.set(now);

    const seconds = this.refreshSeconds();
    const due = seconds > 0 && Math.round((now - this.lastLoad) / 1_000) >= seconds;
    // Only once per countdown. Otherwise the page would call the API every second while it is away.
    const ended = this.stations()?.some(
      ({ endsAt }) => endsAt !== null && endsAt <= now && endsAt > this.lastLoad,
    );
    if (due || ended) {
      this.load();
    }
  }

  // In milliseconds
  protected timeLeft(endsAt: number) {
    return Math.max(0, endsAt - this.now());
  }

  protected async load() {
    const load = ++this.loads;
    this.lastLoad = Date.now();
    try {
      const stations = await this.api.getList(this.list());
      // A newer load is on its way, perhaps even for the other list. Its answer counts.
      if (load !== this.loads) {
        return;
      }
      this.stations.set(stations);
      this.now.set(Date.now());
      this.loadFailed.set(false);
      // A station that left the list is no longer ticked.
      this.ticked.update(
        (ticked) => new Set(stations.map(({ id }) => id).filter((id) => ticked.has(id))),
      );
    } catch {
      if (load === this.loads) {
        this.loadFailed.set(true);
      }
    }
  }

  protected open(list: StationList) {
    this.list.set(list);
    this.stations.set(null);
    this.loadFailed.set(false);
    this.ticked.set(new Set());
    this.releaseFailed.set(false);
    this.load();
  }

  protected toggle(id: string) {
    this.ticked.update((ticked) => {
      const copy = new Set(ticked);
      // delete() says whether the id was there.
      if (!copy.delete(id)) {
        copy.add(id);
      }
      return copy;
    });
  }

  // Ticks all visible stations, or none of them if all are ticked already.
  protected toggleVisible() {
    const ids = this.visible().map((station) => station.id);
    const untick = this.allTicked();
    this.ticked.update((ticked) =>
      untick
        ? new Set([...ticked].filter((id) => !ids.includes(id)))
        : new Set([...ticked, ...ids]),
    );
  }

  protected async release(hours: 1 | 10) {
    if (!this.ticked().size || this.releasing()) {
      return;
    }
    this.releasing.set(true);
    this.releaseFailed.set(false);
    try {
      await this.api.release([...this.ticked()], hours);
      this.ticked.set(new Set());
      await this.load();
    } catch {
      this.releaseFailed.set(true);
    } finally {
      this.releasing.set(false);
    }
  }
}
