import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

export type StationList = 'blocked' | 'released';

export interface Station {
  id: string;
  mac: string;
  ip: string;
  switchDetails: string | null;
  operatingSystem: string;
  faculty: string;
  blockType: string;
  // When the station is blocked again, on the clock of this browser. Null on the blocked list.
  endsAt: number | null;
}

type StationAnswer = Omit<Station, 'endsAt'> & { secondsLeft: number | null };

@Service()
export class StationsApi {
  private readonly http = inject(HttpClient);

  async getList(list: StationList): Promise<Station[]> {
    const stations = await firstValueFrom(
      this.http.get<StationAnswer[]>('/api/stations', { params: { list } }),
    );
    // The API sends the time that is left, because its clock and the one of this browser can differ.
    const now = Date.now();
    return stations.map(({ secondsLeft, ...station }) => ({
      ...station,
      endsAt: secondsLeft === null ? null : now + secondsLeft * 1000,
    }));
  }

  release(stationIds: string[], hours: 1 | 10) {
    return firstValueFrom(
      this.http.post<{ released: number }>('/api/stations/release', { stationIds, hours }),
    );
  }
}
