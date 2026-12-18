import { MEDIA_TYPES, mediaTypeByApi, mediaTypeOf } from './mediaTypes';

describe('mediaTypes', () => {
  it('lists the tabs in order', () => {
    expect(MEDIA_TYPES.map((type) => type.label)).toEqual(['Książki', 'Filmy', 'Gry']);
  });

  it('finds a type by list type and by API name', () => {
    expect(mediaTypeOf('MOVIE_LIST').api).toBe('movie');
    expect(mediaTypeByApi('game').listType).toBe('GAME_LIST');
    expect(mediaTypeOf('OTHER')).toBeUndefined();
  });

  it.each(MEDIA_TYPES.map((type) => [type.label, type]))('%s: is complete', (_, type) => {
    expect(type.sortFields[0].value).toBe('createdOn');
    expect(type.searchFields.map((field) => field.value)).toContain(type.defaultSearchField);
    expect(type.createPath).toMatch(new RegExp(`^/${type.api}/`));
    if (type.variant) {
      expect(type.variant.options.length).toBeGreaterThan(0);
      expect(type.variant.savePath).toMatch(new RegExp(`^/${type.api}/`));
    }
  });
});
