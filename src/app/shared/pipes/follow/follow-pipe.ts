import { Pipe, PipeTransform } from '@angular/core';
import { Isuggest } from '../../../core/models/isuggest.interface';

@Pipe({
  name: 'follow',
})
export class FollowPipe implements PipeTransform {
  transform(followers: Isuggest[], searchWord: string): Isuggest[] {
    return followers.filter((item)=> item.name.toLowerCase().includes(searchWord.toLowerCase()))
  }
}
