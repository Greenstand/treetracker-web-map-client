/** @jest-environment node */
import axios from 'axios';
import log from 'loglevel';
import { getServerSideProps } from 'pages/search';

jest.mock('axios');
const mockedAxios = /** @type {jest.Mocked<typeof axios>} */ (axios);

const TREE = { id: 12345, uuid: '0f6d8c5e-8f1a-4b6e-9d2a-3c1b2a4d5e6f' };

function apiError(status) {
  return Object.assign(new Error(`Request failed with status code ${status}`), {
    response: { status },
  });
}

describe('the search page, getServerSideProps', () => {
  beforeEach(() => {
    mockedAxios.get.mockReset();
    jest.spyOn(log, 'error').mockImplementation(() => {});
    jest.spyOn(log, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it.each([
    ['a number id', '12345'],
    ['a uuid', TREE.uuid],
    ['a uuid in capital letters', TREE.uuid.toUpperCase()],
  ])('requests the tree for %s', async (_name, keyword) => {
    mockedAxios.get.mockResolvedValue({ data: TREE });

    const result = await getServerSideProps({ query: { keyword } });

    expect(mockedAxios.get).toHaveBeenCalledTimes(1);
    const [url] = mockedAxios.get.mock.calls[0];
    expect(url).toBe(`${process.env.NEXT_PUBLIC_API}/trees/${keyword}`);
    expect(result).toEqual({ props: { list: [TREE], keyword } });
  });

  it.each([
    ['a word with a slash', '1/2'],
    ['a word with a question mark', '1?a=b'],
    ['a word with an ampersand', 'a&embed=true'],
    ['a word with a percent sign', '50%'],
    ['a word that is not an id', 'oak'],
    ['a number with a sign', '-1'],
    ['a decimal number', '1.5'],
    ['an empty word', ''],
    ['no keyword', undefined],
    ['a keyword given 2 times', ['1', '2']],
  ])('gives the 404 page with no request for %s', async (_name, keyword) => {
    const result = await getServerSideProps({ query: { keyword } });

    expect(result).toEqual({ notFound: true });
    expect(mockedAxios.get).not.toHaveBeenCalled();
  });

  it.each([404, 422])(
    'gives the 404 page when the API answers %i',
    async (status) => {
      mockedAxios.get.mockRejectedValue(apiError(status));

      const result = await getServerSideProps({ query: { keyword: '999' } });

      expect(result).toEqual({ notFound: true });
    },
  );

  it('keeps the error page for a server error of the API', async () => {
    mockedAxios.get.mockRejectedValue(apiError(500));

    await expect(
      getServerSideProps({ query: { keyword: '999' } }),
    ).rejects.toThrow('status code 500');
  });

  it('keeps the error page when the API does not answer', async () => {
    mockedAxios.get.mockRejectedValue(new Error('timeout of 20000ms exceeded'));

    await expect(
      getServerSideProps({ query: { keyword: '999' } }),
    ).rejects.toThrow('timeout');
  });
});
