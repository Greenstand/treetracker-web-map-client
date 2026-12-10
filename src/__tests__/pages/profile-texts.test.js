/** @jest-environment node */
import axios from 'axios';
import log from 'loglevel';
import { getStaticProps as getOrganizationProps } from 'pages/organizations/[organizationid]';
import { getStaticProps as getPlanterProps } from 'pages/planters/[planterid]';
import { getStaticProps as getWalletProps } from 'pages/wallets/[walletid]';

jest.mock('axios');
const mockedAxios = /** @type {jest.Mocked<typeof axios>} */ (axios);

const API = process.env.NEXT_PUBLIC_API ?? '';
const WALLET_ID = '46464646-4646-4646-8646-464646464646';

const TEXT =
  'Hello <img src="x" onerror="alert(1)"> and [a link](javascript:alert(1))';
const SAFE_HTML = '<p>Hello <img src="x"> and <a>a link</a></p>';

/**
 * Answers each GET request to the API: a path of `answers` gives its body, a
 * path with a query (the lists of a page) gives an empty answer, and each
 * other path gives 404.
 * @param {Record<string, unknown>} answers
 */
function answerWith(answers) {
  mockedAxios.get.mockImplementation((url) => {
    const path = url.slice(API.length);
    if (Object.hasOwn(answers, path)) {
      return Promise.resolve({ data: answers[path] });
    }
    if (path.includes('?')) {
      return Promise.resolve({ data: {} });
    }
    return Promise.reject(
      Object.assign(new Error('Request failed with status code 404'), {
        response: { status: 404 },
      }),
    );
  });
}

function organization(texts) {
  return {
    id: 4601,
    name: 'Test Organization',
    ...texts,
    links: {
      featured_trees: '/trees?organization_id=4601',
      associated_planters: '/planters?organization_id=4601',
      species: '/species?organization_id=4601',
    },
  };
}

function planter(texts) {
  return {
    id: 4602,
    first_name: 'Test',
    last_name: 'Planter',
    ...texts,
    links: {
      featured_trees: '/trees?planter_id=4602',
      associated_organizations: '/organizations?planter_id=4602',
      species: '/species?planter_id=4602',
    },
  };
}

/** The answers of the wallet routes that the wallet page requests. */
function wallet(texts) {
  return {
    [`/wallets/${WALLET_ID}`]: { id: WALLET_ID, name: 'test', ...texts },
    [`/wallets/${WALLET_ID}/token-region-count`]: { walletStatistics: [] },
  };
}

describe('the page data of the profile texts', () => {
  beforeEach(() => {
    mockedAxios.get.mockReset();
    jest.spyOn(log, 'error').mockImplementation(() => {});
    jest.spyOn(log, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('gives the safe HTML of the about and mission texts of an organization', async () => {
    answerWith({
      '/organizations/4601': organization({ about: TEXT, mission: TEXT }),
    });

    const { props } = await getOrganizationProps({
      params: { organizationid: '4601' },
    });

    expect(props.organization.aboutHtml).toBe(SAFE_HTML);
    expect(props.organization.missionHtml).toBe(SAFE_HTML);
  });

  it('gives no HTML for the empty texts of an organization', async () => {
    answerWith({ '/organizations/4601': organization({ about: null }) });

    const { props } = await getOrganizationProps({
      params: { organizationid: '4601' },
    });

    expect(props.organization.aboutHtml).toBeNull();
    expect(props.organization.missionHtml).toBeNull();
  });

  it('gives the safe HTML of the about text of a planter', async () => {
    answerWith({ '/planters/4602': planter({ about: TEXT }) });

    const { props } = await getPlanterProps({ params: { planterid: '4602' } });

    expect(props.planter.aboutHtml).toBe(SAFE_HTML);
  });

  it('gives no HTML for the empty text of a planter', async () => {
    answerWith({ '/planters/4602': planter({}) });

    const { props } = await getPlanterProps({ params: { planterid: '4602' } });

    expect(props.planter.aboutHtml).toBeNull();
  });

  it('gives the safe HTML of the about text of a wallet', async () => {
    answerWith(wallet({ about: TEXT }));

    const { props } = await getWalletProps({ params: { walletid: WALLET_ID } });

    expect(props.wallet.aboutHtml).toBe(SAFE_HTML);
  });

  it('gives no HTML for the empty text of a wallet', async () => {
    answerWith(wallet({ about: '' }));

    const { props } = await getWalletProps({ params: { walletid: WALLET_ID } });

    expect(props.wallet.aboutHtml).toBeNull();
  });
});
