import { readFileSync } from 'node:fs';
import { COLORS } from './colors';

describe('COLORS', () => {
  it('matches the CSS variables in index.css', () => {
    const css = readFileSync('src/index.css', 'utf8');
    const variable = (name) => css.match(new RegExp(`--${name}:\\s*([^;]+);`))[1].trim();

    expect(COLORS).toEqual({
      blue: variable('my_blue'),
      green: variable('my_green'),
      lightGray: variable('light_gray'),
      almostWhite: variable('almost_white'),
    });
  });
});
