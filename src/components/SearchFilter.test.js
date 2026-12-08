import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import SearchFilter from './SearchFilter';

const mockPush = jest.fn();
jest.mock('next/router', () => ({
  useRouter: () => ({ push: mockPush }),
}));

let mockIsEmbed = false;
jest.mock('hooks/globalHooks', () => ({
  useEmbed: () => mockIsEmbed,
}));

function search(word) {
  render(<SearchFilter />);
  userEvent.type(screen.getByRole('textbox'), word);
  userEvent.click(screen.getByRole('button', { name: 'Search' }));
}

describe('SearchFilter', () => {
  afterEach(() => {
    mockPush.mockReset();
    mockIsEmbed = false;
    window.history.replaceState({}, '', '/');
  });

  it.each(['12345', 'a&embed=true', '50%', '1/2', 'a b#c'])(
    'sends the word %s to the search page as one value',
    (word) => {
      search(word);

      expect(mockPush).toHaveBeenCalledTimes(1);
      expect(mockPush).toHaveBeenCalledWith({
        pathname: '/search',
        query: { keyword: word },
      });
    },
  );

  it('keeps the embed layout', () => {
    mockIsEmbed = true;

    search('12345');

    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/search',
      query: { keyword: '12345', embed: 'true' },
    });
  });

  it('encodes the last word in the Back link', () => {
    window.history.replaceState({}, '', '/search?keyword=a%26b%23c');

    render(<SearchFilter />);

    expect(
      screen.getByRole('link', { name: 'Back' }).getAttribute('href'),
    ).toBe('/search?keyword=a%26b%23c');
  });
});
