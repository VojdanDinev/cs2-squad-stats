import { Pipe, PipeTransform } from '@angular/core';

/** de_dust2 → Dust2 */
@Pipe({ name: 'mapName' })
export class MapNamePipe implements PipeTransform {
  transform(map: string): string {
    const name = map.replace(/^(de|cs)_/, '');
    return name.charAt(0).toUpperCase() + name.slice(1);
  }
}
